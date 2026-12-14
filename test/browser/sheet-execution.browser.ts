import { expect, test, type Locator, type Page } from '@playwright/test'

const panelTop = (dialog: Locator) =>
  dialog
    .locator('.m-sheet-panel')
    .evaluate((element) => Math.round(element.getBoundingClientRect().top))

async function settled(page: Page, dialog: Locator) {
  await expect
    .poll(() =>
      dialog
        .locator('.m-sheet-content')
        .evaluate((element) => Math.round(element.getBoundingClientRect().bottom)),
    )
    .toBe(page.viewportSize()!.height)
}

async function dragHandle(page: Page, dialog: Locator, distance: number) {
  const box = (await dialog.locator('.m-sheet-handle').boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let step = 1; step <= 10; step++) {
    await page.mouse.move(x, y + (distance * step) / 10)
    await page.waitForTimeout(25)
  }
  return { x, y }
}

test('a sheet without a gesture slot runs on native scrolling where Jolt supports it', async ({
  page,
  browserName,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/preview/sheet?lang=en')
  const trigger = page.getByRole('button', { name: 'Open sheet', exact: true })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Filters' })
  await expect(dialog).toHaveAttribute('data-motion', 'jolt-bottom-sheet')
  const native = browserName !== 'firefox'
  await expect(dialog).toHaveAttribute('data-execution', native ? 'scroll' : 'gestures')
  await settled(page, dialog)
  if (native) {
    await expect(dialog).toHaveCSS('pointer-events', 'none')
    await expect(dialog.locator('.m-sheet-panel')).toHaveCSS('pointer-events', 'auto')
    await expect(dialog.locator('.m-sheet-handle')).toHaveCSS('touch-action', 'pan-y')
    await expect.poll(() => dialog.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
  }

  const rest = await panelTop(dialog)
  const start = await dragHandle(page, dialog, 80)
  await expect.poll(() => panelTop(dialog)).toBeGreaterThan(rest + 40)
  await page.mouse.move(start.x, start.y, { steps: 6 })
  await page.mouse.up()
  await expect.poll(() => panelTop(dialog)).toBe(rest)
  await expect(dialog).toBeVisible()

  await page.mouse.click(20, 20)
  await expect(dialog).toBeHidden()
  await expect(page.getByText('Closed by the scrim.', { exact: true })).toBeVisible()

  await trigger.focus()
  await trigger.press('Enter')
  await settled(page, dialog)
  await dragHandle(page, dialog, 300)
  await page.mouse.up()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('Closed by a swipe down.', { exact: true })).toBeVisible()
  await expect(trigger).toBeFocused()
  await expect(page.locator('#sheet-demo-panel')).not.toHaveAttribute('data-execution')
  expect(errors).toEqual([])
})

test('a sheet with a gesture slot keeps pointer gestures and its relation', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/checks/gesture-relations?lang=en')
  const opener = page.locator('#relation-open-photo')
  await opener.focus()
  await opener.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Above the clouds' })
  await expect(dialog).toHaveAttribute('data-execution', 'gestures')
  await expect(page.locator('#relation-photo-link')).toHaveText('photo connected')
  await expect(dialog).toHaveCSS('pointer-events', 'auto')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()
  await expect(page.locator('#relation-photo-link')).toHaveText('photo waiting')

  await opener.press('Enter')
  await expect(page.locator('#relation-photo-link')).toHaveText('photo connected')
  await page.mouse.click(20, 20)
  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()
  expect(errors).toEqual([])
})

test('reduced motion keeps pointer gestures, whose releases jump to their stop', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground/#/preview/sheet?lang=en')
  const trigger = page.getByRole('button', { name: 'Open sheet', exact: true })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Filters' })
  await expect(dialog).toHaveAttribute('data-execution', 'gestures')
  await settled(page, dialog)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.getByText('Closed by the Escape key.', { exact: true })).toBeVisible()
})

test('a late sheet driver cannot revive a closed presentation', async ({ page }) => {
  let resume!: () => void
  const gate = new Promise<void>((resolve) => {
    resume = resolve
  })
  const chunk = /\/assets\/sheet-motion-[\w-]+\.js$/
  const loaded = page.waitForResponse(chunk)
  let requested = false
  await page.route(chunk, async (route) => {
    requested = true
    await gate
    await route.continue()
  })
  await page.goto('/playground/#/preview/sheet?lang=en')
  const trigger = page.getByRole('button', { name: 'Open sheet', exact: true })
  await expect(trigger).toBeVisible()
  expect(requested).toBe(false)
  const dialog = page.getByRole('dialog', { name: 'Filters' })
  try {
    // WebKit does not focus buttons on a mouse click. Start with keyboard focus to test restoration.
    await trigger.press('Enter')
    await expect(dialog).toBeVisible()
    await expect.poll(() => requested).toBe(true)
    await expect(dialog).toHaveAttribute('data-motion', 'static')
    await settled(page, dialog)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  } finally {
    resume()
  }
  await loaded
  await expect(page.locator('#sheet-demo-panel')).not.toHaveAttribute('data-execution')
  await trigger.press('Enter')
  await expect(dialog).toHaveAttribute('data-motion', 'jolt-bottom-sheet')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('the modal is keyboard accessible if the motion chunk is offline', async ({ page }) => {
  await page.route(/\/assets\/sheet-motion-[\w-]+\.js$/, (route) => route.abort())
  await page.goto('/playground/#/preview/sheet?lang=en')
  const trigger = page.getByRole('button', { name: 'Open sheet', exact: true })
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Filters' })
  await expect(dialog).toHaveAttribute('data-motion', 'static')
  await settled(page, dialog)
  await expect(dialog.locator(':focus')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('a slow controller takes over the visible panel without replaying the entrance', async ({
  page,
}) => {
  let resume!: () => void
  const gate = new Promise<void>((resolve) => {
    resume = resolve
  })
  await page.route(/\/assets\/sheet-motion-[\w-]+\.js$/, async (route) => {
    await gate
    await route.continue()
  })
  await page.goto('/playground/#/preview/sheet?lang=en')
  const trigger = page.getByRole('button', { name: 'Open sheet', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Filters' })
  const search = dialog.getByRole('textbox')
  try {
    await trigger.press('Enter')
    await expect(dialog).toHaveAttribute('data-motion', 'static')
    await settled(page, dialog)
    await search.fill('Mavis Studio')
  } finally {
    resume()
  }
  await expect(dialog).toHaveAttribute('data-motion', 'jolt-bottom-sheet')
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('Mavis Studio')
  const bottom = await dialog.locator('.m-sheet-content').evaluate(async (element) => {
    const frames = []
    for (let frame = 0; frame < 5; frame++) {
      await new Promise(requestAnimationFrame)
      frames.push(Math.round(element.getBoundingClientRect().bottom))
    }
    return frames
  })
  for (const y of bottom) expect(Math.abs(y - page.viewportSize()!.height)).toBeLessThanOrEqual(1)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})
