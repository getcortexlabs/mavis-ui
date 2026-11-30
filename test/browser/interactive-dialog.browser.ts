import { expect, test, type Page } from '@playwright/test'

function errorsIn(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}
const offset = (page: Page) =>
  page
    .locator('dialog.m-dialog')
    .evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42)

async function drag(page: Page, distance: number, release = true) {
  const title = (await page.locator('.m-dialog-title').boundingBox())!
  const x = title.x + title.width / 2,
    y = title.y + title.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + distance, { steps: 12 })
  if (release) await page.mouse.up()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/playground/#/checks/dialog')
  await page.locator('#interactive').click()
})

test('a short drag returns to open without a model update', async ({ page }) => {
  const errors = errorsIn(page)
  await page.locator('#normal').click()
  const dialog = page.getByRole('dialog', { name: 'Delete collection?' })
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  await drag(page, 40, false)
  // Release after Jolt's velocity sampling window so this is a short pull, not a flick.
  await page.waitForTimeout(120)
  await page.mouse.up()
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  await expect.poll(() => offset(page)).toBe(0)
  await expect(page.getByText('Closed: none', { exact: true })).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Keep collection' })).toBeEnabled()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a vetoed swipe settles open, keeps focus trapped and emits one close request', async ({
  page,
}) => {
  const errors = errorsIn(page)
  await page.locator('#reject').click()
  const dialog = page.getByRole('dialog', { name: 'Delete collection?' })
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  await drag(page, 360)
  await expect(page.getByText('Closed: swipe', { exact: true })).toBeVisible()
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  await expect.poll(() => offset(page)).toBe(0)
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')
  await page.keyboard.press('Tab')
  expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true)
  await expect(page.locator('#normal')).not.toBeFocused()
  expect(errors).toEqual([])
})

test('a locked or loading dialog ignores the drag', async ({ page }) => {
  await page.locator('#locked').click()
  const dialog = page.getByRole('dialog', { name: 'Delete collection?' })
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  await drag(page, 360)
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  await expect(page.getByText('Closed: none', { exact: true })).toBeVisible()
  await dialog.getByRole('button', { name: 'Keep collection' }).click()
  await expect(dialog).toHaveCount(0)
  await page.locator('#normal').click()
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(dialog).toHaveAttribute('aria-busy', 'true')
  await drag(page, 360)
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
})

test('an external close request is honored once and releases the page', async ({ page }) => {
  const errors = errorsIn(page)
  await page.locator('#normal').click()
  const dialog = page.getByRole('dialog', { name: 'Delete collection?' })
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  await page.evaluate(() => document.querySelector<HTMLDialogElement>('dialog.m-dialog')!.close())
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Closed: escape', { exact: true })).toBeVisible()
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
  await page.locator('#normal').click()
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  await page.getByRole('button', { name: 'Keep collection' }).click()
  await expect(dialog).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a vetoed form close restores the top layer, focus and title gesture', async ({ page }) => {
  const errors = errorsIn(page)
  await page.locator('#reject').click()
  const dialog = page.getByRole('dialog', { name: 'Delete collection?' })
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  await dialog.evaluate((element) => {
    const form = document.createElement('form')
    form.method = 'dialog'
    const submit = document.createElement('button')
    submit.textContent = 'Submit decision'
    form.append(submit)
    element.querySelector('.m-dialog-panel')!.append(form)
  })
  await dialog.getByRole('button', { name: 'Submit decision' }).click()
  await expect(page.getByText('Closed: escape', { exact: true })).toBeVisible()
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  await expect(dialog.getByRole('button', { name: 'Keep collection' })).toBeFocused()
  expect(await dialog.evaluate((element) => element.matches(':modal'))).toBe(true)
  await drag(page, 360)
  await expect(page.getByText('Closed: swipe', { exact: true })).toBeVisible()
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  expect(errors).toEqual([])
})

test('a locked static dialog keeps its modal ownership after an external close', async ({
  page,
}) => {
  await page.locator('#interactive').click()
  await page.locator('#locked').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.evaluate((element) => (element as HTMLDialogElement).close())
  await expect(dialog.getByRole('button', { name: 'Keep collection' })).toBeFocused()
  expect(await dialog.evaluate((element) => element.matches(':modal'))).toBe(true)
  await expect(page.getByText('Closed: none', { exact: true })).toBeVisible()
  await dialog.getByRole('button', { name: 'Keep collection' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
})

test('parking the page in KeepAlive closes the dialog and restores scrolling', async ({ page }) => {
  const errors = errorsIn(page)
  await page.goto('/playground/#/checks/dialog-keepalive')
  await page.locator('#park-soon').click()
  await page.locator('#kept-open').click()
  const dialog = page.getByRole('dialog', { name: 'Kept dialog' })
  await expect(dialog).toBeVisible()
  await expect(page.locator('#parked')).toBeVisible({ timeout: 3000 })
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('#kept-reason')).toHaveText('Closed: navigation')
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
  await page.locator('#park').click()
  await expect(page.locator('#kept-state')).toHaveText('Open: false')
  await page.locator('#kept-open').click()
  await expect(dialog).toHaveAttribute('data-motion-state', 'open')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  expect(errors).toEqual([])
})
