import { expect, test } from '@playwright/test'

test('a contact before the graph loads owns its first drag and reattachment picks up the graph', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  let resume!: () => void
  const loading = new Promise<void>((resolve) => {
    resume = resolve
  })
  const chunk = /\/assets\/interaction-[\w-]+\.js$/
  const response = page.waitForResponse(chunk)
  await page.route(chunk, async (route) => {
    await loading
    await route.continue()
  })
  await page.goto('/playground/#/checks/deck?lang=en', { waitUntil: 'domcontentloaded' })
  const card = page.locator('#controlled-card')
  await expect(card).toBeVisible()
  await card.scrollIntoViewIfNeeded()
  const box = (await card.boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  resume()
  await (await response).finished()
  await page.mouse.move(x + 135, y, { steps: 12 })
  await page.mouse.up()
  await expect(page.locator('#deck-state')).toContainText('coast · 1 request · forest:accept')
  await page.locator('#toggle').click()
  await page.locator('#toggle').click()
  await page.locator('#read').click()
  const stats = (await page.locator('#deck-stats').innerText()).match(/\d+/g)!.map(Number)
  expect(stats[2]).toBeGreaterThan(0)
  expect(stats[3]).toBe(1)
  expect(errors).toEqual([])
})

test('the fallback drag keeps tilt, stamp and stack on one position when the graph is offline', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route(/\/assets\/interaction-[\w-]+\.js$/, (route) => route.abort())
  await page.goto('/playground/#/checks/deck?lang=en')
  await page.evaluate(() => document.fonts.ready)
  const card = page.locator('#controlled-card')
  await card.scrollIntoViewIfNeeded()
  const box = (await card.boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 45, y, { steps: 12 })
  const sample = () =>
    card.evaluate((el) => {
      const matrix = (node: Element) => new DOMMatrixReadOnly(getComputedStyle(node).transform)
      const transform = matrix(el)
      const stamps = el.parentElement!.querySelectorAll('.m-swipe-deck-stamp')
      return {
        x: transform.m41,
        angle: (Math.atan2(transform.b, transform.a) * 180) / Math.PI,
        progress: Number(getComputedStyle(stamps[0]!).opacity),
        reject: Number(getComputedStyle(stamps[1]!).opacity),
        back: matrix(el.previousElementSibling!).m42,
      }
    })
  await expect.poll(async () => (await sample()).x).toBeCloseTo(45, 0)
  const pose = await sample()
  expect(pose.progress).toBeGreaterThan(0.2)
  expect(pose.angle).toBeCloseTo(8 * pose.progress, 1)
  expect(pose.back).toBeCloseTo(6 * (1 - pose.progress), 1)
  expect(pose.reject).toBeCloseTo(0, 2)
  await page.mouse.move(x, y, { steps: 8 })
  await page.mouse.up()
  await expect.poll(async () => (await sample()).x).toBeCloseTo(0, 0)
  await expect(page.locator('#deck-state')).toContainText('forest · 0 request')
  expect(errors).toEqual([])
})
