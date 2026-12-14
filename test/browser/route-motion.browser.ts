import { expect, test, type Page } from '@playwright/test'

const path = '/playground/#/checks/route-motion'
const pose = (page: Page) =>
  page.locator('[data-mavis-route]').evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      x: style.transform === 'none' ? 0 : new DOMMatrixReadOnly(style.transform).m41,
      opacity: Number(style.opacity),
    }
  })
const rest = async (page: Page) => {
  await expect.poll(() => pose(page)).toEqual({ x: 0, opacity: 1 })
  await expect(page.locator('[data-mavis-route]')).toHaveCSS('user-select', 'auto')
}

for (const snapshots of [true, false]) {
  for (const effect of ['fade', 'slide']) {
    test(`${effect} takes over and restores history with snapshots ${snapshots ? 'available' : 'disabled'}`, async ({
      page,
    }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      if (!snapshots)
        await page.addInitScript(() =>
          Object.defineProperty(document, 'startViewTransition', { value: undefined }),
        )
      await page.goto(path + '?implicit=1&' + effect + '=1')
      const first = page.locator('#open-night')
      await first.focus()
      await first.press('Enter')
      await expect(page.locator('h1')).toHaveText('Blue hour')
      await expect(page.locator('h1')).toBeFocused()
      await expect
        .poll(async () => (await pose(page)).opacity, { intervals: [10, 20, 30] })
        .toBeLessThan(1)
      const visible = await pose(page)
      if (effect === 'slide') expect(visible.x).toBeGreaterThan(0)
      else expect(visible.x).toBe(0)
      await page.goBack()
      await expect(first).toBeFocused()
      const after = await pose(page)
      expect(after.opacity).toBeGreaterThanOrEqual(visible.opacity - 0.02)
      expect(after.x).toBeGreaterThanOrEqual(0)
      await rest(page)
      await page.goForward()
      await expect(page.locator('h1')).toHaveText('Blue hour')
      await rest(page)
      await expect(page.locator('article')).toHaveAttribute('data-calls', '0')
      expect(errors).toEqual([])
    })
  }
}

test('a reduced route still changes focus and history', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(path)
  await page.locator('#open-night').click()
  await expect(page.locator('h1')).toBeFocused()
  expect(await pose(page)).toEqual({ x: 0, opacity: 1 })
  await page.goBack()
  await expect(page.locator('#open-night')).toBeVisible()
})

test.describe('touch edge navigation', () => {
  test.use({ hasTouch: true })
  test('short, guarded and committed swipes preserve router ownership', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Uses Chromium touch input through CDP.')
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(path)
    const outlet = page.locator('article')
    const client = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', x = 0) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y: 270 }],
      })
    const drag = async (from: number, to: number) => {
      await touch('touchStart', from)
      for (let i = 1; i <= 8; i++) await touch('touchMove', from + ((to - from) * i) / 8)
    }
    await page.locator('#open-night').click()
    await expect(page.locator('h1')).toHaveText('Blue hour')
    await rest(page)
    await drag(70, 330)
    expect((await pose(page)).x).toBe(0)
    await touch('touchEnd')
    await drag(6, 72)
    await expect.poll(async () => (await pose(page)).x).toBeGreaterThan(30)
    await touch('touchCancel')
    await rest(page)
    await drag(6, 68)
    await expect.poll(async () => (await pose(page)).x).toBeGreaterThan(30)
    await page.waitForTimeout(220)
    await touch('touchEnd')
    await rest(page)
    await expect(outlet).toHaveAttribute('data-calls', '0')
    await page.getByRole('checkbox').check()
    await drag(5, 314)
    await expect.poll(async () => (await pose(page)).x).toBeGreaterThan(220)
    await touch('touchEnd')
    await expect(page.getByRole('status')).toBeVisible()
    await rest(page)
    await expect(outlet).toHaveAttribute('data-calls', '1')
    await page.getByRole('checkbox').uncheck()
    await drag(6, 280)
    await expect.poll(async () => (await pose(page)).x).toBeGreaterThan(180)
    await touch('touchEnd')
    await expect(page.locator('#open-night')).toBeVisible()
    await rest(page)
    await expect(outlet).toHaveAttribute('data-calls', '2')
    await page.goForward()
    await expect(page.locator('h1')).toHaveText('Blue hour')
    await rest(page)
    await expect(outlet).toHaveAttribute('data-calls', '2')
    expect(errors).toEqual([])
  })
})

for (const mode of ['disabled', 'iOS browser', 'reduced', 'editing'] as const) {
  test(`does not claim an edge contact while ${mode}`, async ({ page }) => {
    if (mode === 'iOS browser')
      await page.addInitScript(() =>
        Object.defineProperty(navigator, 'userAgent', { value: 'iPhone Safari' }),
      )
    if (mode === 'reduced') await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(path + (mode === 'disabled' ? '?disabled=1' : ''))
    await page.locator('#open-night').click()
    await expect(page.locator('h1')).toHaveText('Blue hour')
    await rest(page)
    const claimed = await page.locator('article').evaluate((el, editing) => {
      if (editing) {
        const field = document.createElement('input')
        el.append(field)
        field.focus()
      }
      const down = new PointerEvent('pointerdown', {
        bubbles: true,
        pointerType: 'touch',
        pointerId: 111,
        clientX: 6,
        clientY: 64,
        isPrimary: true,
      })
      el.dispatchEvent(down)
      return (el as HTMLElement).style.userSelect
    }, mode === 'editing')
    expect(claimed).toBe('')
    await expect(page.locator('article')).toHaveAttribute('data-calls', '0')
  })
}
