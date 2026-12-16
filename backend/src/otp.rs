use crate::*;
use hmac::{Hmac, Mac};
use rusqlite::OptionalExtension;

pub fn initialize(db: &Connection) -> rusqlite::Result<()> {
    db.execute_batch("CREATE TABLE IF NOT EXISTS email_otps(challenge TEXT PRIMARY KEY,user_id TEXT NOT NULL UNIQUE REFERENCES users(id),code_hash TEXT NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,expires_at INTEGER NOT NULL,created_at INTEGER NOT NULL);")
}
fn hash(state: &AppState, challenge: &str, code: &str) -> String {
    let mut mac =
        Hmac::<Sha256>::new_from_slice(state.config.admin_token.as_bytes()).expect("HMAC key");
    mac.update(format!("panpops-email-otp:{challenge}:{code}").as_bytes());
    hex::encode(mac.finalize().into_bytes())
}
fn invalid() -> AppError {
    AppError::bad("The OTP is incorrect or expired. Check the code, or request a new OTP.")
}

pub fn queue(
    state: &AppState,
    db: &Connection,
    user: &str,
    email: &str,
    resend: bool,
) -> ApiResult<String> {
    if state.config.mail.is_none() {
        return Err(AppError::unavailable(
            "Email verification is unavailable. Please try again shortly.",
        ));
    }
    let recent: Option<String> = db
        .query_row(
            "SELECT challenge FROM email_otps WHERE user_id=?1 AND created_at>?2",
            params![user, accounts::now() - 60],
            |r| r.get(0),
        )
        .optional()?;
    if let Some(challenge) = recent {
        if !resend {
            return Ok(challenge);
        }
        return Err(AppError {
            status: StatusCode::TOO_MANY_REQUESTS,
            message: "Please wait 60 seconds before requesting another OTP.".into(),
        });
    }
    db.execute("DELETE FROM email_outbox WHERE kind='verification_otp' AND dedupe_key IN(SELECT 'otp:'||challenge FROM email_otps WHERE user_id=?1)",[user])?;
    db.execute("DELETE FROM email_otps WHERE user_id=?1", [user])?;
    let challenge = format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple());
    let number = loop {
        let n = u32::from_le_bytes(Uuid::new_v4().as_bytes()[..4].try_into().unwrap());
        if n < 4_294_000_000 {
            break n % 1_000_000;
        }
    };
    let code = format!("{number:06}");
    let expires = accounts::now() + 600;
    db.execute("INSERT INTO email_otps(challenge,user_id,code_hash,expires_at,created_at) VALUES(?1,?2,?3,?4,?5)",params![challenge,user,hash(state,&challenge,&code),expires,accounts::now()])?;
    mail::queue(
        db,
        mail::Draft {
            key: &format!("otp:{challenge}"),
            kind: "verification_otp",
            order: None,
            to: email,
            subject: "Your PanPops verification OTP",
            body: &format!(
                "Your PanPops OTP: {code}\n\nEnter this six-digit code on the website to verify your email and sign in. It expires in 10 minutes and can be used once.\n\nDo not share this code. If you did not request it, ignore this email.\n\nPanPops team"
            ),
            expires: Some(expires),
        },
    )?;
    Ok(challenge)
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Verify {
    challenge: String,
    code: String,
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Resend {
    challenge: String,
}
fn valid_challenge(challenge: &str) -> bool {
    challenge.len() == 64 && challenge.bytes().all(|c| c.is_ascii_hexdigit())
}
pub async fn verify(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<Verify>,
) -> ApiResult<Response> {
    accounts::same_origin(&state, &headers)?;
    if !valid_challenge(&body.challenge)
        || body.code.len() != 6
        || !body.code.bytes().all(|c| c.is_ascii_digit())
    {
        return Err(invalid());
    }
    let mut db = state.connection()?;
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let row = tx
        .query_row(
            "SELECT user_id,code_hash,attempts,expires_at FROM email_otps WHERE challenge=?1",
            [&body.challenge],
            |r| {
                Ok((
                    r.get::<_, String>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, i64>(2)?,
                    r.get::<_, i64>(3)?,
                ))
            },
        )
        .optional()?
        .ok_or_else(invalid)?;
    let (user, stored, attempts, expires) = row;
    if attempts >= 5 || expires <= accounts::now() {
        return Err(invalid());
    }
    if !bool::from(
        stored
            .as_bytes()
            .ct_eq(hash(&state, &body.challenge, &body.code).as_bytes()),
    ) {
        tx.execute(
            "UPDATE email_otps SET attempts=attempts+1 WHERE challenge=?1",
            [&body.challenge],
        )?;
        tx.commit()?;
        return Err(invalid());
    }
    tx.execute("UPDATE users SET email_verified=1 WHERE id=?1", [&user])?;
    tx.execute("DELETE FROM email_otps WHERE user_id=?1", [&user])?;
    tx.execute("DELETE FROM email_verifications WHERE user_id=?1", [&user])?;
    tx.execute(
        "DELETE FROM email_outbox WHERE dedupe_key=?1",
        [format!("otp:{}", body.challenge)],
    )?;
    let response = accounts::session(&state, &tx, &headers, &user)?;
    tx.commit()?;
    Ok(response)
}
pub async fn resend(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<Resend>,
) -> ApiResult<Json<Value>> {
    accounts::same_origin(&state, &headers)?;
    if !valid_challenge(&body.challenge) {
        return Err(invalid());
    }
    let mut db = state.connection()?;
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let row=tx.query_row("SELECT u.id,u.email FROM email_otps o JOIN users u ON u.id=o.user_id WHERE o.challenge=?1 AND u.email_verified=0 AND o.created_at>?2",params![body.challenge,accounts::now()-86400],|r|Ok((r.get::<_,String>(0)?,r.get::<_,String>(1)?))).optional()?.ok_or_else(invalid)?;
    let challenge = queue(&state, &tx, &row.0, &row.1, true)?;
    tx.commit()?;
    Ok(Json(
        json!({"challenge":challenge,"message":"A new OTP has been sent. Use the latest code."}),
    ))
}
