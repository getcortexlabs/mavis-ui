import { expect, test, type Page } from '@playwright/test'
import { iconGlyph } from '../../packages/core/src/icon'

const url = '/playground/#/checks/glyph-lifetime'
function watch(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}
const title = (page: Page) =>
  page.locator('#lt-title').evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      clipped: style.backgroundClip === 'text' || style.webkitBackgroundClip === 'text',
      color: style.color,
    }
  })
const card = (page: Page) =>
  page.locator('#lt-card').evaluate((element) => getComputedStyle(element).backgroundImage)
const icon = (page: Page) =>
  page.locator('#lt-icon').evaluate((element) => ({
    layers: element.querySelectorAll('[data-jolt-symbol-layer]').length,
    children: element.children.length,
    text: element.textContent,
  }))

test('text and background gradients come back with a KeepAlive view', async ({ page }) => {
  const errors = watch(page)
  await page.goto(url)
  await expect.poll(async () => (await title(page)).clipped).toBe(true)
  await expect.poll(() => card(page)).toContain('linear-gradient')
  for (let round = 0; round < 2; round++) {
    await page.locator('#lt-toggle').click()
    await expect(page.locator('#lt-title')).toHaveCount(0)
    await page.locator('#lt-toggle').click()
    await expect.poll(async () => (await title(page)).clipped).toBe(true)
    await expect.poll(() => card(page)).toContain('linear-gradient')
  }
  await expect(page.locator('#lt-setups')).toHaveText('1')
  await expect(page.locator('#lt-events')).toHaveText('text:clip')
  expect(errors).toEqual([])
})

test('releasing the text gradient keeps the newer application colour', async ({ page }) => {
  const errors = watch(page)
  await page.goto(url)
  await expect.poll(async () => (await title(page)).clipped).toBe(true)
  await page.locator('#lt-tone').click()
  await page.locator('#lt-release-text').click()
  await expect.poll(async () => (await title(page)).clipped).toBe(false)
  expect((await title(page)).color).toBe('rgb(66, 98, 196)')
  await expect.poll(() => card(page)).toContain('linear-gradient')
  await page.locator('#lt-tone').click()
  await expect.poll(async () => (await title(page)).color).toBe('rgb(37, 30, 50)')
  expect(errors).toEqual([])
})

test('an icon replaced while its view is kept away ends on the current name', async ({ page }) => {
  const errors = watch(page)
  await page.goto(url)
  await expect.poll(() => icon(page)).toEqual({ layers: 1, children: 1, text: iconGlyph('sun') })
  await page.locator('#lt-swap-icon').click()
  await expect.poll(() => icon(page)).toEqual({ layers: 1, children: 1, text: iconGlyph('moon') })
  await page.locator('#lt-toggle').click()
  for (let index = 0; index < 3; index++) await page.locator('#lt-swap-icon').click()
  await page.locator('#lt-toggle').click()
  await expect.poll(() => icon(page)).toEqual({ layers: 1, children: 1, text: iconGlyph('sun') })
  await expect(page.locator('#lt-icon')).toHaveAttribute('aria-label', 'Weather')
  await page.locator('#lt-swap-icon').click()
  await expect.poll(() => icon(page)).toEqual({ layers: 1, children: 1, text: iconGlyph('moon') })
  expect(errors).toEqual([])
})

test('controlled artwork follows a replacement preference changed after mount', async ({
  page,
}) => {
  await page.goto(url)
  const target = page.locator('#lt-icon')
  const animations = () => target.evaluate((node) => node.getAnimations({ subtree: true }).length)
  await page.locator('#lt-replace').click()
  await page.locator('#lt-swap-icon').click()
  await expect(target).toHaveText(iconGlyph('moon'))
  expect(await animations()).toBe(0)
  await page.locator('#lt-replace').click()
  await page.locator('#lt-swap-icon').click()
  await expect(target).toHaveText(iconGlyph('sun'))
  expect(await animations()).toBeGreaterThan(0)
  await expect(target).toHaveAttribute('aria-label', 'Weather')
})

test('another owner leaving or a failed setup does not touch a live shape', async ({ page }) => {
  const errors = watch(page)
  await page.goto(url)
  const svgs = (id: string) => page.locator(`#${id} svg`).count()
  await expect.poll(() => svgs('lt-keeper')).toBe(1)
  await expect.poll(() => svgs('lt-leaver')).toBe(1)
  await page.locator('#lt-leave').click()
  await expect(page.locator('#lt-leaver')).toHaveCount(0)
  await page.locator('#lt-morph').click()
  await expect(page.locator('#lt-morphs')).toHaveText('1')
  await page.locator('#lt-fail').click()
  await expect(page.locator('#lt-failure')).toHaveText('Setup failed after its first shape.')
  expect(await svgs('lt-failing')).toBe(0)
  await page.locator('#lt-morph').click()
  await expect(page.locator('#lt-morphs')).toHaveText('2')
  await expect(page.locator('#lt-stopped')).toHaveText('0')
  expect(await svgs('lt-keeper')).toBe(1)
  await page.locator('#lt-toggle').click()
  await page.locator('#lt-toggle').click()
  expect(await svgs('lt-failing')).toBe(0)
  expect(errors).toEqual([])
})

test('a manually paused drawing keeps cached edits until resume; eviction releases it once', async ({
  page,
}) => {
  await page.goto(url)
  const host = page.locator('#lt-drawing')
  const point = host.locator('svg path')
  const before = await point.getAttribute('d')
  const svg = await host.locator('svg').elementHandle()
  await page.locator('#lt-pause-drawing').click()
  await page.locator('#lt-toggle').click()
  await expect(host).toHaveCount(0)
  await page.locator('#lt-edit-drawing').click()
  await page.locator('#lt-toggle').click()
  await expect(host).toBeVisible()
  expect(await host.evaluate((el, old) => el.querySelector('svg') === old, svg)).toBe(true)
  expect(await point.getAttribute('d')).toBe(before)
  await page.locator('#lt-play-drawing').click()
  await expect.poll(() => point.getAttribute('d')).not.toBe(before)
  await page.locator('#lt-toggle').click()
  await page.locator('#lt-unmount').click()
  await expect(page.locator('#lt-drawing-releases')).toHaveText('1')
})

test('long controlled headings and formatted numbers stay readable across the grapheme boundary', async ({
  page,
}) => {
  const errors = watch(page)
  await page.goto(url)
  await page.locator('#lt-text-budget').click()
  const expected = 'e\u0301'.repeat(257)
  for (const id of ['lt-budget-heading', 'lt-budget-counter']) {
    const element = page.locator('#' + id)
    await expect(element).toHaveText(expected)
  }
  await page.locator('#lt-text-budget').click()
  await expect(page.locator('#lt-budget-heading')).toHaveText('e\u0301'.repeat(32))
  expect(errors).toEqual([])
})
