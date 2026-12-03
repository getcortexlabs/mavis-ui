import { expect, test, type Locator, type Page } from '@playwright/test'

test.use({
  viewport: { width: 1440, height: 1100 },
  video: { mode: 'on', size: { width: 1440, height: 1100 } },
})

const preview = '/playground/#/preview/kanban?lang=en'
const card = (page: Page, id: string) => page.locator(`[data-kanban-card="${id}"]`)
const grip = (page: Page, id: string) => page.locator(`[data-kanban-handle="${id}"]`)
const column = (page: Page, id: string) => page.locator(`[data-kanban-column="${id}"]`)
const order = (page: Page) => page.locator('#kanban-order')
const start = 'identity:ideas,editorial:ideas,web:making,print:done'

async function center(locator: Locator) {
  const box = (await locator.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
const offset = (page: Page, id: string) =>
  card(page, id)
    .locator('> .m-box')
    .evaluate((element) => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform)
      return { x: matrix.m41, y: matrix.m42, scale: matrix.a }
    })
const resting = (page: Page, id: string) =>
  expect
    .poll(async () => {
      const { x, y, scale } = await offset(page, id)
      return Math.abs(x) + Math.abs(y) + Math.abs(scale - 1)
    })
    .toBeLessThan(0.01)
async function open(page: Page, url = preview, height = 1100) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.setViewportSize({ width: 1440, height })
  await page.goto(url)
  await grip(page, 'identity').scrollIntoViewIfNeeded()
  await page.evaluate(() => document.fonts.ready)
  await settled(page)
  return errors
}
async function settled(page: Page) {
  await expect(order(page)).toHaveText(start)
  await expect
    .poll(() =>
      page.locator('.m-kanban').evaluate((board) => board.getAnimations({ subtree: true }).length),
    )
    .toBe(0)
}
async function take(page: Page, id: string) {
  const from = await center(grip(page, id))
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  return from
}

const paintedAbove = (page: Page, id: string) =>
  card(page, id).evaluate((card) => {
    const source = card.firstElementChild as HTMLElement
    const previous = source.style.pointerEvents
    source.style.pointerEvents = 'auto'
    try {
      const box = source.getBoundingClientRect()
      const painted = document
        .elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2)
        .map((element) => element.closest('[data-kanban-card]'))
        .find(Boolean)
      return painted === card
    } finally {
      source.style.pointerEvents = previous
    }
  })

test('only the grip drags, and the card stays under the pointer while a gap opens', async ({
  page,
}) => {
  const errors = await open(page)
  const body = await center(card(page, 'identity').getByText('Botanical identity'))
  await page.mouse.move(body.x, body.y)
  await page.mouse.down()
  await page.mouse.move(body.x + 90, body.y + 30, { steps: 6 })
  expect(await offset(page, 'identity')).toEqual({ x: 0, y: 0, scale: 1 })
  await page.mouse.up()

  await take(page, 'print')
  const between = await center(grip(page, 'editorial'))
  await page.mouse.move(between.x, between.y - 30, { steps: 14 })
  const gap = page.locator('[data-kanban-gap]')
  await expect
    .poll(() =>
      page.evaluate(() => {
        const element = document.querySelector('[data-kanban-gap]')
        return {
          column: element?.closest('[data-kanban-column]')?.getAttribute('data-kanban-column'),
          next: element?.nextElementSibling?.getAttribute('data-kanban-card'),
        }
      }),
    )
    .toEqual({ column: 'ideas', next: 'editorial' })
  await expect(gap).toHaveCount(1)
  await page.mouse.move(between.x, between.y - 28)
  await expect
    .poll(async () => {
      const held = await center(grip(page, 'print'))
      return Math.hypot(held.x - between.x, held.y - (between.y - 28))
    })
    .toBeLessThan(6)
  await expect.poll(async () => (await offset(page, 'print')).scale).toBeCloseTo(1.02, 2)
  await page.mouse.up()
  await expect(order(page)).toHaveText('identity:ideas,print:ideas,editorial:ideas,web:making')
  await expect(page.locator('#kanban-result')).toHaveText('print:ideas')
  await expect(gap).toHaveCount(0)
  await resting(page, 'print')
  await expect(grip(page, 'print')).toBeFocused()
  expect(errors).toEqual([])
})

