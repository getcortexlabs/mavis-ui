import { expect, test, type Page } from '@playwright/test'

function errorsIn(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

for (const reduced of [false, true])
  test(`a zoomed viewer closes synchronously and leaves nothing behind${reduced ? ' with reduced motion' : ''}`, async ({
    page,
  }) => {
    const errors = errorsIn(page)
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/playground/#/preview/image-viewer?lang=en')
    const trigger = page.getByRole('button', { name: 'Above the clouds', exact: true })
    const dialog = page.getByRole('dialog', { name: 'Postcards', exact: true })
    for (let round = 0; round < 3; round++) {
      await trigger.click()
      await expect(dialog).toBeVisible()
      await dialog.getByRole('button', { name: 'Zoom in', exact: true }).click()
      await expect(dialog.getByRole('button', { name: /150%/ })).toBeVisible()
      if (round === 1) {
        await dialog.getByRole('button', { name: 'Next image', exact: true }).click()
        await expect(dialog.getByRole('img', { name: 'Still waters', exact: true })).toBeVisible()
        await dialog.getByRole('button', { name: 'Zoom in', exact: true }).click()
        await expect(dialog.getByRole('button', { name: /150%/ })).toBeVisible()
      }
      await dialog.getByRole('button', { name: 'Close viewer', exact: true }).click()
      await expect(dialog).toHaveCount(0)
      await expect(trigger).toBeFocused()
      await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
    }
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.getAnimations().filter((animation) => animation.playState === 'running')
              .length,
        ),
      )
      .toBe(0)
    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.m-image-viewer-trigger img, img')]
          .filter((image) => !image.closest('dialog'))
          .map((image) => getComputedStyle(image).opacity)
          .every((value) => value === '1'),
      ),
    ).toBe(true)
    expect(errors).toEqual([])
  })
