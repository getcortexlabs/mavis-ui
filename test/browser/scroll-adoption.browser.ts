import { expect, test, type Locator, type Page } from '@playwright/test'

function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

async function scrollTo(scroll: Locator, top: number) {
  await scroll.evaluate((el, top) => {
    el.scrollTop = top
    el.dispatchEvent(new Event('scroll'))
  }, top)
}

/** Vertical translations applied to the header's boxes, excluding identity. */
const translations = (scroll: Locator) =>
  scroll.evaluate((el) =>
    [...el.parentElement!.querySelectorAll<HTMLElement>('.m-box')]
      .filter((node) => !el.contains(node) || node === el)
      .map((node) => new DOMMatrix(getComputedStyle(node).transform).f)
      .filter((value) => Math.abs(value) > 0.5)
      .map((value) => Math.round(value)),
  )

async function openHeader(page: Page) {
  await page.goto('/playground/#/preview/collapsible-header?lang=en')
  const scroll = page.getByRole('region', { name: 'Above the everyday.', exact: true })
  await expect(scroll.locator('[data-jolt-header-spacer]')).toHaveCount(1)
  return scroll
}

test('a keyed prepend keeps the visible stop exactly where it was', async ({ page }) => {
  const errors = watchErrors(page)
  const scroll = await openHeader(page)
  await scrollTo(scroll, 420)
  await expect.poll(() => scroll.evaluate((el) => el.scrollTop)).toBeGreaterThan(400)
  const anchor = page.locator('#stop-3')
  const top = () =>
    anchor.evaluate(
      (node) =>
        node.getBoundingClientRect().top -
        node.closest('[role="region"]')!.getBoundingClientRect().top,
    )
  const before = await top()
  const scrolled = await scroll.evaluate((el) => el.scrollTop)
  await page.getByRole('button', { name: 'Insert a stop', exact: true }).click()
  await expect(page.locator('#stop-7')).toHaveCount(1)
  await expect.poll(() => scroll.evaluate((el) => el.scrollTop)).toBeGreaterThan(scrolled + 40)
  expect(Math.abs((await top()) - before)).toBeLessThan(2)
  expect(errors).toEqual([])
})

test('switching itineraries replaces the scroll source and binds the header again', async ({
  page,
}) => {
  const errors = watchErrors(page)
  const scroll = await openHeader(page)
  await scrollTo(scroll, 120)
  await expect.poll(() => translations(scroll)).toContain(-120)
  await scrollTo(scroll, 400)
  await page.getByRole('radio', { name: 'Coast', exact: true }).click()
  const coast = page.getByRole('region', { name: 'Where the tide turns.', exact: true })
  await expect(coast).toHaveCount(1)
  await expect.poll(() => coast.evaluate((el) => el.scrollTop)).toBeLessThan(2)
  await expect(coast.locator('[data-jolt-header-spacer]')).toHaveCount(1)
  await expect(page.getByText('Low tide walk', { exact: true })).toHaveCount(1)
  await scrollTo(coast, 120)
  await expect.poll(() => translations(coast)).toContain(-120)
  await page.getByRole('radio', { name: 'Mountains', exact: true }).click()
  await expect(page.getByText('First light', { exact: true })).toHaveCount(1)
  expect(errors).toEqual([])
})

for (const reduced of [false, true])
  test(`structural header motion follows scroll${reduced ? ' under reduced motion; parallax settles' : ' with parallax'}`, async ({
    page,
  }) => {
    const errors = watchErrors(page)
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' })
    const scroll = await openHeader(page)
    await scrollTo(scroll, 150)
    await expect.poll(() => translations(scroll)).toContain(-150)
    expect((await translations(scroll)).some((value) => value > 0)).toBe(!reduced)
    expect(errors).toEqual([])
  })

test('header, top action and remeasurement share one scroll observation', async ({ page }) => {
  await page.addInitScript(() => {
    const counts = new WeakMap<EventTarget, number>()
    ;(window as unknown as { scrollListeners: (target: EventTarget) => number }).scrollListeners = (
      target,
    ) => counts.get(target) ?? 0
    const add = EventTarget.prototype.addEventListener
    const remove = EventTarget.prototype.removeEventListener
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      if (type === 'scroll' && listener) counts.set(this, (counts.get(this) ?? 0) + 1)
      return add.call(this, type, listener, options)
    }
    EventTarget.prototype.removeEventListener = function (type, listener, options) {
      if (type === 'scroll' && listener) counts.set(this, Math.max(0, (counts.get(this) ?? 0) - 1))
      return remove.call(this, type, listener, options)
    }
  })
  const errors = watchErrors(page)
  const scroll = await openHeader(page)
  const listeners = () =>
    scroll.evaluate((el) =>
      (window as unknown as { scrollListeners: (target: EventTarget) => number }).scrollListeners(
        el,
      ),
    )
  await scrollTo(scroll, 200)
  const baseline = await listeners()
  for (let round = 0; round < 3; round++) {
    await page.getByRole('button', { name: 'Change header size', exact: true }).click()
    await expect(scroll.locator('[data-jolt-header-spacer]')).toHaveCount(1)
  }
  await scrollTo(scroll, 0)
  await scrollTo(scroll, 350)
  expect(await listeners()).toBeLessThanOrEqual(baseline)
  expect(errors).toEqual([])
})

