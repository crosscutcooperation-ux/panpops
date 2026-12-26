import { icon } from './icons.js'
import { renderTrolley } from './trolley.js'
import { products, combos } from './catalog.js'

const ageControl = () => `
  <label class="age-control">
    <input type="checkbox" name="over14" required>
    <span>I am over 14 and can place my own order.</span>
  </label>
  <p class="age-help">If you are 14 or younger, ask a parent or guardian to place the order.</p>`

export const policyLinks = `
  <a href="/shipping-policy/">Shipping Policy</a>
  <a href="/refund-policy/">Refund &amp; Returns</a>
  <a href="/privacy-policy/">Privacy Policy</a>
  <a href="/terms/">Terms &amp; Conditions</a>`

const orderPolicies = `<nav class="order-policies" aria-label="Order policies">${policyLinks}</nav>`

export function cartPage() {
  return `
    <section class="shell commerce-page" data-cart-page>
      <div class="commerce-heading compact-heading"><h1>Your cart</h1></div>
      ${orderPolicies}
      <div class="cart-experience" data-cart-experience data-phase="entering" aria-busy="true">
        <p class="experience-status" data-experience-status role="status">Bringing your cart around…</p>
        <ul class="cart-lineup" data-cart-lineup aria-label="Products in your cart"></ul>
        <div class="cart-dock">
          ${renderTrolley('overview', 'journey-trolley', 'data-journey-trolley aria-hidden="true"')}
          <span class="dock-mark" aria-hidden="true">PANPOPS / PACKING STATION</span>
        </div>
        <aside class="cart-commands" data-cart-commands hidden>

          <div class="basket-subtotal"><span>Subtotal</span><strong data-cart-subtotal></strong></div>
          <p class="subtotal-note">Delivery is calculated at checkout.</p>
          <a class="commerce-button" href="/checkout/">Go to checkout</a>
          <button class="commerce-button secondary" type="button" data-empty-cart>Empty cart</button>
        </aside>
        <div class="cart-cleared" data-cart-empty hidden>
          <h2>Your cart is empty.</h2>

          <a class="commerce-button" href="/#products">Continue shopping</a>
        </div>
      </div>
    </section>`
}

function billingField(label, name, attributes, className = '') {
  return '<label class="form-field ' + className + '"><span>' + label + '</span><input name="' + name + '" ' + attributes + '></label>'
}

