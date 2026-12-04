import { expect, test } from '@playwright/test'

test('a step retains the outgoing glyph and ink as the field exposes its new error', async ({
  page,
}) => {
  await page.goto('/playground/#/checks/replacements?lang=en')
  const mark = page.locator('.m-step-mark').first()
  await expect(mark.locator('.m-icon')).toHaveCount(1)
  const before = await mark
    .locator('.m-icon')
    .evaluate((el) => ({ glyph: el.textContent, ink: getComputedStyle(el).color }))
  const result = await mark.evaluate(async (el) => {
    document.querySelector<HTMLElement>('#replacement-change')!.click()
    await new Promise(requestAnimationFrame)
    return {
      glyphs: [...el.querySelectorAll('.m-icon')].map((icon) => ({
        glyph: icon.textContent,
        ink: getComputedStyle(icon).color,
      })),
      messages: [...document.querySelectorAll('.m-field-message p')].map((p) => ({
        text: p.textContent,
        hidden: !!p.closest('[aria-hidden="true"]'),
      })),
    }
  })
  expect(result.glyphs).toHaveLength(2)
  expect(result.glyphs[0]).toEqual(before)
  expect(result.glyphs[1]!.ink).not.toBe(before.ink)
  expect(result.glyphs[1]!.glyph).not.toBe(before.glyph)
  expect(result.messages).toContainEqual({ text: 'Describe this photo', hidden: true })
  expect(result.messages).toContainEqual({ text: 'Add a caption', hidden: false })
  await expect(mark.locator('.m-icon')).toHaveCount(1)
  await expect(page.locator('#replacement-content')).toBeVisible()
  await expect(page.locator('#replacement-count')).toHaveText('10')
  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  await page.getByRole('button', { name: 'Save photo' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('reduced motion settles the replacement and keeps the new field description', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground/#/checks/replacements?lang=en')
  await page.locator('#replacement-change').click()
  await expect(page.locator('.m-step-mark').first().locator('.m-icon')).toHaveCount(1)
  await expect(page.getByText('Describe this photo')).toHaveCount(0)
  await expect(page.locator('#replacement-content')).toBeVisible()
  await page.locator('#replacement-change').click()
  await expect(page.getByText('Describe this photo')).toBeVisible()
  await expect(page.getByText('Add a caption')).toHaveCount(0)
})
