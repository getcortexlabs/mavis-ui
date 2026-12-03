import { expect, test, type Locator, type Page } from '@playwright/test'

const matrix = (element: Locator) =>
  element.evaluate((node) => {
    const value = new DOMMatrix(getComputedStyle(node).transform)
    return { x: value.m41, y: value.m42, scale: value.a, rotate: Math.atan2(value.b, value.a) }
  })
const opacity = (element: Locator) =>
  element.evaluate((node) => Number(getComputedStyle(node).opacity))
function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}
type Reading = 'opacity' | 'scale' | 'scaleY' | 'x' | 'distance' | 'rotate'
/**
 * Reads a value on every frame while `action` runs and for `ms` afterwards, so a check of the
 * middle of a motion never depends on how quickly a loaded machine answers a poll.
 */
async function during(
  page: Page,
  selector: string,
  reading: Reading,
  action: () => Promise<unknown>,
  ms = 1400,
) {
  await page.evaluate(
    ({ selector, reading, ms }) => {
      const values: number[] = []
      Object.assign(window, { samples: values, sampled: false })
      let start: number | undefined
      const step = (now: number) => {
        start ??= now
        const node = document.querySelector(selector)
        if (node) {
          const style = getComputedStyle(node)
          const value = new DOMMatrix(style.transform)
          values.push(
            reading === 'opacity'
              ? Number(style.opacity)
              : reading === 'scale'
                ? value.a
                : reading === 'scaleY'
                  ? value.d
                  : reading === 'x'
                    ? value.m41
                    : reading === 'distance'
                      ? Math.hypot(value.m41, value.m42)
                      : Math.atan2(value.b, value.a),
          )
        }
        if (now - start < ms) requestAnimationFrame(step)
        else (window as unknown as { sampled?: boolean }).sampled = true
      }
      requestAnimationFrame(step)
    },
    { selector, reading, ms },
  )
  await action()
  await page.waitForFunction(() => (window as unknown as { sampled?: boolean }).sampled === true)
  return page.evaluate(() => (window as unknown as { samples: number[] }).samples)
}

test('timeline entries arrive once as they scroll into view', async ({ page }) => {
  const errors = watchErrors(page)
  await page.setViewportSize({ width: 390, height: 420 })
  await page.goto('/playground/#/preview/timeline?lang=en')
  const entries = page.locator('.m-timeline-entry')
  await expect(entries).toHaveCount(4)
  await expect.poll(() => opacity(entries.first())).toBe(1)
  const last = entries.last()
  await expect.poll(() => opacity(last)).toBe(0)
  await last.scrollIntoViewIfNeeded()
  await expect.poll(() => opacity(last)).toBeGreaterThan(0)
  await expect.poll(() => opacity(last)).toBe(1)
  await page.waitForTimeout(800)
  await page.mouse.wheel(0, -2000)
  await page.waitForTimeout(150)
  await last.scrollIntoViewIfNeeded()
  expect(await opacity(last)).toBe(1)
  expect(errors).toEqual([])
})

test('timeline skips arrivals under reduced motion, ripples a new current step and draws a new line', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 420 })
  await page.goto('/playground/#/preview/timeline?lang=en')
  const entries = page.locator('.m-timeline-entry')
  await expect(entries).toHaveCount(4)
  expect(await opacity(entries.last())).toBe(1)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 390, height: 1400 })
  const approve = () => page.getByRole('button', { name: 'Approve and continue' }).click()
  const line = await during(
    page,
    '.m-timeline-entry:nth-child(4) .m-timeline-connector',
    'scaleY',
    approve,
  )
  expect(Math.min(...line)).toBeLessThan(0.5)
  expect(line.at(-1)).toBeCloseTo(1, 2)
  const launch = entries.filter({ hasText: 'Ready for the world' })
  await expect(launch).toContainText('In progress')
  await page.getByRole('button', { name: 'Start again' }).click()
  await expect(entries).toHaveCount(4)
  const ring = await during(
    page,
    '.m-timeline-entry:nth-child(4) .m-timeline-ring',
    'opacity',
    approve,
  )
  expect(Math.max(...ring)).toBeGreaterThan(0.1)
  expect(ring.at(-1)).toBe(0)
  await expect(entries).toHaveCount(5)
  await expect.poll(() => opacity(entries.last())).toBe(1)
  expect(errors).toEqual([])
})

