// Run after npm run build. Checks both the current launch gate and all fixed-product metadata.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { publicPaths, h1s, metadata, seoHead } from '../src/seo.js'
import { products, combos } from '../src/catalog.js'
const root=process.argv[2] || 'dist'
const launched=process.argv.includes('--launched')
for(const route of [...publicPaths,'/cart/','/checkout/','/login/','/register/','/account/','/admin/']) {
 const html=fs.readFileSync(path.join(root,route==='/'?'index.html':route+'index.html'),'utf8')
 assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1,route+' has exactly one H1')
 assert.equal((html.match(/rel="canonical"/g)||[]).length,1,route)
 assert.ok(html.includes('href="https://panvibesonline.com'+route+'"'),route)
 assert.equal((html.match(/name="description"/g)||[]).length,1,route)
 assert.ok(html.includes('content="'+(launched && publicPaths.includes(route)?'index, follow':'noindex, follow')+'"'),route)
 if(route.includes('/shop/') && route!='/shop/') {
  const schemas=[...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map(m=>JSON.parse(m[1]))
  const product=schemas.find(s=>s['@type']==='Product')
  assert.ok(product?.offers?.price);assert.equal(product.offers.priceCurrency,'INR')
  assert.ok(schemas.some(s=>s['@type']==='BreadcrumbList'&&s.itemListElement.length===3))
 }
}
for(const product of [...products,...combos]) {
 assert.ok(h1s[product.id]);assert.ok(metadata(product.ids?'combo':'product',product).description)
}
assert.ok(fs.readFileSync(path.join(root,'robots.txt'),'utf8').includes('Sitemap: https://panvibesonline.com/sitemap.xml'))
const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8')
assert.equal((sitemap.match(/<loc>/g)||[]).length,launched?18:0)
for(const route of publicPaths) assert.ok(seoHead('home',route,undefined,{indexable:true}).includes('content="index, follow"'))
const missing=fs.readFileSync(path.join(root,'404.html'),'utf8')
assert.ok(missing.includes('Page not found'))
assert.ok(!missing.includes('rel="canonical"'))
for (const file of fs.readdirSync(root, { recursive:true }).filter(name=>name.endsWith('.html'))) {
 const html=fs.readFileSync(path.join(root,file),'utf8')
 assert.equal((html.match(/googletagmanager\.com\/gtm\.js\?id=GTM-WVL9G8CJ/g)||[]).length,1,file)
 for(const name of ['google-site-verification','facebook-domain-verification']) {
   assert.equal(html.includes('name="'+name+'"'),file==='index.html',file)
 }
}
const home=fs.readFileSync(path.join(root,'index.html'),'utf8')
assert.ok(home.includes('srcset=') && home.includes('fetchpriority="high"') && home.includes('image/avif'))
console.log('SEO checks passed for public pages, private pages, schema and launch gate')
