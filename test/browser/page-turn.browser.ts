import { expect, test, type Page, type Locator } from '@playwright/test'
test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})
async function swipe(page: Page, panel: Locator, distance = -148) {
  await expect(panel).toBeVisible()
  await panel.scrollIntoViewIfNeeded()
  await expect.poll(() => panel.evaluate((el) => el.style.touchAction)).toBe('pan-y')
  const box = (await panel.boundingBox())!
  const x = box.x + box.width * (distance < 0 ? 0.78 : 0.22)
  const y = box.y + (box.height > 300 ? 80 : 16)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + distance, y + 2, { steps: 12 })
  await expect(panel.locator(':scope > [inert]')).toHaveCount(1, { timeout: 2000 })
  await page.mouse.up()
  await expect(panel.locator(':scope > [inert]')).toHaveCount(0)
}
test('swiping a tab skips disabled choices and accepts trackpad input', async ({ page }) => {
  await page.goto('/playground/#/checks/tabs')
  const panel = page.locator('#checked-tabs [data-mavis-pages]')
  await swipe(page, panel)
  await expect(page.getByRole('tabpanel')).toContainText('Panel: string 0')
  await swipe(page, panel)
  await expect(page.getByRole('tabpanel')).toContainText('Panel: string long')
  await panel.hover()
  await page.mouse.wheel(-185, 0)
  await expect(page.getByRole('tabpanel')).toContainText('Panel: string 0')
})
test('paging from a date button changes month without selecting a date', async ({ page }) => {
  await page.goto('/playground/#/checks/date')
  await page.getByRole('button', { name: 'Choose date: Departure', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Departure', exact: true })
  await expect(dialog.locator('[data-date="2024-02-29"]')).toBeFocused()
  await swipe(page, dialog.locator('[data-mavis-pages]'))
  await expect(dialog.locator('[data-date="2024-03-29"]')).toBeVisible()
  await expect(dialog).toBeVisible()
})
test('the photo pages at rest and pans when magnified', async ({ page }) => {
  await page.goto('/playground/#/preview/image-viewer?lang=en')
  await page.getByRole('button', { name: 'Above the clouds', exact: true }).click()
  const dialog = page.getByRole('dialog')
  const zoom = dialog.getByRole('button', { name: 'Zoom in', exact: true })
  await expect(zoom).toBeEnabled()
  const panel = dialog.locator('[data-mavis-pages]')
  await swipe(page, panel)
  await expect(dialog.getByRole('status')).toContainText('2 / 3')
  await zoom.click()
  await expect(dialog.getByRole('button', { name: /150%/ })).toBeVisible()
  const box = (await panel.boundingBox())!
  await page.mouse.move(box.x + 210, box.y + 120)
  await page.mouse.down()
  await page.mouse.move(box.x + 45, box.y + 120, { steps: 10 })
  await page.mouse.up()
  await expect(dialog.getByRole('status')).toContainText('2 / 3')
})

test('a veto and an editor drag preserve the controlled tab', async ({ page }) => {
  await page.goto('/playground/#/checks/tabs')
  await page.locator('#reject').click()
  const panel = page.locator('#checked-tabs [data-mavis-pages]')
  await swipe(page, panel)
  await expect(page.getByRole('tabpanel')).toContainText('Panel: number 0')
  await expect(page.getByText('Changes: 1', { exact: true })).toBeVisible()
  const editor = panel.locator('input')
  const box = (await editor.boundingBox())!
  await page.mouse.move(box.x + 200, box.y + 12)
  await page.mouse.down()
  await page.mouse.move(box.x + 22, box.y + 12, { steps: 12 })
  await page.mouse.up()
  await expect(page.getByText('Changes: 1', { exact: true })).toBeVisible()
})
