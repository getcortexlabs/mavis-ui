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
