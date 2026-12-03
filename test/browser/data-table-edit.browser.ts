import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function open(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('/playground/#/showcase/orders?lang=en')
  await expect(page.getByRole('heading', { name: 'Fix an order where you see it.' })).toBeVisible()
  return errors
}
const cell = (page: Page, value: string) => page.getByRole('button', { name: value, exact: true })
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true })
const outcome = (page: Page) => page.locator('#orders-outcome')
const status = (page: Page) => page.locator('.m-data-table-status')
const focusedId = (page: Page) => page.evaluate(() => document.activeElement?.id ?? '')

test('keyboard edits save, cancel and move between cells without leaving the table', async ({
  page,
}) => {
  const errors = await open(page)
  await page.getByRole('checkbox', { name: 'Select Order 1042', exact: true }).check()
  const customer = cell(page, 'Ana Lima')
  await expect(customer).toHaveAccessibleDescription('Edit')
  await customer.focus()
  await page.keyboard.press('Enter')
  const editor = field(page, 'Customer, Order 1041')
  await expect(editor).toBeFocused()
  await expect(editor).toHaveValue('Ana Lima')
  await page.keyboard.press('End')
  await page.keyboard.type(' Souza')
  await page.keyboard.press('Enter')
  await expect(status(page)).toHaveText('Saved')
  await expect(outcome(page)).toHaveText('1041 · Customer · saved')
  await expect(cell(page, 'Ana Lima Souza')).toBeFocused()

  await page.keyboard.press('F2')
  await expect(field(page, 'Customer, Order 1041')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(cell(page, 'Ana Lima Souza')).toBeFocused()

  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  // Tab with nothing changed closes the editor and lands on the next editable cell, closed.
  await expect(cell(page, '$128.50')).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Shift+Tab')
  await expect(cell(page, 'Ana Lima Souza')).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('End')
  await page.keyboard.type('!')
  await page.keyboard.press('Tab')
  await expect(outcome(page)).toHaveText('1041 · Customer · saved')
  await expect(cell(page, '$128.50')).toBeFocused()
  await expect(cell(page, 'Ana Lima Souza!')).toBeVisible()
  await expect(page.locator('#orders-selection')).toHaveText('1042')
  expect(errors).toEqual([])
})

test('a refused draft stays, a dropped save retries, and the editor never moves', async ({
  page,
}) => {
  const errors = await open(page)
  await cell(page, '$128.50').click()
  const total = field(page, 'Total, Order 1041')
  await expect(total).toBeFocused()
  await total.fill('9000')
  const before = await total.boundingBox()
  await total.press('Enter')
  await expect(status(page)).toHaveText('Totals above 5,000 need approval.')
  await expect(total).toHaveValue('9000')
  await expect(total).toHaveAttribute('aria-invalid', 'true')
  await expect(total).toBeFocused()
  // The refusal decorates a mark beside the field; the field itself stays where it was.
  for (let frame = 0; frame < 8; frame++) {
    expect(await total.boundingBox()).toEqual(before)
    expect(await total.evaluate((element) => getComputedStyle(element).transform)).toBe('none')
    await page.waitForTimeout(40)
  }
  await total.fill('')
  await total.press('Enter')
  await expect(status(page)).toHaveText('Enter a total.')
  await total.press('Escape')
  await expect(cell(page, '$128.50')).toBeFocused()

  await page.getByRole('switch', { name: 'Drop the next save', exact: true }).click()
  await cell(page, 'Bruno Costa').click()
  const customer = field(page, 'Customer, Order 1042')
  await customer.fill('Bruno C.')
  await customer.press('Enter')
  await expect(status(page)).toHaveText('The connection dropped. Try again.')
  await expect(customer).toHaveValue('Bruno C.')
  await expect(customer).not.toHaveAttribute('aria-invalid', 'true')
  await page.getByRole('button', { name: 'Retry', exact: true }).click()
  await expect(status(page)).toHaveText('Saved')
  await expect(cell(page, 'Bruno C.')).toBeVisible()

  await cell(page, 'Pending').first().click()
  const choice = page.locator('.m-data-table-editing button[aria-haspopup="dialog"]')
  await expect(choice).toBeFocused()
  await choice.press('Escape')
  await expect(cell(page, 'Pending').first()).toBeFocused()
  await cell(page, 'Shipped').click()
  await page.locator('.m-data-table-editing button[aria-haspopup="dialog"]').click()
  await page.getByRole('option', { name: 'Cancelled', exact: true }).click()
  await expect(status(page)).toHaveText('A shipped order cannot be cancelled.')
  expect(errors).toEqual([])
})

test('a slow save cannot be repeated, and cancelling it never pretends to undo a write', async ({
  page,
}) => {
  const errors = await open(page)
  await page.getByRole('switch', { name: 'Slow saves', exact: true }).click()
  await cell(page, 'Elisa Prado').click()
  const customer = field(page, 'Customer, Order 1045')
  await customer.fill('Elisa P.')
  await customer.press('Enter')
  await expect(status(page)).toHaveText('Saving')
  await expect(customer).toHaveAttribute('readonly', '')
  await expect(page.locator('td[data-editing] > .m-data-table-editing')).toHaveAttribute(
    'aria-busy',
    'true',
  )
  await customer.press('Enter')
  await customer.press('Tab')
  await expect(customer).toBeFocused()
  await expect(status(page)).toHaveText('Saved', { timeout: 4000 })
  await expect(outcome(page)).toHaveText('1045 · Customer · saved')
  await expect(cell(page, 'Elisa P.')).toBeFocused()

  await cell(page, 'Carla Dias').click()
  const other = field(page, 'Customer, Order 1043')
  await other.fill('Carla D.')
  await other.press('Enter')
  await expect(status(page)).toHaveText('Saving')
  await other.press('Escape')
  // The fixture stops before writing when it is aborted, so the old name stays.
  await expect(cell(page, 'Carla Dias')).toBeVisible({ timeout: 4000 })
  await expect(outcome(page)).toHaveText('1043 · Customer · failed')
  await expect(status(page)).toHaveText('')
  expect(errors).toEqual([])
})

test('drafts follow their row through sorting, outside updates and removal', async ({ page }) => {
  const errors = await open(page)
  await cell(page, 'Diego Rocha').click()
  const diego = field(page, 'Customer, Order 1044')
  await diego.fill('Diego R.')
  await diego.evaluate((element: HTMLInputElement) => element.setSelectionRange(2, 5))
  // A programmatic click sorts without moving the keyboard: the row moves under the editor.
  await page
    .getByRole('button', { name: 'Customer', exact: true })
    .evaluate((element) => (element as HTMLElement).click())
  await page
    .getByRole('button', { name: 'Customer', exact: true })
    .evaluate((element) => (element as HTMLElement).click())
  await expect(page.getByRole('columnheader', { name: /Customer/ })).toHaveAttribute(
    'aria-sort',
    'descending',
  )
  await expect(diego).toBeFocused()
  await expect(diego).toHaveValue('Diego R.')
  expect(
    await diego.evaluate((element: HTMLInputElement) => [
      element.selectionStart,
      element.selectionEnd,
    ]),
  ).toEqual([2, 5])
  await diego.press('Escape')

  await cell(page, '$128.50').click()
  const total = field(page, 'Total, Order 1041')
  await page.locator('#orders-receive').evaluate((element) => (element as HTMLElement).click())
  await expect(total).toHaveValue('138.5')
  await total.fill('150')
  await page.locator('#orders-receive').evaluate((element) => (element as HTMLElement).click())
  await expect(page.getByText('Changed elsewhere: 148.5')).toBeVisible()
  await expect(total).toHaveValue('150')
  await total.press('Escape')

  await cell(page, '$56.25').click()
  const archived = field(page, 'Total, Order 1044')
  await archived.fill('60')
  await page.locator('#orders-archive').evaluate((element) => (element as HTMLElement).click())
  await expect(archived).toHaveCount(0)
  // The keyboard goes to the same column of the row that took its place.
  await expect.poll(() => focusedId(page)).toContain(encodeURIComponent('"total"'))
  expect(errors).toEqual([])
})

test('composition keys stay with the input method', async ({ page }) => {
  const errors = await open(page)
  await cell(page, 'Ana Lima').click()
  const customer = field(page, 'Customer, Order 1041')
  await customer.fill('日本')
  for (const key of ['Enter', 'Tab'])
    await customer.evaluate((element, key) => {
      element.dispatchEvent(
        new KeyboardEvent('keydown', { key, isComposing: true, bubbles: true, cancelable: true }),
      )
    }, key)
  await expect(customer).toBeFocused()
  await expect(outcome(page)).toHaveText('—')
  await customer.press('Escape')
  await cell(page, 'Note').first().click()
  const note = page.getByRole('textbox', { name: 'Note, Order 1041', exact: true })
  await expect(note).toBeFocused()
  await note.press('Enter')
  await note.type('second line')
  await expect(note).toHaveValue('\nsecond line')
  await note.press('ControlOrMeta+Enter')
  await expect(outcome(page)).toHaveText('1041 · Note · saved')
  expect(errors).toEqual([])
})

test('the editing table has no accessibility violations and leaves cleanly', async ({ page }) => {
  const errors = await open(page)
  await cell(page, 'Ana Lima').click()
  await expect(field(page, 'Customer, Order 1041')).toBeFocused()
  const results = await new AxeBuilder({ page }).include('#orders').analyze()
  expect(results.violations.map((violation) => violation.id)).toEqual([])
  await page.getByRole('switch', { name: 'Slow saves', exact: true }).click()
  await field(page, 'Customer, Order 1041').fill('Leaving')
  await field(page, 'Customer, Order 1041').press('Enter')
  await page.getByRole('button', { name: '← Showcase', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Showcase' })).toBeVisible()
  await page.waitForTimeout(1800)
  expect(errors).toEqual([])
})

test('reduced motion settles at once and the outcome is text first', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = await open(page)
  await cell(page, 'Ana Lima').click()
  await field(page, 'Customer, Order 1041').fill('Ana R.')
  await field(page, 'Customer, Order 1041').press('Enter')
  await expect(status(page)).toHaveText('Saved')
  const mark = page.locator('.m-data-table-cell-trigger .m-icon').first()
  await expect.poll(() => mark.evaluate((element) => element.getAnimations().length)).toBe(0)
  expect(errors).toEqual([])
})
