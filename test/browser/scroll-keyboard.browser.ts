import { expect, test, type Page } from '@playwright/test'

function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

function countListeners(page: Page) {
  return page.addInitScript(() => {
    const counts = new Map<string, number>()
    const key = (target: EventTarget, type: string) =>
      `${target === window.visualViewport ? 'viewport' : target === window ? 'window' : (target as Element).id || 'other'}:${type}`
    ;(window as unknown as { listeners: (key: string) => number }).listeners = (name) =>
      counts.get(name) ?? 0
    const add = EventTarget.prototype.addEventListener
    const remove = EventTarget.prototype.removeEventListener
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      if (listener) counts.set(key(this, type), (counts.get(key(this, type)) ?? 0) + 1)
      return add.call(this, type, listener, options)
    }
    EventTarget.prototype.removeEventListener = function (type, listener, options) {
      if (listener) counts.set(key(this, type), Math.max(0, (counts.get(key(this, type)) ?? 0) - 1))
      return remove.call(this, type, listener, options)
    }
  })
}
const listeners = (page: Page, name: string) =>
  page.evaluate(
    (name) => (window as unknown as { listeners: (key: string) => number }).listeners(name),
    name,
  )

const screen = (page: Page) => page.locator('main')
const translateY = (page: Page, selector: string) =>
  page.locator(selector).evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).f)
async function scrollTo(page: Page, top: number) {
  await screen(page).evaluate((el, top) => {
    el.scrollTop = top
    el.dispatchEvent(new Event('scroll'))
  }, top)
}

test('several ranges from one MScreen source follow scroll and the section remeasures', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/scroll-keyboard')
  await expect(page.locator('#scroll-execution')).not.toHaveText('released')
  await scrollTo(page, 0)
  const scaleX = () =>
    page
      .locator('#scroll-progress')
      .evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).a)
  await expect.poll(scaleX).toBeLessThan(0.1)
  await scrollTo(page, 500)
  await expect.poll(scaleX).toBeGreaterThan(0.3)
  const before = await translateY(page, '#section-artwork')
  await page.locator('#grow-intro').click()
  await scrollTo(page, 500)
  await expect.poll(() => translateY(page, '#section-artwork')).toBeGreaterThan(before + 4)
  await page.locator('#grow-intro').click()
  await scrollTo(page, 500)
  await expect.poll(() => translateY(page, '#section-artwork')).toBeCloseTo(before, 0)
  expect(errors).toEqual([])
})

test('a style written outside Jolt surfaces a Mavis diagnostic with its details', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/scroll-keyboard')
  await page.locator('#pulse').click()
  await expect(page.locator('#conflict-report')).toHaveText('Animated')
  await expect
    .poll(() => page.locator('#diagnostic-card').evaluate((node) => node.getAnimations().length))
    .toBe(0)
  await page.locator('#diagnostic-card').evaluate((node: HTMLElement) => {
    node.style.opacity = '0.5'
  })
  await page.locator('#pulse').click()
  await expect(page.locator('#conflict-name')).toHaveText('WebSurfaceConflictError')
  await expect(page.locator('#conflict-element')).toHaveText(/#diagnostic-card/)
  const report = page.locator('#conflict-report')
  await expect(report).toContainText('opacity')
  await expect(report).toContainText('0.5')
  await expect(report).toContainText('Mavis motion surface')
  await expect(report).not.toContainText('runtime.release')
  // A conflict found by a running frame is reported, not swallowed. Production builds of Jolt
  // replace the message with its error code; the report above keeps the details.
  for (const error of errors)
    expect(error).toMatch(
      /^(External style changes on div#diagnostic-card: opacity: "1" → "0\.5"|Jolt JYBVAOH: )/,
    )
})

test('keyboard observation reports an honest Web backend and releases its listeners', async ({
  page,
}) => {
  await countListeners(page)
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/scroll-keyboard')
  const state = page.locator('#keyboard-state')
  await expect(state).not.toHaveText('waiting')
  await expect(state).toHaveText(
    /^(visual-viewport · estimated|virtual-keyboard · exact|none · unavailable) · hidden · 0$/,
  )
  const observed = await listeners(page, 'viewport:resize')
  expect(observed).toBeGreaterThan(0)
  await page.getByRole('switch', { name: 'Observe the keyboard', exact: true }).click()
  await expect(state).toHaveCount(0)
  await expect.poll(() => listeners(page, 'viewport:resize')).toBeLessThan(observed)
  const released = await listeners(page, 'viewport:resize')
  for (let round = 0; round < 3; round++) {
    await page.getByRole('switch', { name: 'Observe the keyboard', exact: true }).click()
    await expect(state).not.toHaveText('waiting')
    await page.getByRole('switch', { name: 'Observe the keyboard', exact: true }).click()
    await expect(state).toHaveCount(0)
  }
  await expect.poll(() => listeners(page, 'viewport:resize')).toBe(released)
  await page.goto('/playground/#/preview/button?lang=en')
  await expect.poll(() => listeners(page, 'viewport:resize')).toBeLessThanOrEqual(released)
  expect(errors).toEqual([])
})

test('a keyboard observer in a KeepAlive view releases while away and reattaches once', async ({
  page,
}) => {
  await countListeners(page)
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/scroll-keyboard')
  const state = page.locator('#kept-keyboard-state')
  await expect(state).toHaveText('hidden · 0')
  await expect(page.locator('#kept-keyboard-attached')).toHaveText('1')
  const both = await listeners(page, 'viewport:resize')
  const toggle = page.getByRole('switch', { name: 'Show the kept observer', exact: true })
  await toggle.click()
  await expect(state).toHaveCount(0)
  await expect.poll(() => listeners(page, 'viewport:resize')).toBeLessThan(both)
  const away = await listeners(page, 'viewport:resize')
  for (let round = 0; round < 3; round++) {
    await toggle.click()
    await expect(state).toHaveText('hidden · 0')
    await expect.poll(() => listeners(page, 'viewport:resize')).toBe(both)
    await toggle.click()
    await expect(state).toHaveCount(0)
    await expect.poll(() => listeners(page, 'viewport:resize')).toBe(away)
  }
  await toggle.click()
  await expect(page.locator('#kept-keyboard-attached')).toHaveText('5')
  expect(errors).toEqual([])
})
