import { expect, test, type Locator, type Page } from '@playwright/test'

let errors: string[]
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
})
test.afterEach(() => expect(errors).toEqual([]))

const LEAD = 30

async function predictAhead(page: Page) {
  await page.addInitScript((lead) => {
    Object.defineProperty(PointerEvent.prototype, 'getPredictedEvents', {
      configurable: true,
      value(this: PointerEvent) {
        return [
          new PointerEvent('pointermove', {
            clientX: this.clientX - lead,
            clientY: this.clientY,
          }),
        ]
      },
    })
  }, LEAD)
}

async function trackFurthest(target: Locator) {
  await target.evaluate((node) => {
    const state = { furthest: 0 }
    Object.assign(window, { trackedFurthest: state })
    const sample = () => {
      const x = new DOMMatrixReadOnly(getComputedStyle(node).transform).m41
      state.furthest = Math.min(state.furthest, x)
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
}

const furthest = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { trackedFurthest: { furthest: number } }).trackedFurthest.furthest,
  )

const offset = (target: Locator) =>
  target.evaluate((node) => new DOMMatrixReadOnly(getComputedStyle(node).transform).m41)

async function slowDrag(page: Page, target: Locator, distance: number) {
  const box = (await target.boundingBox())!
  const x = box.x + box.width * 0.6,
    y = box.y + Math.min(80, box.height / 2)
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let step = 1; step <= 10; step++) {
    await page.mouse.move(x - (distance * step) / 10, y)
    await page.waitForTimeout(16)
  }
  return { x: x - distance, y }
}

const carousel = '/playground/#/preview/carousel?lang=en'
const slide = (page: Page) => page.getByRole('group', { name: /^Slide 1 \/ 3$/ })

test('surfaces follow the real pointer unless the application turns prediction on', async ({
  page,
}) => {
  await predictAhead(page)
  await page.goto(carousel)
  await page.evaluate(() => document.fonts.ready)
  await trackFurthest(slide(page))
  await slowDrag(page, slide(page), 30)
  await expect.poll(() => offset(slide(page))).toBeCloseTo(-30, 0)
  expect(await furthest(page)).toBeGreaterThan(-31)
  await page.mouse.up()
  await expect.poll(() => offset(slide(page))).toBeCloseTo(0, 0)
  await expect(page.locator('#carousel-value')).toHaveText('explore')
})

test('a predicted carousel leads while moving, returns to a stopped pointer and releases from the real one', async ({
  page,
}) => {
  await predictAhead(page)
  await page.goto(`${carousel}&touch-prediction`)
  await page.evaluate(() => document.fonts.ready)
  await trackFurthest(slide(page))
  await slowDrag(page, slide(page), 30)
  await expect.poll(() => furthest(page)).toBeLessThan(-30 - LEAD + 2)
  await expect.poll(() => offset(slide(page))).toBeCloseTo(-30, 0)
  await page.mouse.up()
  await expect.poll(() => offset(slide(page))).toBeCloseTo(0, 0)
  await expect(page.locator('#carousel-value')).toHaveText('explore')

  await slowDrag(page, slide(page), 60)
  await page.mouse.up()
  await expect(page.locator('#carousel-value')).toHaveText('collect')
})

test('swipe actions and the swipe deck lead with prediction and keep their decisions', async ({
  page,
}) => {
  await predictAhead(page)
  await page.goto('/playground/#/preview/swipe-actions?lang=en&touch-prediction')
  const row = page.locator('#swipe-message')
  const surface = row.locator('xpath=..')
  await trackFurthest(surface)
  await slowDrag(page, row, 40)
  await expect.poll(() => furthest(page)).toBeLessThan(-40 - LEAD + 2)
  await expect.poll(() => offset(surface)).toBeCloseTo(-40, 0)
  await page.mouse.up()
  await expect.poll(() => offset(surface)).toBeCloseTo(0, 0)

  await page.goto('/playground/#/preview/swipe-deck?lang=en&touch-prediction')
  const card = page.locator('#discovery-deck-card')
  await card.scrollIntoViewIfNeeded()
  await trackFurthest(card)
  await slowDrag(page, card, 40)
  await expect.poll(() => furthest(page)).toBeLessThan(-40 - LEAD + 2)
  await expect.poll(() => offset(card)).toBeCloseTo(-40, 0)
  await page.mouse.up()
  await expect.poll(() => offset(card)).toBeCloseTo(0, 0)
  await expect(page.locator('#deck-decisions')).toHaveText('—')
})

test('a predicted toast leads its swipe and stays when the real pointer is short of dismissal', async ({
  page,
}) => {
  await predictAhead(page)
  await page.goto('/playground/#/components/toast?touch-prediction')
  await page.getByRole('button', { name: 'Sem fechar sozinho' }).click()
  const toast = page.locator('.m-toast')
  await expect(toast).toHaveCSS('opacity', '1')
  await expect
    .poll(() =>
      toast.evaluate((node) => new DOMMatrixReadOnly(getComputedStyle(node).transform).isIdentity),
    )
    .toBe(true)
  // The spring can pass through identity before its completion attaches the drag.
  // Vue announces the toast when that entry has finished.
  await expect(page.locator('.m-toast-announcement')).not.toBeEmpty()
  await trackFurthest(toast)
  await slowDrag(page, toast, 50)
  await expect(toast).toHaveAttribute('data-dragging', '')
  await expect.poll(() => furthest(page)).toBeLessThan(-50 - LEAD + 2)
  await expect.poll(() => offset(toast)).toBeCloseTo(-50, 0)
  await page.mouse.up()
  await expect.poll(async () => Math.abs(await offset(toast))).toBeLessThan(1)
  await expect(toast).toHaveCount(1)
})

test('Firefox and WebKit keep following the real pointer with prediction on', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'chromium', 'Chromium supplies real predictions.')
  await page.goto(`${carousel}&touch-prediction`)
  await page.evaluate(() => document.fonts.ready)
  await trackFurthest(slide(page))
  await slowDrag(page, slide(page), 30)
  await expect.poll(() => offset(slide(page))).toBeCloseTo(-30, 0)
  expect(await furthest(page)).toBeGreaterThan(-31)
  await page.mouse.up()
  await expect.poll(() => offset(slide(page))).toBeCloseTo(0, 0)
})
