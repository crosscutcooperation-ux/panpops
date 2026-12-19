use crate::*;
use axum::response::Html;

pub async fn product(State(state): State<Arc<AppState>>, Path(slug): Path<String>) -> Response {
    let id = match slug.as_str() {
        "chataka-pataka" => "chataka",
        "cream-and-onion" => "cream",
        "peri-peri" => "peri",
        "himalayan-pink-salt" => "salt",
        _ => return not_found(&state).await,
    };
    render(&state, &format!("shop/{slug}/index.html"), id).await
}
pub async fn combo(State(state): State<Arc<AppState>>, Path(id): Path<String>) -> Response {
    if store::combo_ids(&id).is_none() {
        return not_found(&state).await;
    }
    render(&state, &format!("shop/combos/{id}/index.html"), &id).await
}
async fn not_found(state: &AppState) -> Response {
    let path = PathBuf::from(&state.config.frontend_dir).join("404.html");
    let html = std::fs::read_to_string(path).unwrap_or_else(|_| {
        "<h1>Page not found</h1><a href='/'>Home</a> <a href='/shop/'>Shop</a>".into()
    });
    (StatusCode::NOT_FOUND, Html(html)).into_response()
}
async fn render(state: &AppState, file: &str, id: &str) -> Response {
    let path = PathBuf::from(&state.config.frontend_dir).join(file);
    let Ok(Ok(mut html)) = tokio::task::spawn_blocking(move || std::fs::read_to_string(path)).await
    else {
        return not_found(state).await;
    };
    let result = (|| -> ApiResult<()> {
        let db = state.connection()?;
        let product = store::products(&db)?
            .into_iter()
            .find(|product| product.id == id)
            .ok_or_else(|| AppError::bad("Unknown product"))?;
        let marker = format!("data-product-schema=\"{id}\"");
        if let Some(marker) = html.find(&marker) {
            if let Some(start) = html[marker..].find('>').map(|n| marker + n + 1) {
                if let Some(end) = html[start..].find("</script>").map(|n| start + n) {
                    let mut schema: Value = serde_json::from_str(&html[start..end])
                        .map_err(|_| AppError::unavailable("Invalid product metadata"))?;
                    let old_price = schema["offers"]["price"]
                        .as_str()
                        .and_then(|v| v.parse::<f64>().ok())
                        .map(|v| format!("₹{v:.2}"));
                    schema["offers"]["price"] =
                        json!(format!("{:.2}", product.price_paise as f64 / 100.0));
                    schema["offers"]["availability"] = json!(if product.active {
                        "https://schema.org/InStock"
                    } else {
                        "https://schema.org/OutOfStock"
                    });
                    html.replace_range(start..end, &schema.to_string().replace('<', "\\u003c"));
                    if let (Some(old), Some(head_end)) = (old_price, html.find("</head>")) {
                        let old = old.trim_end_matches('0').trim_end_matches('.');
                        let new = format!("₹{:.2}", product.price_paise as f64 / 100.0);
                        let updated = html[..head_end]
                            .replace(old, new.trim_end_matches('0').trim_end_matches('.'));
                        html.replace_range(..head_end, &updated);
                    }
                }
            }
        }
        let price = format!("₹{:.2}", product.price_paise as f64 / 100.0);
        let price = price.trim_end_matches('0').trim_end_matches('.');
        let marker = format!("data-price-id=\"{id}\"");
        if let Some(marker) = html.find(&marker) {
            if let Some(start) = html[marker..].find('>').map(|n| marker + n + 1) {
                if let Some(end) = html[start..].find('<').map(|n| start + n) {
                    html.replace_range(start..end, price);
                }
            }
        }
        Ok(())
    })();
    if result.is_err() {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            "Product information is temporarily unavailable.",
        )
            .into_response();
    }
    ([(header::CACHE_CONTROL, "no-cache")], Html(html)).into_response()
}
