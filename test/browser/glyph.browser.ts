import { expect, test, type Page } from '@playwright/test'
import { iconGlyph } from '../../packages/core/src/icon'

const url = '/playground/#/showcase/glyph?lang=en'
const errors = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const list: string[] = []
  errors.set(page, list)
  page.on('pageerror', (error) => list.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') list.push(message.text())
  })
})
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([])
})

const clip = (page: Page) =>
  page.locator('#glyph-headline').evaluate((element) => {
    const style = getComputedStyle(element)
    return style.backgroundClip === 'text' || style.webkitBackgroundClip === 'text'
  })
const layer = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((icon) => ({
    layers: icon.children.length,
    glyph: icon.querySelector('[data-jolt-symbol-layer]')?.textContent ?? '',
  }))

test('headline lands its words, then keeps a gradient fill on the same text', async ({ page }) => {
  await page.goto(url)
  const headline = page.locator('#glyph-headline')
  await expect(headline).toHaveText('Light finds the letters.')
  await expect.poll(() => clip(page), { timeout: 5000 }).toBe(true)
  expect(
    await headline.evaluate((element) => element.querySelectorAll('[aria-label]').length),
  ).toBe(0)
  await page.locator('#glyph-line').click()
  await expect(headline).toHaveText('Every word keeps its glow.')
  await expect.poll(() => clip(page), { timeout: 5000 }).toBe(true)
  await page.locator('#glyph-replay').click()
  await expect.poll(() => clip(page), { timeout: 5000 }).toBe(true)
  await expect(headline).toHaveText('Every word keeps its glow.')
})

test('reduced motion paints the static gradient without an entrance', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(url)
  await expect.poll(() => clip(page), { timeout: 4000 }).toBe(true)
  await expect
    .poll(() =>
      page
        .locator('#glyph-headline')
        .evaluate((element) => element.getAnimations({ subtree: true }).length),
    )
    .toBe(0)
})

test('forced colors keep ordinary readable text', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Forced colors emulation is Chromium-only.')
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto(url)
  await expect(page.locator('#glyph-headline')).toHaveText('Light finds the letters.')
  await page.waitForTimeout(1500)
  expect(await clip(page)).toBe(false)
})

test('an icon replacement follows the controlled name, even through rapid changes', async ({
  page,
}) => {
  await page.goto(url)
  const bell = page.locator('#glyph-bell')
  await expect(bell).toHaveAttribute('aria-label', 'Notifications on')
  await page.locator('#glyph-subscribe').click()
  await expect(bell).toHaveAttribute('aria-label', 'Notifications off')
  await expect
    .poll(() => layer(page, 'glyph-bell'))
    .toEqual({
      layers: 1,
      glyph: iconGlyph('bell-off'),
    })
  for (let index = 0; index < 5; index++) await page.locator('#glyph-subscribe').click()
  await expect(bell).toHaveAttribute('aria-label', 'Notifications on')
  await expect
    .poll(() => layer(page, 'glyph-bell'))
    .toEqual({ layers: 1, glyph: iconGlyph('bell') })
})

test('a replacement under reduced motion swaps the artwork at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(url)
  await page.locator('#glyph-subscribe').click()
  expect(await layer(page, 'glyph-bell')).toEqual({ layers: 1, glyph: iconGlyph('bell-off') })
})

test('finite, repeating and held icon effects finish or stop as declared', async ({ page }) => {
  await page.goto(url)
  const status = page.locator('#glyph-icon-status')
  await page.locator('#glyph-ring').click()
  await expect(status).toHaveText('bounce: completed', { timeout: 4000 })
  await page.locator('#glyph-connect').click()
  await expect(status).toHaveText('pulse: playing')
  await page.waitForTimeout(1600)
  await expect(status).toHaveText('pulse: playing')
  await page.locator('#glyph-connect').click()
  await expect(status).toHaveText('pulse: stopped')
  await page.locator('#glyph-hold').click()
  await page.waitForTimeout(1200)
  await expect(status).toHaveText('scale: playing')
  await page.locator('#glyph-hold').click()
  await expect(status).toHaveText('scale: stopped')
})

