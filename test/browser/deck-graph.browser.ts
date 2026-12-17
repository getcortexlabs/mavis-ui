import { expect, test, type Page } from '@playwright/test'

const state = (page: Page) => page.locator('#deck-state')
const card = (page: Page) => page.locator('#controlled-card')
async function counters(page: Page) {
  await page.locator('#read').click()
  const labels = await page.locator('#deck-stats').innerText()
  const [frames, releases, moves, active] = labels.match(/\d+/g)!.map(Number)
  return { frames, releases, moves, active }
}
async function hold(page: Page, distance: number) {
  await card(page).scrollIntoViewIfNeeded()
  const box = (await card(page).boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + distance, y, { steps: 14 })
}
const offset = (page: Page) =>
  card(page).evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41)
test.beforeEach(async ({ page }) => {
  await page.goto('/playground/#/checks/deck?lang=en')
  await expect(card(page)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await expect.poll(() => counters(page)).toMatchObject({ releases: 0, moves: 0, active: 1 })
})

test('one graph release per swipe, app rejection, buttons, RTL and no per-frame callbacks', async ({
  page,
}) => {
  await page.locator('#refuse').click()
  await hold(page, 130)
  await expect.poll(() => offset(page)).toBeGreaterThan(100)
  await page.mouse.up()
  await expect(state(page)).toContainText('forest · 1 request · forest:accept')
  await expect.poll(() => offset(page)).toBeCloseTo(0, 1)
  const first = await counters(page)
  expect(first).toMatchObject({ releases: 1, moves: 0, active: 1 })
  expect(first.frames).toBeGreaterThan(1)
  await page.locator('#refuse').click()
  await page.locator('#controlled').evaluate((el) => el.setAttribute('dir', 'rtl'))
  await hold(page, -130)
  await page.mouse.up()
  await expect(state(page)).toContainText('coast · 2 requests · forest:accept, forest:reject')
  await page.getByRole('button', { name: 'Keep' }).press('Enter')
  await expect(state(page)).toContainText(
    'city · 3 requests · forest:accept, forest:reject, coast:accept',
  )
  expect(await counters(page)).toMatchObject({ releases: 2, moves: 0, active: 1 })
  await page.getByRole('button', { name: 'Pass', exact: true }).press('Space')
  await expect(state(page)).toContainText('null · 4 requests')
  expect(await counters(page)).toMatchObject({ releases: 2, moves: 0, active: 0 })
  await page.locator('#reset').click()
  await expect(card(page)).toBeVisible()
  expect(await counters(page)).toMatchObject({ releases: 2, moves: 0, active: 1 })
})

test('cancel, disable, detach, reattach and switching to the opt-in drag session', async ({
  page,
}) => {
  await card(page).evaluate((el) =>
    el.addEventListener(
      'pointerdown',
      (e) => {
        el.setAttribute('data-pointer', String((e as PointerEvent).pointerId))
      },
      { once: true },
    ),
  )
  await hold(page, 130)
  await expect.poll(() => offset(page)).toBeGreaterThan(100)
  await card(page).evaluate((el) =>
    el.dispatchEvent(
      new PointerEvent('pointercancel', {
        pointerId: Number(el.getAttribute('data-pointer')),
        bubbles: true,
      }),
    ),
  )
  await page.mouse.up()
  await expect.poll(() => offset(page)).toBeCloseTo(0, 1)
  expect(await counters(page)).toMatchObject({ releases: 0, moves: 0, active: 1 })
  await page.locator('#disable').click()
  await hold(page, 140)
  await page.mouse.up()
  await expect(page.getByRole('button', { name: 'Keep' })).toBeDisabled()
  expect(await counters(page)).toMatchObject({ releases: 0, moves: 0, active: 0 })
  await page.locator('#disable').click()
  await page.locator('#toggle').click()
  expect(await counters(page)).toMatchObject({ active: 0 })
  await page.locator('#toggle').click()
  await expect.poll(() => counters(page)).toMatchObject({ releases: 0, moves: 0, active: 1 })
  await hold(page, 140)
  await expect.poll(() => offset(page)).toBeGreaterThan(100)
  await page.mouse.up()
  await expect(state(page)).toContainText('coast · 1 request · forest:accept')
  expect(await counters(page)).toMatchObject({ releases: 1, moves: 0, active: 1 })
  await page.locator('#mode').click()
  await expect(page.getByText('DRAG SESSION')).toBeVisible()
  await hold(page, -140)
  await expect.poll(() => offset(page)).toBeLessThan(-100)
  await page.mouse.up()
  await expect(state(page)).toContainText('city · 2 requests · forest:accept, coast:reject')
  const session = await counters(page)
  expect(session).toMatchObject({ releases: 1, active: 0 })
  expect(session.moves).toBeGreaterThan(1)
})

test('replacing a card during exit invalidates its pending decision', async ({ page }) => {
  await page.getByRole('button', { name: 'Keep' }).evaluate((el) => {
    ;(el as HTMLElement).click()
    document.getElementById('replace')!.click()
  })
  await expect(state(page)).toContainText('city · 0 requests')
  await expect.poll(() => offset(page)).toBeCloseTo(0, 1)
  await hold(page, -140)
  await page.mouse.up()
  await expect(state(page)).toContainText('null · 1 request · city:reject')
  expect(await counters(page)).toMatchObject({ releases: 1, moves: 0, active: 0 })
})

test('a live threshold and release velocity distinguish a slow drag from a flick', async ({
  page,
}) => {
  await page.locator('#threshold').click()
  await expect(page.locator('#threshold')).toHaveText('Threshold 180')
  // Equal displacement and deterministic pointer timestamps, independent of test-runner load.
  // A real pointerdown lets the browser grant capture to the graph.
  async function drag(interval: number, direction = 1) {
    await card(page).scrollIntoViewIfNeeded()
    const box = (await card(page).boundingBox())!
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await card(page).evaluate((el) =>
      el.addEventListener(
        'pointerdown',
        (e) => {
          el.setAttribute('data-pointer', String((e as PointerEvent).pointerId))
          el.setAttribute('data-time', String(e.timeStamp))
        },
        { once: true },
      ),
    )
    await page.mouse.down()
    await card(page).evaluate(
      (el, { x, y, interval, direction }) => {
        const pointerId = Number(el.getAttribute('data-pointer'))
        const start = Number(el.getAttribute('data-time'))
        for (let i = 1; i <= 7; i++) {
          const event = new PointerEvent(i === 7 ? 'pointerup' : 'pointermove', {
            pointerId,
            pointerType: 'mouse',
            buttons: i === 7 ? 0 : 1,
            clientX: x + direction * 20 * Math.min(i, 6),
            clientY: y,
            bubbles: true,
          })
          Object.defineProperty(event, 'timeStamp', { value: start + i * interval })
          el.dispatchEvent(event)
        }
      },
      { x, y, interval, direction },
    )
    await page.mouse.up()
  }
  await drag(50)
  await expect.poll(() => offset(page)).toBeCloseTo(0, 1)
  expect(await counters(page)).toMatchObject({ releases: 1, moves: 0, active: 1 })
  await expect(state(page)).toContainText('forest · 0 requests')
  await drag(10, -1)
  await expect(state(page)).toContainText('coast · 1 request · forest:reject')
  expect(await counters(page)).toMatchObject({ releases: 2, moves: 0, active: 1 })
})

test('vertical movement on the card leaves scrolling to the screen', async ({ page }) => {
  await expect(card(page)).toHaveCSS('touch-action', 'pan-y')
  await card(page).scrollIntoViewIfNeeded()
  const box = (await card(page).boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y - 62, { steps: 10 })
  await page.mouse.up()
  await page.mouse.wheel(0, 120)
  await expect.poll(async () => (await card(page).boundingBox())!.y).toBeLessThan(box.y - 20)
  await expect(state(page)).toContainText('forest · 0 requests')
  expect(await counters(page)).toMatchObject({ releases: 0, moves: 0, active: 1 })
})

test('the bound card, stamp and back layer agree across a busy main thread', async ({ page }) => {
  await hold(page, 44)
  await expect.poll(() => offset(page)).toBeGreaterThan(30)
  const samples = await card(page).evaluate((el) => {
    const pose = () => {
      const matrix = (node: Element) => new DOMMatrixReadOnly(getComputedStyle(node).transform)
      const card = matrix(el)
      const stamp = el.parentElement!.querySelector('.m-swipe-deck-stamp')!
      return {
        x: card.m41,
        tilt: (Math.atan2(card.b, card.a) * 180) / Math.PI,
        stamp: Number(getComputedStyle(stamp).opacity),
        back: matrix(el.previousElementSibling!).m42,
      }
    }
    const before = pose()
    const start = performance.now()
    while (performance.now() - start < 85) {
      /* busy application task during a held contact */
    }
    return [before, pose()]
  })
  for (const sample of samples) {
    const fraction = sample.x / 90
    expect(fraction).toBeGreaterThan(0.3)
    expect(sample.tilt).toBeCloseTo(8 * fraction, 1)
    expect(sample.stamp).toBeCloseTo(fraction, 2)
    expect(sample.back).toBeCloseTo(6 * (1 - fraction), 1)
  }
  await page.mouse.up()
  await expect.poll(() => offset(page)).toBeCloseTo(0, 1)
  expect(await counters(page)).toMatchObject({ releases: 1, moves: 0, active: 1 })
  await expect(state(page)).toContainText('forest · 0 request')
})