test('the room below a short column accepts a drop, and further down does not', async ({
  page,
}) => {
  const errors = await open(page)
  const done = (await column(page, 'done').boundingBox())!
  await take(page, 'identity')
  await page.mouse.move(done.x + done.width / 2, done.y + done.height + 130, { steps: 14 })
  await expect(page.locator('[data-kanban-gap]')).toHaveCount(0)
  await page.mouse.up()
  await expect(order(page)).toHaveText(start)
  await resting(page, 'identity')

  const body = (await card(page, 'identity').boundingBox())!
  const from = await take(page, 'identity')
  const lift = from.y - (body.y + body.height / 2)
  await page.mouse.move(done.x + done.width / 2, done.y + done.height + 40 + lift, { steps: 14 })
  await expect(page.locator('[data-kanban-gap]')).toHaveCount(1)
  await page.mouse.up()
  await expect(page.locator('#kanban-result')).toHaveText('identity:done')
  await resting(page, 'identity')
  expect(errors).toEqual([])
})

test('a column at capacity rejects the card, which returns to its place', async ({ page }) => {
  const errors = await open(page)
  const making = await center(column(page, 'making'))
  await take(page, 'identity')
  await page.mouse.move(making.x, making.y, { steps: 12 })
  await page.mouse.up()
  await expect(page.locator('#kanban-result')).toHaveText('identity:making')
  const full = await order(page).textContent()
  // Editorial glides up into the gap the first card left; pick it up where it rests.
  await expect
    .poll(() =>
      page.locator('.m-kanban').evaluate((board) => board.getAnimations({ subtree: true }).length),
    )
    .toBe(0)

  await take(page, 'editorial')
  await page.mouse.move(making.x, making.y, { steps: 12 })
  await expect.poll(async () => (await offset(page, 'editorial')).x).toBeGreaterThan(40)
  await expect.poll(() => paintedAbove(page, 'editorial')).toBe(true)
  await expect(page.locator('[data-kanban-gap]')).toHaveCount(0)
  await page.mouse.up()
  await expect(order(page)).toHaveText(full!)
  await resting(page, 'editorial')
  expect(errors).toEqual([])
})

const interrupts = {
  Escape: (page: Page) => page.keyboard.press('Escape'),
  'a window that loses focus': (page: Page) =>
    page.evaluate(() => window.dispatchEvent(new Event('blur'))),
  scrolling: (page: Page) => page.mouse.wheel(0, 60),
  'a locked board': (page: Page) =>
    page.getByRole('switch', { name: 'Lock board' }).evaluate((el: HTMLElement) => el.click()),
}
for (const [name, interrupt] of Object.entries(interrupts))
  test(`${name} cancels the drag and the card returns`, async ({ page }) => {
    const errors = await open(page, preview, name === 'scrolling' ? 620 : 1100)
    await take(page, 'identity')
    const target = await center(column(page, 'done'))
    await page.mouse.move(target.x, target.y, { steps: 10 })
    await expect(page.locator('[data-kanban-gap]')).toHaveCount(1)
    await expect(grip(page, 'identity')).toBeFocused()
    await interrupt(page)
    await expect(page.locator('[data-kanban-gap]')).toHaveCount(0)
    await resting(page, 'identity')
    await page.mouse.up()
    await expect(order(page)).toHaveText(start)
    if (name === 'a locked board') {
      await expect(grip(page, 'identity')).toBeDisabled()
      await page.getByRole('switch', { name: 'Lock board' }).click()
    }
    await grip(page, 'identity').scrollIntoViewIfNeeded()
    await take(page, 'identity')
    const again = await center(column(page, 'done'))
    await page.mouse.move(again.x, again.y, { steps: 10 })
    await page.mouse.up()
    await expect(page.locator('#kanban-result')).toHaveText('identity:done')
    expect(errors).toEqual([])
  })

