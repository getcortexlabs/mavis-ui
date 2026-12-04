import { expect, test } from '@playwright/test'

test('one contact moves the first of 1,000 measured stops to the end', async ({ page }) => {
  await page.goto('/playground/#/checks/windowed-order?lang=en')
  const list = page.locator('#visit-order')
  const grip = list.getByRole('button', { name: 'Move 1', exact: true })
  const first = await grip.elementHandle()
  const start = (await grip.boundingBox())!
  const box = (await list.boundingBox())!
  const x = start.x + start.width / 2
  await page.mouse.move(x, start.y + start.height / 2)
  await page.mouse.down()
  await expect(
    page
      .locator('[aria-live=polite][aria-atomic=true]')
      .filter({ hasText: /picked up|moved|cancelled|dropped/ }),
  ).toContainText('picked up')
  await page.mouse.move(x, box.y + box.height - 3, { steps: 6 })
  await expect(list.getByRole('button', { name: 'Move 1000', exact: true })).toBeVisible({
    timeout: 18000,
  })
  expect(
    await first!.evaluate((el) => el.isConnected && el.getAttribute('aria-label') === 'Move 1'),
  ).toBe(true)
  expect(await list.getByRole('listitem').count()).toBeLessThan(18)
  await expect(
    page
      .locator('[aria-live=polite][aria-atomic=true]')
      .filter({ hasText: /picked up|moved|cancelled|dropped/ }),
  ).toContainText('1000 of 1000')
  await page.mouse.up()
  await expect(page.locator('#route-order')).toHaveText('2 … 999, 1000, 1')
  await expect(page.locator('#route-commits')).toHaveText('1')
})

test('offscreen moves use logical keys; keyboard and data replacement cancel a pending move', async ({
  page,
}) => {
  await page.goto('/playground/#/checks/windowed-order?lang=en')
  await page.locator('#advance-last').click()
  await expect(page.locator('#route-order')).toHaveText('1 … 998, 1000, 999')
  const list = page.locator('#visit-order')
  const grip = list.getByRole('button', { name: 'Move 1', exact: true })
  await grip.focus()
  await page.keyboard.press('Space')
  await expect(
    page
      .locator('[aria-live=polite][aria-atomic=true]')
      .filter({ hasText: /picked up|moved|cancelled|dropped/ }),
  ).toContainText('picked up')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Escape')
  await expect(page.locator('#route-commits')).toHaveText('1')
  await page.keyboard.press('Space')
  await expect(
    page
      .locator('[aria-live=polite][aria-atomic=true]')
      .filter({ hasText: /picked up|moved|cancelled|dropped/ }),
  ).toContainText('picked up')
  await page.locator('#reset-order').evaluate((el) => (el as HTMLElement).click())
  await expect(
    page
      .locator('[aria-live=polite][aria-atomic=true]')
      .filter({ hasText: /picked up|moved|cancelled|dropped/ }),
  ).toContainText('cancelled')
  await page.keyboard.press('Enter')
  await expect(page.locator('#route-commits')).toHaveText('0')
  await page.goto('/playground/#/checks/replacements')
  await expect(page.locator('#visit-order')).toHaveCount(0)
})
