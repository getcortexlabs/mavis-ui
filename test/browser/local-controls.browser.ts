import { expect, test } from '@playwright/test'
import { frames, productionPage } from './production-page'

// Share one production build per browser. Each test still gets its own page.
test.describe.configure({ mode: 'default' })
let open: Awaited<ReturnType<typeof productionPage>>
test.beforeAll(async () => {
  open = await productionPage('test/fixtures/local-controls.ts')
})

test('scheduler only watches scroll while dragging and reuses the current slot', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 950 })
  await page.addInitScript(() => {
    const listeners = new Set<EventListenerOrEventListenerObject>()
    let calls = 0
    Object.defineProperty(window, 'schedulerCosts', {
      get: () => ({ calls, listeners: listeners.size }),
    })
    for (const key of ['addEventListener', 'removeEventListener'] as const) {
      window[key] = new Proxy(window[key], {
        apply(fn, target, args) {
          if (args[0] === 'scroll' && args[2] === true) {
            if (key === 'addEventListener') listeners.add(args[1])
            else listeners.delete(args[1])
          }
          return Reflect.apply(fn, target, args)
        },
      })
    }
    const formatter = Intl.DateTimeFormat.prototype
    formatter.formatToParts = new Proxy(formatter.formatToParts, {
      apply(fn, target, args) {
        calls++
        return Reflect.apply(fn, target, args)
      },
    })
  })
  const costs = () =>
    page.evaluate(
      () =>
        (window as unknown as { schedulerCosts: { calls: number; listeners: number } })
          .schedulerCosts,
    )
  const errors = await open(page, 'scheduler')
  await expect(page.getByRole('group', { name: /^(Move|Resize) event:/ })).toHaveCount(24)
  expect((await costs()).listeners).toBe(0)
  const handle = page.getByRole('group', { name: 'Move event: Meeting 0', exact: true })
  await expect(handle).toHaveAttribute('data-m-gesture', 'ready')
  const box = (await handle.boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + 28)
  await frames(page)
  const active = await costs()
  expect(active.listeners).toBe(1)
  await page.mouse.move(x, y + 34, { steps: 6 })
  await frames(page)
  expect(await costs()).toEqual(active)
  await page.mouse.move(x, y + 60)
  await frames(page)
  expect((await costs()).calls).toBeGreaterThan(active.calls)
  await page.mouse.up()
  expect((await costs()).listeners).toBe(0)
  expect(errors).toEqual([])
})

test('comparison photos load and respond to keys with local services', async ({ page }) => {
  const errors = await open(page, 'compare')
  const photos = page.locator('img')
  await expect(photos).toHaveCount(2)
  await expect
    .poll(() =>
      photos.evaluateAll((nodes: HTMLImageElement[]) => nodes.map((image) => image.naturalWidth)),
    )
    .toEqual([30, 30])
  const divider = page.getByRole('slider')
  await expect(divider).toHaveAttribute('aria-valuenow', '50')
  await divider.press('ArrowRight')
  await expect(divider).toHaveAttribute('aria-valuenow', '51')
  await frames(page)
  expect(errors).toEqual([])
})

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`local time refusals leave the field editable (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'vibrate', {
        value: () => {
          const d = document.documentElement.dataset
          d.impacts = String(Number(d.impacts ?? 0) + 1)
          return false
        },
      })
    })
    const errors = await open(page, 'time')
    const field = page.getByRole('textbox')
    await field.click()
    await field.fill('25:70')
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(field).toHaveValue('25:70')
    await expect(page.locator('output')).toHaveText('08:00')
    await frames(page)
    const impacts = () => page.locator('html').getAttribute('data-impacts')
    expect(await impacts()).toBe(reducedMotion === 'reduce' ? null : '1')
    await field.selectText()
    await field.pressSequentially('13:30')
    await expect(page.locator('output')).toHaveText('13:30')
    await expect(field).not.toHaveAttribute('aria-invalid', 'true')
    await expect(field).toBeFocused()
    expect(errors).toEqual([])
  })

  for (const screen of ['days', 'tall'])
    test(`one End or Home reaches the measured edge of ${screen} (${reducedMotion})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion })
      const errors = await open(page, screen)
      const region = page.getByRole('region', { name: 'Days' })
      const rows = region.locator('tbody tr[aria-rowindex]')
      await region.focus()
      await page.keyboard.press('End')
      await expect(rows.last()).toHaveAttribute('aria-rowindex', '91')
      await frames(page)
      await expect(rows.last()).toBeInViewport({ ratio: 0.95 })
      await expect
        .poll(() => region.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop))
        .toBeLessThanOrEqual(1)
      await page.keyboard.press('Home')
      await expect(rows.first()).toHaveAttribute('aria-rowindex', '2')
      await frames(page)
      await expect(rows.first()).toBeInViewport({ ratio: 0.95 })
      expect(await region.evaluate((el) => el.scrollTop)).toBe(0)
      expect(errors).toEqual([])
    })
}

for (const name of ['date', 'range', 'calendar']) {
  test(`local ${name} refuses invalid input without a preloaded engine`, async ({ page }) => {
    const errors = await open(page, name)
    if (name === 'calendar') {
      await page.getByRole('button', { name: /Saturday, 14 November/ }).click()
      await expect(page.getByRole('alert')).toBeVisible()
    } else {
      const field = page.getByRole('textbox').last()
      await field.fill('2026-02-31')
      await expect(field).toHaveAttribute('aria-invalid', 'true')
      await expect(field).toBeFocused()
    }
    await frames(page)
    expect(errors).toEqual([])
  })
}

test('a scroll inside a measured row does not render its cells again', async ({ page }) => {
  const errors = await open(page, 'days')
  const region = page.getByRole('region', { name: 'Days' })
  await frames(page)
  await region.evaluate((el) => {
    const row = el.querySelector('tbody tr[aria-rowindex]')!
    el.scrollTop = row.getBoundingClientRect().top - el.getBoundingClientRect().top + 5
  })
  await frames(page)
  await frames(page)
  const before = await page.locator('body').getAttribute('data-reads')
  for (let i = 0; i < 6; i++) {
    await region.evaluate((el) => {
      el.scrollTop += 1
    })
    await frames(page)
  }
  expect(await page.locator('body').getAttribute('data-reads')).toEqual(before)
  expect(errors).toEqual([])
})
