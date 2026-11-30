import { expect, test } from '@playwright/test'

for (const direction of ['ltr', 'rtl'] as const) {
  test(`horizontal ${direction} tracks commit in logical order and direction changes cancel a held drag`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 800 })
    await page.goto('/playground/#/preview/sortable-list?lang=en')
    await page.locator('#sort-orientation').click()
    if (direction === 'rtl') await page.locator('#sort-direction').click()
    const rows = page.getByRole('listitem')
    const sign = direction === 'rtl' ? -1 : 1
    await expect
      .poll(async () => {
        const a = await rows.nth(0).boundingBox()
        const b = await rows.nth(1).boundingBox()
        return a && b && a.y === b.y && Math.sign(b.x - a.x) === sign
      })
      .toBe(true)
    const first = page.getByRole('button', { name: 'Reorder: Morning light', exact: true })
    const pickup = async () => {
      await first.scrollIntoViewIfNeeded()
      const rect = (await first.boundingBox())!
      await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
      await page.mouse.down()
      await expect(
        page.getByRole('status').filter({ hasText: 'Morning light, picked up' }),
      ).toBeAttached()
      return rect.y + rect.height / 2
    }
    const y = await pickup()
    const next = (await rows.nth(1).boundingBox())!
    await page.mouse.move(next.x + next.width / 2 + sign * 5, y, { steps: 16 })
    await page.mouse.up()
    await expect(page.locator('#sort-order')).toHaveText('coast,morning,blue,home')
    await pickup()
    await page.locator('#sort-direction').evaluate((button) => (button as HTMLElement).click())
    await page.mouse.up()
    await expect(page.locator('#sort-order')).toHaveText('coast,morning,blue,home')
    await page.getByRole('button', { name: 'Move earlier: Morning light', exact: true }).click()
    await expect(page.locator('#sort-order')).toHaveText('morning,coast,blue,home')
  })
}

test('a uniform grid commits across rows, cancels on layout replacement and keeps its keyed commands', async ({
  page,
}) => {
  await page.setViewportSize({ width: 860, height: 940 })
  await page.goto('/playground/#/preview/sortable-list?lang=en')
  const order = page.locator('#sort-order')
  const grid = page.locator('#sort-grid')
  await grid.click()
  const rows = page.getByRole('listitem')
  const cell = async (index: number) => (await rows.nth(index).boundingBox())!
  const [a, b, c, d] = await Promise.all([cell(0), cell(1), cell(2), cell(3)])
  expect(b.x).toBeGreaterThan(a.x)
  expect(c.y).toBeGreaterThan(a.y)
  expect(d.x).toBeCloseTo(b.x, 1)
  expect(d.y).toBeCloseTo(c.y, 1)
  expect(d.width).toBeCloseTo(a.width, 1)
  expect(d.height).toBeCloseTo(a.height, 1)
  const handle = page.getByRole('button', { name: 'Reorder: Morning light', exact: true })
  async function hold() {
    // The previous drop can still be settling on WebKit. Wait for a hittable handle.
    await handle.hover()
    const h = (await handle.boundingBox())!
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2)
    await page.mouse.down()
    await expect(
      page.getByRole('status').filter({ hasText: 'Morning light, picked up' }),
    ).toBeAttached()
    return { x: h.x + h.width / 2, y: h.y + h.height / 2 }
  }
  const from = await hold()
  await page.mouse.move(from.x + d.x - a.x, from.y + d.y - a.y, { steps: 15 })
  await page.mouse.up()
  await expect(order).toHaveText('coast,blue,home,morning')
  await hold()
  await grid.evaluate((button) => (button as HTMLElement).click())
  await page.mouse.up()
  await expect(order).toHaveText('coast,blue,home,morning')
  await grid.click()
  await handle.focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  await expect(order).toHaveText('morning,coast,blue,home')
})
for (const direction of ['ltr', 'rtl'] as const) {
  test(`a held horizontal ${direction} contact reaches both limits, reverses, and releases the original order`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 690, height: 950 })
    await page.goto('/playground/#/preview/sortable-list?lang=en')
    await page.locator('#sort-orientation').click()
    if (direction === 'rtl') await page.locator('#sort-direction').click()
    const rows = page.getByRole('listitem')
    const widths = await rows.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().width),
    )
    expect(new Set(widths).size).toBeGreaterThan(1)
    const list = page.getByRole('list')
    const edges = await list.evaluate((node) => {
      const s = node.parentElement!,
        r = s.getBoundingClientRect()
      return { left: r.left + 8, right: r.right - 8, max: s.scrollWidth - s.clientWidth }
    })
    expect(edges.max).toBeGreaterThan(400)
    const offset = () => list.evaluate((node) => Math.abs(node.parentElement!.scrollLeft))
    const h = (await page
      .getByRole('button', { name: 'Reorder: Morning light', exact: true })
      .boundingBox())!
    const y = h.y + h.height / 2
    await page.mouse.move(h.x + h.width / 2, y)
    await page.mouse.down()
    await expect(
      page.getByRole('status').filter({ hasText: 'Morning light, picked up' }),
    ).toBeAttached()
    await page.mouse.move(direction === 'rtl' ? edges.left : edges.right, y, { steps: 12 })
    await expect.poll(offset).toBeGreaterThanOrEqual(edges.max - 2)
    await page.mouse.move(direction === 'rtl' ? edges.right : edges.left, y, { steps: 12 })
    await expect.poll(offset).toBeLessThanOrEqual(2)
    await page.mouse.up()
    await expect(page.locator('#sort-order')).toHaveText('morning,coast,blue,home')
  })
}

test('a keyed track keeps its new title through pickup, resize cancellation and a keyboard move', async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 1000 })
  await page.goto('/playground/#/preview/sortable-list?lang=en')
  await page.locator('#sort-orientation').click()
  const row = page.locator('[data-key="morning"]')
  // The app changes its row padding at the narrow breakpoint while the contact is held.
  await page.addStyleTag({
    content:
      '@media (max-width: 750px) { [data-key="morning"] { padding-inline: 32px !important; } }',
  })
  const oldWidth = (await row.boundingBox())!.width
  await page.getByRole('button', { name: 'Move later: Morning light', exact: true }).click()
  await expect(page.locator('#sort-order')).toHaveText('coast,morning,blue,home')
  await page.locator('#sort-title').click()
  const h = page.getByRole('button', {
    name: 'Reorder: Morning light — live at the Pavilion',
    exact: true,
  })
  await expect.poll(async () => (await row.boundingBox())!.width).toBeGreaterThan(oldWidth)
  await h.scrollIntoViewIfNeeded()
  const r = (await h.boundingBox())!
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2)
  await page.mouse.down()
  const status = page.getByRole('status').filter({ hasText: /picked up/ })
  await expect(status).toBeAttached()
  await page.setViewportSize({ width: 700, height: 1000 })
  await expect(page.getByRole('status').filter({ hasText: /cancelled/i })).toBeAttached()
  await page.mouse.up()
  await expect(page.locator('#sort-order')).toHaveText('coast,morning,blue,home')
  await h.focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  await expect(page.locator('#sort-order')).toHaveText('morning,coast,blue,home')
  await expect(h).toBeFocused()
})
