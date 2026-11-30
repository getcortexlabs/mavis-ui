import { expect, test, type Page } from '@playwright/test'

const destination = (page: Page) => page.locator('[data-kanban-column="print"]')
const result = (page: Page) => page.locator('#transfer-result')
const gap = (page: Page) => destination(page).locator('[data-kanban-gap]')
const offset = (page: Page) => destination(page).evaluate((node) => node.scrollTop)
async function open(page: Page) {
  await page.setViewportSize({ width: 920, height: 760 })
  await page.goto('/playground/#/checks/kanban-transfer')
  await expect(result(page)).toHaveText('0 / 0 · —')
}
async function hold(page: Page) {
  const grip = page.locator('[data-kanban-handle="cover"]')
  const from = (await grip.boundingBox())!
  const card = (await page.locator('[data-kanban-card="cover"] > .m-box').boundingBox())!
  const to = (await destination(page).boundingBox())!
  const x = from.x + from.width / 2
  const y = from.y + from.height / 2
  const shift = card.y + card.height / 2 - y
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height - 12 - shift, { steps: 12 })
}
test('holding a stationary card by the destination edge reveals later slots and commits once', async ({
  page,
}) => {
  await open(page)
  await hold(page)
  await expect(gap(page)).toHaveCount(1)
  const first = await gap(page).evaluate((el) =>
    el.nextElementSibling?.getAttribute('data-kanban-card'),
  )
  await expect.poll(() => offset(page)).toBeGreaterThan(350)
  await expect
    .poll(() => gap(page).evaluate((el) => el.nextElementSibling?.getAttribute('data-kanban-card')))
    .not.toBe(first)
  await page.mouse.up()
  await expect(result(page)).toHaveText(/^1 \/ 1 · p\d+$/)
  await expect(destination(page).locator('[data-kanban-card="cover"]')).toHaveCount(1)
  await expect(gap(page)).toHaveCount(0)
})
for (const action of ['escape', 'replace', 'remove']) {
  test(
    action + ' while the destination scrolls cancels without a controlled change',
    async ({ page }) => {
      await open(page)
      await hold(page)
      await expect.poll(() => offset(page)).toBeGreaterThan(60)
      if (action === 'escape') await page.keyboard.press('Escape')
      else
        await page
          .locator('#transfer-' + action)
          .evaluate((el) => (el as HTMLButtonElement).click())
      await page.mouse.up()
      await expect(result(page)).toHaveText('0 / 0 · —')
      await expect(page.locator('[data-kanban-gap]')).toHaveCount(0)
      if (action !== 'remove') {
        const stopped = await offset(page)
        await page.waitForTimeout(200)
        expect(await offset(page)).toBe(stopped)
      }
    },
  )
}
test('an empty destination accepts once', async ({ page }) => {
  await open(page)
  await page.locator('#transfer-empty').click()
  await hold(page)
  await page.mouse.up()
  await expect(result(page)).toHaveText('1 / 1 · —')
  await expect(destination(page).locator('[data-kanban-card="cover"]')).toHaveCount(1)
})

test('a card from a scrollport stays visible above its clipped column until committed', async ({
  page,
}) => {
  await open(page)
  const grip = page.locator('[data-kanban-handle="p1"]')
  const from = (await grip.boundingBox())!,
    to = (await page.locator('[data-kanban-column="drafts"]').boundingBox())!
  const point = { x: to.x + to.width / 2, y: to.y + to.height / 2 }
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(point.x, point.y, { steps: 14 })
  const held = page.locator('[data-kanban-card="p1"] > .m-box')
  const painted = await held.evaluate(
    (node, where) => node.contains(document.elementFromPoint(where.x, where.y)),
    point,
  )
  expect(painted).toBe(true)
  await page.mouse.up()
  await expect(result(page)).toHaveText('1 / 1 · —')
  await expect(page.locator('[data-kanban-column="drafts"] [data-kanban-card="p1"]')).toHaveCount(1)
  await expect(page.locator(':popover-open')).toHaveCount(0)
})
