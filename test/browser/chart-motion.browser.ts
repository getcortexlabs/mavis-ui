import { expect, test, type Page } from '@playwright/test'

const preview = (id: string) => `/playground/#/preview/${id}?lang=en`

/** Reads one value every frame for a while, in the page, so no frame is missed between polls. */
function sample(page: Page, read: string, duration: number) {
  return page.evaluate(
    ([source, ms]) =>
      new Promise<unknown[]>((resolve) => {
        const probe = new Function(`return (${source})()`) as () => unknown
        const values: unknown[] = []
        const start = performance.now()
        const frame = () => {
          values.push(probe())
          if (performance.now() - start < ms) requestAnimationFrame(frame)
          else resolve(values)
        }
        frame()
      }),
    [read, duration] as const,
  )
}
const matrix = (selector: string) =>
  `() => { const el = document.querySelector('${selector}'); if (!el) return null; const m = new DOMMatrixReadOnly(getComputedStyle(el).transform); return [m.m41, m.a] }`

test('a chart traces itself once and data changes never replay the entrance', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(preview('chart'))
  const chart = page.locator('.m-chart')
  await chart.locator('svg path').first().waitFor()
  const entrance = await sample(
    page,
    `() => document.querySelector('.m-chart-plot path')?.getAttribute('stroke-dasharray')`,
    1300,
  )
  expect(entrance.some((value) => value && value !== 'none')).toBe(true)
  expect(entrance.at(-1)).toBe('none')
  await page.getByRole('button', { name: 'Another week', exact: true }).click()
  const update = await sample(
    page,
    `() => [...document.querySelectorAll('.m-chart-plot path')].map((p) => p.getAttribute('stroke-dasharray') + ':' + p.getAttribute('opacity')).join()`,
    700,
  )
  for (const value of update) expect(String(value)).not.toMatch(/\d+(\.\d+)? \d/)
  await expect(chart.getByRole('status')).toHaveText(
    'Seven days of curiosity. Select a day to look closer.',
  )
  expect(errors).toEqual([])
})

test('pointing at a point lifts its series, quiets the other and restores both', async ({
  page,
}) => {
  await page.goto(preview('chart'))
  const chart = page.locator('.m-chart')
  const saves = chart.locator('svg path[stroke]').nth(1)
  await expect.poll(() => saves.getAttribute('stroke-dasharray')).toBe('none')
  const point = (await chart.locator('svg circle').first().boundingBox())!
  await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2)
  await expect(chart.getByRole('status')).toHaveText('Mon · Visits: 18')
  await expect.poll(async () => Number(await saves.getAttribute('opacity'))).toBeLessThan(0.5)
  await expect
    .poll(async () => Number(await chart.locator('svg circle').first().getAttribute('r')))
    .toBeGreaterThan(5)
  await page.mouse.move(2, 2)
  await expect.poll(async () => Number(await saves.getAttribute('opacity'))).toBe(1)
  await expect(page.locator('#chart-value')).toHaveText('—')
})

test('reduced motion draws charts complete from the first frame they are seen', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(preview('chart'))
  await page.locator('.m-chart-plot circle').first().waitFor()
  await expect.poll(() => page.locator('.m-chart-plot circle').first().getAttribute('r')).toBe('3')
  const frames = await sample(
    page,
    `() => [...document.querySelectorAll('.m-chart-plot circle')].every((c) => c.getAttribute('r') === '3')`,
    300,
  )
  expect(frames.every(Boolean)).toBe(true)
})

test('the donut previews a slice under the pointer, selects on click and pulls it out', async ({
  page,
}) => {
  await page.goto(preview('donut-chart'))
  const ring = page.locator('#studio-donut [data-donut-ring]')
  const box = (await ring.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.92, box.y + box.height * 0.5)
  await expect(ring.getByText('Design', { exact: true })).toBeVisible()
  await expect(page.locator('#donut-selection')).toHaveText('none')
  await expect(page.getByRole('button', { name: 'Design · 54 · 54%' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await page.mouse.click(box.x + box.width * 0.92, box.y + box.height * 0.5)
  await expect(page.locator('#donut-selection')).toHaveText('design')
  await expect
    .poll(() =>
      ring
        .locator(':scope > .m-box')
        .evaluateAll((boxes) =>
          boxes.some((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41 > 2),
        ),
    )
    .toBe(true)
  await page.mouse.move(2, 2)
  await page.getByRole('button', { name: 'Research · 28 · 28%' }).focus()
  await expect(ring.getByText('Research', { exact: true })).toBeVisible()
  await expect(page.locator('#donut-selection')).toHaveText('design')
})

test('the sparkline marker pops once and travels with new readings', async ({ page }) => {
  await page.goto(preview('sparkline'))
  const marker = '#studio-sparkline [data-sparkline-marker]'
  await expect
    .poll(() => page.locator(marker).evaluate((el) => getComputedStyle(el).opacity))
    .toBe('1')
  // The pop is a spring; let it settle before checking that new data does not replay it.
  await page.waitForTimeout(900)
  await page.getByRole('button', { name: 'New readings' }).click()
  const frames = await sample(
    page,
    `() => Number(getComputedStyle(document.querySelector('${marker}')).opacity)`,
    600,
  )
  expect(Math.min(...frames.map(Number))).toBeGreaterThan(0.99)
})

test('a gauge marks the climb into a serious zone once, never the way back', async ({ page }) => {
  await page.goto(preview('gauge'))
  const meter = page.getByRole('meter', { name: 'Weekly balance' })
  await expect(meter).toHaveAttribute('aria-valuetext', '72% · Balanced')
  await page.waitForTimeout(1200)
  const dial = '[data-gauge-dial]'
  const [climb] = await Promise.all([
    sample(page, matrix(dial), 700),
    page.getByRole('button', { name: 'Say yes to everything' }).click(),
  ])
  await expect(meter).toHaveAttribute('aria-valuetext', '98% · Overbooked')
  expect(climb.some((value) => Math.abs((value as number[])[0]!) > 0.5)).toBe(true)
  await page.waitForTimeout(600)
  const [down] = await Promise.all([
    sample(page, matrix(dial), 600),
    page.getByRole('button', { name: 'In the flow' }).click(),
  ])
  for (const value of down) expect(Math.abs((value as number[])[0]!)).toBeLessThan(0.5)
})

test('the heatmap waits until it is seen, then lights up; reduced motion shows it at once', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 260 })
  await page.goto(preview('heatmap'))
  const cell = page.locator('#studio-heatmap button[aria-pressed]').last()
  await cell.waitFor({ state: 'attached' })
  await page.waitForTimeout(700)
  const paint = () => cell.evaluate((el) => Number(getComputedStyle(el.parentElement!).opacity))
  expect(await paint()).toBe(0)
  await cell.scrollIntoViewIfNeeded()
  await expect.poll(paint).toBe(1)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(preview('heatmap'))
  await page.locator('#studio-heatmap').scrollIntoViewIfNeeded()
  const first = page.locator('#studio-heatmap button[aria-pressed]').first()
  await expect
    .poll(() => first.evaluate((el) => Number(getComputedStyle(el.parentElement!).opacity)))
    .toBe(1)
})