export function checkoutPage() {
  return `
    <section class="shell commerce-page checkout-page" data-checkout-page>
      <div class="commerce-heading compact-heading">
        <div><h1>Checkout</h1></div>
        <a class="quiet-link" href="/cart/">Back to your cart</a>
      </div>
      <div class="checkout-layout" data-checkout-layout>
        <div class="checkout-bagging">
          <div class="bagging-topline"><span class="status-light"></span><span data-bagging-status role="status">Packing your selection</span></div>
          <div class="checkout-packing-scene" data-packing-scene>
            <div class="packing-lineup" data-packing-lineup aria-hidden="true"></div>
            ${renderTrolley('checkout', 'checkout-trolley', 'data-checkout-trolley aria-hidden="true"')}
            <div class="scanner-pad" data-scanner-pad aria-hidden="true"><img data-scanner-image alt="" hidden><span class="scanner-beam"></span></div>
            <div class="scanner-readout"><span data-scanned-name>Ready to scan</span><strong data-scanned-amount>₹0</strong></div>
          </div>
          <div class="bagging-receipt">
            <p class="commerce-kicker">SCANNED ITEMS</p>
            <ul data-checkout-items aria-label="Order items"></ul>
            <div class="basket-subtotal"><span>Subtotal</span><strong data-checkout-subtotal></strong></div>
            <div class="receipt-delivery"><span>Delivery</span><strong data-checkout-shipping></strong></div>
            <div class="receipt-discount" data-discount-row hidden><span data-discount-label>Coupon discount</span><strong data-checkout-discount></strong></div>
            <div class="basket-subtotal"><span>Total</span><strong data-checkout-total></strong></div>
            <div class="receipt-barcode" aria-hidden="true"></div>
            <small data-commerce-mode>Prices supplied by PanPops</small>
          </div>
        </div>
        <div class="terminal">
          <div class="terminal-bezel"><span>PanPops</span><span class="terminal-led"></span></div>
          <div class="terminal-screen">
            <div data-checkout-details>
              <div class="screen-step"><span>01 / DETAILS</span><span>02 / REVIEW</span></div>
              <h2>Billing & delivery</h2>
              <p class="form-intro">Enter your billing and delivery details.</p>
              <p class="guest-note">Track your order in <a href="/account/">My account</a>. <a href="/login/?next=checkout">Log in before checkout</a>.</p>
              ${orderPolicies}
              <form data-checkout-form method="post">
                <div class="billing-grid">
                  ${billingField('Full name', 'fullName', 'required maxlength="100" autocomplete="name"', 'full-width')}
                  ${billingField('Email address', 'email', 'type="email" required maxlength="150" autocomplete="email"')}
                  ${billingField('Mobile number', 'phone', 'type="tel" inputmode="numeric" pattern="[0-9]{10}" minlength="10" maxlength="10" required autocomplete="tel-national" title="Enter a 10-digit mobile number"')}
                  ${billingField('Street address', 'address', 'required maxlength="180" autocomplete="address-line1"', 'full-width')}
                  ${billingField('Apartment, building, etc. (optional)', 'address2', 'maxlength="100" autocomplete="address-line2"', 'full-width')}
                  ${billingField('City', 'city', 'required maxlength="80" autocomplete="address-level2"')}
                  ${billingField('State', 'state', 'required maxlength="80" autocomplete="address-level1"')}
                  ${billingField('PIN code', 'pincode', 'inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required autocomplete="postal-code" title="Enter a 6-digit PIN code"')}
                  <label class="form-field"><span>Country</span><select name="country" autocomplete="country-name"><option>India</option></select></label>
                </div>
                <div class="coupon-field"><label class="form-field"><span>Coupon code</span><input name="coupon" maxlength="40" autocomplete="off" autocapitalize="characters" placeholder="Enter coupon code" data-coupon-input></label><button class="quiet-control" type="button" data-apply-coupon>Apply</button><button class="quiet-control" type="button" data-remove-coupon hidden>Remove</button><p role="status" data-coupon-message></p></div>
                <fieldset class="payment-options"><legend>Payment method</legend><label><input type="radio" name="paymentMethod" value="razorpay" checked><span>Pay online<small>Secure checkout with Razorpay</small></span></label><label><input type="radio" name="paymentMethod" value="cod"><span>Cash on delivery<small>Place your order now. Pay when it arrives.</small></span></label></fieldset>
                ${ageControl()}
                <p class="form-message" data-checkout-message role="status"></p>
                <button class="commerce-button" type="submit">Review order</button>
              </form>
            </div>
            <div data-checkout-review hidden>
              <div class="screen-step"><span>01 / DETAILS</span><span class="current">02 / REVIEW</span></div>
              <h2>Review your order</h2>
              <p class="form-intro">Check your address and selection.</p>
              <section class="review-address" aria-label="Billing and delivery address"><h3>Billing & delivery</h3><p data-review-address></p></section>
              <ul class="review-items" data-review-items></ul>
              <div class="basket-subtotal"><span>Total</span><strong data-review-subtotal></strong></div>
              <p class="form-intro" data-payment-note>Payment opens securely through Razorpay, or choose cash on delivery.</p>
              <p class="form-message" data-review-message role="status"></p>
              ${orderPolicies}
              <button class="commerce-button" type="button" data-place-order>Pay with Razorpay</button>
              <button class="commerce-button secondary" type="button" data-edit-details>Edit details</button>
            </div>
            <div class="demo-complete" data-checkout-complete hidden role="status">
              <span class="completion-mark">${icon('check')}</span>
              <p class="commerce-kicker">PANPOPS ORDER</p>
              <h2>Order complete</h2>
              <p>Your order confirmation appears here after checkout succeeds.</p>
              <a class="commerce-button" href="/#products">Continue shopping</a>
            </div>
          </div>
          <div class="terminal-foot"><span>CHECKOUT TERMINAL</span><span>●</span></div>
          <div class="terminal-stand" aria-hidden="true"></div>
        </div>
      </div>
      <div class="checkout-empty" data-checkout-empty hidden>
        <h2>Your cart is empty.</h2><p>Add a flavour before checking out.</p>
        <a class="commerce-button" href="/#products">Continue shopping</a>
      </div>
    </section>`
}

