import { expect, test } from '@playwright/test'

test('gallery returns to a live keyed page and focuses a fallback after deletion', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/showcase/gallery?lang=en')
  await page.locator('[data-open-photo="photo-0"]').click()
  await expect(page.locator('#gallery-status')).toHaveText('completed')
  await page.locator('#gallery-zoom').click()
  await expect(page.locator('#gallery-zoom')).toHaveText('100%')
  await page.locator('#gallery-zoom').click()
  await expect(page.locator('#gallery-zoom')).toHaveText('200%')
  await page.locator('#gallery-reorder').click()
  await page.locator('#gallery-back').click()
  await expect(page.locator('#gallery-viewer')).toHaveCount(0)
  await expect(page.locator('#gallery-status')).toHaveText('completed')
  await expect(page.locator('[data-open-photo="photo-0"]')).toBeFocused()
  await page.locator('[data-open-photo="photo-0"]').click()
  await expect(page.locator('#gallery-status')).toHaveText('completed')
  await page.locator('#gallery-delete').click()
  await page.locator('#gallery-back').click()
  await expect(page.locator('#gallery-heading')).toBeFocused()
  await expect(page.locator('[data-open-photo="photo-0"]')).toHaveCount(0)
  await expect(page.locator('#gallery-error')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('glass keeps child actions interactive and haptics report browser capability', async ({
  page,
}) => {
  await page.goto('/playground/#/showcase/gallery?lang=en')
  await page.locator('#gallery-glass').click()
  await expect(page.locator('#gallery-glass-backend')).toHaveText(/css-backdrop-filter|solid/)
  await page.locator('#gallery-haptic').click()
  await expect(page.locator('#gallery-feedback')).toHaveText(
    /^(vibration|none): (requested|unavailable|blocked|disabled)$/,
  )
  await page.emulateMedia({ forcedColors: 'active' })
  await page.locator('#gallery-glass').click()
  await expect(page.locator('#gallery-glass-backend')).toHaveText('solid')
})

test('interactive return commits an application route once', async ({ page }) => {
  await page.goto('/playground/#/showcase/passage?lang=en')
  await page.locator('#passage-travel').click()
  await expect(page.locator('#passage-status')).toHaveText('completed')
  await page.locator('#passage-edge-back').click()
  await expect(page).not.toHaveURL(/story=coast/)
  await expect(page.locator('#passage-detail')).toHaveCount(0)
})

test('gallery accepts a real pointer dismissal after opening its decoded image', async ({
  page,
}) => {
  await page.goto('/playground/#/showcase/gallery?lang=en')
  await page.locator('[data-open-photo="photo-1"]').click()
  await expect(page.locator('#gallery-status')).toHaveText('completed')
  const viewer = page.locator('#gallery-viewer')
  await viewer.scrollIntoViewIfNeeded()
  const box = (await viewer.boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + 120
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + 230, { steps: 12 })
  await page.mouse.up()
  await expect(viewer).toHaveCount(0)
  await expect(page.locator('[data-open-photo="photo-1"]')).toBeFocused()
  await expect(page.locator('#gallery-error')).toHaveCount(0)
})
