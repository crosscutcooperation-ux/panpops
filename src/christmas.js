import { icon } from './icons.js'

const rewardCode = 'SANTAPOPS'
const snowSpots = [
  { x: 56, mobile: 10, rest: 18, phase: 23 },
  { x: 64, mobile: 25, rest: 48, phase: 64 },
  { x: 72, mobile: 41, rest: 30, phase: 8 },
  { x: 80, mobile: 57, rest: 57, phase: 52 },
  { x: 88, mobile: 74, rest: 22, phase: 36 },
  { x: 95, mobile: 89, rest: 59, phase: 78 },
]

export function christmasSnow() {
  const snow = Array.from({ length: 36 }, (_, index) => {
    const x = (index * 37 + 4) % 100
    const rest = (index * 19 + 4) % 92
    const speed = 7 + index % 8
    const delay = speed * rest / 100
    return `<i class="snow-drift" style="--snow-x:${x}%;--snow-rest:${rest}%;--snow-size:${2 + index % 4}px;--snow-speed:${speed}s;--snow-delay:-${delay}s;--snow-sway:${index % 2 ? -24 : 29}px"></i>`
  }).join('')
  return `<div class="christmas-snow" data-christmas-snow hidden>
    <div class="snowfall" aria-hidden="true">${snow}</div>
    <div class="snow-catches">
      ${snowSpots.map(({ x, mobile, rest, phase }, index) => {
        const speed = 4 + index * .45
        return `<span class="snow-drift snow-lane" style="--snow-x:${x}%;--snow-mobile-x:${mobile}%;--snow-rest:${rest}%;--snow-speed:${speed}s;--snow-delay:-${speed * phase / 100}s;--snow-sway:${index % 2 ? -36 : 36}px"><button class="snowflake" type="button" data-snowflake="${index}" aria-label="Collect snowflake ${index + 1} of ${snowSpots.length}">❄</button></span>`
      }).join('')}
    </div>
    <div class="snowbank" aria-hidden="true"></div>
  </div>`
}

export function christmasMascots() {
  return `<aside class="christmas-mascots" data-christmas-mascots aria-label="Christmas mascots" hidden>
    <dialog class="snow-reward-dialog" data-snow-reward aria-labelledby="snow-reward-title" aria-describedby="snow-reward-description">
      <div class="snow-confetti" data-snow-confetti aria-hidden="true"></div>
      <button type="button" class="snow-reward-close" data-close-reward aria-label="Close your Christmas reward">${icon('close')}</button>
      <div class="snow-reward-santa" aria-hidden="true"></div>
      <h2 id="snow-reward-title">A little Christmas<br>treat. All yours.</h2>
      <p id="snow-reward-description">Six snowflakes caught.<br>Your Christmas coupon is unlocked.</p>
      <div class="snow-reward-code">
        <label for="snow-reward-code">Your coupon code</label>
        <div class="snow-reward-code-row">
          <input id="snow-reward-code" data-reward-code readonly spellcheck="false" autocomplete="off">
          <button type="button" data-copy-reward aria-label="Copy coupon code">${icon('copy')}</button>
        </div>
      </div>
      <p class="snow-reward-copy-status" data-reward-copy-status role="status" aria-live="polite"></p>
      <a class="snow-reward-shop" href="/shop/">Shop your favourites</a>
      <p class="snow-reward-note">Use your code at checkout.</p>
    </dialog>
    <dialog class="snow-game-dialog" data-snow-dialog aria-labelledby="snow-invite-title">
      <div class="snow-invite-content">
        <div class="snow-invite-copy">
          <button type="button" class="snow-reward-close" data-dismiss-snow aria-label="Close invitation">${icon('close')}</button>
          <h2 id="snow-invite-title" tabindex="-1" autofocus aria-live="polite">Wanna play a game<br><em>for a discount?</em></h2>
          <div class="snow-invite-actions">
            <button type="button" data-start-snow>Yes, let’s play</button>
            <button type="button" data-close-snow>No, thanks</button>
          </div>
        </div>
        <div class="snow-invite-santa" aria-hidden="true"></div>
      </div>
    </dialog>
    <p class="mascot-message" data-mascot-message role="status" hidden></p>
    <div class="mascot-runner mascot-runner-santa"><button type="button" class="mascot mascot-santa" data-mascot="santa" aria-label="Say hello to Santa"><span aria-hidden="true"></span></button></div>
    <div class="mascot-runner mascot-runner-elf"><button type="button" class="mascot mascot-elf" data-mascot="elf" aria-label="Say hello to the elf"><span aria-hidden="true"></span></button></div>
  </aside>`
}

