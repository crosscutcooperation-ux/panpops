use crate::*;
use rusqlite::OptionalExtension;

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Coupon {
    pub code: String,
    pub kind: String,
    pub value: i64,
    pub min_subtotal_paise: i64,
    pub max_discount_paise: i64,
    pub active: bool,
}

pub fn initialize(db: &Connection) -> rusqlite::Result<()> {
    let columns = db
        .prepare("PRAGMA table_info(coupons)")?
        .query_map([], |r| r.get::<_, String>(1))?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    if !columns.iter().any(|c| c == "discount_kind") {
        db.execute_batch("ALTER TABLE coupons ADD COLUMN discount_kind TEXT NOT NULL DEFAULT 'percent'; ALTER TABLE coupons ADD COLUMN discount_value INTEGER NOT NULL DEFAULT 0;")?;
    }
    Ok(())
}

pub fn list(db: &Connection) -> ApiResult<Vec<Coupon>> {
    Ok(db.prepare("SELECT code,discount_kind,CASE WHEN discount_kind='percent' THEN percent_basis_points ELSE discount_value END,min_subtotal_paise,max_discount_paise,active FROM coupons ORDER BY code")?.query_map([], |r| Ok(Coupon { code:r.get(0)?,kind:r.get(1)?,value:r.get(2)?,min_subtotal_paise:r.get(3)?,max_discount_paise:r.get(4)?,active:r.get(5)? }))?.collect::<rusqlite::Result<Vec<_>>>()?)
}

pub async fn read(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> ApiResult<Json<Value>> {
    authorize(&headers, &state.config.admin_token)?;
    Ok(Json(json!({"coupons":list(&*state.connection()?)?})))
}

pub async fn save(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(mut body): Json<Coupon>,
) -> ApiResult<Json<Value>> {
    authorize(&headers, &state.config.admin_token)?;
    accounts::same_origin(&state, &headers)?;
    body.code = body.code.trim().to_ascii_uppercase();
    if body.code.is_empty()
        || body.code.len() > 40
        || !body
            .code
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
        || !(0..=100_000_000).contains(&body.min_subtotal_paise)
        || !(1..=2_000_000_000).contains(&body.max_discount_paise)
        || !match body.kind.as_str() {
            "percent" => (1..=10000).contains(&body.value),
            "fixed" => (1..=100_000_000).contains(&body.value),
            "free_shipping" | "free_order" => body.value == 0,
            _ => false,
        }
    {
        return Err(AppError::bad(
            "Enter a valid code and offer. Percentage must be above 0 and at most 100%.",
        ));
    }
    let db = state.connection()?;
    db.execute("INSERT INTO coupons(code,percent_basis_points,min_subtotal_paise,max_discount_paise,active,discount_kind,discount_value) VALUES(?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(code) DO UPDATE SET percent_basis_points=excluded.percent_basis_points,min_subtotal_paise=excluded.min_subtotal_paise,max_discount_paise=excluded.max_discount_paise,active=excluded.active,discount_kind=excluded.discount_kind,discount_value=excluded.discount_value",params![body.code,if body.kind=="percent" {body.value} else {10000},body.min_subtotal_paise,body.max_discount_paise,body.active,body.kind,body.value])?;
    Ok(Json(json!({"coupons":list(&db)?})))
}

pub fn discount(db: &Connection, code: &str, subtotal: i64) -> ApiResult<(i64, bool)> {
    let rule=db.query_row("SELECT discount_kind,percent_basis_points,discount_value,min_subtotal_paise,max_discount_paise FROM coupons WHERE code=?1 AND active=1",[code],|r| Ok((r.get::<_,String>(0)?,r.get::<_,i64>(1)?,r.get::<_,i64>(2)?,r.get::<_,i64>(3)?,r.get::<_,i64>(4)?))).optional()?.ok_or_else(|| AppError::bad("This coupon is invalid or no longer available."))?;
    let (kind, basis, value, minimum, cap) = rule;
    if subtotal < minimum {
        return Err(AppError::bad(&format!(
            "This coupon needs a minimum product subtotal of ₹{:.2}.",
            minimum as f64 / 100.0
        )));
    }
    let amount = match kind.as_str() {
        "percent" => subtotal * basis / 10000,
        "fixed" => value,
        "free_shipping" => 0,
        "free_order" => subtotal,
        _ => return Err(AppError::bad("This offer is unavailable.")),
    };
    Ok((
        if kind == "free_order" {
            subtotal
        } else {
            amount.min(cap).min(subtotal)
        },
        kind == "free_shipping" || kind == "free_order",
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn universal_offer_is_automatic_eligible_and_does_not_stack() {
        let db = Connection::open_in_memory().unwrap();
        store::initialize(&db).unwrap();
        let items = [store::Item {
            id: "chataka".into(),
            quantity: 1,
        }];
        db.execute("INSERT INTO coupons(code,percent_basis_points,min_subtotal_paise,max_discount_paise,active,discount_kind,discount_value) VALUES('UNIVERSAL_OFFER',10000,0,2000000000,1,'fixed',5000)", []).unwrap();
        let quote = store::quote(&db, &items).unwrap();
        assert!(quote.automatic_offer);
        assert_eq!(quote.coupon_code, "");
        assert_eq!(quote.discount_paise, 5000);
        let manual = store::quote_with_coupon(&db, &items, "CRUNCH15").unwrap();
        assert!(!manual.automatic_offer);
        assert_eq!(manual.discount_paise, 2700);
        db.execute(
            "UPDATE coupons SET min_subtotal_paise=20000 WHERE code='UNIVERSAL_OFFER'",
            [],
        )
        .unwrap();
        let small = store::quote(&db, &items).unwrap();
        assert!(!small.automatic_offer);
        assert_eq!(small.discount_paise, 0);
        db.execute("UPDATE coupons SET min_subtotal_paise=0,discount_kind='free_order' WHERE code='UNIVERSAL_OFFER'", []).unwrap();
        assert_eq!(store::quote(&db, &items).unwrap().total_paise, 0);
        db.execute(
            "UPDATE coupons SET active=0 WHERE code='UNIVERSAL_OFFER'",
            [],
        )
        .unwrap();
        assert_eq!(store::quote(&db, &items).unwrap().discount_paise, 0);
    }
}
