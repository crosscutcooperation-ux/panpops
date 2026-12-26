import { productById, money } from './catalog.js'
import { christmasSnow } from './christmas.js'

export const campaigns = [
  { id: 'chataka', title: ['Big on', 'chatpata.'], description: 'Tangy masala. A little heat. A whole lot of crunch.' },
  { id: 'cream', title: ['Take it', 'creamy.'], description: 'Your mellow moment, with a savoury onion finish.' },
  { id: 'peri', title: ['Turn up', 'the crunch.'], description: 'A fiery, zesty bite for your snack-time cravings.' },
  { id: 'salt', title: ['Keep it', 'light.'], description: 'A simple crunch with a touch of Himalayan pink salt.' },
]

const christmasCampaigns = {
  chataka: { image: 'christmas-campaign', description: 'Four bold flavours. Roasted makhana in 50 g pouches. Find your favourite.' },
  cream: { image: 'christmas-cream-campaign', title: ['A creamy', 'Christmas.'], description: 'Cream & Onion roasted makhana for a slow afternoon with good company.' },
  peri: { image: 'christmas-peri-campaign', title: ['Christmas', 'with a kick.'], description: 'Bring a bowl of fiery Peri Peri makhana to the party.' },
  salt: { image: 'christmas-salt-campaign', title: ['A pinch of', 'Christmas.'], description: 'Himalayan Pink Salt roasted makhana for the festive snack table.' },
}

export function heroCarousel(christmas = false) {
  return `<section class="campaign-hero" data-hero-carousel data-active="chataka" role="region" aria-roledescription="carousel" aria-label="Discover PanPops flavours" tabindex="0">
    <div class="campaign-track" id="hero-campaign-track" data-hero-track>
      ${campaigns.map((campaign, index) => {
        const product = productById[campaign.id]
        const festive = christmas ? christmasCampaigns[campaign.id] : null
        const image = `/media/hero/${festive?.image ?? campaign.id + '-campaign'}`
        const description = festive
          ? festive.description
          : index ? campaign.description : 'Tangy masala, creamy onion, fiery peri peri or Himalayan pink salt. Pick a 50 g pouch for ' + money(product.price) + ', try all four, or build your own mix.'
        return `<article class="campaign-slide campaign-${campaign.id}${festive ? ' campaign-christmas' : ''}" data-hero-slide role="group" aria-roledescription="slide" aria-label="${index + 1} of 4: ${product.name}" ${index ? 'aria-hidden="true" inert' : ''}>
          <picture><source type="image/avif" srcset="${image}-640.avif 640w, ${image}-1200.avif 1200w" sizes="100vw"><img class="campaign-scene" src="${image}-1200.webp" srcset="${image}-640.webp 640w, ${image}-1200.webp 1200w" sizes="100vw" width="${festive && !index ? 1851 : 1852}" height="${festive ? 849 : 848}" alt="${product.name} PanPops pouch with roasted makhana${festive ? ' on a Christmas table' : ' and flavour ingredients'}" ${index ? 'loading="lazy"' : 'loading="eager" fetchpriority="high"'}></picture>
          <div class="campaign-copy">${index ? '<h2>' + (festive?.title ?? campaign.title).join('<br>') + '</h2>' : '<h1>Roasted Makhana in Four Bold Flavours</h1>'}<p class="campaign-description">${description}</p><div class="campaign-actions"><a class="campaign-shop" href="/shop/">Shop Now</a><a class="campaign-shop campaign-mix" href="/build-a-box/">Build my mix</a></div></div>
        </article>`
      }).join('')}
    </div>
    ${christmas ? christmasSnow() : ''}
    <div class="campaign-controls" data-hero-controls hidden>
      <div class="campaign-direction"><button type="button" data-hero-step="-1" aria-label="Previous banner">Prev</button><span aria-hidden="true">/</span><button type="button" data-hero-step="1" aria-label="Next banner">Next</button></div>
      <div class="campaign-dots" aria-label="Choose a flavour banner">${campaigns.map((campaign, index) => `<button type="button" data-hero-dot="${index}" aria-label="Show ${productById[campaign.id].name} banner" aria-current="${index === 0}"><span></span></button>`).join('')}</div>
      <button class="campaign-pause" type="button" data-hero-pause aria-label="Pause banner rotation">Pause</button>
    </div>
    <p class="campaign-announcement" data-hero-announcement aria-live="polite" aria-atomic="true"></p>
  </section>`
}

