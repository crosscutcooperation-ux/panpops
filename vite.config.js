import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { renderPage } from './src/templates.js'
import { products, combos } from './src/catalog.js'
import { seoHead, metadata, publicPaths, ORIGIN } from './src/seo.js'

const routes = {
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

const indexable = process.env.PANPOPS_INDEXABLE === 'true'
if (indexable && !process.env.VITE_API_BASE_URL) throw new Error('Indexing requires a configured live storefront API.')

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
        return html.replace('<!-- CONTENT -->', () => renderPage(page, product, {liveCheckout:indexable}))
          .replace(/<title>.*?<\/title>/s, () => '<title>' + (meta.title || title + ' · PanPops').replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</title>')
          .replace(/<meta name="(?:description|robots)"[^>]*>/g, '')
          .replace('</head>', () => seoHead(page, url, product, {indexable, verification:process.env.GOOGLE_SITE_VERIFICATION || ''}) + '</head>')
          .replace('<body>', '<body data-page="' + page + '">')
      },
    },
    generateBundle() {
      this.emitFile({type:'asset',fileName:'robots.txt',source:'User-agent: *\nDisallow: /cart/\nDisallow: /checkout/\nDisallow: /account/\nDisallow: /login/\nDisallow: /register/\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: '+ORIGIN+'/sitemap.xml\n'})
      const urls = indexable ? publicPaths : []
      this.emitFile({type:'asset',fileName:'sitemap.xml',source:'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(path=>'<url><loc>'+ORIGIN+path+'</loc></url>').join('')+'</urlset>'})
    },
  }],
})
