import { expect, test, type Page } from '@playwright/test'

function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

/** Records, each frame, the lowest opacity, largest |translateX| and largest scale of the matches. */
async function sample(page: Page, selector: string) {
  const id = await page.evaluate((selector) => {
    type Record = { opacity: number; x: number; scale: number }
    const store = ((window as unknown as { __samples?: Record[] }).__samples ??= [])
    const record: Record = { opacity: 1, x: 0, scale: 1 }
    store.push(record)
    const tick = () => {
      for (const node of document.querySelectorAll(selector)) {
        const style = getComputedStyle(node)
        const matrix = new DOMMatrix(style.transform)
        record.opacity = Math.min(record.opacity, Number(style.opacity))
        record.x = Math.max(record.x, Math.abs(matrix.e))
        record.scale = Math.max(record.scale, matrix.a)
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
    return store.length - 1
  }, selector)
  return () =>
    page.evaluate(
      (id) =>
        (window as unknown as { __samples: { opacity: number; x: number; scale: number }[] })
          .__samples[id]!,
      id,
    )
}

test('a stop inserted under the collapsible header arrives while its neighbours stay put', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/collapsible-header?lang=en')
  await expect(page.locator('[data-scroll-row="6"]')).toHaveCount(1)
  const opacity = () =>
    page
      .locator('[data-scroll-row]')
      .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).opacity))
  expect(new Set(await opacity())).toEqual(new Set(['1']))
  const read = await sample(page, '[data-scroll-row="7"]')
  await page.getByRole('button', { name: 'Insert a stop', exact: true }).click()
  await expect(page.locator('[data-scroll-row="7"]')).toHaveCount(1)
  await expect.poll(async () => (await read()).opacity).toBeLessThan(0.9)
  await expect
    .poll(() => page.locator('[data-scroll-row="7"]').evaluate((n) => getComputedStyle(n).opacity))
    .toBe('1')
  expect(errors).toEqual([])
})

test('the back-to-top action wakes as the header collapses', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/collapsible-header?lang=en')
  const scroll = page.getByRole('region', { name: 'Above the everyday.', exact: true })
  await expect(scroll.locator('[data-jolt-header-spacer]')).toHaveCount(1)
  const top = page.getByRole('button', { name: 'Back to top', exact: true })
  const wrapperOpacity = () =>
    top.evaluate((node) => Number(getComputedStyle(node.parentElement!).opacity))
  await expect.poll(wrapperOpacity).toBeLessThan(0.6)
  await scroll.evaluate((el) => {
    el.scrollTop = 400
    el.dispatchEvent(new Event('scroll'))
  })
  await expect.poll(wrapperOpacity).toBeGreaterThan(0.99)
  await top.click()
  await expect.poll(() => scroll.evaluate((el) => el.scrollTop)).toBeLessThan(2)
  await expect.poll(wrapperOpacity).toBeLessThan(0.6)
  expect(errors).toEqual([])
})

test('the refresh status mark follows each state and new stories arrive', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/refresh-control?lang=en')
  const mark = page.locator('[data-refresh-mark]')
  await expect(mark).toHaveAttribute('data-refresh-mark', 'idle')
  const read = await sample(page, '[data-scroll-row="6"]')
  await page.getByRole('button', { name: 'Refresh', exact: true }).click()
  await expect(mark).toHaveAttribute('data-refresh-mark', 'refreshing')
  await expect(page.getByRole('status')).toHaveText('Bringing fresh stories…')
  await expect(mark).toHaveAttribute('data-refresh-mark', 'success')
  await expect(page.getByRole('status')).toHaveText('You are up to date')
  await expect.poll(async () => (await read()).opacity).toBeLessThan(0.9)
  await page.getByRole('switch', { name: 'Simulate offline', exact: true }).click()
  const shake = await sample(page, '[data-refresh-mark]')
  await page.getByRole('button', { name: 'Refresh', exact: true }).click()
  await expect(mark).toHaveAttribute('data-refresh-mark', 'error')
  await expect.poll(async () => (await shake()).x).toBeGreaterThan(1)
  await expect(page.getByRole('status')).toHaveText('Offline. Your stories are still here.')
  expect(errors).toEqual([])
})