export function initHeroCarousel(root) {
  const track = root.querySelector('[data-hero-track]')
  const slides = [...track.querySelectorAll('[data-hero-slide]')]
  const dots = [...root.querySelectorAll('[data-hero-dot]')]
  const pause = root.querySelector('[data-hero-pause]')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const christmas = Boolean(root.querySelector('[data-christmas-snow]'))
  let active = 0
  let position = 1
  let busy = false
  let userPaused = motion.matches
  let focused = false
  let visible = true
  let timer
  let transitionTimer
  let pointer

  for (const [slide, prepend] of [[slides.at(-1), true], [slides[0], false]]) {
    const clone = slide.cloneNode(true)
    clone.querySelectorAll('h1').forEach(heading => { const copy = document.createElement('h2'); copy.innerHTML = heading.innerHTML; heading.replaceWith(copy) })
    clone.inert = true
    clone.setAttribute('aria-hidden', 'true')
    if (prepend) track.prepend(clone)
    else track.append(clone)
  }
  function snap() {
    track.style.transition = 'none'
    track.style.transform = `translateX(${-position * 100}%)`
    // Flush the snap so the next deliberate movement starts from this position.
    void track.offsetWidth
    track.style.transition = ''
  }
  function schedule() {
    clearTimeout(timer)
    root.toggleAttribute('data-hero-paused', userPaused)
    pause.textContent = userPaused ? 'Play' : 'Pause'
    pause.setAttribute('aria-label', (userPaused ? 'Start ' : 'Pause ') + (christmas ? 'banners and Christmas animations' : 'banner rotation'))
    const delay = active === 0 && christmas ? 9000 : 5000
    if (!userPaused && !focused && visible && !document.hidden) timer = setTimeout(() => go(1, true), delay)
  }
  function complete() {
    clearTimeout(transitionTimer)
    if (position === 0) { position = slides.length; snap() }
    if (position === slides.length + 1) { position = 1; snap() }
    busy = false
    schedule()
  }
  function go(delta, automatic = false) {
    if (busy || !delta) return
    position += delta
    active = (position - 1 + slides.length) % slides.length
    root.dataset.active = campaigns[active].id
    slides.forEach((slide, index) => {
      slide.inert = index !== active
      slide.setAttribute('aria-hidden', String(index !== active))
    })
    dots.forEach((dot, index) => dot.setAttribute('aria-current', String(index === active)))
    if (!automatic) root.querySelector('[data-hero-announcement]').textContent = `${active + 1} of 4: ${productById[campaigns[active].id].name}`
    busy = true
    track.style.transform = `translateX(${-position * 100}%)`
    if (motion.matches) complete()
    else transitionTimer = setTimeout(complete, 650)
    schedule()
  }
  track.addEventListener('transitionend', event => { if (event.target === track && event.propertyName === 'transform') complete() })
  root.querySelectorAll('[data-hero-step]').forEach(button => button.addEventListener('click', () => go(Number(button.dataset.heroStep))))
  dots.forEach((dot, index) => dot.addEventListener('click', () => go(index - active)))
  pause.addEventListener('click', () => { userPaused = !userPaused; if (!userPaused) focused = false; schedule() })
  // Mouse/touch navigation restarts the interval. Only keyboard focus pauses it
  // so a link cannot move away while someone is tabbing through the hero.
  root.addEventListener('focusin', event => { focused = event.target.matches(':focus-visible'); schedule() })
  root.addEventListener('focusout', event => { focused = !!event.relatedTarget && root.contains(event.relatedTarget) && event.relatedTarget.matches(':focus-visible'); schedule() })
  root.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    go(event.key === 'ArrowRight' ? 1 : -1)
  })
  root.addEventListener('pointerdown', event => { if (event.button === 0 && !event.target.closest('button,a')) pointer = { x: event.clientX, y: event.clientY } })
  root.addEventListener('pointerup', event => {
    if (!pointer) return
    const dx = event.clientX - pointer.x
    const dy = event.clientY - pointer.y
    pointer = null
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1)
  })
  root.addEventListener('pointercancel', () => { pointer = null })
  motion.addEventListener('change', () => { userPaused = motion.matches; complete() })
  document.addEventListener('visibilitychange', schedule)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    root.toggleAttribute('data-hero-offscreen', !visible)
    schedule()
  }).observe(root)
  window.addEventListener('pagehide', () => { clearTimeout(timer); clearTimeout(transitionTimer) })
  window.addEventListener('pageshow', schedule)
  snap()
  root.querySelector('[data-hero-controls]').hidden = false
  schedule()
}
