# PanPops Rust backend

Axum serves the Vite multi-page frontend and a JSON API. SQLite stores product prices, availability, delivery settings, orders, and processed payment webhooks. All order amounts are calculated on the server in integer paise.

## Run with editable prices

Use Node 22.12+ and a current stable Rust toolchain. From the project root:

```sh
npm ci
VITE_API_BASE_URL=/api npm run build
cp backend/.env.example backend/.env
openssl rand -hex 32
```

Copy the generated random value into `ADMIN_TOKEN` in `backend/.env`. Keep the Razorpay fields empty to try pricing without payments. Then:

```sh
cd backend
cargo run --locked
```

Open <http://127.0.0.1:3001/>. Open <http://127.0.0.1:3001/admin/> and unlock it with your administrator token. Change each price in rupees, availability, delivery charge, and free-delivery threshold. The admin token stays in page memory and is cleared on reload or Lock. Set a unique token for each environment.

Initial prices are ₹180 per pouch. Delivery initially costs ₹0; configure the actual delivery policy before accepting orders. A threshold of 0 disables the free-delivery threshold. Saving a price changes subsequent quotes and orders. Already-created payment orders keep their original amount. Conflicting admin edits return a reload message rather than overwriting newer changes.

The database is created at `backend/data/panpops.sqlite3` when started from `backend/`. Prices survive restarts. Never store this directory inside the publicly served frontend. Back up SQLite with its online backup mechanism or stop the server before copying its database and WAL files together. Orders include billing and delivery details: restrict access to the data directory and backups.

For frontend development, keep the Rust server running and run this from the project root in another terminal:

```sh
VITE_API_BASE_URL=/api npm run dev
```

Vite proxies `/api` to port 3001. Leaving `VITE_API_BASE_URL` unset builds the browser-local demo used by the private review Site. The native Rust service needs its own host; the private Site's static hosting does not execute this server.

## Deploy

On a Rust-capable server, build the frontend with `VITE_API_BASE_URL=/api`, run `cargo build --release --locked` from `backend/`, and run `target/release/panpops-server` from that same directory with the environment configured. Keep it running with the host's process manager. Bind to loopback and place an HTTPS reverse proxy in front of port 3001. Configure request limits for the public order endpoint and restrict `/admin/` and `/api/admin/` to your operator access where possible. Keep SQLite on persistent disk, with one service instance per database file.

The Rust server can serve the whole frontend. If your existing PHP host serves the static pages, proxy `/api/` to this service and serve the new `dist/` files for these pages. No existing PHP installation, domain, or Razorpay account has been changed by this work.

For a separate frontend/API origin, build with `VITE_API_BASE_URL=https://YOUR-API-HOST/api` and set `FRONTEND_ORIGIN=https://YOUR-FRONTEND-HOST` on Rust. Use exact HTTPS origins, without a trailing path. Only the API URL is public frontend configuration; all secrets belong on the Rust server.

Connect payments using [RAZORPAY_SETUP.md](RAZORPAY_SETUP.md).

## API

| Route | Purpose |
| --- | --- |
| `GET /api/health` | Service health |
| `GET /api/config` | Currency and whether gateway credentials are configured |
| `GET /api/products` | Public product prices and availability |
| `POST /api/quote` | Quote `{ "items": [{ "id": "chataka", "quantity": 2 }] }` |
| `POST /api/orders` | Create a server-priced Razorpay order; UUID `X-Idempotency-Key` required |
| `GET /api/orders/{id}` | Status; order capability token required as Bearer authorization |
| `POST /api/payments/verify` | Verify signature, provider payment amount, currency, and capture status |
| `POST /api/webhooks/razorpay` | Raw-body HMAC-verified, duplicate-safe capture notification |
| `GET /api/admin/products` | Administrator catalogue |
| `PUT /api/admin/products/{id}` | Save `price_paise`, `active`, and current `version` |
| `GET /api/admin/settings` | Delivery settings and version |
| `PUT /api/admin/settings` | Save `shipping_paise`, `free_shipping_min_paise`, and current `version` |
| `GET /api/admin/orders` | Last 100 order references, amounts, and payment states |

