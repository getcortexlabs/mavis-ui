import { expect, test, type Page } from '@playwright/test'

const preview = (id: string) => `/playground/#/preview/${id}?lang=en`
function errors(page: Page) {
  const list: string[] = []
  page.on('pageerror', (error) => list.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') list.push(message.text())
  })
  return list
}
/** Watches the first element matching `selector` every frame while `act` runs, even one that appears later. */
async function watch(page: Page, selector: string, act: () => Promise<void>, duration = 900) {
  await page.evaluate(
    ({ selector, duration }) => {
      const record = { seen: false, min: 1, max: 1, opacity: 1 }
      ;(window as unknown as { __moment: typeof record }).__moment = record
      const until = performance.now() + duration
      const tick = () => {
        const element = document.querySelector(selector)
        if (element) {
          const style = getComputedStyle(element)
          const scale = new DOMMatrix(style.transform).a
          record.seen = true
          record.min = Math.min(record.min, scale)
          record.max = Math.max(record.max, scale)
          record.opacity = Math.min(record.opacity, Number(style.opacity))
        }
        if (performance.now() < until) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    },
    { selector, duration },
  )
  await act()
  await page.waitForTimeout(duration + 50)
  return page.evaluate(
    () =>
      (
        window as unknown as {
          __moment: { seen: boolean; min: number; max: number; opacity: number }
        }
      ).__moment,
  )
}

test('number flow marks the direction of each change without touching its name', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto(preview('number-flow'))
  const value = page.locator('#flow-revenue')
  const mark = page.locator('.m-number-flow-trend:has(#flow-revenue) .m-icon')
  await expect(mark).toHaveCount(0)
  const rise = await watch(page, '.m-number-flow-trend:has(#flow-revenue) .m-icon', () =>
    page.getByRole('button', { name: 'New orders', exact: true }).click(),
  )
  expect(rise.seen).toBe(true)
  expect(rise.min).toBeLessThan(0.9)
  await expect(mark).toHaveCount(1)
  await expect(mark).toHaveAttribute('aria-hidden', 'true')
  const up = await mark.textContent()
  await expect(value).toHaveAttribute('aria-label', 'Revenue: $13,856.75')
  await page.getByRole('button', { name: 'Refund', exact: true }).click()
  await expect(mark).not.toHaveText(up!)
  await expect(value).toHaveAttribute('aria-label', 'Revenue: $13,608.00')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const still = await watch(page, '.m-number-flow-trend:has(#flow-revenue) .m-icon', () =>
    page.getByRole('button', { name: 'New orders', exact: true }).click(),
  )
  expect(still.min).toBeGreaterThan(0.99)
  await expect(mark).toHaveText(up!)
  expect(failures).toEqual([])
})

test('color preview picks a legible ink, bumps on a swatch and pops the chosen dot', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto(preview('color-picker'))
  const ink = page.locator('.m-color-preview .m-text').first()
  await expect(ink).toHaveText('Aa')
  const light = page.getByRole('button', { name: '#E6C88EFF', exact: true })
  const flood = await watch(page, '.m-box:has(> .m-color-preview)', () => light.click())
  expect(flood.max).toBeGreaterThan(1.005)
  await expect(ink).toHaveCSS('color', 'rgb(17, 17, 17)')
  await expect(page.locator('.m-color-preview')).toContainText('#E6C88EFF')
  const dark = page.getByRole('button', { name: '#213A32FF', exact: true })
  await dark.evaluate((element) => element.setAttribute('data-swatch', 'dark'))
  const dot = await watch(page, '[data-swatch="dark"] .m-box', () => dark.click())
  expect(dot.min).toBeLessThan(0.9)
  await expect(ink).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(page.locator('#color-value')).toHaveText('#213A32FF')
  await page.getByRole('slider', { name: 'Opacity', exact: true }).fill('40')
  await expect(page.locator('.m-color-preview')).toContainText('#213A3266')
  expect(failures).toEqual([])
})

test('animated text can land with a lift and follow another line after a delay', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto(preview('animated-text'))
  await expect(page.locator('#animated-caption')).toHaveText(
    'A little movement. A different feeling.',
  )
  const lift = await watch(
    page,
    '.m-box:has(> #animated-phrase)',
    () => page.getByRole('button', { name: 'Next phrase', exact: true }).click(),
    1800,
  )
  expect(lift.seen).toBe(true)
  expect(lift.max).toBeGreaterThan(1.005)
  await expect(page.locator('#animated-phrase')).toHaveText('Follow the unexpected.')
  await page.getByRole('switch', { name: 'Land with a lift' }).click()
  await expect(page.locator('.m-box:has(> #animated-phrase)')).toHaveCount(0)
  await expect(page.locator('#animated-phrase')).toHaveText('Follow the unexpected.')
  expect(failures).toEqual([])
})

test('marquee fades its edges only while it moves', async ({ page }) => {
  const failures = errors(page)
  await page.goto(preview('marquee'))
  const host = page.locator('#reminder-marquee-track').locator('..')
  const mask = () => host.evaluate((element) => getComputedStyle(element).maskImage)
  expect(await mask()).toBe('none')
  const play = page.getByRole('button', { name: 'Play motion', exact: true })
  await expect(play.locator('.m-icon')).toHaveAttribute('aria-hidden', 'true')
  await play.click()
  await page.mouse.move(0, 0)
  await expect.poll(mask).toContain('linear-gradient')
  await expect(page.getByRole('button', { name: 'Pause motion', exact: true })).toBeVisible()
  await page.getByRole('switch', { name: 'Fade the edges' }).click()
  await expect.poll(mask).toBe('none')
  await page.getByRole('switch', { name: 'Fade the edges' }).click()
  await expect.poll(mask).toContain('linear-gradient')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(mask).toBe('none')
  expect(failures).toEqual([])
})

test('time readout shows the part of the day and pops when it changes', async ({ page }) => {
  const failures = errors(page)
  await page.goto(preview('time-picker'))
  await page.getByRole('button', { name: 'Choose time', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Meeting time', exact: true })
  const glyph = dialog.locator('.m-time-day-part')
  await expect(glyph).toHaveCount(1)
  await expect(glyph).toHaveAttribute('aria-hidden', 'true')
  const day = await glyph.textContent()
  await dialog.getByRole('combobox', { name: 'Hour', exact: true }).selectOption({ label: '10' })
  await expect(glyph).toHaveText(day!)
  await dialog.getByRole('combobox', { name: 'Hour', exact: true }).selectOption({ label: '05' })
  const pop = await watch(page, '.m-time-day-part', async () => {
    await dialog
      .getByRole('combobox', { name: 'Period', exact: true })
      .selectOption({ label: 'PM' })
  })
  expect(pop.min).toBeLessThan(0.9)
  await expect(glyph).not.toHaveText(day!)
  await expect(page.locator('#time-value')).toHaveText('09:30')
  expect(failures).toEqual([])
})