for (const mode of ['reduced motion', 'animation off'] as const)
  test(`a rejected drop returns at once with ${mode}`, async ({ page }) => {
    if (mode === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' })
    const errors = await open(page)
    if (mode === 'animation off') await page.getByRole('switch', { name: 'Animate layout' }).click()
    const from = await take(page, 'identity')
    await page.mouse.move(from.x + 40, from.y - 160, { steps: 8 })
    await expect.poll(async () => (await offset(page, 'identity')).y).toBeLessThan(-100)
    await page.mouse.up()
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done(null))))
    expect(await offset(page, 'identity')).toEqual({ x: 0, y: 0, scale: 1 })
    await expect(order(page)).toHaveText(start)

    const done = await center(column(page, 'done'))
    await take(page, 'identity')
    await page.mouse.move(done.x, done.y, { steps: 10 })
    await page.mouse.up()
    await expect(page.locator('#kanban-result')).toHaveText('identity:done')
    await resting(page, 'identity')
    expect(errors).toEqual([])
  })

test('leaving the board in the middle of a drag leaves nothing behind', async ({ page }) => {
  const errors = await open(page, '/playground/#/checks/dashboard')
  const done = await center(column(page, 'done'))
  await take(page, 'identity')
  await page.mouse.move(done.x, done.y, { steps: 10 })
  await expect(page.locator('[data-kanban-gap]')).toHaveCount(1)
  await page.locator('#dashboard-next').evaluate((el: HTMLElement) => el.click())
  await expect(page.locator('[data-kanban-card]')).toHaveCount(0)
  await page.mouse.up()
  for (let step = 0; step < 5; step++)
    await page.locator('#dashboard-next').evaluate((el: HTMLElement) => el.click())
  await grip(page, 'identity').scrollIntoViewIfNeeded()
  await settled(page)
  await take(page, 'identity')
  const target = await center(column(page, 'done'))
  await page.mouse.move(target.x, target.y, { steps: 10 })
  await page.mouse.up()
  await expect(page.locator('#kanban-result')).toHaveText('identity:done')
  expect(errors).toEqual([])
})

test('KeepAlive cancels a held card and reconnects fresh drop targets', async ({ page }) => {
  const errors = await open(page, '/playground/#/checks/dashboard')
  for (let round = 0; round < 3; round++) {
    await take(page, 'identity')
    const target = await center(column(page, 'done'))
    await page.mouse.move(target.x, target.y, { steps: 10 })
    await expect(page.locator('[data-kanban-gap]')).toHaveCount(1)
    await page.locator('#dashboard-active').evaluate((el: HTMLElement) => el.click())
    await expect(card(page, 'identity')).toHaveCount(0)
    await page.mouse.up()
    await page.locator('#dashboard-active').click()
    await resting(page, 'identity')
    await expect(order(page)).toHaveText(start)
  }
  await take(page, 'identity')
  const target = await center(column(page, 'done'))
  await page.mouse.move(target.x, target.y, { steps: 10 })
  await page.mouse.up()
  await expect(page.locator('#kanban-result')).toHaveText('identity:done')
  expect(errors).toEqual([])
})

