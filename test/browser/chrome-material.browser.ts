import { expect, test, type Locator } from '@playwright/test'

async function contrastOverContent(bar: Locator) {
  return bar.evaluate((element) => {
    const rgb = (color: string) => color.match(/[\d.]+/g)!.map(Number)
    const luminance = (color: number[]) =>
      color.reduce((sum, channel, i) => {
        const value = channel / 255
        return (
          sum +
          [0.2126, 0.7152, 0.0722][i]! *
            (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
        )
      }, 0)
    const [r, g, b, alpha = 1] = rgb(getComputedStyle(element).backgroundColor)
    const ink = luminance(rgb(getComputedStyle(element.querySelector('h1')!).color).slice(0, 3))
    return Math.min(
      ...[0, 255].map((under) => {
        const surface = luminance(
          [r!, g!, b!].map((channel) => channel * alpha + under * (1 - alpha)),
        )
        return (Math.max(surface, ink) + 0.05) / (Math.min(surface, ink) + 0.05)
      }),
    )
  })
}

test('scrollable glass bars keep their controls, contrast preference and keyboard dismissal', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/showcase/glass?lang=en')
  const bar = page.locator('#walks-bar')
  const trigger = page.getByRole('button', { name: 'Actions', exact: true })
  await expect(bar).toHaveClass(/m-chrome-glass/)
  await expect(page.getByRole('navigation', { name: 'Trail lists' })).toBeVisible()
  await expect(bar).toHaveCSS('opacity', '1')
  expect(await contrastOverContent(bar)).toBeGreaterThanOrEqual(4.5)
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Actions' })
  await expect(dialog.getByRole('button', { name: 'Save ridge trail' })).toBeFocused()
  await expect(dialog.locator('.m-chrome-glass')).toHaveCount(3)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await page.getByRole('button', { name: 'Switch theme' }).click()
  await expect(bar).toBeVisible()
  expect(await contrastOverContent(bar)).toBeGreaterThanOrEqual(4.5)
  await page.emulateMedia({ contrast: 'more' })
  await expect(page.locator('.m-chrome-glass')).toHaveCount(0)
  await expect(bar).toBeVisible()
  await page.emulateMedia({ contrast: 'no-preference' })
  await expect(bar).toHaveClass(/m-chrome-glass/)
  expect(errors).toEqual([])
})
