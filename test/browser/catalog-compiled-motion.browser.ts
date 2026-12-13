import { expect, test, type Page } from '@playwright/test'

const route = '/playground/#/showcase/horizons?lang=en'

type Samples = { kinds: string[]; offsets: number[] }

function recordHeading(page: Page) {
  return page.addInitScript(() => {
    const kinds = new Set<string>()
    const offsets: number[] = []
    const record = () => {
      const heading = document.querySelector('.horizons-heading')
      if (heading) {
        offsets.push(new DOMMatrixReadOnly(getComputedStyle(heading).transform).m42)
        for (const animation of heading.getAnimations())
          kinds.add(animation instanceof CSSAnimation ? 'css' : 'script')
      }
      ;(window as unknown as { heading: Samples }).heading = { kinds: [...kinds], offsets }
      requestAnimationFrame(record)
    }
    requestAnimationFrame(record)
  })
}

const recorded = (page: Page) =>
  page.evaluate(() => (window as unknown as { heading: Samples }).heading)

test('the Horizons heading enters from compiled CSS, not from the runtime', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await recordHeading(page)
  await page.goto(route)
  await expect(page.locator('#horizons-next')).toBeEnabled()
  await page
    .locator('.horizons-heading')
    .evaluate((heading) =>
      Promise.all(heading.getAnimations().map((animation) => animation.finished)),
    )
  const entrance = await recorded(page)
  expect(entrance.kinds).toEqual(['css'])
  expect(Math.max(...entrance.offsets)).toBeGreaterThan(0)
  const rest = await page.locator('.horizons-heading').evaluate((heading) => ({
    offset: new DOMMatrixReadOnly(getComputedStyle(heading).transform).m42,
    animations: heading.getAnimations().map((animation) => ({
      css: animation instanceof CSSAnimation,
      state: animation.playState,
    })),
  }))
  expect(rest.offset).toBeCloseTo(0, 2)
  expect(rest.animations).toEqual([{ css: true, state: 'finished' }])
  expect(errors).toEqual([])
})

test('reduced motion presents the Horizons heading in place', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await recordHeading(page)
  await page.goto(route)
  await expect(page.locator('#horizons-next')).toBeEnabled()
  const entrance = await recorded(page)
  expect(entrance.kinds.filter((kind) => kind !== 'css')).toEqual([])
  expect(entrance.offsets.length).toBeGreaterThan(0)
  expect(entrance.offsets.every((offset) => Math.abs(offset) < 0.01)).toBe(true)
  await expect(page.locator('.horizons-heading')).toHaveCSS('opacity', '1')
})