for (const mutation of ['target', 'source', 'replace'])
  test(`removing or replacing ${mutation} cancels stale geometry without committing`, async ({
    page,
  }) => {
    const errors = await open(page, '/playground/#/checks/kanban-lifecycle')
    await take(page, 'identity')
    const target = await center(column(page, 'done'))
    await page.mouse.move(target.x, target.y, { steps: 10 })
    await expect(page.locator('[data-kanban-gap]')).toHaveCount(1)
    await page.locator(`#lifecycle-${mutation}`).evaluate((el: HTMLElement) => el.click())
    await expect(page.locator('[data-kanban-gap]')).toHaveCount(0)
    if (mutation !== 'source') await resting(page, 'identity')
    await page.mouse.up()
    await expect(page.locator('#kanban-moves')).toHaveText('0')
    await page.locator('#lifecycle-reset').click()
    await settled(page)
    await take(page, 'identity')
    const fresh = await center(column(page, 'done'))
    await page.mouse.move(fresh.x, fresh.y, { steps: 10 })
    await page.mouse.up()
    await expect(page.locator('#kanban-moves')).toHaveText('1')
    await expect(order(page)).toContainText('identity:done')
    expect(errors).toEqual([])
  })

test.describe('review recordings', () => {
  for (const language of ['en', 'pt'])
    test(`accepted, refused and cancelled moves in ${language}`, async ({ page }, info) => {
      const errors = await open(page, `/playground/#/preview/kanban?lang=${language}`)
      await take(page, 'editorial')
      let target = await center(card(page, 'web'))
      await page.mouse.move(target.x, target.y, { steps: 18 })
      await expect.poll(() => paintedAbove(page, 'editorial')).toBe(true)
      await page.waitForTimeout(250)
      await page.mouse.up()
      await expect(page.locator('#kanban-result')).toHaveText('editorial:making')
      await resting(page, 'editorial')
      const accepted = await order(page).textContent()
      await take(page, 'identity')
      target = await center(card(page, 'web'))
      await page.mouse.move(target.x, target.y, { steps: 18 })
      await page.waitForTimeout(250)
      await page.mouse.up()
      await resting(page, 'identity')
      await expect(order(page)).toHaveText(accepted!)
      await take(page, 'identity')
      target = await center(column(page, 'done'))
      await page.mouse.move(target.x, target.y, { steps: 18 })
      await expect(page.locator('[data-kanban-gap]')).toHaveCount(1)
      await page.keyboard.press('Escape')
      await page.mouse.up()
      await resting(page, 'identity')
      await expect(order(page)).toHaveText(accepted!)
      await info.attach('final controlled order', { body: accepted!, contentType: 'text/plain' })
      expect(errors).toEqual([])
    })
})