export function accountPage(mode) {
  const register = mode === 'register'
  return `
    <section class="shell commerce-page account-page">
      <div class="account-card">

        <h1>${register ? 'Register' : 'Login'}</h1>
        <p class="form-intro">${register ? 'Create your account, then enter the email OTP to sign in.' : 'Sign in to view your orders and delivery updates. New accounts verify their email with an OTP.'}</p>
        <div data-email-confirmation hidden><p>Confirm this email address for your PanPops account.</p><button class="commerce-button" type="button">Confirm email</button></div>
        <form method="post" data-account-form="${mode}">
          ${register ? billingField('Full name', 'fullName', 'required maxlength="100" autocomplete="off"') : ''}
          ${billingField('Email address', 'email', 'type="email" required maxlength="150" autocomplete="off"')}
          <label class="form-field"><span>Password</span>
            <span class="password-field"><input name="password" type="password" required minlength="12" maxlength="128" autocomplete="${register ? 'new-password' : 'current-password'}" placeholder="At least 12 characters"><button type="button" class="password-toggle" data-toggle-password aria-label="Show password">${icon('eye')}</button></span>
          </label>
          ${ageControl()}
          <button class="commerce-button" type="submit">${register ? 'Create account' : 'Login'}</button>
        </form>
        <form data-otp-form hidden>
          <h2>Verify your email</h2><p data-otp-email></p>
          <label class="form-field"><span>Six-digit OTP</span><input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" minlength="6" maxlength="6" required aria-describedby="otp-help"></label>
          <p id="otp-help">Use the code in your latest email. It expires in 10 minutes.</p>
          <button class="commerce-button" type="submit">Verify & sign in</button>
          <div class="admin-toolbar"><button class="quiet-control" type="button" data-resend-otp>Resend OTP</button><button class="quiet-control" type="button" data-change-email>Back to login / registration</button></div>
        </form>
        <p class="form-message" data-account-message role="status"></p>
        <p class="account-switch">${register ? 'Already have an account?' : 'New to PanPops?'} <a href="${register ? '/login/' : '/register/'}" data-account-switch>${register ? 'Login' : 'Create an account'}</a></p>
      </div>
    </section>`
}

