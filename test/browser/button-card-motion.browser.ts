import { expect, test, type Locator, type Page } from '@playwright/test'

const pose = (target: Locator) =>
  target.evaluate((element) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform)
    return {
      x: matrix.m41,
      y: matrix.m42,
      scale: Math.hypot(matrix.a, matrix.b),
      rotate: (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI,
    }
  })
async function open(page: Page, id: string) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto(`/playground/#/preview/${id}?lang=en`)
  return errors
}
async function hover(page: Page, target: Locator, fx = 0.5, fy = 0.5) {
  const box = (await target.boundingBox())!
  await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy)
}

test('a resting button keeps its markup; hover lights it and moves each icon its own way', async ({
  page,
}) => {
  const errors = await open(page, 'button')
  const next = page.getByRole('button', { name: 'Next', exact: true })
  const add = page.getByRole('button', { name: 'Add', exact: true })
  await expect(next.locator('.m-button-glow')).toHaveCount(0)
  await hover(page, next, 0.3)
  await expect(next.locator('.m-button-glow')).toHaveCount(1)
  await expect(next.locator('.m-button-glow')).toHaveAttribute('aria-hidden', 'true')
  await expect.poll(async () => (await pose(next.locator('.m-icon'))).x).toBeGreaterThan(2)
  await page.mouse.down()
  await expect.poll(async () => (await pose(next.locator('.m-icon'))).x).toBeGreaterThan(5)
  await page.mouse.move(2, 2)
  await page.mouse.up()
  await expect.poll(async () => Math.abs((await pose(next.locator('.m-icon'))).x)).toBeLessThan(0.1)
  await hover(page, add, 0.2)
  await expect.poll(async () => (await pose(add.locator('.m-icon'))).rotate).toBeGreaterThan(80)
  await expect(add).toHaveAccessibleName('Add')
  await expect(page.locator('.m-button-glow')).toHaveCount(2)
  expect(errors).toEqual([])
})

test('loading hands the label over, keeps keyboard focus and returns to an automatic width', async ({
  page,
}) => {
  const errors = await open(page, 'button')
  const save = page.getByRole('button', { name: 'Save', exact: true })
  // Capture the outgoing label when inserted, even if the animation finishes
  // before the next round trip to the browser.
  await save.evaluate((button) => {
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of Array.from(record.addedNodes)) {
          if (!(node instanceof HTMLElement) || !node.matches('.m-button-ghost')) continue
          button.dataset.testGhostHidden = String(node.getAttribute('aria-hidden'))
          observer.disconnect()
        }
      }
    })
    observer.observe(button, { childList: true })
  })
  await save.focus()
  await page.keyboard.press('Enter')
  const busy = page.locator('.m-button[aria-busy="true"]')
  await expect(busy).toBeFocused()
  await expect(busy).toHaveAttribute('data-test-ghost-hidden', 'true')
  await expect(busy).toHaveAccessibleName('Saving…')
  await expect(busy.locator('.m-button-ghost')).toHaveCount(0)
  const saved = page.getByRole('button', { name: 'Saved', exact: true })
  await expect(saved).toBeVisible()
  await expect(saved).toBeFocused()
  await expect.poll(() => saved.evaluate((el) => el.style.width)).toBe('')
  await expect(saved.locator('.m-button-ghost')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('an application outcome shakes on refusal and pops on confirmation without stealing press', async ({
  page,
}) => {
  const errors = await open(page, 'button')
  const coupon = page.getByRole('button', { name: 'Apply coupon', exact: true })
  const peaks = (property: 'x' | 'scale') =>
    coupon.evaluate(
      (el, property) =>
        new Promise<number>((resolve) => {
          let peak = 0
          const start = performance.now()
          const tick = () => {
            const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform)
            const value = property === 'x' ? Math.abs(matrix.m41) : matrix.a - 1
            peak = Math.max(peak, value)
            if (performance.now() - start < 1800) requestAnimationFrame(tick)
            else resolve(peak)
          }
          tick()
        }),
      property,
    )
  await coupon.click()
  expect(await peaks('x')).toBeGreaterThan(2)
  await expect(page.getByText('Coupon expired. Try again.', { exact: true })).toBeVisible()
  await coupon.click()
  expect(await peaks('scale')).toBeGreaterThan(0.05)
  await expect(page.getByText('Coupon applied: 10% off.', { exact: true })).toBeVisible()
  await expect.poll(async () => (await pose(coupon)).scale).toBeCloseTo(1, 2)
  expect(errors).toEqual([])
})