test('Kanban keeps the moving card under its grip as the board widens', async ({ page }) => {
  // Run before the catalog installs any capture listeners. The second observer
  // below runs after the layout owner in the same physical pointerdown.
  await page.addInitScript(() => {
    window.addEventListener(
      'pointerdown',
      (event) => {
        const grip = (event.target as Element).closest<HTMLElement>('[data-kanban-handle="web"]')
        const column = grip?.closest('[data-kanban-column]')
        if (!grip || !column) return
        const matrix = new DOMMatrixReadOnly(getComputedStyle(column).transform)
        const rect = grip.getBoundingClientRect()
        grip.dataset.grab = JSON.stringify({
          dx: event.clientX - (rect.left + rect.width / 2),
          dy: event.clientY - (rect.top + rect.height / 2),
          x: matrix.e,
          y: matrix.f,
        })
      },
      true,
    )
  })
  const errors = await open(page)
  const handle = grip(page, 'web')
  const source = column(page, 'making')
  const destination = column(page, 'done')
  async function waitForLayout(direction: string) {
    await expect
      .poll(() => source.evaluate((node) => getComputedStyle(node.parentElement!).flexDirection))
      .toBe(direction)
    await expect
      .poll(() =>
        source.evaluate((node) => node.parentElement!.getAnimations({ subtree: true }).length),
      )
      .toBe(0)
  }
  await waitForLayout('row')
  const target = (await destination.boundingBox())!
  const settledGrip = (await handle.boundingBox())!
  const contact = {
    x: Math.round(settledGrip.x + settledGrip.width / 2),
    y: Math.round(settledGrip.y + settledGrip.height / 2 + 15),
  }
  await page.setViewportSize({ width: 680, height: 1100 })
  await waitForLayout('column')
  await page.setViewportSize({ width: 1440, height: 1100 })
  // Tap a real moving grip. Capture the actual down point relative to it before
  // the board's pointerdown capture listener can change any layout geometry.
  // Preposition the pointer before the grip passes underneath. Moving it after
  // sampling the frame can miss the moving button on a busy WebKit runner.
  await page.mouse.move(contact.x, contact.y)
  await handle.evaluate(async (handle, point) => {
    const column = handle.closest('[data-kanban-column]') as HTMLElement
    const deadline = performance.now() + 3000
    while (performance.now() < deadline) {
      await new Promise(requestAnimationFrame)
      const rect = handle.getBoundingClientRect()
      const m = new DOMMatrixReadOnly(getComputedStyle(column).transform)
      if (
        getComputedStyle(column.parentElement!).flexDirection !== 'row' ||
        Math.abs(m.f) < 10 ||
        Math.abs(m.f) > 30 ||
        Math.abs(point.y - (rect.top + rect.height / 2)) > 5 ||
        !handle.contains(document.elementFromPoint(point.x, point.y))
      )
        continue
      window.addEventListener(
        'pointerdown',
        (event) => {
          if (!event.composedPath().includes(handle)) return
          const layout = new DOMMatrixReadOnly(getComputedStyle(column).transform)
          handle.dataset.captureEnd = JSON.stringify({ x: layout.e, y: layout.f })
        },
        { capture: true, once: true },
      )
      return
    }
    throw new Error('The responsive column did not present an in-flight translation.')
  }, contact)
  await page.mouse.down()
  const captured = await handle.getAttribute('data-grab')
  expect(captured).toBeTruthy()
  const { dx, dy, ...first } = JSON.parse(captured!)
  const last = JSON.parse((await handle.getAttribute('data-capture-end'))!)
  expect(Math.abs(first.y)).toBeGreaterThan(1)
  // The card deliberately leans under drag. Measure the column independently
  // so that decoration cannot conceal a jump when the layout changes owner.
  const [held, next] = await source.evaluate(async (node) => {
    const position = () => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(node).transform)
      return { x: matrix.e, y: matrix.f }
    }
    const held = position()
    await new Promise(requestAnimationFrame)
    return [held, position()] as const
  })
  // WebKit can advance its compositor between consecutive capture listeners.
  // Check the distance to the measured capture interval, then require the
  // adopted translation to stay still until the pointer moves.
  const vx = last.x - first.x,
    vy = last.y - first.y
  const lengthSquared = vx * vx + vy * vy
  const projection = lengthSquared
    ? ((held.x - first.x) * vx + (held.y - first.y) * vy) / lengthSquared
    : 0
  const t = Math.max(0, Math.min(1, projection))
  expect(Math.hypot(held.x - first.x - t * vx, held.y - first.y - t * vy)).toBeLessThan(0.25)
  expect(Math.hypot(next.x - held.x, next.y - held.y)).toBeLessThan(0.25)
  const x = target.x + target.width / 2,
    y = target.y + target.height / 2
  await page.mouse.move(x, y, { steps: 16 })
  await expect
    .poll(async () => {
      const rect = (await handle.boundingBox())!
      return Math.hypot(rect.x + rect.width / 2 + dx - x, rect.y + rect.height / 2 + dy - y)
    })
    .toBeLessThan(8)
  await page.mouse.up()
  await expect(page.locator('#kanban-result')).toHaveText('web:done')
  await expect(order(page)).toHaveText('identity:ideas,editorial:ideas,print:done,web:done')
  await expect(handle).toBeFocused()
  expect(errors).toEqual([])
  await expect(page.locator('[data-kanban-gap]')).toHaveCount(0)
})
