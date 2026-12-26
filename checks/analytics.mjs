// Exercise the storefront's GTM contract without sending customer or payment data.
import assert from 'node:assert/strict'
import { ecommerce, purchase } from '../src/analytics.js'
import { products, combos, trackingIds } from '../src/catalog.js'

const dataLayer = []
const storage = new Map()
globalThis.window = { dataLayer }
globalThis.localStorage = {
  getItem: key => storage.get(key),
  setItem: (key, value) => storage.set(key, value),
}
const singles = products.map(product => ({ type: 'pack', ids: [product.id], quantity: 1 }))
const bundles = combos.map(combo => ({ type: 'combo', comboId: combo.id, quantity: 1 }))
assert.equal(new Set(Object.values(trackingIds)).size, 9)
products[0].price = 187.5
ecommerce('view_item_list', [...singles, ...bundles], { item_list_name: 'Shop' })
assert.deepEqual(dataLayer.at(-1).ecommerce.items.map(item => item.item_id), Object.values(trackingIds))
assert.equal(dataLayer.at(-1).ecommerce.items[0].price, 187.5)

const lines = [{ type: 'box', ids: ['cream', 'cream', 'salt'], quantity: 2 }, bundles[4]]
for (const event of ['view_item', 'add_to_cart', 'remove_from_cart', 'view_cart', 'begin_checkout', 'add_shipping_info', 'add_payment_info']) {
  ecommerce(event, lines)
  assert.deepEqual(dataLayer.at(-2), { ecommerce: null })
  const payload = dataLayer.at(-1)
  assert.equal(payload.event, event)
  assert.equal(payload.ecommerce.currency, 'INR')
  assert.equal(payload.ecommerce.items.length, 4)
  assert.equal(payload.ecommerce.items[1].item_category, 'Build a Box')
  assert.equal(payload.ecommerce.items[3].item_category, 'Combo')
  assert.equal(payload.ecommerce.value, products[1].price * 6 + combos[4].price)
  assert.ok(!payload.user_data)
}

for (const method of ['razorpay', 'cod']) {
  const order = { id: 'store-' + method, payment_method: method, amount_paise: 18000 }
  const quote = { shipping_paise: 3000 }
  const customer = { email: 'Shopper@example.com', phone: '9999999999' }
  await purchase(order, lines, quote, customer)
  await purchase(order, lines, quote, customer)
  assert.deepEqual(dataLayer.at(-2), { ecommerce: null })
  const payload = dataLayer.at(-1)
  assert.equal(payload.ecommerce.transaction_id, order.id)
  assert.equal(payload.ecommerce.value, 180)
  assert.equal(payload.ecommerce.shipping, 30)
  assert.equal(payload.ecommerce.payment_type, method)
  assert.deepEqual(payload.user_data, { email: 'shopper@example.com', phone_number: '+919999999999' })
}
assert.equal(dataLayer.filter(entry => entry.event === 'purchase').length, 2)
console.log('GTM event data and order deduplication passed')
