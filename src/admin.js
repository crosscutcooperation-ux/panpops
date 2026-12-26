import { backendEnabled, request, jsonRequest } from './api.js'
import { money } from './catalog.js'
import { renderOrder } from './order-ui.js'

export function initAdminPage(root) {
  const connect = root.querySelector('[data-admin-connect]')
  const content = root.querySelector('[data-admin-content]')
  const message = root.querySelector('[data-admin-message]')
  const productRows = root.querySelector('[data-admin-products]')
  const orderRows = root.querySelector('[data-admin-orders]')
  const settingsForm = root.querySelector('[data-admin-settings]')
  const couponForm = root.querySelector('[data-admin-coupon]')
  const couponRows = root.querySelector('[data-admin-coupons]')
  let token = ''
  let settings
  let catalogue = []
  let orderList = []
  const filter = root.querySelector('[data-order-filter]')
  function renderOrders() {
    const visible = orderList.filter(order => filter.value === 'all' || order.payment_method === filter.value || order.status === filter.value || order.fulfilment_status === filter.value)
    orderRows.replaceChildren(...visible.map(order => renderOrder(order, true, async (order, body) => {
      await jsonRequest('admin/orders/' + encodeURIComponent(order.id), body, { method: 'PUT', headers: headers() })
      await load()
      message.textContent = 'Order updated. The customer can see this in My account.'
    })))
    if (!visible.length) orderRows.textContent = 'No orders in this view.'
  }
  filter.addEventListener('change', renderOrders)

  if (!backendEnabled) {
    root.querySelector('[data-admin-mode]').textContent = 'Open this page on the Rust server, or configure VITE_API_BASE_URL and rebuild the frontend.'
    connect.inert = true
  }
  const headers = () => ({ Authorization: 'Bearer ' + token })
  const tell = error => { message.textContent = error.message || String(error) }

  function renderProducts(products) {
    catalogue = products
    productRows.replaceChildren()
    for (const product of products) {
      const row = document.createElement('tr')
      row.dataset.productId = product.id
      row.innerHTML = '<th scope="row"></th><td><input type="number" min="1" max="1000000" step=".01" required></td><td><input type="checkbox"></td><td><button class="quiet-control" type="button" data-save-product>Save</button></td>'
      row.querySelector('th').textContent = product.name
      const price = row.querySelector('[type="number"]')
      price.value = (product.price_paise / 100).toFixed(2)
      price.setAttribute('aria-label', product.name + ' price in rupees')
      const active = row.querySelector('[type="checkbox"]')
      active.checked = product.active
      active.setAttribute('aria-label', product.name + ' available')
      row.querySelector('button').setAttribute('aria-label', 'Save ' + product.name)
      productRows.append(row)
    }
  }

  function syncCouponFields() {
    const automatic = couponForm.elements.automatic.checked
    couponForm.elements.code.disabled = automatic
    couponForm.elements.code.closest('label').hidden = automatic
    const kind = couponForm.elements.kind.value
    const itemScope = couponForm.elements.scope.value === 'item'
    couponForm.querySelector('[data-coupon-product]').hidden = !itemScope
    couponForm.elements.product_id.disabled = !itemScope
    const hasValue = kind === 'percent' || kind === 'fixed'
    couponForm.querySelector('[data-coupon-value]').hidden = !hasValue
    couponForm.elements.value.disabled = !hasValue
    couponForm.elements.value.max = kind === 'percent' ? '100' : '1000000'
    couponForm.querySelector('[data-coupon-cap]').hidden = !hasValue
    couponForm.elements.cap.disabled = !hasValue
  }
  function renderCoupons(offers) {
    couponRows.replaceChildren(...offers.map(coupon => {
      const row = document.createElement('tr')
      for (const text of [coupon.code === 'UNIVERSAL_OFFER' ? 'Universal offer (automatic)' : coupon.code, (coupon.kind === 'fixed' ? money(coupon.value / 100) + ' off' : coupon.kind === 'percent' ? coupon.value / 100 + '% off' : coupon.kind === 'free_item' ? 'One free item' : coupon.kind === 'free_shipping' ? 'Free delivery' : 'Free order + delivery') + (coupon.scope === 'item' ? ' · Per item' : ' · Whole cart'), money(coupon.min_subtotal_paise / 100), coupon.active ? 'Active' : 'Disabled']) {
        const cell = document.createElement('td'); cell.textContent = text; row.append(cell)
      }
      const cell = document.createElement('td')
      const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'quiet-control'; edit.textContent = 'Edit'; edit.setAttribute('aria-label', 'Edit coupon ' + coupon.code)
      edit.addEventListener('click', () => {
        const fields = couponForm.elements
        fields.automatic.checked = coupon.code === 'UNIVERSAL_OFFER'; fields.code.value = fields.automatic.checked ? '' : coupon.code; fields.kind.value = coupon.kind
        fields.scope.value = coupon.scope || 'cart'; fields.product_id.value = coupon.product_id || ''
        fields.value.value = coupon.value / 100; fields.minimum.value = coupon.min_subtotal_paise / 100
        fields.cap.value = coupon.max_discount_paise === 2000000000 ? '' : coupon.max_discount_paise / 100
        fields.active.checked = coupon.active; syncCouponFields(); (fields.automatic.checked ? fields.kind : fields.code).focus()
      })
      cell.append(edit); row.append(cell); return row
    }))
  }
  couponForm.elements.kind.addEventListener('change', () => {
    if (['free_shipping', 'free_order'].includes(couponForm.elements.kind.value)) couponForm.elements.scope.value = 'cart'
    if (couponForm.elements.kind.value === 'free_item') couponForm.elements.scope.value = 'item'
    syncCouponFields()
  })
  couponForm.elements.scope.addEventListener('change', () => {
    if (couponForm.elements.scope.value === 'item' && ['free_shipping', 'free_order'].includes(couponForm.elements.kind.value)) couponForm.elements.kind.value = 'fixed'
    if (couponForm.elements.scope.value === 'cart' && couponForm.elements.kind.value === 'free_item') couponForm.elements.kind.value = 'fixed'
    syncCouponFields()
  })
  couponForm.elements.automatic.addEventListener('change', syncCouponFields)
  couponForm.addEventListener('reset', () => { queueMicrotask(syncCouponFields) })
  couponForm.addEventListener('submit', async event => {
    event.preventDefault()
    const fields = couponForm.elements
    const button = couponForm.querySelector('[type=submit]')
    const result = couponForm.querySelector('[data-coupon-save-message]')
    button.disabled = true
    try {
      const data = await jsonRequest('admin/coupons', {
        code: fields.automatic.checked ? 'UNIVERSAL_OFFER' : fields.code.value.trim(), kind: fields.kind.value,
        scope: fields.scope.value, product_id: fields.scope.value === 'item' ? fields.product_id.value : '',
        value: fields.value.disabled ? 0 : Math.round(Number(fields.value.value) * 100),
        min_subtotal_paise: Math.round(Number(fields.minimum.value) * 100),
        max_discount_paise: fields.cap.disabled || !fields.cap.value ? 2000000000 : Math.round(Number(fields.cap.value) * 100),
        active: fields.active.checked,
      }, { method: 'PUT', headers: headers() })
      renderCoupons(data.coupons)
      result.textContent = (fields.automatic.checked ? 'Universal offer' : fields.code.value.trim().toUpperCase()) + ' saved.'
    } catch (error) { result.textContent = error.message }
    finally { button.disabled = false }
  })
  syncCouponFields()

  async function load() {
    const [products, delivery, orders, offers] = await Promise.all([
      request('admin/products', { headers: headers() }),
      request('admin/settings', { headers: headers() }),
      request('admin/orders', { headers: headers() }),
      request('admin/coupons', { headers: headers() }),
    ])
    renderCoupons(offers.coupons)
    renderProducts(products.products)
    settings = delivery
    settingsForm.elements.shipping.value = (settings.shipping_paise / 100).toFixed(2)
    settingsForm.elements.threshold.value = (settings.free_shipping_min_paise / 100).toFixed(2)
    orderList = orders.orders
    renderOrders()
    connect.hidden = true
    content.hidden = false
  }

  connect.addEventListener('submit', async event => {
    event.preventDefault()
    token = connect.elements.token.value.trim()
    const button = connect.querySelector('button')
    button.disabled = true
    try {
      await load()
      connect.elements.token.value = ''
      message.textContent = ''
    } catch (error) { token = ''; tell(error) }
    finally { button.disabled = false }
  })

  productRows.addEventListener('click', async event => {
    const button = event.target.closest('[data-save-product]')
    if (!button) return
    const row = button.closest('tr')
    const price = row.querySelector('[type="number"]')
    if (!price.reportValidity()) return
    const product = catalogue.find(product => product.id === row.dataset.productId)
    button.disabled = true
    try {
      const data = await jsonRequest('admin/products/' + encodeURIComponent(product.id), {
        price_paise: Math.round(Number(price.value) * 100),
        active: row.querySelector('[type="checkbox"]').checked,
        version: product.version,
      }, { method: 'PUT', headers: headers() })
      renderProducts(data.products)
      message.textContent = product.name + ' saved.'
    } catch (error) { tell(error) }
    finally { button.disabled = false }
  })

  settingsForm.addEventListener('submit', async event => {
    event.preventDefault()
    const button = settingsForm.querySelector('button')
    button.disabled = true
    try {
      settings = await jsonRequest('admin/settings', {
        shipping_paise: Math.round(Number(settingsForm.elements.shipping.value) * 100),
        free_shipping_min_paise: Math.round(Number(settingsForm.elements.threshold.value) * 100),
        version: settings.version,
      }, { method: 'PUT', headers: headers() })
      message.textContent = 'Delivery settings saved.'
    } catch (error) { tell(error) }
    finally { button.disabled = false }
  })
  root.querySelector('[data-admin-reload]').addEventListener('click', () => load().then(() => { message.textContent = 'Up to date.' }).catch(tell))
  root.querySelector('[data-admin-lock]').addEventListener('click', () => {
    token = ''
    content.hidden = true
    connect.hidden = false
    productRows.replaceChildren()
    orderRows.replaceChildren()
    orderList = []
    couponRows.replaceChildren()
    couponForm.reset()
    message.textContent = ''
    connect.elements.token.focus()
  })
}