test('reduced motion keeps rows still and the status mark without travel', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/refresh-control?lang=en')
  const read = await sample(page, '[data-scroll-row="6"]')
  await page.getByRole('switch', { name: 'Simulate offline', exact: true }).click()
  const shake = await sample(page, '[data-refresh-mark]')
  await page.getByRole('button', { name: 'Refresh', exact: true }).click()
  await expect(page.locator('[data-refresh-mark]')).toHaveAttribute('data-refresh-mark', 'error')
  await page.waitForTimeout(400)
  expect((await shake()).x).toBeLessThan(0.5)
  await page.getByRole('switch', { name: 'Simulate offline', exact: true }).click()
  await page.getByRole('button', { name: 'Try again', exact: true }).click()
  await expect(page.locator('[data-scroll-row="6"]')).toHaveCount(1)
  await page.waitForTimeout(300)
  expect((await read()).opacity).toBe(1)
  expect(errors).toEqual([])
})

test('composer counts down, refuses an empty shortcut and answers a sent message', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/composer?lang=en')
  const editor = page.getByRole('textbox', { name: 'Your message' })
  const counter = page.locator('[data-composer-counter]')
  await expect(counter).toHaveText('140')
  await expect(counter).toHaveAccessibleName('140 characters left')
  const send = page.getByRole('button', { name: 'Send message', exact: true })
  const wrapper = await send.evaluate((node) => {
    node.parentElement!.setAttribute('data-send-wrap', '')
    return true
  })
  expect(wrapper).toBe(true)
  const refused = await sample(page, '[data-send-wrap]')
  await editor.focus()
  await page.keyboard.press('Control+Enter')
  await expect.poll(async () => (await refused()).x).toBeGreaterThan(1)
  await expect(editor).toBeFocused()
  await editor.fill('x'.repeat(130))
  await expect(counter).toHaveText('10')
  await page.getByRole('button', { name: 'Add attachment' }).click()
  await expect(
    page.getByRole('button', { name: /Remove attachment: field-notes-1\.pdf/ }),
  ).toBeVisible()
  const wake = await sample(page, '.m-composer-wake')
  await send.click()
  await expect.poll(async () => (await wake()).scale).toBeGreaterThan(1.2)
  await expect(page.locator('#composer-sent')).toHaveText('1')
  await expect(counter).toHaveText('140')
  expect(errors).toEqual([])
})

test('tour rings the current target, dims the rest and marks progress', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/tour?lang=en')
  await page.getByRole('button', { name: 'Show me around' }).click()
  const ringOpacity = (name: string) =>
    page
      .locator(`[data-tour-target="${name}"] .m-tour-ring`)
      .evaluate((node) => Number(getComputedStyle(node).opacity))
  const shade = (name: string) =>
    page
      .locator(`[data-tour-target="${name}"] .m-tour-ring`)
      .evaluate((node) => Number(getComputedStyle(node.previousElementSibling!).opacity))
  await expect.poll(() => ringOpacity('name')).toBeGreaterThan(0.99)
  await expect.poll(() => shade('route')).toBeLessThan(0.5)
  await expect.poll(() => shade('name')).toBeGreaterThan(0.99)
  const dots = page.locator('.m-tour-dots > *')
  await expect(dots).toHaveCount(3)
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect.poll(() => ringOpacity('route')).toBeGreaterThan(0.99)
  await expect.poll(() => ringOpacity('name')).toBeLessThan(0.01)
  await expect.poll(() => shade('name')).toBeLessThan(0.5)
  await expect(page.getByText('Choose the unexpected.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'End tour', exact: true }).click()
  await expect.poll(() => shade('name')).toBeGreaterThan(0.99)
  await expect.poll(() => ringOpacity('route')).toBeLessThan(0.01)
  await expect(page.locator('#tour-result')).toHaveText('skip')
  expect(errors).toEqual([])
})
