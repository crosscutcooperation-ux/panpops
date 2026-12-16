import { prepareTextFields, validateTextFields } from './forms.js'
import { request, jsonRequest, backendEnabled } from './api.js'
import { renderOrder } from './order-ui.js'

let currentAccount = null
export const getPreviewAccount = () => currentAccount
export async function loadAccount() {
  if (!backendEnabled) return
  try { currentAccount = (await request('account/me')).user }
  catch (error) { if (error.status !== 401) console.warn('Account connection unavailable.') }
  const link = document.querySelector('[data-account-link]')
  if (link && currentAccount) { link.href = '/account/'; link.textContent = 'My account' }
  if (currentAccount) document.querySelectorAll('[data-auth-nav]').forEach(link => { link.hidden = true })
}
export function initAccountPage() {
  const form = document.querySelector('[data-account-form]')
  const message = document.querySelector('[data-account-message]')
  prepareTextFields(form)
  const password = form.elements.password
  const toggle = document.querySelector('[data-toggle-password]')
  const next = new URLSearchParams(location.search).get('next') === 'checkout' ? '/checkout/' : '/account/'
  const otpForm = document.querySelector('[data-otp-form]')
  const resend = otpForm.querySelector('[data-resend-otp]')
  const storageKey = 'panpops-email-otp'
  let pending = null
  let otpBusy = false
  function showOtp(data) {
    pending = data
    form.hidden = true; otpForm.hidden = false
    document.querySelector('[data-email-confirmation]').hidden = true
    otpForm.querySelector('[data-otp-email]').textContent = 'Enter the OTP sent to ' + data.email + '.'
    message.textContent = 'Check your inbox and spam folder for the six-digit code.'
    try { sessionStorage.setItem(storageKey, JSON.stringify(data)) } catch {}
    password.value = ''; otpForm.elements.code.value = ''; otpForm.elements.code.focus()
    updateResend()
  }
  function updateResend() {
    const seconds = Math.max(0, Math.ceil(((pending?.resendAt || 0) - Date.now()) / 1000))
    resend.disabled = otpBusy || seconds > 0
    resend.textContent = seconds ? 'Resend OTP in ' + seconds + 's' : 'Resend OTP'
  }
  const countdown = setInterval(updateResend, 1000)
  window.addEventListener('pagehide', () => clearInterval(countdown), { once: true })
  function clearPending() {
    pending = null
    try { sessionStorage.removeItem(storageKey) } catch {}
  }
  otpForm.addEventListener('submit', async event => {
    event.preventDefault()
    if (!pending || !otpForm.reportValidity()) return
    const button = otpForm.querySelector('[type=submit]')
    otpBusy = true; button.disabled = true; resend.disabled = true
    message.textContent = 'Verifying your OTP…'
    try {
      await jsonRequest('account/verify-otp', { challenge: pending.challenge, code: otpForm.elements.code.value })
      clearPending(); location.assign(next)
    } catch (error) { message.textContent = error.message; otpForm.elements.code.focus() }
    finally { otpBusy = false; button.disabled = false; updateResend() }
  })
  resend.addEventListener('click', async () => {
    if (!pending || otpBusy) return
    otpBusy = true; resend.disabled = true
    try {
      const response = await jsonRequest('account/resend-otp', { challenge: pending.challenge })
      showOtp({ ...pending, challenge: response.challenge, resendAt: Date.now() + 60000 })
      message.textContent = response.message
    } catch (error) {
      if (error.status === 429) pending.resendAt = Date.now() + 60000
      message.textContent = error.message
    } finally { otpBusy = false; updateResend() }
  })
  otpForm.querySelector('[data-change-email]').addEventListener('click', () => {
    if (otpBusy) return
    clearPending(); otpForm.hidden = true; form.hidden = false; message.textContent = ''; form.elements.email.focus()
  })
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null')
    if (saved && typeof saved.challenge === 'string' && /^[a-f0-9]{64}$/.test(saved.challenge) && Date.now() - saved.createdAt < 86400000) showOtp(saved)
  } catch {}
  const token = new URLSearchParams(location.hash.slice(1)).get('verify')
  if (token) {
    otpForm.hidden = true
    history.replaceState(null, '', location.pathname + location.search)
    const panel = document.querySelector('[data-email-confirmation]')
    form.hidden = true
    panel.hidden = false
    const confirm = panel.querySelector('button')
    confirm.addEventListener('click', async () => {
      confirm.disabled = true
      message.textContent = 'Confirming your email…'
      try {
        await jsonRequest('account/verify-email', { token })
        clearPending()
        message.textContent = 'Email confirmed. You can now log in.'
      } catch (error) { message.textContent = error.message }
      panel.hidden = true
      form.hidden = false
      form.elements.email.focus()
    }, { once: true })
  }
  if (next === '/checkout/') document.querySelector('[data-account-switch]').search = '?next=checkout'
  toggle.addEventListener('click', () => {
    password.type = password.type === 'password' ? 'text' : 'password'
    toggle.setAttribute('aria-label', password.type === 'text' ? 'Hide password' : 'Show password')
    toggle.setAttribute('aria-pressed', String(password.type === 'text'))
  })
  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (!validateTextFields(form)) return
    const submit = form.querySelector('[type=submit]')
    submit.disabled = true
    message.textContent = ''
    try {
      const response = await jsonRequest('account/' + form.dataset.accountForm, { name: form.elements.fullName?.value.trim() || '', email: form.elements.email.value.trim(), password: password.value, over14: form.elements.over14.checked })
      password.value = ''
      if (response.verification_required) { showOtp({ challenge: response.challenge, email: response.email, createdAt: Date.now(), resendAt: Date.now() + 60000 }); return }
      clearPending()
      location.assign(next)
    } catch (error) { message.textContent = error.message }
    finally { submit.disabled = false }
  })
}
export async function initMyAccount(root) {
  const message = root.querySelector('[data-account-status]')
  if (!currentAccount) { message.textContent = 'Sign in to see your orders.'; root.querySelector('[data-account-login]').hidden = false; return }
  root.querySelector('[data-account-name]').textContent = currentAccount.name
  root.querySelector('[data-account-email]').textContent = currentAccount.email
  root.querySelector('[data-account-controls]').hidden = false
  async function refresh() {
    try {
      const { orders } = await request('account/orders')
      root.querySelector('[data-customer-orders]').replaceChildren(...orders.map(order => renderOrder(order)))
      message.textContent = orders.length ? 'Your latest order updates are shown below.' : 'No orders yet. Checkout while signed in to see your orders here.'
    } catch (error) { message.textContent = error.message }
  }
  root.querySelector('[data-refresh-orders]').addEventListener('click', refresh)
  root.querySelector('[data-signout]').addEventListener('click', async () => {
    try { await jsonRequest('account/logout', {}); location.assign('/login/') }
    catch (error) { message.textContent = error.message }
  })
  const interval = setInterval(() => { if (!document.hidden) refresh() }, 30000)
  window.addEventListener('pagehide', () => clearInterval(interval), { once: true })
  await refresh()
}
