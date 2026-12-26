// With Playwright available, run node checks/santa.mjs against a local Christmas preview.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const url = 'http://127.0.0.1:4191/'
const errors = []
try {
  await Promise.all(['no-preference', 'reduce'].map(async reducedMotion => {
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion })
    page.on('pageerror', error => errors.push(error.message))
    await page.route('https://**', route => route.abort())
    await page.goto(url)
    const invite = page.locator('[data-snow-dialog]')
    await page.waitForTimeout(2400)
    assert.equal(await invite.isVisible(), false)
    await invite.waitFor({ timeout: 1400 })
    assert.equal(await invite.getAttribute('data-jump') !== null, reducedMotion === 'no-preference')
    await page.locator('[data-close-snow]').click()
    assert.ok(await invite.evaluate(el => el.hasAttribute('data-sad')))
    await page.getByRole('button', { name: 'Really no?' }).click()
    assert.equal(await invite.isVisible(), false)
    await page.reload()
    await page.waitForTimeout(3300)
    assert.equal(await invite.isVisible(), false)
    await page.locator('[data-show-snow-game]').click()
    await page.getByRole('button', { name: 'No, thanks' }).click()
    await page.locator('[data-start-snow]').click()
    assert.equal(await invite.getAttribute('data-sad'), null)
    await page.locator('[data-cheering] h2').waitFor()
    await invite.waitFor({ state: 'hidden', timeout: 3500 })
    for (let i = 0; i < 6; i++) {
      assert.equal(await page.locator('[data-snow-reward]').isVisible(), false)
      await page.locator('[data-snowflake="' + i + '"]').press('Enter')
    }
    assert.ok(await page.locator('[data-reward-code]').inputValue())
    assert.ok(await page.locator('[data-snow-reward]').isVisible())
  }))
  assert.deepEqual(errors, [])
  console.log('Santa invitation, dismissal, game and reward passed with and without motion.')
} finally { await browser.close() }
