// No network requests: exercise GA4 payloads with a fake measurement ID and a stubbed tag.
import fs from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const temporary=path.join(tmpdir(),'panpops-analytics-'+Date.now()+'.mjs')
const source=(await fs.readFile(new URL('../src/analytics.js',import.meta.url),'utf8')).replace("'./catalog.js'",JSON.stringify(new URL('../src/catalog.js',import.meta.url).href)).replace("import.meta.env?.VITE_GA4_MEASUREMENT_ID || ''", "'G-TEST123'")
await fs.writeFile(temporary,source)
try {
 const events=[];const stored=new Map()
 globalThis.window={dataLayer:[]}
 globalThis.document={referrer:'https://example.com/path?email=private@example.com',createElement:()=>({}),head:{append(){}}}
 globalThis.location={origin:'https://panvibesonline.com',pathname:'/checkout/'}
 globalThis.localStorage={getItem:key=>stored.get(key),setItem:(key,value)=>stored.set(key,value)}
 const analytics=await import(pathToFileURL(temporary));analytics.initAnalytics()
 window.gtag=(...args)=>events.push(args)
 const lines=[{type:'pack',ids:['peri'],quantity:2},{type:'combo',comboId:'ultimate',ids:[],quantity:1},{type:'box',ids:['cream','cream'],quantity:1}]
 const items=analytics.ecommerceItems(lines)
 assert.equal(items[0].quantity,2);assert.equal(items[1].item_id,'ultimate');assert.equal(items[2].quantity,2)
 for(const name of ['view_item','add_to_cart','begin_checkout']) analytics.ecommerce(name,lines)
 const quote={subtotal_paise:144000,discount_paise:5000,shipping_paise:0,total_paise:139000,coupon_code:'SAVE50'}
 analytics.purchase('test-order',lines,quote,'cod');analytics.purchase('test-order',lines,quote,'cod')
 assert.equal(events.filter(e=>e[1]==='purchase').length,1)
 assert.ok(Math.abs(events[3][2].items.reduce((sum,item)=>sum+item.price*item.quantity,0)-1390)<.01);assert.equal(events[3][2].value,1390);assert.equal(events[3][2].currency,'INR');assert.equal(events[3][2].transaction_id,'test-order')
 assert.ok(!JSON.stringify(events).includes('private@example.com'))
 console.log('GA4 event payloads and purchase deduplication passed (no data sent)')
} finally {await fs.unlink(temporary)}
