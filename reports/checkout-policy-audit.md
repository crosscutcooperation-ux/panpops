# Checkout and shipping audit

Status — local draft awaiting approval. Nothing deployed or pushed.

## Confirmed rules

The owner confirmed prepaid orders only, ₹30 delivery for 1–2 pouches and free delivery for every order of 3 or more pouches, including custom mixes, fixed combos and quantities above six. Existing coupons retain their discounts and free-delivery exceptions. Product prices remain unchanged.

## Before and after

| Area | Live before | Local draft |
|---|---|---|
| Delivery | ₹0 for every audited cart of 1–6 pouches | ₹30 for 1–2, free from 3 |
| Delivery calculation | Legacy monetary threshold and settings | Actual pouch count, including combo contents and repeated units |
| Payment | COD shown and accepted | Razorpay only; forged COD requests rejected before an order is created |
| Gateway unavailable | Suggested COD | Payment disabled with an unavailable message |
| Policy | Free delivery specified only for 3–4 pouch combos | Free from 3 for singles, combos and custom mixes |
| Snow game | Automatic invitation at 3 seconds; second refusal required | Top-bar activation only; one No dismisses |
| Admin delivery | Editable monetary threshold could contradict policy | Approved delivery rules displayed; conflicting changes rejected |

Totals below are before discounts, at the unchanged ₹180 single-pouch price.

| Pouches | Products | Delivery | Total |
|---|---|---|---|
| 1 | ₹180 | ₹30 | ₹210 |
| 2 | ₹360 | ₹30 | ₹390 |
| 3 | ₹540 | ₹0 | ₹540 |
| 4 | ₹720 | ₹0 | ₹720 |
| 5 | ₹900 | ₹0 | ₹900 |
| 6 | ₹1,080 | ₹0 | ₹1,080 |

Quotes and order creation use the same server calculation. Coupon reductions do not reduce the pouch count. Existing free-delivery and free-order offers still waive delivery. Old cart-value shipping settings no longer determine new quotes.

## Results

- Production build, SEO checks and analytics checks passed.
- All 13 Rust tests passed, including coupon/free-order cases, captured payment verification, stale totals, independent combo pricing and account order linkage. Payment integration tests use a local mock gateway.
- 22 browser receipt and review cases passed at 360 px and 1366 px widths. Covered single-flavour quantities 1–6 and custom mixed boxes 2–6, with 400001 and 560001 PINs.
- Fixed duo, trio and four-pouch combo quotes passed.
- Six discounted quote cases passed using the existing CRUNCH15 coupon. Four additional browser coupon applications passed for 2- and 4-pouch carts at both widths.
- COD requests, an unknown coupon, PIN 000000, stale order totals and payment without gateway configuration were rejected.
- No automatic invitation after five seconds; top-bar opening and a single dismissal passed at both widths.
- No horizontal overflow in the additional checkout checks. No uncaught JavaScript errors in the browser matrix.
- The isolated audit database contains zero orders. No real order, email or payment was sent.

## Limits and approval

PIN checks validate the Indian six-digit format, including a nonzero first digit. Courier serviceability and delivery estimates are not integrated. The preview has no Razorpay or SMTP credentials. Actual card authorization was not attempted.

Live read-only quote checks showed an active automatic discount as well as ₹0 delivery. These production offer settings were not modified or copied into the isolated database. Existing automatic-offer code remains covered by Rust tests.

Review at http://127.0.0.1:4195/checkout/ with products added through the local shop. Checkout payment is intentionally unavailable in this credential-free preview. The design and festive art are retained. Deployment remains on hold pending approval of these fixes.
