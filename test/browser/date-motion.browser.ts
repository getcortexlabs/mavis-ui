import { expect, test, type Locator, type Page } from '@playwright/test'

function errors(page: Page) {
  const list: string[] = []
  page.on('pageerror', (error) => list.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') list.push(message.text())
  })
  return list
}
/** Samples one element every frame while `act` runs: the largest offsets and lowest opacity. */
async function sample(locator: Locator, act: () => Promise<void>, duration = 700) {
  await locator.evaluate((element, duration) => {
    const record = { x: 0, y: 0, scale: 1, opacity: 1 }
    ;(window as unknown as { __flight: typeof record }).__flight = record
    const until = performance.now() + duration
    const tick = () => {
      const style = getComputedStyle(element)
      const matrix = new DOMMatrix(style.transform)
      record.x = Math.max(record.x, Math.abs(matrix.e))
      record.y = Math.max(record.y, Math.abs(matrix.f))
      record.scale = Math.min(record.scale, matrix.a)
      record.opacity = Math.min(record.opacity, Number(style.opacity))
      if (performance.now() < until) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, duration)
  await act()
  await locator.page().waitForTimeout(duration + 50)
  return locator.page().evaluate(
    () =>
      (
        window as unknown as {
          __flight: { x: number; y: number; scale: number; opacity: number }
        }
      ).__flight,
  )
}
const day = (page: Page, name: RegExp) => page.getByRole('button', { name })

test('calendar months slide and roll, today is marked, and a range previews then fills', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto('/playground/#/preview/calendar?lang=en')
  const today = day(page, /Friday, 6 November 2026/)
  await expect(today).toHaveAttribute('aria-current', 'date')
  await expect(today.locator('.m-date-today')).toHaveCount(1)
  await expect(page.locator('[aria-current="date"]')).toHaveCount(1)

  await day(page, /Friday, 20 November/).click()
  await expect(page.locator('#calendar-value')).toHaveText('2026-11-20 / …')
  await day(page, /Wednesday, 25 November/).hover()
  await expect(day(page, /Monday, 23 November/)).toHaveAttribute('data-tone', 'preview')
  await expect(day(page, /Friday, 27 November/)).toHaveAttribute('data-tone', 'none')
  const fill = day(page, /Thursday, 26 November/).locator('.m-date-day-fill')
  const popped = await sample(fill, () => day(page, /Thursday, 26 November/).click())
  await expect(page.locator('#calendar-value')).toHaveText('2026-11-20 / 2026-11-26')
  expect(popped.scale).toBeLessThan(0.9)
  await expect(day(page, /Monday, 23 November/)).toHaveAttribute('data-tone', 'band')
  await expect(day(page, /Friday, 20 November/)).toHaveAttribute('data-edge', 'start')
  await expect(fill).toHaveCSS('opacity', '1')

  const grid = page.getByRole('grid')
  const heading = page.getByRole('heading', { name: 'November 2026' })
  const title = await sample(heading, async () => {})
  expect(title.y).toBe(0)
  const slide = await sample(grid, () =>
    page.getByRole('button', { name: 'Next month', exact: true }).click(),
  )
  await expect(page.getByRole('heading', { name: 'December 2026' })).toBeVisible()
  expect(slide.x).toBeGreaterThan(4)
  expect(slide.opacity).toBeLessThan(1)
  const rolled = await sample(page.getByRole('heading', { name: 'December 2026' }), () =>
    page.getByRole('button', { name: 'Previous month', exact: true }).click(),
  )
  expect(rolled.y).toBeGreaterThan(2)
  await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible()
  expect(failures).toEqual([])
})

test('a refused range shakes the calendar while its value, focus and alert stay exact', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto('/playground/#/preview/calendar?lang=en')
  await day(page, /Monday, 16 November/).click()
  const frame = page.locator('.m-calendar > .m-box')
  const shake = await sample(frame, () => day(page, /Thursday, 19 November/).click())
  expect(shake.x).toBeGreaterThan(2)
  await expect(page.locator('#calendar-value')).toHaveText('2026-11-16 / …')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(day(page, /Thursday, 19 November/)).toBeFocused()
  await expect
    .poll(async () => frame.evaluate((e) => getComputedStyle(e).transform))
    .toMatch(/none|matrix\(1, 0, 0, 1, 0, 0\)/)
  expect(failures).toEqual([])
})

