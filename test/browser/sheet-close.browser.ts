import { expect, test, type Locator, type Page } from '@playwright/test'

async function openSheet(page: Page, saved = true) {
  await page.goto('/playground/#/checks/sheet-close?lang=en' + (saved ? '&saved=1' : ''))
  const opener = page.locator('#delivery-edit')
  await opener.focus()
  await opener.press('Enter')
  const sheet = page.getByRole('dialog', { name: 'Delivery instructions' })
  await expect(sheet).toHaveAttribute('data-motion', 'jolt-bottom-sheet')
  const content = sheet.locator('.m-sheet-content')
  // Wait for the open snap: an already hidden panel can complete dismissal immediately.
  await expect
    .poll(() => content.evaluate((el) => Math.round(el.getBoundingClientRect().bottom)))
    .toBe(page.viewportSize()!.height)
  return { sheet, opener }
}

/** A second layout owner takes an inline property while Jolt is settling.
 * Jolt releases its controller and removes the slider role without emitting onDismiss.
 */
async function interruptExit(sheet: Locator, navigate = false) {
  await sheet.evaluate((el, navigate) => {
    const dialog = el as HTMLDialogElement
    const panel = dialog.querySelector<HTMLElement>('.m-sheet-panel')!
    const observer = new MutationObserver(() => {
      if (dialog.classList.contains('m-sheet-open')) return
      observer.disconnect()
      panel.style.left = '2px'
      if (navigate) {
        sessionStorage.setItem('sheet-before-navigation', String(dialog.open))
        document.addEventListener('visibilitychange', () => {
          if (document.hidden)
            sessionStorage.setItem('sheet-hidden-during-navigation', String(dialog.open))
        })
        // Leaving this document produces a trusted visibilitychange in all three engines.
        location.assign(location.pathname + '?sheet-visibility-check')
      }
    })
    observer.observe(dialog, { attributes: true, attributeFilter: ['class'] })
  }, navigate)
}

test('releases the modal when the app unlocks and closes in one update', async ({ page }) => {
  const { sheet, opener } = await openSheet(page, false)
  await expect(sheet.getByRole('button', { name: 'Close', exact: true })).toHaveCount(0)
  await sheet.getByRole('button', { name: 'Confirm instructions' }).press('Enter')
  await expect(sheet).toBeHidden()
  await expect(opener).toBeFocused()
  await opener.press('Enter')
  await expect(sheet.getByRole('slider')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(opener).toBeFocused()
})

test('releases the modal after Jolt loses ownership of the departing panel', async ({ page }) => {
  const { sheet, opener } = await openSheet(page)
  await interruptExit(sheet)
  await sheet.getByRole('button', { name: 'Done' }).press('Enter')
  await expect(sheet.getByRole('slider')).toHaveCount(0)
  await expect(sheet).toBeHidden()
  await expect(opener).toBeFocused()
  await opener.press('Enter')
  await expect(sheet.getByRole('slider')).toBeVisible()
})

test('retires an interrupted modal when navigation hides its document', async ({ page }) => {
  const { sheet } = await openSheet(page)
  await interruptExit(sheet, true)
  await sheet.getByRole('button', { name: 'Done' }).press('Enter')
  await page.waitForURL((url) => url.search === '?sheet-visibility-check')
  const states = await page.evaluate(() => [
    sessionStorage.getItem('sheet-before-navigation'),
    sessionStorage.getItem('sheet-hidden-during-navigation'),
  ])
  expect(states).toEqual(['true', 'false'])
})

test('reopens before an interrupted close expires and installs a working gesture controller', async ({
  page,
}) => {
  const { sheet, opener } = await openSheet(page)
  await interruptExit(sheet)
  await sheet.getByRole('button', { name: 'Close and reopen' }).press('Enter')
  await expect(sheet.getByText('Review resumed. Your instructions are still saved.')).toBeVisible()
  const slider = sheet.getByRole('slider')
  await expect(slider).toBeVisible()
  // Advance past the abandoned close's fallback before exercising the replacement controller.
  await page.waitForTimeout(1000)
  await expect(sheet).toBeVisible()
  await slider.focus()
  await slider.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(opener).toBeFocused()
})
