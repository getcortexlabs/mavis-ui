import { expect, test, type Locator, type Page } from '@playwright/test'

const preview = (id: string) => `/playground/#/preview/${id}?lang=en`

function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

/** Samples a value every frame for `ms` while `action` runs. */
async function sample<T>(locator: Locator, read: string, ms: number, action: () => Promise<void>) {
  await locator.evaluate(
    (element, { read, ms }) => {
      const samples: unknown[] = []
      ;(window as unknown as { __samples: unknown[] }).__samples = samples
      const start = performance.now()
      const measure = new Function('element', `return ${read}`) as (el: Element) => unknown
      const tick = () => {
        samples.push(measure(element))
        if (performance.now() - start < ms) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    },
    { read, ms },
  )
  await action()
  await locator.page().waitForTimeout(ms + 50)
  return (await locator
    .page()
    .evaluate(() => (window as unknown as { __samples: unknown[] }).__samples)) as T[]
}
const angle = `(() => { const style = getComputedStyle(element); const m = new DOMMatrixReadOnly(style.transform); return Math.atan2(m.b, m.a) * 180 / Math.PI + (parseFloat(style.rotate) || 0) })()`
const shift = `(() => { const style = getComputedStyle(element); return new DOMMatrixReadOnly(style.transform).m41 + (parseFloat(style.translate) || 0) })()`

test('a new notification rings the bell, and reading everything lets the dots go out in turn', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto(preview('notification-center'))
  const bell = page.locator('.m-notification-center .m-icon').first()
  const swing = await sample<number>(bell, angle, 700, () =>
    page.getByRole('button', { name: 'Receive an invitation' }).click(),
  )
  expect(Math.max(...swing.map(Math.abs))).toBeGreaterThan(3)
  await expect(page.locator('.m-notification-center [aria-label="Unread: 3"]')).toBeVisible()
  await expect(page.getByText('A new invitation', { exact: true })).toBeVisible()
  const dots = page.locator('[data-unread-dot]')
  await expect(dots).toHaveCount(4)
  const opacity = (id: string) =>
    `+getComputedStyle(document.querySelector('[data-unread-dot="${id}"]')).opacity`
  const fading = await sample<[number, number]>(
    dots.first(),
    `[${opacity('new-0')}, ${opacity('feedback')}]`,
    900,
    () => page.getByRole('button', { name: 'Mark all as read' }).click(),
  )
  const firstOut = fading.findIndex(([first]) => first < 0.5)
  const lastOut = fading.findIndex(([, last]) => last < 0.5)
  expect(firstOut).toBeGreaterThanOrEqual(0)
  expect(lastOut).toBeGreaterThan(firstOut)
  await expect
    .poll(() =>
      dots.evaluateAll((elements) =>
        elements.every((e) => getComputedStyle(e).visibility === 'hidden'),
      ),
    )
    .toBe(true)
  await expect(page.locator('.m-notification-center [aria-label="Unread: 0"]')).toBeVisible()
  expect(errors).toEqual([])
})

