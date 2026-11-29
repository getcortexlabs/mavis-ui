import { expect, test } from '@playwright/test'

for (const width of [390, 1100]) {
  test(`heatmap cells fit their calendar slots at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/playground/#/preview/heatmap?lang=pt')
    const chart = page.locator('#studio-heatmap')
    for (const label of ['set', 'out', 'nov', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'])
      await expect(chart.getByText(label, { exact: true })).toBeVisible()
    const days = chart.locator('button[aria-pressed]')
    await expect(days).toHaveCount(91)
    // The first sight lights the cells up in a wave; measure the settled calendar.
    await expect
      .poll(() =>
        days.evaluateAll((elements) =>
          elements.every((el) => el.getBoundingClientRect().width === 28),
        ),
      )
      .toBe(true)
    const bounds = await days.evaluateAll((elements) =>
      elements.map((el) => {
        const rect = el.getBoundingClientRect()
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
      }),
    )
    for (const a of bounds) {
      expect(a.width).toBe(28)
      expect(a.height).toBe(28)
      for (const b of bounds.filter((b) => b !== a))
        expect(
          a.x + a.width <= b.x ||
            b.x + b.width <= a.x ||
            a.y + a.height <= b.y ||
            b.y + b.height <= a.y,
        ).toBe(true)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    // Selecting a day outside the initial narrow viewport scrolls the calendar, not the page.
    await days.last().click()
    await expect(page.locator('#heatmap-value')).toHaveText('2026-11-30')
    await expect(days.last()).toHaveAttribute('aria-pressed', 'true')
    expect(await page.evaluate(() => window.scrollX)).toBe(0)
  })
}

test('theme and data changes preserve the selected day and repaint the scale', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground/#/preview/heatmap?lang=en')
  const day = page.getByRole('button', { name: '2026-09-02: 7', exact: true })
  await day.click()
  const paint = () => day.evaluate((el) => getComputedStyle(el.parentElement!).backgroundColor)
  const light = await paint()
  await page.goto('/playground/#/preview/heatmap?lang=en&theme=midnight')
  await expect(day).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(paint).not.toBe(light)
  await page.getByRole('button', { name: 'Another chapter' }).click()
  await expect(page.locator('#heatmap-value')).toHaveText('2026-09-02')
  await expect(page.getByRole('button', { name: '2026-09-02: 10', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})
