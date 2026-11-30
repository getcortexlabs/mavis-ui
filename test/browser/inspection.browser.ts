import { test, expect } from '@playwright/test'
test('declared inspection controls, samples and repeated semantic drag remain scoped', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/checks/inspection?lang=en')
  await page.locator('#inspect-start').click()
  await page.locator('#inspect-seek').click()
  await expect(page.locator('#inspect-sample')).toContainText('computed-style')
  await expect(page.locator('#inspect-collector')).toHaveText('catalog-inspection')
  await page.locator('#inspect-stop').click()
  await page.locator('#inspect-tune').click()
  await expect(page.locator('#inspect-code')).toContainText('"duration":800')
  await page.locator('#inspect-remount').click()
  await expect(page.locator('#inspect-tile')).toHaveCount(0)
  await expect(page.locator('#inspect-seek')).toBeDisabled()
  await page.locator('#inspect-remount').click()
  await page.locator('#inspect-start').click()
  await page.locator('#inspect-seek').click()
  for (let i = 0; i < 2; i++) {
    await page.locator('#inspect-replay').click()
    await expect(page.locator('#inspect-outcome')).toHaveText('3/3 · 0 resources')
  }
  await page.locator('#inspect-measure').click()
  await expect(page.locator('#inspect-cost')).toContainText('64 reads')
  await page.locator('#inspect-disconnect').click()
  await expect(page.locator('#inspect-collector')).toHaveText('catalog-inspection · active')
  await page.goto('/playground/#/showcase')
  expect(errors).toEqual([])
})
