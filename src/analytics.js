import { productById, comboById, trackingIds } from './catalog.js'

export function ecommerceItems(lines) {
  return lines.flatMap(line => {
    const combo = line.type === 'combo'
    const ids = combo ? [line.comboId] : line.ids
    return ids.map(id => {
      const product = combo ? comboById[id] : productById[id]
      return {
        item_id: trackingIds[id],
        item_name: product.name,
        item_brand: 'PanPops',
        item_category: combo ? 'Combo' : line.type === 'box' ? 'Build a Box' : 'Single',
        price: product.price,
        quantity: line.quantity,
      }
    })
  })
}

export function ecommerce(event, lines, extra = {}, userData) {
  const items = ecommerceItems(lines)
  const value = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0) / 100
  const layer = window.dataLayer = window.dataLayer || []
  layer.push({ ecommerce: null })
  const payload = { event, ecommerce: { currency: 'INR', value, items, ...extra } }
  if (userData) payload.user_data = userData
  layer.push(payload)
}

export function purchase(order, lines, quote, customer) {
  if (!order?.id) return
  const key = 'panpops-ga4-purchase:' + order.id
  const send = () => {
    try {
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, '1')
    } catch {
      try {
        if (sessionStorage.getItem(key)) return
        sessionStorage.setItem(key, '1')
      } catch {
        // The checkout completion guard still prevents repeated callbacks on this page.
      }
    }
    ecommerce('purchase', lines, {
      transaction_id: order.id,
      value: order.amount_paise / 100,
      shipping: quote.shipping_paise / 100,
      payment_type: order.payment_method,
    }, {
      email: customer.email.trim().toLowerCase(),
      phone_number: '+91' + customer.phone.trim(),
    })
  }
  if (window.navigator?.locks) return window.navigator.locks.request(key, send)
  send()
}