test('only an interactive card follows the pointer, lifts on hover and keyboard focus', async ({
  page,
}) => {
  const errors = await open(page, 'card')
  const plain = page.locator('.m-card').first()
  const card = page.locator('#card-demo-open')
  await hover(page, plain, 0.4, 0.2)
  await expect(plain.locator('.m-card-glare, .m-card-lift')).toHaveCount(0)
  await hover(page, card, 0.2, 0.3)
  await expect(card.locator(':scope > .m-card-glare')).toHaveCount(1)
  await expect
    .poll(() =>
      card.locator(':scope > .m-card-lift').evaluate((el) => getComputedStyle(el).opacity),
    )
    .toBe('1')
  await page.mouse.down()
  await expect.poll(async () => (await pose(card)).scale).toBeLessThan(0.99)
  await expect
    .poll(() =>
      card.locator(':scope > .m-card-lift').evaluate((el) => getComputedStyle(el).opacity),
    )
    .toBe('0')
  await page.mouse.up()
  await expect(card).toContainText('Opened 1×')
  await page.mouse.move(2, 2)
  await expect
    .poll(() =>
      card.locator(':scope > .m-card-lift').evaluate((el) => getComputedStyle(el).opacity),
    )
    .toBe('0')
  await card.locator(':scope > .m-card-action').focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(card.locator(':scope > .m-card-action')).toBeFocused()
  await expect
    .poll(() =>
      card.locator(':scope > .m-card-lift').evaluate((el) => getComputedStyle(el).opacity),
    )
    .toBe('1')
  await expect(card.locator(':scope > .m-card-action')).toHaveAccessibleName(
    'Open the Autumn collection',
  )
  expect(errors).toEqual([])
})

test('forced colors and reduced motion keep the controls usable without decoration', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  const errors = await open(page, 'button')
  const next = page.getByRole('button', { name: 'Next', exact: true })
  await hover(page, next)
  await page.waitForTimeout(150)
  await expect(next.locator('.m-button-glow')).toHaveCount(0)
  await next.click()
  await page.goto('/playground/#/preview/card?lang=en')
  const card = page.locator('#card-demo-open')
  await hover(page, card)
  await page.waitForTimeout(150)
  await expect(card.locator('.m-card-glare, .m-card-lift')).toHaveCount(0)
  await card.click()
  await expect(card).toContainText('Opened 1×')
  expect(errors).toEqual([])
})