export function adminPage() {
  return `
    <section class="shell commerce-page admin-page" data-admin-page>
      <h1>Prices & orders</h1>
      <p class="form-intro" data-admin-mode>Use the administrator token configured on your Rust server.</p>
      <form class="admin-connect" data-admin-connect method="post">
        <label class="form-field"><span>Administrator token</span><input name="token" type="password" required minlength="32" autocomplete="off"></label>
        <button class="commerce-button" type="submit">Unlock</button>
      </form>
      <p class="form-message" data-admin-message role="status"></p>
      <div data-admin-content hidden>
        <div class="admin-toolbar"><button class="quiet-control" type="button" data-admin-reload>Reload</button><button class="quiet-control" type="button" data-admin-lock>Lock</button></div>
        <div class="admin-table-wrap">
          <table class="admin-table"><caption>Products</caption><thead><tr><th>Flavour</th><th>Price (₹)</th><th>Available</th><th></th></tr></thead><tbody data-admin-products></tbody></table>
        </div>
        <form class="admin-settings" data-admin-settings method="post">
          <h2>Delivery</h2>
          <label class="form-field"><span>Delivery charge (₹)</span><input name="shipping" type="number" step=".01" min="0" max="10000" required></label>
          <label class="form-field"><span>Free delivery from (₹, 0 disables)</span><input name="threshold" type="number" step=".01" min="0" max="1000000" required></label>
          <button class="commerce-button" type="submit">Save delivery</button>
        </form>
        <section class="coupon-admin"><h2>Coupon codes</h2><p>Create an offer, or choose Edit beside an existing code. Disable a code to stop new uses.</p>
        <form class="admin-settings" data-admin-coupon>
          <label><input name="automatic" type="checkbox"> Universal offer — apply automatically, no code needed</label><p>One universal offer can be active. An entered coupon replaces this offer; discounts do not stack.</p>
          <label class="form-field"><span>Code</span><input name="code" required maxlength="40" pattern="[A-Za-z0-9_-]+" autocomplete="off" placeholder="WELCOME50"></label>
          <label class="form-field"><span>Offer</span><select name="kind"><option value="fixed">Amount off (₹)</option><option value="percent">Percentage off (%)</option><option value="free_item">One free eligible item</option><option value="free_shipping">Free delivery</option><option value="free_order">Free order, including delivery</option></select></label>
          <label class="form-field"><span>Apply discount to</span><select name="scope"><option value="cart">Whole cart</option><option value="item">Each eligible item</option></select></label>
          <label class="form-field" data-coupon-product hidden><span>Eligible product</span><select name="product_id"><option value="">All products</option>${products.map(p => '<option value="' + p.id + '">' + p.name + '</option>').join('')}</select></label>
          <label class="form-field" data-coupon-value><span>Discount value</span><input name="value" type="number" step=".01" min=".01" max="1000000" required value="50"></label>
          <label class="form-field"><span>Minimum product subtotal (₹)</span><input name="minimum" type="number" min="0" max="1000000" step=".01" value="0" required></label>
          <label class="form-field" data-coupon-cap><span>Maximum discount (₹, blank = no cap)</span><input name="cap" type="number" min=".01" max="20000000" step=".01"></label>
          <label><input name="active" type="checkbox" checked> Active</label>
          <button class="commerce-button" type="submit">Save coupon</button><button class="quiet-control" type="reset">New code</button>
          <p data-coupon-save-message role="status"></p>
        </form><div class="admin-table-wrap"><table class="admin-table"><caption>Saved coupons</caption><thead><tr><th>Code</th><th>Offer</th><th>Minimum</th><th>Status</th><th></th></tr></thead><tbody data-admin-coupons></tbody></table></div></section>
        <section class="orders-dashboard"><h2>Orders & dispatch</h2><p>Open an order to prepare it, record pickup, or update delivery. COD orders can be prepared before payment is collected.</p><label class="form-field">Filter orders<select data-order-filter><option value="all">All orders</option><option value="cod">Cash on delivery</option><option value="razorpay">Razorpay / online</option><option value="cod_pending">COD / payment due</option><option value="paid">Paid</option><option value="processing">Preparing</option><option value="ready_for_pickup">Ready for pickup</option><option value="picked_up">Picked up</option><option value="out_for_delivery">Out for delivery</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></label><div data-admin-orders></div></section>
      </div>
    </section>`
}

export function myAccountPage() {
  return `<section class="shell commerce-page my-account" data-my-account><p class="commerce-kicker">PANPOPS / MY ACCOUNT</p><h1 data-account-name>My account</h1><p data-account-email></p><p data-account-status role="status">Connecting to your account…</p><a href="/login/" class="commerce-button" data-account-login hidden>Login</a><div class="admin-toolbar" data-account-controls hidden><button class="quiet-control" data-refresh-orders>Refresh orders</button><button class="quiet-control" data-signout>Sign out</button></div><div data-customer-orders></div><a class="quiet-link" href="/shop/">Continue shopping</a></section>`
}
