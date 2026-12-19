import { productById, comboById } from './catalog.js'

const measurementId = import.meta.env?.VITE_GA4_MEASUREMENT_ID || ''
const enabled = /^G-[A-Z0-9]+$/.test(measurementId)
export function initAnalytics() {
  if (!enabled) return
  window.dataLayer = window.dataLayer || []
  window.gtag = function () { window.dataLayer.push(arguments) }
  window.gtag('js', new Date())
  // Strip query strings and fragments, including verification links, from page URLs.
  let referrer = ''
  try { const url = new URL(document.referrer); referrer = url.origin + url.pathname } catch {}
  window.gtag('config', measurementId, {page_location:location.origin + location.pathname,page_referrer:referrer,allow_google_signals:false})
  const script = document.createElement('script')
  script.async = true; script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId
  document.head.append(script)
}
export function ecommerceItems(lines) {
  return lines.flatMap(line => line.type === 'combo'
    ? [{item_id:line.comboId,item_name:comboById[line.comboId].name,item_brand:'PanPops',price:comboById[line.comboId].price,quantity:line.quantity}]
    : [...new Set(line.ids)].map(id=>({item_id:id,item_name:productById[id].name,item_brand:'PanPops',price:productById[id].price,quantity:line.quantity*line.ids.filter(value=>value===id).length})))
}
export function discountedItems(lines, quote) {
  const items = quote.items?.map(item=>({item_id:item.id,item_name:item.name,item_brand:'PanPops',price:item.unit_price_paise/100,quantity:item.quantity})) || ecommerceItems(lines)
  const ratio = quote.subtotal_paise > 0 ? (quote.discount_paise || 0) / quote.subtotal_paise : 0
  return items.map(item=>({...item,discount:item.price*ratio,price:item.price*(1-ratio)}))
}
export function ecommerce(event, lines, extra = {}) {
  if (!enabled || !window.gtag) return false
  const items = ecommerceItems(lines)
  window.gtag('event', event, {currency:'INR',value:items.reduce((sum,item)=>sum+item.price*item.quantity,0),items,...extra})
  return true
}
export function purchase(orderId, lines, quote, method) {
  if (!enabled) return
  const key = 'panpops-ga4-purchase:' + orderId
  try { if(localStorage.getItem(key)) return } catch { return } // Fail closed when duplicate protection is unavailable.
  if (ecommerce('purchase', lines, {transaction_id:orderId,items:discountedItems(lines,quote),value:(quote.subtotal_paise-quote.discount_paise)/100,shipping:quote.shipping_paise/100,coupon:quote.automatic_offer ? 'UNIVERSAL_OFFER' : quote.coupon_code || '',payment_type:quote.total_paise === 0 ? 'free' : method})) {
    try { localStorage.setItem(key,'1') } catch {}
  }
}
