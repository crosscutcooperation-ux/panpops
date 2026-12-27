// Run against the isolated local Rust server, with no payment or SMTP credentials.
const assert = require('node:assert/strict')
const {chromium} = require('playwright')
const base='http://127.0.0.1:4195'
async function quote(items,code='') {
 const r=await fetch(base+'/api/quote',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({items,coupon_code:code})})
 assert.equal(r.status,200)
 return r.json()
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const errors=[]
 let cases=0
 try {
 for (const width of [360,1366]) {
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'})
 await page.route('https://**',r=>r.abort())
 page.on('pageerror',e=>errors.push(e.message))
 for (let n=1;n<=6;n++) for (const kind of ['pack', ...(n>=2?['box']:[])]) {
 const ids=kind==='box'?Array.from({length:n},(_,i)=>['chataka','cream','peri','salt'][i%4]):['chataka']
 const quantity=kind==='box'?1:n
 const key=kind+':'+(kind==='box'?(n>4?'6:':'4:'):'')+ids.join('+')
 const cart=[{key,type:kind,ids,quantity,...(kind==='box'?{capacity:n>4?6:4}:{})}]
 await page.goto(base+'/checkout/',{waitUntil:'domcontentloaded'})
 await page.evaluate(cart=>localStorage.setItem('panpops-preview-cart-v1',JSON.stringify(cart)),cart)
 await page.reload({waitUntil:'domcontentloaded'})
 await page.locator('[data-bagging-status]').filter({hasText:/^All items scanned\.$/}).waitFor()
 const shipping=n<=2?30:0
 assert.equal(await page.locator('[data-checkout-shipping]').textContent(),'₹'+shipping)
 assert.equal(await page.locator('[data-checkout-total]').textContent(),'₹'+(n*180+shipping).toLocaleString('en-IN'))
 assert.equal(await page.locator('input[value="cod"]').count(),0)
 for (const [name,value] of Object.entries({fullName:'Audit Shopper',email:'audit@example.com',phone:'9999999999',address:'1 Local Test Road',city:'Mumbai',state:'Maharashtra',pincode: n%2?'400001':'560001'})) await page.locator('[name="'+name+'"]').fill(value)
 await page.locator('[name=over14]').check()
 await page.locator('button[type=submit]').click()
 await page.locator('[data-checkout-review]').waitFor()
 assert.equal(await page.locator('[data-review-subtotal]').textContent(),'₹'+(n*180+shipping).toLocaleString('en-IN'))
 assert.ok(await page.locator('[data-place-order]').isDisabled(),'No gateway credentials means no payment')
 cases++; console.log(width, kind, n, 'passed')
 }
 for(const [id,n] of [['fiery-pure',2],['classic',3],['ultimate',4]]) {
 const q=await quote([{id,quantity:1}])
 assert.equal(q.shipping_paise,n===2?3000:0)
 }
 await page.goto(base+'/',{waitUntil:'domcontentloaded'})
 await page.waitForTimeout(5000)
 assert.equal(await page.locator('[data-snow-dialog]').isVisible(),false)
 await page.locator('[data-show-snow-game]').click()
 await page.locator('[data-close-snow]').click()
 assert.equal(await page.locator('[data-snow-dialog]').isVisible(),false)
 await page.close()
 }
 for(let n=1;n<=6;n++){
 const q=await quote([{id:'cream',quantity:n}],'CRUNCH15')
 assert.equal(q.discount_paise,2700*n)
 assert.equal(q.total_paise,15300*n+(n<=2?3000:0))
 }
 const coupon=await fetch(base+'/api/quote',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({items:[{id:'cream',quantity:1}],coupon_code:'NOTVALID'})})
 assert.equal(coupon.status,400)
 for(const [method,pin,expected] of [['cod','400001',400],['razorpay','000000',400],['razorpay','400001',409],['razorpay','560001',503]]) {
 const r=await fetch(base+'/api/orders',{method:'POST',headers:{'content-type':'application/json','x-idempotency-key':crypto.randomUUID()},body:JSON.stringify({items:[{id:'chataka',quantity:2}],over14:true,payment_method:method,expected_total_paise:pin==='400001'?36000:39000,customer:{full_name:'Audit Shopper',email:'audit@example.com',phone:'9999999999',address:'1 Test Road',address2:'',city:'Mumbai',state:'Maharashtra',pincode:pin,country:'India'}})})
 assert.equal(r.status,expected,await r.text())
 }
 assert.deepEqual(errors,[])
 console.log(cases+' desktop/mobile receipt and review cases passed; 6 discounted totals; combos; invalid coupon; COD/PIN/stale total/gateway checks; opt-in game passed.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
