import { trackingIds, products, combos, productById, front, productUrl, money } from './catalog.js'
export const ORIGIN = 'https://panvibesonline.com'
export const publicPaths = ['/', '/shop/', ...products.map(productUrl), ...combos.map(c => '/shop/combos/' + c.id + '/'), '/build-a-box/', '/about/', '/contact/', '/shipping-policy/', '/refund-policy/', '/privacy-policy/', '/terms/']
export const h1s = {
  chataka: 'Chataka Pataka – Tangy Masala Roasted Makhana', cream: 'Cream & Onion Roasted Makhana', peri: 'Peri Peri Roasted Makhana', salt: 'Himalayan Pink Salt Roasted Makhana',
  'fiery-pure': 'Fiery & Pure Duo – Peri Peri + Pink Salt Makhana', 'creamy-chatpata': 'Creamy Chatpata Duo – Chataka Pataka + Cream & Onion', classic: 'Classic Trio – Cream & Onion, Peri Peri, Pink Salt', spicy: 'Spicy Trio – Chataka Pataka, Peri Peri, Pink Salt', ultimate: 'Ultimate Box – All 4 Roasted Makhana Flavours',
}
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const scripts = data => JSON.stringify(data).replaceAll('<', '\\u003c')
export function metadata(page, product) {
  const titles = {home:'PanPops Roasted Makhana – 4 Flavours, 50 g Pouches', shop:'Buy Roasted Makhana Online – Flavours & Combos | PanPops', box:'Build Your Own Makhana Combo | PanPops', about:'About PanPops – Roasted Makhana by PanVibes', contact:'Contact PanPops – Orders & Support', shipping:'Shipping Policy | PanPops', refund:'Refund & Returns Policy | PanPops', privacy:'Privacy Policy | PanPops', terms:'Terms & Conditions | PanPops'}
  const descriptions = {
    shipping: 'PanPops delivery times, shipping charges and prepaid order information across India.',
    refund: 'Read the PanPops policy for damaged or incorrect products, cancellations and refunds.',
    terms: 'Terms and conditions for shopping at PanPops, operated by PanVibes Exim Private Limited.',
    privacy: 'How PanVibes Exim Private Limited collects, uses and protects your information at PanPops.',
    home:`Shop PanPops roasted makhana in Chataka Pataka, Cream & Onion, Peri Peri and Himalayan Pink Salt. 50 g pouches from ${money(Math.min(...products.map(p=>p.price)))}, combos and build-your-own box.`,
    shop:'Compare PanPops roasted makhana flavours, 50 g pouches, two- and three-flavour combos and the four-flavour Ultimate Box.',
    box:'Mix any PanPops flavours in a box of 4 or 6 pouches (minimum 2) and see your total as you go.',
    about:'The story behind PanVibes PanPops and its roasted makhana flavours.', contact:'Contact PanVibes about PanPops products and orders.',
  }
  const price = product ? money(product.price) : ''
  const productTitles = {chataka:'Chataka Pataka Masala Makhana, 50 g',cream:'Cream & Onion Makhana, 50 g',peri:'Peri Peri Makhana, 50 g',salt:'Himalayan Pink Salt Makhana, 50 g','fiery-pure':'Fiery & Pure Makhana Duo, 2 × 50 g','creamy-chatpata':'Creamy Chatpata Makhana Duo, 2 × 50 g',classic:'Classic Makhana Trio, 3 × 50 g',spicy:'Spicy Makhana Trio, 3 × 50 g',ultimate:'Makhana Variety Pack, 4 Flavours × 50 g'}
  const productDescriptions = {
    chataka:`Tangy masala roasted makhana in a 50 g pouch for ${price}. Buy it on its own or in the Creamy Chatpata Duo.`,
    cream:`Mellow, savoury Cream & Onion roasted makhana in a 50 g pouch for ${price}. Also in the Classic Trio.`,
    peri:`Fiery, zesty Peri Peri roasted makhana in a 50 g pouch for ${price}. Pair it with Himalayan Pink Salt in the Fiery & Pure Duo.`,
    salt:`Lightly salted roasted makhana with Himalayan pink salt, 50 g pouch for ${price}. A simple, crunchy everyday snack.`,
    'fiery-pure':'Peri Peri and Himalayan Pink Salt roasted makhana, one 50 g pouch of each (100 g).',
    'creamy-chatpata':'Tangy Chataka Pataka and Cream & Onion roasted makhana, one 50 g pouch of each (100 g).',
    classic:'Three 50 g pouches of roasted makhana: Cream & Onion, Peri Peri and Himalayan Pink Salt. 150 g total.',
    spicy:'Three 50 g pouches of roasted makhana: Chataka Pataka, Peri Peri and Himalayan Pink Salt. 150 g total.',
    ultimate:`Try all four PanPops roasted makhana flavours: four 50 g pouches, 200 g total, ${price}.`,
  }
  return product ? {title:productTitles[product.id]+' | PanPops',description:productDescriptions[product.id]} : {title:titles[page],description:descriptions[page]}
}
export function seoHead(page, path, product, {indexable = false} = {}) {
  const meta = metadata(page, product)
  const canonical = ORIGIN + path
  const tags = [`<meta name="description" content="${escape(meta.description || 'PanPops roasted makhana storefront.')}">`, `<meta name="robots" content="${indexable && publicPaths.includes(path) ? 'index, follow' : 'noindex, follow'}">`]
  if (page !== 'notfound') tags.push(`<link rel="canonical" href="${canonical}">`)
  if (page === 'home') {
    tags.push('<meta name="google-site-verification" content="PHVjwm4B_7--vguCVC85whXSIDKoTJXI9h6hcDM6HUU" />')
    tags.push('<meta name="facebook-domain-verification" content="zlx7bzjb4l58qg3tzid4d3uci3niut" />')
  }
  if (product) {
    const ids = product.ids || [product.id]
    const description = product.ids ? ids.map(id=>productById[id].name).join(', ') + ` roasted makhana. ${ids.length} individual 50 g pouches.` : product.description + ' 50 g pouch.'
    const schema = {'@context':'https://schema.org','@type':'Product',name:product.ids ? 'PanPops '+product.name+' Roasted Makhana' : 'PanPops '+product.name+' Roasted Makhana 50 g',image:ids.map(id=>ORIGIN+front(productById[id])),description,sku:trackingIds[product.id],brand:{'@type':'Brand',name:'PanPops'},offers:{'@type':'Offer',url:canonical,priceCurrency:'INR',price:product.price.toFixed(2),availability:'https://schema.org/'+(product.active === false ? 'OutOfStock' : 'InStock'),itemCondition:'https://schema.org/NewCondition'}}
    tags.push(`<script type="application/ld+json" data-product-schema="${product.id}">${scripts(schema)}</script>`)
    const crumbs = ['Home','Shop',product.name].map((name,i)=>({'@type':'ListItem',position:i+1,name,item:[ORIGIN+'/',ORIGIN+'/shop/',canonical][i]}))
    tags.push(`<script type="application/ld+json">${scripts({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs})}</script>`)
  }
  if(page==='home') tags.push(`<script type="application/ld+json">${scripts({'@context':'https://schema.org','@type':'Organization',name:'PanVibes Exim',url:ORIGIN+'/',logo:ORIGIN+'/media/logo.png',email:'info@panvibes.com',telephone:'+91-22-4568-6161',address:{'@type':'PostalAddress',streetAddress:'Akshar Business Park, W-2106, Janta Market Road, Sector 25, Vashi',addressLocality:'Navi Mumbai',addressRegion:'Maharashtra',postalCode:'400703',addressCountry:'IN'},sameAs:['https://www.instagram.com/panvibes.exim/','https://www.facebook.com/panvibes.exim/','https://www.linkedin.com/company/panvibes-exim/']})}</script>`)
  return tags.join('\n')
}