All admin API routes require `Authorization: Bearer YOUR_ADMIN_TOKEN`. The admin screen sends this header automatically. Product IDs are `chataka`, `cream`, `peri`, and `salt`.

## Verification and scope

```sh
cargo test --locked
```

Tests exercise server-priced totals, delivery thresholds, unavailable products, optimistic updates, duplicate order requests, a known HMAC vector, amount mismatch rejection, authorized versus captured payments, and repeated signed webhooks using a local mock payment provider.

Razorpay operations require your account credentials; public checkout requires a deployed HTTPS service. Accounts use Argon2id password hashes and seven-day HttpOnly cookie sessions. Registration requires an over-14 declaration, a password of at least 12 characters, and email confirmation. Account recovery, inventory, refunds and tax invoicing are not implemented. The browser cart persists locally across pages and refreshes.

## Accounts and dispatch

Customers register at `/register/`, sign in at `/login/`, and view orders at `/account/`. Orders created while signed in are attached to that account; checkout must use the account email. Guest and historical orders are not automatically linked by email. My account refreshes every 30 seconds while visible and has a manual Refresh button.

The `/admin/` dashboard includes customer details, order filters, courier references and these fulfilment stages: received → processing → ready for pickup → picked up → out for delivery → delivered. Processing may also move directly to out for delivery. Cancellation is available before pickup. Dispatch requires a captured payment; delivery status does not change payment status. Every status update is recorded and checked against the current version to prevent conflicting edits.

Order confirmation emails are sent automatically to the customer and `ORDER_ADMIN_EMAIL` after COD placement or verified Razorpay capture. The dashboard shows each email's queued/sent/failed state. The existing Email template selector and Compose email action remain available for manually sending delivery updates from the operator's mail app.

Five fixed combos have separate catalogue IDs and editable prices: `fiery-pure`, `creamy-chatpata`, `classic`, `spicy`, `ultimate`. They are sold as `combo` cart/package lines, distinct from a custom `box`. Custom boxes continue to use individual pouch prices. Existing saved custom boxes remain custom boxes.

Billing supports one coupon per order. The initial `CRUNCH15` rule matches the old storefront: 15% of the product subtotal, minimum ₹180, maximum ₹299 discount. Rules live in the `coupons` table (code, percentage in basis points, minimum subtotal, maximum discount, active). Quote and order endpoints accept optional `coupon_code`; only the server calculates the discount. Responses include `coupon_code` and `discount_paise`, and checkout sends the discounted expected total for revalidation before payment. Delivery is not discounted, and the free-delivery threshold uses the product subtotal before discounts. Empty/omitted codes preserve regular pricing; invalid, inactive or ineligible coupons reject the quote. The Build a Box carton is a visual demonstration; orders include the selected pouches, not a physical box.

Account endpoints: `POST /api/account/register`, `POST /api/account/login`, `POST /api/account/verify-email` (`{token}`), `POST /api/account/logout`, `GET /api/account/me`, `GET /api/account/orders`. Admin dispatch updates use `PUT /api/admin/orders/{id}` with `{status, tracking, version, cod_collected?}` and the administrator Bearer token. Account reads return no-store responses. Password hashing has bounded concurrency, with per-email attempt limits. The same-origin Vite proxy on port 5173 is supported on a loopback-bound backend; configure `FRONTEND_ORIGIN` for a deployed separate frontend.

## Cash on delivery

`POST /api/orders` accepts `payment_method: "cod" | "razorpay"` (defaults to Razorpay for existing clients). COD validates the same server prices, coupons, address and package contents, then atomically records a `cod_pending` order without calling Razorpay. Reusing the idempotency key returns the original order. Admin filters distinguish COD from online orders; COD may be dispatched before payment. To record collection, save the Delivered stage with `cod_collected: true`. This sets payment status to paid while retaining `payment_method: "cod"` and no Razorpay payment ID. Marking Delivered alone does not claim that cash was collected.

