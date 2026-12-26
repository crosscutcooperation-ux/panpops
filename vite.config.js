import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { renderPage } from './src/templates.js'
import { products, combos } from './src/catalog.js'
import { seoHead, metadata, publicPaths, ORIGIN } from './src/seo.js'

const tagManager = `<!-- Google Tag Manager -->
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-WVL9G8CJ"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>
<!-- End Google Tag Manager -->`

const routes = {
  '/shipping-policy/index.html': ['shipping', 'Shipping Policy'],
  '/refund-policy/index.html': ['refund', 'Refund Policy'],
  '/privacy-policy/index.html': ['privacy', 'Privacy Policy'],
  '/terms/index.html': ['terms', 'Terms and Conditions'],
  '/index.html': ['home', 'Pick your crunch'],
  '/cart/index.html': ['cart', 'Your cart'],
  '/checkout/index.html': ['checkout', 'Checkout'],
  '/login/index.html': ['login', 'Login'],
  '/admin/index.html': ['admin', 'Prices & orders'],
  '/account/index.html': ['account', 'My account'],
  '/register/index.html': ['register', 'Create an account'],
  '/shop/index.html': ['shop', 'Our products'],
  '/build-a-box/index.html': ['box', 'Build a box'],
  '/about/index.html': ['about', 'About PanPops'],
  '/contact/index.html': ['contact', 'Contact PanPops'],
  '/404.html': ['notfound', 'Page not found'],
  ...Object.fromEntries(products.map(product => ['/shop/' + product.slug + '/index.html', ['product', product.name, product]])),
  ...Object.fromEntries(combos.map(combo => ['/shop/combos/' + combo.id + '/index.html', ['combo', combo.name, combo]])),
}

const indexable = process.env.PANPOPS_INDEXABLE !== 'false' && Boolean(process.env.VITE_API_BASE_URL)
const christmas = process.env.PANPOPS_THEME === 'christmas'

export default defineConfig({
  appType: 'mpa',
  server: { proxy: { '/api': 'http://127.0.0.1:3001' } },
  input: Object.keys(routes).map(path => resolve(import.meta.dirname, '.' + path)),
  plugins: [{
    name: 'panpops-page-template',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const path = context.filename.slice(import.meta.dirname.length)
        const [page, title, product] = routes[path] ?? routes['/index.html']
        const url = path === '/index.html' ? '/' : path.replace(/index\.html$/, '')
        const meta = metadata(page, product)
        const festive = christmas && page !== 'admin'
        return html.replace(/<meta charset="utf-8">/i, charset => charset + '\n' + tagManager)
          .replace('<!-- CONTENT -->', () => renderPage(page, product, {christmas:festive}))
          .replace(/<title>.*?<\/title>/s, () => '<title>' + (meta.title || title + ' · PanPops').replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</title>')
          .replace(/<meta name="(?:description|robots)"[^>]*>/g, '')
          .replace('</head>', () => seoHead(page, url, product, {indexable}) + '</head>')
          .replace('<body>', `<body data-page="${page}"${festive ? ' data-theme="christmas"' : ''}>`)
      },
    },
    generateBundle() {
      this.emitFile({type:'asset',fileName:'robots.txt',source:'User-agent: *\nDisallow: /api/\n\nSitemap: '+ORIGIN+'/sitemap.xml\n'})
      const urls = indexable ? publicPaths : []
      this.emitFile({type:'asset',fileName:'sitemap.xml',source:'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(path=>'<url><loc>'+ORIGIN+path+'</loc></url>').join('')+'</urlset>'})
    },
  }],
})