test('a refused date shakes only its own field and keeps the draft and focus', async ({ page }) => {
  const failures = errors(page)
  await page.goto('/playground/#/preview/date-picker?lang=en')
  const field = page.getByRole('textbox', { name: 'Workshop date', exact: true })
  const wrapper = page.locator('.m-box').filter({ has: field })
  await field.click()
  await field.fill('11/1')
  const calm = await sample(wrapper, async () => {}, 200)
  expect(calm.x).toBe(0)
  const shake = await sample(wrapper, () => field.fill('11/15/2026'))
  expect(shake.x).toBeGreaterThan(2)
  await expect(field).toHaveValue('11/15/2026')
  await expect(field).toBeFocused()
  await expect(page.getByText('This date is unavailable.')).toBeVisible()
  await expect(page.getByText('Selected date: 2026-11-12')).toBeVisible()
  expect(failures).toEqual([])
})

test('the range picker previews the band from the start while choosing the end', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto('/playground/#/preview/date-range-picker?lang=en')
  const end = page.getByRole('textbox', { name: 'Travel dates · End', exact: true })
  await end.fill('')
  await page.getByRole('button', { name: 'Choose date: Travel dates · End' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: /Thursday, 19 November/ }).hover()
  await expect(dialog.getByRole('button', { name: /Monday, 16 November/ })).toHaveAttribute(
    'data-tone',
    'preview',
  )
  await expect(dialog.getByRole('button', { name: /Friday, 6 November/ })).toHaveAttribute(
    'aria-current',
    'date',
  )
  await dialog.getByRole('button', { name: /Thursday, 19 November/ }).click()
  await expect(end).toHaveValue('2026-11-19')
  expect(failures).toEqual([])
})

test('the time readout rolls with the choice and stays out of the accessibility tree', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto('/playground/#/preview/time-picker?lang=en')
  await page.getByRole('button', { name: 'Choose time', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Meeting time', exact: true })
  const readout = dialog.locator('[aria-hidden="true"]').filter({ hasText: ':' }).first()
  const hour = readout.locator('.m-text').first()
  await expect(hour).toHaveText('9')
  await expect(readout).toContainText('30')
  const rolled = await sample(hour, async () => {
    await dialog.getByRole('combobox', { name: 'Hour' }).selectOption('11')
  })
  expect(rolled.y).toBeGreaterThan(2)
  await expect(hour).toHaveText('11')
  await expect(dialog.getByRole('combobox', { name: 'Hour' })).toHaveValue('11')

  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(dialog).toBeHidden()
  const field = page.getByRole('textbox', { name: 'Meeting time', exact: true })
  const wrapper = page.locator('.m-box').filter({ has: field })
  const shake = await sample(wrapper, () => field.fill('7:00 AM'))
  expect(shake.x).toBeGreaterThan(2)
  await expect(field).toHaveValue('7:00 AM')
  await expect(page.locator('#time-value')).toHaveText('09:30')
  expect(failures).toEqual([])
})

test('calendar and pickers keep still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground/#/preview/calendar?lang=en')
  const slide = await sample(page.getByRole('grid'), () =>
    page.getByRole('button', { name: 'Next month', exact: true }).click(),
  )
  expect(slide.x).toBeLessThan(1)
  await page.goto('/playground/#/preview/date-picker?lang=en')
  const field = page.getByRole('textbox', { name: 'Workshop date', exact: true })
  const shake = await sample(page.locator('.m-box').filter({ has: field }), () =>
    field.fill('11/15/2026'),
  )
  expect(shake.x).toBeLessThan(1)
})