test('masonry tiles rise in reading order when the collection first comes into view', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.setViewportSize({ width: 1200, height: 1000 })
  await page.addInitScript(() => {
    const seen = new Map<string, number>()
    const id = (tile: Element) => tile.querySelector('[id^="masonry-"]')?.id ?? ''
    ;(window as unknown as { __tiles: () => number[] }).__tiles = () =>
      [...document.querySelectorAll('[data-masonry-tile]')].map((e) => seen.get(id(e)) ?? -1)
    const start = performance.now()
    const tick = () => {
      for (const tile of document.querySelectorAll('[data-masonry-tile]'))
        if (!seen.has(id(tile)) && +getComputedStyle(tile).opacity > 0.9)
          seen.set(id(tile), performance.now() - start)
      if (performance.now() - start < 4000) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  await page.goto(preview('masonry'))
  await expect
    .poll(() =>
      page.evaluate(() => {
        const times = (window as unknown as { __tiles: () => number[] }).__tiles()
        return times.length === 6 && !times.includes(-1)
      }),
    )
    .toBe(true)
  const times = await page.evaluate(() =>
    (window as unknown as { __tiles: () => number[] }).__tiles(),
  )
  const tops = await page
    .locator('[data-masonry-tile]')
    .evaluateAll((tiles) => tiles.map((t) => t.getBoundingClientRect().top))
  const first = tops.indexOf(Math.min(...tops)),
    last = tops.indexOf(Math.max(...tops))
  expect(times[last]).toBeGreaterThan(times[first]!)
  const editor = page.getByRole('textbox', { name: 'A thought to keep' })
  await editor.fill('Kept')
  await page.getByRole('button', { name: 'Reverse collection' }).click()
  await expect(editor).toHaveValue('Kept')
  expect(errors).toEqual([])
})

test('a paged range arrives from the side it came from and the current time is decoration', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.setViewportSize({ width: 1200, height: 1200 })
  await page.goto(preview('scheduler'))
  const now = page.locator('[data-scheduler-now]')
  await expect(now).toHaveCount(1)
  await expect(now.locator('[aria-hidden="true"]').first()).toBeAttached()
  await expect(page.getByRole('button', { name: /^Morning field walk ·/ }).first()).toBeVisible()
  const event = () =>
    page
      .locator('[data-workspace-cell]')
      .filter({ has: page.getByRole('button', { name: /^Print workshop ·/ }) })
      .last()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  const start = await event().evaluate(
    (element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m41,
  )
  expect(start).toBeGreaterThan(0)
  await expect
    .poll(() => event().evaluate((element) => getComputedStyle(element).transform))
    .toMatch(/none|matrix\(1, 0, 0, 1, 0, 0\)/)
  await expect(now).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a full column shakes its count while a card hovers it, and the held card leans', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.setViewportSize({ width: 1440, height: 1100 })
  await page.goto('/playground/#/preview/kanban?lang=en')
  const grip = page.locator('[data-kanban-handle="identity"]')
  await grip.scrollIntoViewIfNeeded()
  await page.evaluate(() => document.fonts.ready)
  const still = () =>
    expect
      .poll(() =>
        page
          .locator('.m-kanban')
          .evaluate((board) => board.getAnimations({ subtree: true }).length),
      )
      .toBe(0)
  await still()
  const making = page.locator('[data-kanban-column="making"]')
  const count = making.locator('.m-kanban-count')
  await expect(count).toHaveText('1 / 2')
  const from = (await grip.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  const card = page.locator('[data-kanban-card="identity"] > .m-box')
  await page.mouse.move(from.x + from.width / 2 + 4, from.y + from.height / 2 + 12, { steps: 3 })
  await page.waitForTimeout(80)
  const leaning = await sample<number>(card, angle, 600, async () => {
    const target = (await making.boundingBox())!
    await page.mouse.move(target.x + target.width / 2, target.y + 120, { steps: 8 })
  })
  expect(Math.max(...leaning.map(Math.abs))).toBeGreaterThan(0.5)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect
    .poll(() => card.evaluate((element) => getComputedStyle(element).transform))
    .toMatch(/none|matrix\(1, 0, 0, 1, 0, 0\)/)
  await page.locator('[data-kanban-handle="editorial"]').focus()
  await page.keyboard.press('ArrowRight')
  await expect(count).toHaveText('2 / 2')
  await expect(making.getByText('At capacity', { exact: true })).toBeVisible()
  await grip.scrollIntoViewIfNeeded()
  await still()
  const again = (await grip.boundingBox())!
  await page.mouse.move(again.x + again.width / 2, again.y + again.height / 2)
  await page.mouse.down()
  const shaking = await sample<number>(count, shift, 600, async () => {
    const target = (await making.boundingBox())!
    await page.mouse.move(target.x + target.width / 2, target.y + 160, { steps: 6 })
  })
  expect(Math.max(...shaking.map(Math.abs))).toBeGreaterThan(1)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(page.locator('#kanban-order')).toContainText('identity:ideas')
  expect(errors).toEqual([])
})