test('an icon effect inside a pressed button leaves the press to the button', async ({ page }) => {
  await page.goto(url)
  const like = page.locator('#glyph-like')
  await like.click()
  await expect(like).toContainText('You like this')
  await expect(page.locator('#glyph-icon-status')).toHaveText('bounce: completed', {
    timeout: 4000,
  })
  await like.click()
  await expect(like).toContainText('Like')
})

test('leaving the page during a repeating effect leaves no animation behind', async ({ page }) => {
  await page.goto(url)
  await page.locator('#glyph-connect').click()
  await page.locator('#glyph-hold').click()
  await page.getByRole('button', { name: '← Showcase' }).click()
  await expect(page.locator('#glyph-bell')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('a retained shape keeps its drawing and paused trace through KeepAlive', async ({ page }) => {
  await page.goto(url)
  const status = page.locator('#glyph-shape-status')
  await expect(status).toHaveText('ready · 1')
  const path = page.locator('#glyph-shape svg path').last()
  const drawingCount = () =>
    page
      .locator('#glyph-shape')
      .evaluate((element) => [
        element.querySelectorAll('svg').length,
        element.querySelectorAll('path').length,
      ])
  await expect.poll(drawingCount).toEqual([1, 2])
  await page.locator('#glyph-draw').click()
  await page.waitForTimeout(600)
  await page.locator('#glyph-pause').click()
  await expect(status).toHaveText('paused · 1')
  const before = await path.evaluate((element) => getComputedStyle(element).strokeDashoffset)
  await page.getByRole('tab', { name: 'Constellation' }).click()
  await expect(page.locator('#glyph-sky')).toBeVisible()
  await page.waitForTimeout(800)
  await page.getByRole('tab', { name: 'Shape' }).click()
  await expect(status).toHaveText('paused · 1')
  expect(await path.evaluate((element) => getComputedStyle(element).strokeDashoffset)).toBe(before)
  await page.locator('#glyph-pause').click()
  await expect(status).toHaveText('drawn · 1', { timeout: 5000 })
  await page.locator('#glyph-morph').click()
  await page.waitForTimeout(1200)
  expect(await drawingCount()).toEqual([1, 2])
})

test('a drawing batch updates by id, survives KeepAlive and refuses an over-budget drawing', async ({
  page,
}) => {
  await page.goto(url)
  await page.getByRole('tab', { name: 'Constellation' }).click()
  const status = page.locator('#glyph-sky-status')
  await expect(status).toHaveText('105 · 1')
  const sky = page.locator('#glyph-sky')
  const shapes = () => sky.evaluate((element) => element.querySelectorAll('svg *').length)
  const first = await shapes()
  expect(first).toBeGreaterThan(0)
  await page.locator('#glyph-shuffle').click()
  await expect(status).toHaveText('105 · 1')
  await page.locator('#glyph-overflow').click()
  await expect(page.locator('#glyph-overflow-message')).toContainText('up to 1,024 items')
  const node = await sky.locator('svg').elementHandle()
  const mark = await sky.locator('svg path').first().elementHandle()
  await expect(status).toHaveText('105 · 1')
  await page.getByRole('tab', { name: 'Shape' }).click()
  await page.getByRole('tab', { name: 'Constellation' }).click()
  await expect(status).toHaveText('105 · 1')
  expect(await shapes()).toBe(first)
  const geometry = () =>
    sky.evaluate((element) =>
      [...element.querySelectorAll('svg *')].map((node) => node.getAttribute('d') ?? '').join('|'),
    )
  expect(await sky.evaluate((el, old) => el.querySelector('svg') === old, node)).toBe(true)
  expect(await sky.evaluate((el, old) => el.querySelector('svg path') === old, mark)).toBe(true)
  const returned = await geometry()
  await page.locator('#glyph-shuffle').click()
  await expect.poll(geometry).not.toBe(returned)
  expect(await shapes()).toBe(first)
  await expect(status).toHaveText('105 · 1')
})