export function initChristmas() {
  const dock = document.querySelector('[data-christmas-mascots]')
  if (!dock) return
  dock.hidden = false
  const message = dock.querySelector('[data-mascot-message]')
  const mascots = [...dock.querySelectorAll('[data-mascot]')]
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const header = document.querySelector('[data-christmas-header]')
  const gameButton = document.querySelector('[data-show-snow-game]')
  const dialog = dock.querySelector('[data-snow-dialog]')
  const reward = dock.querySelector('[data-snow-reward]')
  const codeInput = reward.querySelector('[data-reward-code]')
  const copy = reward.querySelector('[data-copy-reward]')
  const copyStatus = reward.querySelector('[data-reward-copy-status]')
  const confetti = reward.querySelector('[data-snow-confetti]')
  const scene = document.querySelector('[data-christmas-snow]')
  const storageKey = 'panpops-christmas-snow'
  const saved = new Set()
  try {
    for (const id of JSON.parse(sessionStorage.getItem(storageKey) || '[]')) {
      if (Number.isInteger(id) && id >= 0 && id < 6) saved.add(id)
    }
  } catch {}
  function updateHeader() {
    const unlocked = saved.size === 6
    if (header) header.textContent = unlocked ? 'Your Christmas offer is unlocked · ' + rewardCode : 'Catch six snowflakes · ' + saved.size + ' / 6'
    if (gameButton) {
      gameButton.hidden = !unlocked && !scene
      gameButton.textContent = unlocked ? 'View your code' : 'Play snow game'
    }
  }
  let confettiTimer
  function showReward() {
    if (saved.size !== snowSpots.length || reward.open) return
    if (dialog.open) dialog.close()
    codeInput.value = rewardCode
    copyStatus.textContent = ''
    copy.setAttribute('aria-label', 'Copy coupon code')
    reward.showModal()
    copy.focus({ preventScroll: true })
    clearTimeout(confettiTimer)
    confetti.replaceChildren()
    if (motion.matches) return
    for (let index = 0; index < 48; index++) {
      const piece = document.createElement('i')
      const side = index % 2
      const distance = 24 + index % 7 * 9
      piece.style.cssText = '--burst-side:' + (side ? '100%' : '0%') +
        ';--burst-x:' + (side ? -distance : distance) + 'vw' +
        ';--burst-y:' + (-34 - index % 9 * 7) + 'vh' +
        ';--burst-turn:' + (index % 2 ? -1 : 1) * (180 + index * 17) + 'deg' +
        ';--burst-delay:' + index % 6 * 25 + 'ms' +
        ';--burst-color:' + ['#b53e47', '#e3bc69', '#8ca682', '#fff1cf'][index % 4]
      confetti.append(piece)
    }
    confettiTimer = setTimeout(() => confetti.replaceChildren(), 2200)
  }
  reward.querySelector('[data-close-reward]').addEventListener('click', () => reward.close())
  reward.addEventListener('close', () => {
    clearTimeout(confettiTimer)
    confetti.replaceChildren()
    gameButton?.focus({ preventScroll: true })
  })
  reward.addEventListener('click', event => {
    if (event.target !== reward) return
    const bounds = reward.getBoundingClientRect()
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) reward.close()
  })
  copy.addEventListener('click', async () => {
    if (saved.size !== snowSpots.length) return
    copy.disabled = true
    try {
      await navigator.clipboard.writeText(rewardCode)
      copyStatus.textContent = 'Copied. Ready for checkout.'
      copy.setAttribute('aria-label', 'Coupon code copied')
    } catch {
      codeInput.focus()
      codeInput.select()
      copyStatus.textContent = 'Code selected. Press and hold or use your keyboard to copy.'
    } finally { copy.disabled = false }
  })
  updateHeader()
  gameButton?.addEventListener('click', () => {
    if (saved.size === snowSpots.length) showReward()
    else invite()
  })
  function invite() {
    if (document.querySelector('dialog[open]')) return
    try { sessionStorage.setItem('panpops-snow-invited', '1') } catch {}
    dialog.showModal()
    if (motion.matches || scene.closest('[data-hero-paused]')) return
    dialog.setAttribute('data-jump', '')
  }
  if (scene && gameButton) {
    const portrait = new Image()
    portrait.src = '/media/mascots/santa-grip.webp'
    const title = dialog.querySelector('h2')
    const question = title.innerHTML
    const yes = dialog.querySelector('[data-start-snow]')
    const no = dialog.querySelector('[data-close-snow]')
    let startTimer
    function start() {
      dialog.close()
      scene.closest('.campaign-hero').scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth', block: 'nearest' })
      scene.querySelector('[data-snowflake]:not([hidden])')?.focus({ preventScroll: true })
      react('cheer', 'Tap the big snowflakes to unlock your discount!', [mascots[0]])
    }
    yes.addEventListener('click', () => {
      if (dialog.hasAttribute('data-cheering')) return start()
      dialog.removeAttribute('data-sad')
      dialog.setAttribute('data-cheering', '')
      const remaining = snowSpots.length - saved.size
      title.innerHTML = 'Ho ho ho!<br><em>' + (saved.size ? 'Catch ' + remaining + ' more!' : 'Tap all six snowflakes.') + '</em>'
      yes.textContent = 'Start catching'
      no.hidden = true
      startTimer = setTimeout(start, 2400)
    })
    no.addEventListener('click', () => {
      if (dialog.hasAttribute('data-sad')) return dialog.close()
      dialog.setAttribute('data-sad', '')
      no.textContent = 'Really no?'
    })
    dialog.querySelector('[data-dismiss-snow]').addEventListener('click', () => dialog.close())
    dialog.addEventListener('close', () => {
      clearTimeout(startTimer)
      dialog.removeAttribute('data-jump')
      dialog.removeAttribute('data-cheering')
      dialog.removeAttribute('data-sad')
      title.innerHTML = question
      yes.textContent = 'Yes, let’s play'
      no.hidden = false
      no.textContent = 'No, thanks'
    })
    const invitation = setTimeout(() => {
      if (document.hidden || saved.size) return
      try { if (sessionStorage.getItem('panpops-snow-invited')) return } catch {}
      invite()
    }, 3000)
    gameButton.addEventListener('click', () => clearTimeout(invitation), { once: true })
  }
  let resetReaction
  let moving = []

  function react(pose, text, selected = mascots) {
    clearTimeout(resetReaction)
    moving.forEach(animation => animation.cancel())
    mascots.forEach(mascot => { delete mascot.dataset.expression })
    moving = selected.map(mascot => {
      mascot.dataset.expression = pose
      return !motion.matches && mascot.animate([
        { transform: 'translateY(0) rotate(0)' },
        { transform: 'translateY(-12px) rotate(-5deg)', offset: .32 },
        { transform: 'translateY(0) rotate(2deg)', offset: .78 },
        { transform: 'translateY(0) rotate(0)' },
      ], { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' })
    }).filter(Boolean)
    message.textContent = text
    message.hidden = false
    resetReaction = setTimeout(() => {
      selected.forEach(mascot => { delete mascot.dataset.expression })
      message.hidden = true
    }, 2800)
  }
  let lookFrame
  document.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType !== 'mouse') return
    cancelAnimationFrame(lookFrame)
    lookFrame = requestAnimationFrame(() => {
      const angles = mascots.map(mascot => {
        const { left, top, width, height } = mascot.getBoundingClientRect()
        const near = Math.hypot(event.clientX - left - width / 2, event.clientY - top - height / 2) < 160
        mascot.closest('.mascot-runner').classList.toggle('cursor-near', near)
        return Math.max(-8, Math.min(8, (event.clientX - left - width / 2) / 24))
      })
      mascots.forEach((mascot, index) => mascot.style.setProperty('--mascot-look', angles[index] + 'deg'))
    })
  }, { passive: true })
  document.addEventListener('pointerleave', () => {
    cancelAnimationFrame(lookFrame)
    mascots.forEach(mascot => mascot.style.removeProperty('--mascot-look'))
    mascots.forEach(mascot => mascot.closest('.mascot-runner').classList.remove('cursor-near'))
  })
  for (const mascot of mascots) {
    let greeted = false
    mascot.addEventListener('click', () => {
      const santa = mascot.dataset.mascot === 'santa'
      react(greeted ? 'cheer' : 'wave', santa ? 'Santa says Merry Christmas!' : 'The elf says hello!', [mascot])
      greeted = !greeted
    })
  }
  window.addEventListener('panpops-cart-added', () => react('cheer', 'Nice pick! Added to your cart.', [mascots[1]]))
  window.addEventListener('panpops-order-complete', event => {
    react('cheer', 'Santa and the elf celebrate your order!')
  })

  if (!scene) return
  const flakes = [...scene.querySelectorAll('[data-snowflake]')]
  const snowbank = scene.querySelector('.snowbank')

  function renderSnow() {
    for (const flake of flakes) flake.hidden = saved.has(Number(flake.dataset.snowflake))
    updateHeader()
    snowbank.style.setProperty('--snow-fill', saved.size / flakes.length)
  }
  function saveSnow() {
    try { sessionStorage.setItem(storageKey, JSON.stringify([...saved])) } catch {}
  }

  for (const flake of flakes) {
    flake.addEventListener('click', () => {
      const focused = document.activeElement === flake
      const id = Number(flake.dataset.snowflake)
      if (saved.has(id)) return
      saved.add(id)
      saveSnow()
      renderSnow()
      if (saved.size === flakes.length) {
        react('cheer', 'You filled Santa’s snowbank!')
        showReward()
      } else if (focused) flakes.find(item => !item.hidden)?.focus({ preventScroll: true })
    })
  }
  renderSnow()
  scene.hidden = false
}
