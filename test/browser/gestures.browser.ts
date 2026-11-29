import { expect, test, type Locator, type Page } from '@playwright/test'

let errors: string[]
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
})
test.afterEach(() => expect(errors).toEqual([]))

const opacity = (target: Locator) =>
  target.evaluate((element) => Number(getComputedStyle(element).opacity))
const matrix = (target: Locator) =>
  target.evaluate((element) => {
    const value = new DOMMatrixReadOnly(getComputedStyle(element).transform)
    return { a: value.a, b: value.b, d: value.d, x: value.m41, y: value.m42 }
  })
async function press(page: Page, target: Locator, dx: number) {
  const box = (await target.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2, { steps: 12 })
  return box
}

test('swipe actions grow with the drag and settle fully uncovered when open', async ({ page }) => {
  await page.goto('/playground/#/preview/swipe-actions?lang=en')
  const card = page.getByText('The cabin is booked. You in?', { exact: true })
  const end = page.locator('.m-swipe-actions > .m-box > .m-box').nth(1)
  await expect.poll(() => opacity(end)).toBeCloseTo(0.35, 1)
  const box = (await card.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.7 - 45, box.y + box.height / 2, { steps: 10 })
  await expect.poll(() => opacity(end)).toBeGreaterThan(0.45)
  expect(await opacity(end)).toBeLessThan(0.95)
  await page.mouse.move(box.x + box.width * 0.7 - 110, box.y + box.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect(page.getByRole('button', { name: 'Archive', exact: true })).toBeVisible()
  await expect.poll(() => opacity(end)).toBeCloseTo(1, 2)
  await expect.poll(async () => (await matrix(end)).a).toBeCloseTo(1, 2)
})

test('a moved or added track glows where it lands and fades back', async ({ page }) => {
  await page.goto('/playground/#/preview/sortable-list?lang=en')
  const glow = (key: string) => page.locator(`[data-key="${key}"] > .m-box`)
  await expect.poll(() => opacity(glow('home'))).toBe(0)
  await page.getByRole('button', { name: 'Move up: The way home', exact: true }).click()
  await expect(page.locator('#sort-order')).toHaveText('morning,coast,home,blue')
  await expect.poll(() => opacity(glow('home'))).toBeGreaterThan(0.2)
  expect(await opacity(glow('blue'))).toBe(0)
  await expect.poll(() => opacity(glow('home')), { timeout: 4000 }).toBe(0)
  await page.getByRole('button', { name: 'Add a track', exact: true }).click()
  await expect(page.locator('#sort-order')).toHaveText('morning,coast,home,blue,tide')
  await expect.poll(() => opacity(glow('tide'))).toBeGreaterThan(0.2)
  await expect.poll(() => opacity(glow('tide')), { timeout: 4000 }).toBe(0)
})

test('a deck card leans, stamps its decision and comes back through the side it left', async ({
  page,
}) => {
  await page.goto('/playground/#/preview/swipe-deck?lang=en')
  const card = page.locator('#discovery-deck-card')
  const keep = page.locator('.m-swipe-deck-stamp').first()
  await card.scrollIntoViewIfNeeded()
  await page.evaluate(() => document.fonts.ready)
  expect(await opacity(keep)).toBe(0)
  await press(page, card, 60)
  await expect.poll(async () => (await matrix(card)).b).toBeGreaterThan(0.05)
  await expect.poll(() => opacity(keep)).toBeGreaterThan(0.4)
  const box = (await card.boundingBox())!
  await page.mouse.move(box.x + box.width / 2 + 90, box.y + box.height / 2, { steps: 6 })
  await page.mouse.up()
  await expect(page.locator('#deck-decisions')).toHaveText('forest:accept')
  await expect(card).toContainText('Follow the coastline.')
  await expect.poll(() => opacity(keep)).toBe(0)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(card).toContainText('A morning among trees.')
  await expect.poll(async () => (await matrix(card)).x).toBeGreaterThan(30)
  await expect.poll(async () => (await matrix(card)).x).toBeCloseTo(0, 0)
  await page.getByRole('switch', { name: 'Expressive motion', exact: true }).click()
  await expect(page.locator('.m-swipe-deck-stamp')).toHaveCount(0)
  await page.getByRole('button', { name: 'Pass', exact: true }).click()
  await expect(page.locator('#deck-decisions')).toHaveText('forest:reject')
})

test('the panel grip stretches while held and nudges with each keyboard step', async ({ page }) => {
  await page.goto('/playground/#/preview/resizable-panels?lang=en')
  const divider = page.getByRole('separator', { name: 'Notebook layout', exact: true })
  const grip = divider.locator('span')
  await divider.hover()
  await press(page, divider, 20)
  await expect.poll(async () => (await matrix(grip)).d).toBeGreaterThan(1.1)
  await page.mouse.up()
  await expect.poll(async () => (await matrix(grip)).d).toBeCloseTo(1, 2)
  await divider.focus()
  await page.keyboard.press('Home')
  await expect(divider).toHaveAttribute('aria-valuenow', '20')
  await expect.poll(async () => (await matrix(grip)).x).toBeCloseTo(0, 1)
  await page.keyboard.press('ArrowRight')
  await expect
    .poll(async () => Number(await divider.getAttribute('aria-valuenow')))
    .toBeGreaterThan(20)
  await expect.poll(async () => (await matrix(grip)).x).toBeGreaterThan(1)
  await expect.poll(async () => (await matrix(grip)).x).toBeCloseTo(0, 1)
})

test('speed dial actions fan out from the trigger while the focused one stays in place', async ({
  page,
}) => {
  await page.goto('/playground/#/preview/speed-dial?lang=en')
  await page.getByRole('button', { name: 'Create something', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Create something', exact: true })
  const first = dialog.getByRole('button', { name: 'Write a note', exact: true })
  await expect(first).toBeFocused()
  const samples = await page.evaluate(async () => {
    const rows = [...document.querySelectorAll('[role=dialog] .m-box')] as HTMLElement[]
    const out: { first: string; last: number }[] = []
    for (let frame = 0; frame < 12; frame++) {
      out.push({
        first: getComputedStyle(rows[0]!).transform,
        last: Number(getComputedStyle(rows[rows.length - 1]!).opacity),
      })
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    return out
  })
  for (const sample of samples) expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(sample.first)
  expect(samples.some((sample) => sample.last > 0.3)).toBe(true)
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.querySelectorAll('[role=dialog] .m-box')].every(
          (row) => getComputedStyle(row).opacity === '1',
        ),
      ),
    )
    .toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
})
