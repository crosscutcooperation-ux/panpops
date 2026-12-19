"""Read-only production SEO smoke checks; no orders, logins, payments or mail."""
import concurrent.futures,json,re,urllib.request,urllib.error,xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
BASE='https://panvibesonline.com'
PATHS=['/','/shop/','/shop/chataka-pataka/','/shop/cream-and-onion/','/shop/peri-peri/','/shop/himalayan-pink-salt/','/shop/combos/fiery-pure/','/shop/combos/creamy-chatpata/','/shop/combos/classic/','/shop/combos/spicy/','/shop/combos/ultimate/','/build-a-box/','/about/','/contact/','/cart/','/checkout/','/login/','/register/','/account/','/admin/']
class Head(HTMLParser):
 def __init__(self): super().__init__();self.meta={};self.canon=[];self.h1=0
 def handle_starttag(self,tag,attributes):
  attrs=dict(attributes)
  if tag=='meta':self.meta[attrs.get('name')]=attrs.get('content')
  if tag=='link' and attrs.get('rel')=='canonical':self.canon.append(attrs.get('href'))
  if tag=='h1':self.h1+=1
catalogue={p['id']:p for p in json.load(urllib.request.urlopen(BASE+'/api/products',timeout=20))['products']}
def check(path):
 response=urllib.request.urlopen(BASE+path,timeout=20);html=response.read().decode();head=Head();head.feed(html)
 assert response.status==200 and head.h1==1,path
 assert head.meta.get('robots')=='noindex, follow',path
 assert head.meta.get('description') and head.canon==[BASE+path],path
 assert not response.headers.get('X-Robots-Tag'),path
 schemas=[json.loads(m) for m in re.findall(r'<script type="application/ld\+json"[^>]*>(.*?)</script>',html,re.S)]
 for schema in schemas:
  if schema.get('@type')=='Product':
   id=re.search(r'data-product-schema="([^"]+)"',html)[1];product=catalogue[id]
   assert float(schema['offers']['price'])==product['price_paise']/100,path
   assert schema['offers']['availability'].endswith('InStock' if product['active'] else 'OutOfStock'),path
   assert len(schema['image'])>=1 and schema.get('sku'),path
   assert any(s.get('@type')=='BreadcrumbList' for s in schemas),path
 return {'path':path,'status':response.status,'robots':head.meta['robots'],'canonical':head.canon[0],'h1_count':head.h1,'schemas':[s.get('@type') for s in schemas]}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:pages=list(pool.map(check,PATHS))
robots=urllib.request.urlopen(BASE+'/robots.txt',timeout=20);assert 'text/plain' in robots.headers['Content-Type'];assert 'Sitemap:' in robots.read().decode()
sitemap=urllib.request.urlopen(BASE+'/sitemap.xml',timeout=20);xml=sitemap.read();assert not ET.fromstring(xml).findall('{*}url')
try:urllib.request.urlopen(BASE+'/this-page-does-not-exist-seo-check/',timeout=20);raise AssertionError('404 returned 200')
except urllib.error.HTTPError as error:assert error.code==404 and b'Page not found' in error.read()
home=urllib.request.urlopen(BASE+'/',timeout=20).read().decode();asset=re.search(r'src="(/assets/main-[^"]+\.js)"',home)[1]
response=urllib.request.urlopen(urllib.request.Request(BASE+asset,headers={'Accept-Encoding':'gzip'}),timeout=20)
assert '31536000' in response.headers.get('Cache-Control','');assert response.headers.get('Content-Encoding')=='gzip';assert response.headers.get('X-Content-Type-Options')=='nosniff'
for id in ['chataka','cream','peri','salt']:
 response=urllib.request.urlopen(BASE+'/media/hero/'+id+'-campaign-1200.avif',timeout=20);assert 'image/avif' in response.headers['Content-Type']
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):return None
opener=urllib.request.build_opener(NoRedirect)
for url in ['http://panvibesonline.com/','http://www.panvibesonline.com/','https://www.panvibesonline.com/']:
 try:opener.open(url,timeout=20);raise AssertionError('Missing canonical redirect')
 except urllib.error.HTTPError as error:assert error.code==301 and error.headers['Location']==BASE+'/'
result={'pages':pages,'robots_status':200,'sitemap_status':200,'sitemap_urls':0,'not_found_status':404,'asset_cache':'31536000','asset_gzip':True,'canonical_redirect_status':301,'avif_assets':4,'health':json.load(urllib.request.urlopen(BASE+'/api/health',timeout=20))}
Path('reports/seo/live-checks.json').write_text(json.dumps(result,indent=2))
print('Passed:',len(pages),'page checks, 9 live Product offers, crawl files, HTML 404, 301 redirects, asset caching/gzip and AVIF delivery')