for (const direction of ['ltr', 'rtl'] as const) {
  test(`a growing timeline entry holds its leading edges and the command keeps focus in ${direction}`, async ({
    page,
  }) => {
    const errors = watchErrors(page)
    await page.setViewportSize({ width: 390, height: 1400 })
    await page.goto('/playground/#/preview/timeline?lang=en')
    await page
      .locator('#timeline-card')
      .evaluate((card, dir) => card.setAttribute('dir', dir), direction)
    const entries = page.locator('.m-timeline-entry')
    await expect(entries).toHaveCount(4)
    const launch = entries.filter({ hasText: 'Ready for the world' })
    await expect.poll(() => opacity(launch)).toBe(1)
    const before = await launch.evaluate((node) => node.getBoundingClientRect())
    const command = page.getByRole('button', { name: 'Approve and continue' })
    await command.focus()
    await page.evaluate((dir) => {
      const node = [...document.querySelectorAll('.m-timeline-entry')].find((entry) =>
        entry.textContent?.includes('Ready for the world'),
      )!
      const focused = document.activeElement
      const frames: { top: number; start: number; focused: boolean }[] = []
      Object.assign(window, { timelineSamples: frames, sampled: false })
      let start: number | undefined
      function sample(now: number) {
        start ??= now
        const box = node.getBoundingClientRect()
        frames.push({
          top: box.top,
          start: dir === 'rtl' ? box.right : box.left,
          focused: document.activeElement === focused,
        })
        if (now - start < 1000) requestAnimationFrame(sample)
        else (window as unknown as { sampled: boolean }).sampled = true
      }
      requestAnimationFrame(sample)
    }, direction)
    await command.press('Enter')
    await expect(entries).toHaveCount(5)
    await page.waitForFunction(() => (window as unknown as { sampled?: boolean }).sampled === true)
    const frames = await page.evaluate(
      () =>
        (
          window as unknown as {
            timelineSamples: { top: number; start: number; focused: boolean }[]
          }
        ).timelineSamples,
    )
    expect(frames.every((sample) => sample.focused)).toBe(true)
    expect(Math.max(...frames.map((sample) => Math.abs(sample.top - before.top)))).toBeLessThan(1)
    const inlineStart = direction === 'rtl' ? before.right : before.left
    expect(Math.max(...frames.map((sample) => Math.abs(sample.start - inlineStart)))).toBeLessThan(
      1,
    )
    const after = await launch.evaluate((node) => node.getBoundingClientRect())
    expect(after.height).toBeGreaterThan(before.height + 10)
    await page.getByRole('button', { name: 'Start again' }).click()
    await expect(entries).toHaveCount(4)
    const timeline = page.locator('.m-timeline')
    const card = timeline.locator('xpath=..')
    const gap =
      (await card.getByRole('button', { name: 'Approve and continue' }).boundingBox())!.y -
      (await timeline.boundingBox())!.y -
      (await timeline.boundingBox())!.height
    expect(gap).toBeGreaterThan(0)
    expect(errors).toEqual([])
  })
}

