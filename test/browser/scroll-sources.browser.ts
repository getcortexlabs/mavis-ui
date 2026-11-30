import { test, expect } from '@playwright/test'

test('fixed rows and a horizontal MScreen drive declared numeric surface links', async ({
  page,
}) => {
  await page.goto('/playground/#/checks/scroll-sources?lang=en')
  const marker = page.locator('#sources-marker')
  const position = () =>
    marker.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41)
  await page.locator('#sources-jump').click()
  await expect.poll(position).toBeCloseTo(96, 0)
  await page.locator('#sources-reset').click()
  await expect.poll(position).toBeCloseTo(0, 0)
  await page.locator('#sources-toggle').click()
  const screen = page.locator('#sources-screen')
  for (const direction of ['ltr', 'rtl']) {
    await screen.evaluate((el, dir) => {
      el.setAttribute('dir', dir)
      el.scrollLeft = dir === 'rtl' ? -120 : 120
    }, direction)
    await expect
      .poll(async () => {
        const [a, b] = await Promise.all([
          position(),
          page
            .locator('#sources-peer')
            .evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41),
        ])
        return a > 0 && Math.abs(a - b) < 1
      })
      .toBe(true)
  }
  await screen.evaluate((el) => {
    el.setAttribute('dir', 'ltr')
    el.scrollLeft = 0
  })
  await page.locator('#sources-toggle').click()
  await expect.poll(position).toBeCloseTo(0, 0)
})