test('switching the edition mid-refresh drops the outgoing request without a stale commit', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/refresh-control?lang=en')
  const refresh = page.getByRole('button', { name: 'Refresh', exact: true })
  await expect(refresh).toBeEnabled()
  await refresh.click()
  await expect(page.locator('[data-refresh-mark]')).toHaveAttribute(
    'data-refresh-mark',
    'refreshing',
  )
  await page.getByRole('button', { name: 'Switch edition', exact: true }).click()
  await page.waitForTimeout(1300)
  await expect(page.locator('#refresh-edition')).toHaveText('Edition 1')
  await expect(page.locator('[data-refresh-mark]')).toHaveAttribute('data-refresh-mark', 'idle')
  await refresh.click()
  await expect(page.locator('#refresh-edition')).toHaveText('Edition 2')
  expect(errors).toEqual([])
})

test('leaving the page mid-refresh releases the header without errors', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/refresh-control?lang=en')
  const refresh = page.getByRole('button', { name: 'Refresh', exact: true })
  await expect(refresh).toBeEnabled()
  await refresh.click()
  await page.goto('/playground/#/preview/button?lang=en')
  await page.waitForTimeout(1300)
  await page.goBack()
  await expect(page.locator('#refresh-edition')).toHaveText('Edition 1')
  await expect(page.locator('[data-refresh-mark]')).toHaveAttribute('data-refresh-mark', 'idle')
  const again = page.getByRole('button', { name: 'Refresh', exact: true })
  await expect(again).toBeEnabled()
  await again.click()
  await expect(page.locator('#refresh-edition')).toHaveText('Edition 2')
  expect(errors).toEqual([])
})

for (const [policy, media, parallax] of [
  ['always', 'no-preference', false],
  ['never', 'reduce', true],
] as const)
  test(`an app reduced-motion policy (${policy}) reaches the header: structure follows scroll, parallax ${parallax ? 'plays' : 'settles'}`, async ({
    page,
  }) => {
    const errors = watchErrors(page)
    await page.emulateMedia({ reducedMotion: media })
    await page.goto('/playground/#/checks/header-reduced')
    await page.locator(`#policy-${policy}`).click()
    await expect(page.locator('#policy')).toHaveText(policy)
    const scroll = page.getByRole('region', { name: 'Above the everyday.', exact: true })
    await expect(scroll.locator('[data-jolt-header-spacer]')).toHaveCount(1)
    await scrollTo(scroll, 150)
    await expect.poll(() => translations(scroll)).toContain(-150)
    expect((await translations(scroll)).some((value) => value > 0)).toBe(parallax)
    expect(errors).toEqual([])
  })

for (const fallback of [false, true]) {
  test(`the collapsing header uses one source through a busy task and resize (${fallback ? 'scheduler only' : 'automatic'})`, async ({
    page,
  }) => {
    if (fallback)
      await page.addInitScript(() => {
        Reflect.deleteProperty(window, 'ScrollTimeline')
      })
    const errors = watchErrors(page)
    const source = await openHeader(page)
    const timeline = await page.evaluate(
      () => 'ScrollTimeline' in window && CSS.supports('animation-range-start', '1px'),
    )
    const tracks = () =>
      source.evaluate(
        (node) =>
          document
            .getAnimations()
            .filter(
              (animation) =>
                animation.timeline?.constructor.name === 'ScrollTimeline' &&
                (animation.timeline as AnimationTimeline & { source: Element }).source === node,
            ).length,
      )
    await scrollTo(source, 115)
    await expect.poll(() => translations(source)).toContain(-115)
    await expect.poll(async () => (await tracks()) > 0).toBe(timeline && !fallback)
    await source.evaluate((node) => {
      node.scrollTop = 155
      // A long synchronous task blocks JS callbacks. We check the resulting pose
      // and the active browser timelines, not intermediate compositor frames.
      const stop = performance.now() + 65
      while (performance.now() < stop) {
        /* busy */
      }
    })
    await expect.poll(() => translations(source)).toContain(-155)
    await page.getByRole('button', { name: 'Change header size', exact: true }).click()
    await scrollTo(source, 85)
    await expect.poll(() => translations(source)).toContain(-85)
    await expect.poll(async () => (await tracks()) > 0).toBe(timeline && !fallback)
    await expect(source.locator('[data-jolt-header-spacer]')).toHaveCount(1)
    expect(errors).toEqual([])
  })
}