for (const kind of ['button', 'card'] as const) {
  test(`${kind} tracks hover without measuring layout on each move and releases on leave`, async ({
    page,
  }) => {
    const errors = await open(page, kind)
    const host =
      kind === 'button'
        ? page.getByRole('button', { name: 'Next', exact: true })
        : page.locator('#card-demo-open')
    const light = host.locator(':scope > :is(.m-button-glow,.m-card-glare) > span')
    await host.scrollIntoViewIfNeeded()
    await hover(page, host, 0.18)
    await expect(light).toHaveCSS('opacity', '1')
    const width = () => host.evaluate((el) => (el as HTMLElement).offsetWidth)
    // Include an async module arriving after the first enter.
    await expect
      .poll(async () => {
        await hover(page, host, 0.6)
        await hover(page, host, 0.74)
        return (await pose(light)).x / (await width())
      })
      .toBeGreaterThan(0.65)
    const burst = (fraction: number) =>
      host.evaluate((el, fraction) => {
        const original = el.getBoundingClientRect
        const box = original.call(el)
        let reads = 0
        el.getBoundingClientRect = () => {
          reads++
          return original.call(el)
        }
        try {
          for (let i = 0; i < 120; i++) {
            el.dispatchEvent(
              new PointerEvent('pointermove', {
                pointerType: 'mouse',
                pointerId: 1,
                bubbles: true,
                clientX: box.left + box.width * (0.74 + ((fraction - 0.74) * (i + 1)) / 120),
                clientY: box.top + box.height / 2,
              }),
            )
          }
        } finally {
          el.getBoundingClientRect = original
        }
        return reads
      }, fraction)
    expect(await burst(0.27)).toBe(0)
    await expect.poll(async () => (await pose(light)).x / (await width())).toBeCloseTo(0.27, 1)
    const previous = await width()
    await host.evaluate(
      (el, width) => {
        const target = el as HTMLElement
        target.style.width = width + 'px'
        target.style.maxWidth = width + 'px'
      },
      Math.round(previous * 0.9),
    )
    await expect.poll(width).not.toBe(previous)
    await hover(page, host, 0.63)
    await expect.poll(async () => (await pose(light)).x / (await width())).toBeCloseTo(0.63, 1)
    await page.mouse.move(2, 2)
    await expect(light).toHaveCSS('opacity', '0')
    const held = await pose(light)
    expect(await burst(0.12)).toBe(0)
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    expect(await pose(light)).toEqual(held)
    await hover(page, host, 0.51)
    await expect(light).toHaveCSS('opacity', '1')
    await expect.poll(async () => (await pose(light)).x / (await width())).toBeCloseTo(0.51, 1)
    expect(errors).toEqual([])
  })
}

test('a delayed pointer feature cannot attach after the user leaves', async ({ page }) => {
  let release!: () => void
  const wait = new Promise<void>((resolve) => {
    release = resolve
  })
  let request!: () => void
  const requested = new Promise<void>((resolve) => {
    request = resolve
  })
  await page.route(/\/pointer-tracking-[^/]+\.js$/, async (route) => {
    request()
    await wait
    await route.continue()
  })
  const errors = await open(page, 'button')
  const host = page.getByRole('button', { name: 'Next', exact: true })
  const light = host.locator('.m-button-glow > span')
  await hover(page, host, 0.35)
  await hover(page, host, 0.42)
  await requested
  await expect(light).toHaveCSS('opacity', '1')
  await page.mouse.move(1, 1)
  const loaded = page.waitForResponse(/\/pointer-tracking-[^/]+\.js$/)
  release()
  await loaded
  await expect(light).toHaveCSS('opacity', '0')
  await hover(page, host, 0.23)
  await expect(light).toHaveCSS('opacity', '1')
  await hover(page, host, 0.8)
  await expect
    .poll(async () => (await pose(light)).x)
    .toBeGreaterThan((await host.boundingBox())!.width * 0.65)
  expect(errors).toEqual([])
})

test('a press can transform the parent while the hover light is active', async ({ page }) => {
  const errors = await open(page, 'button')
  const host = page.getByRole('button', { name: 'Next', exact: true })
  const light = host.locator('.m-button-glow > span')
  await hover(page, host, 0.14)
  await expect(light).toHaveCSS('opacity', '1')
  await expect
    .poll(async () => {
      await hover(page, host, 0.61)
      await hover(page, host, 0.75)
      return (await pose(light)).x
    })
    .toBeGreaterThan((await host.boundingBox())!.width * 0.6)
  await host.evaluate((node) => {
    node.addEventListener(
      'click',
      () => {
        node.parentElement!.style.transform = 'rotate(3deg)'
      },
      { once: true },
    )
  })
  await page.mouse.down()
  await page.mouse.up()
  await expect
    .poll(() => host.evaluate((el) => el.parentElement!.style.transform))
    .toBe('rotate(3deg)')
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  )
  expect(errors).toEqual([])
  await host.evaluate((el) => {
    el.parentElement!.style.transform = ''
  })
  await hover(page, host, 0.19)
  await expect
    .poll(async () => (await pose(light)).x)
    .toBeLessThan((await host.boundingBox())!.width * 0.3)
  await expect
    .poll(async () => {
      await hover(page, host, 0.69)
      await hover(page, host, 0.77)
      return (await pose(light)).x
    })
    .toBeGreaterThan((await host.boundingBox())!.width * 0.65)
  expect(errors).toEqual([])
})
