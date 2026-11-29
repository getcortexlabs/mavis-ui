import { expect, test, type Locator, type Page } from '@playwright/test'

function errors(page: Page) {
  const list: string[] = []
  page.on('pageerror', (error) => list.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') list.push(message.text())
  })
  return list
}
const scale = (locator: Locator) =>
  locator.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).a)
const origin = (locator: Locator) =>
  locator.evaluate((element) =>
    getComputedStyle(element).transformOrigin.split(' ').map(parseFloat),
  )

test('a menu grows out of its trigger, staggers its actions and acknowledges a choice', async ({
  page,
}) => {
  const seen = errors(page)
  await page.goto('/playground/#/preview/menu?lang=en')
  const trigger = page.getByRole('button', { name: 'Actions', exact: true })
  await trigger.click()
  const menu = page.getByRole('menu')
  const [first, second] = [page.locator('.m-menu-item').nth(0), page.locator('.m-menu-item').nth(2)]
  const early = await Promise.all([scale(menu), first.evaluate((e) => getComputedStyle(e).opacity)])
  const later = await second.evaluate((e) => Number(getComputedStyle(e).opacity))
  expect(early[0]).toBeLessThan(1)
  expect(later).toBeLessThan(1)
  await expect.poll(() => scale(menu)).toBeCloseTo(1, 2)
  const [box, anchor] = await Promise.all([menu.boundingBox(), trigger.boundingBox()])
  const [x, y] = await origin(menu)
  expect(Math.abs(box!.x + x! - (anchor!.x + anchor!.width / 2))).toBeLessThan(2)
  expect(y).toBe(0)
  await expect(page.getByRole('menuitem', { name: 'Edit collection' })).toBeFocused()
  await page.getByRole('menuitem', { name: 'Duplicate' }).click()
  await expect(page.locator('#menu-selection')).toHaveText('duplicate')
  await expect(page.locator('.m-menu-item[data-chosen]')).toHaveCount(1)
  await expect(menu).toHaveCount(0)
  await expect(trigger).toBeFocused()
  expect(seen).toEqual([])
})

test('a menu closes at once under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground/#/preview/menu?lang=en')
  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Duplicate' }).click()
  await expect(page.locator('.m-menu-item[data-chosen]')).toHaveCount(0)
  await expect(page.getByRole('menu')).toHaveCount(0)
})

test('a dialog grows from its opener, including in Safari, and shrinks back on close', async ({
  page,
}) => {
  const seen = errors(page)
  await page.goto('/playground/#/checks/dialog')
  const opener = page.locator('#normal')
  await opener.click()
  const dialog = page.locator('dialog.m-dialog')
  await expect(dialog).toBeVisible()
  const [x, y] = await origin(dialog)
  const box = await opener.boundingBox()
  expect(Math.abs(x! - (box!.x + box!.width / 2))).toBeLessThan(2)
  expect(Math.abs(y! - (box!.y + box!.height / 2))).toBeLessThan(2)
  await expect.poll(() => scale(dialog)).toBeCloseTo(1, 2)
  const smallest = await dialog.evaluate(
    (element) =>
      new Promise<number>((resolve) => {
        element.querySelector<HTMLElement>('[data-dialog-cancel]')!.click()
        let least = 1
        const sample = () => {
          if (!element.isConnected) return resolve(least)
          least = Math.min(least, new DOMMatrix(getComputedStyle(element).transform).a)
          requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      }),
  )
  expect(smallest).toBeLessThan(1)
  await expect(dialog).toHaveCount(0)
  expect(seen).toEqual([])
})

test('a tooltip pops from its trigger and leans toward the pointer without covering it', async ({
  page,
}) => {
  const seen = errors(page)
  await page.goto('/playground/#/preview/tooltip?lang=en')
  const trigger = page.getByRole('button', { name: 'About this metric', exact: true })
  const box = (await trigger.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  const tooltip = page.getByRole('tooltip')
  await expect(tooltip).toBeVisible()
  await expect.poll(() => scale(tooltip)).toBeCloseTo(1, 2)
  const lean = page.locator('.m-tooltip-lean')
  const shift = () => lean.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).e)
  await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2, { steps: 4 })
  await expect.poll(shift).toBeGreaterThan(2)
  expect(await shift()).toBeLessThanOrEqual(4)
  await page.mouse.move(box.x + 1, box.y + box.height / 2, { steps: 4 })
  await expect.poll(shift).toBeLessThan(-2)
  const help = (await tooltip.boundingBox())!
  const overlaps =
    help.x < box.x + box.width &&
    help.x + help.width > box.x &&
    help.y < box.y + box.height &&
    help.y + help.height > box.y
  expect(overlaps).toBe(false)
  await expect(page.locator('body')).toBeFocused()
  expect(seen).toEqual([])
})

test('a tooltip stays still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground/#/preview/tooltip?lang=en')
  const trigger = page.getByRole('button', { name: 'About this metric', exact: true })
  const box = (await trigger.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await expect(page.getByRole('tooltip')).toBeVisible()
  await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2, { steps: 4 })
  await page.waitForTimeout(400)
  const shift = await page
    .locator('.m-tooltip-lean')
    .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).e)
  expect(shift).toBe(0)
})

test('the sheet handle stretches while held and springs back', async ({ page }) => {
  const seen = errors(page)
  await page.goto('/playground/#/preview/sheet?lang=en')
  await page.getByRole('button', { name: 'Open sheet', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Filters' })
  await expect(dialog).toBeVisible()
  const bar = page.locator('.m-sheet-handle span')
  const width = () => bar.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a)
  await expect.poll(() => dialog.evaluate((e) => e.dataset.motion)).toBe('jolt-bottom-sheet')
  await page.waitForTimeout(500)
  const box = (await page.locator('.m-sheet-handle').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await expect.poll(width).toBeGreaterThan(1.3)
  await page.mouse.up()
  await expect.poll(width).toBeCloseTo(1, 2)
  await expect(dialog).toBeVisible()
  expect(seen).toEqual([])
})