test('a sorted column flips its arrow with a spring and the selection count bumps', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/data-table?lang=en')
  const sort = page.getByRole('button', { name: 'Collection', exact: true })
  const arrow = sort.locator('.m-icon')
  await sort.click()
  await expect(page.locator('th[aria-sort="ascending"]')).toHaveCount(1)
  await expect.poll(async () => (await matrix(arrow)).scale).toBeCloseTo(1, 2)
  const turn = await during(page, 'th[aria-sort] .m-icon', 'rotate', () => sort.click())
  await expect(page.locator('th[aria-sort="descending"]')).toHaveCount(1)
  expect(turn.some((value) => Math.abs(value) > 0.3 && Math.abs(value) < 2.8)).toBe(true)
  expect(Math.abs(turn.at(-1)!)).toBeCloseTo(Math.PI, 2)
  const tally = page.locator('.m-data-table-tally')
  await expect(tally).toHaveText('None selected')
  const bump = await during(page, '.m-data-table-tally', 'scale', () =>
    page.getByRole('checkbox', { name: 'Select Fern' }).check(),
  )
  await expect(tally).toHaveText('1 selected')
  expect(Math.max(...bump)).toBeGreaterThan(1.01)
  expect(bump.at(-1)).toBeCloseTo(1, 2)
  await expect(page.locator('tr[data-selected="true"] td').first()).toHaveCSS(
    'transition-property',
    'background-color',
  )
  expect(errors).toEqual([])
})

test('a tree branch opens its children one after another and its choice pops a mark', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/tree-view?lang=en')
  const arrival = await during(
    page,
    '.m-box:has(> [aria-label="Insights"])',
    'opacity',
    () => page.getByRole('button', { name: 'Research: Collapsed' }).click(),
    2600,
  )
  const interviews = page.getByRole('treeitem', { name: 'Interviews', exact: true })
  await expect(interviews).toBeVisible()
  expect(Math.min(...arrival)).toBeLessThan(0.9)
  expect(arrival.at(-1)).toBe(1)
  const mark = interviews.locator('.m-icon').last()
  await expect(mark).toHaveCSS('visibility', 'hidden')
  await interviews.getByRole('button', { name: 'Interviews' }).click()
  await expect(interviews).toHaveAttribute('aria-selected', 'true')
  await expect(mark).toHaveCSS('visibility', 'visible')
  await expect.poll(async () => (await matrix(mark)).scale).toBeCloseTo(1, 2)
  expect(errors).toEqual([])
})

test('tree children skip their arrival under reduced motion and a focused row is never moving', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground/#/preview/tree-view?lang=en')
  await page.getByRole('button', { name: 'Research: Collapsed' }).click()
  const insights = page.getByRole('treeitem', { name: 'Insights', exact: true })
  await expect(insights).toBeVisible()
  expect(await opacity(insights.locator('xpath=..'))).toBe(1)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByRole('button', { name: 'Research: Expanded' }).click()
  await expect(insights).toHaveCount(0)
  const research = page.getByRole('treeitem', { name: 'Research', exact: true })
  await research.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  const interviews = page.getByRole('treeitem', { name: 'Interviews', exact: true })
  await expect(interviews).toBeFocused()
  expect(await opacity(interviews.locator('xpath=..'))).toBe(1)
  expect((await matrix(interviews.locator('xpath=..'))).y).toBe(0)
})

test('tree select turns its chevron and stages new rows', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/tree-select?lang=en')
  await page.locator('#studio-tree-select').getByRole('button').first().click()
  const expand = page.getByRole('button', { name: 'Expand: Brand identity' })
  const chevron = expand.locator('.m-icon')
  expect((await matrix(chevron)).rotate).toBe(0)
  await expand.click()
  await expect(page.getByRole('button', { name: 'Collapse: Brand identity' })).toBeVisible()
  await expect
    .poll(
      async () =>
        (
          await matrix(
            page.getByRole('button', { name: 'Collapse: Brand identity' }).locator('.m-icon'),
          )
        ).rotate,
    )
    .toBeCloseTo(Math.PI / 2, 2)
  await expect(page.getByRole('checkbox', { name: 'Color systems' })).toBeVisible()
  expect(errors).toEqual([])
})