## SMTP and email verification

Configure `SMTP_HOST`, `SMTP_PORT` (465 implicit TLS or 587 STARTTLS), `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM`, and `ORDER_ADMIN_EMAIL`. Set `FRONTEND_ORIGIN` to the canonical storefront URL used in verification links. Use a Gmail/Workspace app password rather than the mailbox password. Real values belong only in `/etc/panpops.env` (0600), never in frontend build variables or Git.

New and existing accounts must confirm their address before a session is issued. Existing sessions are invalidated by the additive verification migration. Registration and an unverified login with the correct password return `verification_required: true`. A fresh link can be requested by logging in again after 60 seconds. Tokens have 30 minutes of validity, are stored as SHA-256 hashes, and are consumed atomically. The link carries the token in the URL fragment; the login page removes it from the address bar and requires an explicit Confirm email click before POSTing it. Email confirmation does not itself log the customer in.

Emails use a durable SQLite outbox committed with the order/payment update. A worker retries delivery up to eight times with increasing delay; SMTP errors never roll back an accepted order. The unique outbox key suppresses duplicate queue entries for checkout retries and repeated webhooks. SMTP acceptance is recorded as sent; final inbox delivery is controlled by the mail provider. A process crash after SMTP acceptance but before the DB update can result in a duplicate email (at-least-once delivery). Message bodies are cleared after sending; expired verification tokens and messages are purged. Order email metadata follows the order retention policy. No email credentials or verification links are logged.

Orders may include a `packages` array (`kind`, `ids`, `quantity`, and `capacity`). Four- and six-pouch boxes keep their packaging information in the saved order. The server validates that package contents exactly match the priced item quantities. Legacy clients may omit this array.

### Admin coupon codes

Unlock `/admin/` and use **Coupon codes** to save or edit a code. Offers support
fixed rupee discounts, percentages, free delivery, or a free order including
delivery. Set a minimum product subtotal, an optional discount cap, and the
Active checkbox. Disable a code to stop new uses; existing order receipts retain
their original totals. Percentage discounts apply to products; delivery is
separate unless the offer grants free delivery. A zero-total order is confirmed
without opening Razorpay and queues the normal order emails.

`GET /api/admin/coupons` and `PUT /api/admin/coupons` require the admin Bearer
token. PUT accepts `{code, kind, value, min_subtotal_paise,
max_discount_paise, active}`. Kinds are `fixed`, `percent`, `free_shipping`,
`free_order`. Value is paise for fixed, basis points for percent (5000 = 50%),
and 0 for the two free offers. Maximum discount uses paise; 2000000000 is the
admin form's uncapped limit. Changes apply when checkout is reviewed and are
rechecked when the order is placed.

Select **Universal offer** in the coupon editor to apply an offer automatically
without customer input. It shares the same offer types, minimum subtotal, cap
and Active setting. There is one universal offer slot; editing it replaces its
previous settings. It is saved under the reserved `UNIVERSAL_OFFER` code.
Checkout uses it only when no explicit coupon is applied and the minimum spend
is met. A typed coupon replaces it rather than stacking with it. Automatic
quotes return `automatic_offer: true` and an empty `coupon_code` so order creation
rechecks the universal offer against the current admin settings.


### Account verification by email OTP

Registration and login for an unverified account return `verification_required`,
`challenge`, and `email`. Show the OTP form and POST `{challenge, code}` to
`/api/account/verify-otp`. Successful verification sets the normal HttpOnly session
cookie immediately. POST `{challenge}` to `/api/account/resend-otp` to replace the
code after a 60-second cooldown. OTPs expire after ten minutes, accept five guesses,
and are consumed once. Codes are stored as an HMAC bound to the random challenge;
the key comes from the existing server admin secret. Rotating that secret invalidates
pending codes. Mail bodies are removed after delivery or expiry.

The existing verification-link endpoint is retained for emails sent before this
release; new requests exclusively issue OTPs. Pending registrations can resume with
their existing password. Verified accounts continue using email and password.
