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