test('multi select chips pop in and leave through the list', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/multi-select?lang=en')
  await page.getByRole('button', { name: /^Extras/ }).click()
  await page.getByRole('checkbox', { name: 'Gift wrapping' }).check()
  await page.getByRole('button', { name: 'Done' }).last().click()
  const remove = page.getByRole('button', { name: 'Remove: Gift wrapping' })
  await expect(remove).toBeVisible()
  const cell = page.locator('.m-chip', { has: remove }).locator('xpath=..')
  await expect.poll(async () => (await matrix(cell)).scale).toBeCloseTo(1, 2)
  await remove.click()
  await expect(remove).toHaveCount(0)
  await expect(page.locator('[data-jolt-layout-exit]')).toHaveCount(1)
  await expect(page.locator('[data-jolt-layout-exit]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Remove: Frame' }).click()
  await expect(page.locator('[data-jolt-layout-exit]')).toHaveCount(1)
  await expect(page.locator('[data-jolt-layout-exit]')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a repeated tag shakes the tag already there and the editor keeps focus', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/tag-input?lang=en')
  const editor = page.getByRole('textbox', { name: 'Photo tags' })
  await editor.fill('Sunset,')
  const sunset = page.locator('.m-chip', { hasText: 'Sunset' })
  await expect(sunset).toBeVisible()
  await expect.poll(async () => (await matrix(sunset.locator('xpath=..'))).scale).toBeCloseTo(1, 2)
  const shake = await during(page, '.m-box:has(> .m-chip [aria-label="Remove 35mm"])', 'x', () =>
    editor.fill('35MM,'),
  )
  await expect(editor).toHaveValue('')
  expect(Math.max(...shake.map(Math.abs))).toBeGreaterThan(1)
  expect(shake.at(-1)).toBe(0)
  await expect(editor).toBeFocused()
  await page.getByRole('button', { name: 'Remove Sunset' }).click()
  await expect(page.locator('[data-jolt-layout-exit]')).toHaveCount(1)
  await expect(page.locator('[data-jolt-layout-exit]')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('moved items close their gap and arrive in the other list', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/transfer-list?lang=en')
  await page.getByRole('checkbox', { name: 'Compass' }).check()
  await page.getByRole('checkbox', { name: 'Water bottle' }).check()
  const cell = (name: string) =>
    page.getByRole('checkbox', { name }).locator('xpath=ancestor::div[contains(@class,"m-box")][1]')
  const arrival = await during(
    page,
    '.m-transfer-list .m-box:has(> .m-checkbox input[aria-label="Water bottle"])',
    'distance',
    () => page.getByRole('button', { name: 'Pack selected' }).click(),
  )
  await expect(page.locator('#transfer-values')).toHaveText('camera, compass, water')
  expect(Math.max(...arrival)).toBeGreaterThan(8)
  expect(arrival.at(-1)).toBeCloseTo(0, 1)
  expect(await opacity(cell('Compass'))).toBe(1)
  expect(await opacity(cell('Camera'))).toBe(1)
  await expect(page.locator('.m-transfer-list').getByText('3', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('range handles show their value, the band thickens while held and ticks mark the steps', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/range-slider?lang=en')
  const lower = page.getByRole('slider', { name: /Minimum/ }).first()
  const bubble = page.locator('.m-range-bubble').first()
  const band = page.locator('.m-range-band').first()
  expect(await opacity(bubble)).toBe(0)
  await lower.focus()
  await page.keyboard.down('ArrowRight')
  await expect(lower).toHaveAttribute('data-active', '')
  await expect.poll(() => opacity(bubble)).toBe(1)
  await expect(bubble).toHaveText('$ 225')
  await expect.poll(async () => (await matrix(band)).scale).toBeCloseTo(1, 2)
  await expect
    .poll(() => band.evaluate((n) => new DOMMatrix(getComputedStyle(n).transform).d))
    .toBeCloseTo(1.75, 2)
  await page.keyboard.up('ArrowRight')
  await expect.poll(() => opacity(bubble)).toBe(0)
  await expect(page.locator('.m-range-ticks i')).toHaveCount(14)
  await expect(page.locator('.m-range-ticks i[data-passed]')).toHaveCount(2)
  expect(errors).toEqual([])
})
