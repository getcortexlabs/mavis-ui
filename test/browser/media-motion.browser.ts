import { expect, test, type Page } from '@playwright/test'

function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

const imagePaint = (page: Page) =>
  page.evaluate(() => {
    const image = document.querySelector<HTMLImageElement>('#image-demo img')!
    const style = getComputedStyle(image)
    return {
      opacity: Number(style.opacity),
      scale: new DOMMatrix(style.transform).a,
      filter: style.filter,
    }
  })

test('a settled image eases in from a soft zoom and blur, then rests sharp', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/image?lang=en')
  const image = page.locator('#image-demo')
  await expect(image).toHaveAttribute('data-state', 'ready')
  await page.locator('#image-demo-replay').click()
  await expect(image).toHaveAttribute('data-state', 'ready')
  await expect.poll(async () => (await imagePaint(page)).scale).toBeGreaterThan(1.005)
  await expect.poll(async () => (await imagePaint(page)).filter).toContain('blur')
  await expect.poll(async () => imagePaint(page)).toEqual({ opacity: 1, scale: 1, filter: 'none' })
  await expect(image.getByRole('img')).toHaveAccessibleName(/Forma art print/)
  expect(errors).toEqual([])
})

test('the reduced-motion image reveal skips the zoom and the failure arrival', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/image?lang=en')
  await page.locator('#image-demo-replay').click()
  await expect.poll(async () => (await imagePaint(page)).scale).toBe(1)
  await page.getByRole('switch', { name: 'Simulate error' }).click()
  const image = page.locator('#image-demo')
  await expect(image).toHaveAttribute('data-state', 'error')
  await expect(image.getByText('Image unavailable')).toBeVisible()
  const opacity = await image
    .getByText('Image unavailable')
    .evaluate((node) => getComputedStyle(node.parentElement!).opacity)
  expect(opacity).toBe('1')
  expect(errors.filter((text) => !/broken|ERR_INVALID_URL|Failed to load/i.test(text))).toEqual([])
})

test('a failed settled image brings its fallback in without moving the frame', async ({ page }) => {
  await page.goto('/playground/#/preview/image?lang=en')
  const image = page.locator('#image-demo')
  await expect(image).toHaveAttribute('data-state', 'ready')
  const before = await image.boundingBox()
  await page.getByRole('switch', { name: 'Simulate error' }).click()
  await expect(image).toHaveAttribute('data-state', 'error')
  await expect(image).toHaveAttribute('aria-label', /Image unavailable/)
  expect(await image.boundingBox()).toEqual(before)
  await expect(image.getByText('Image unavailable')).toBeVisible()
})

test('the comparison handle stretches while held and the hint never changes the value', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/image-compare?lang=en')
  const slider = page.getByRole('slider', { name: 'Choose your landscape' })
  const handle = page.locator('.m-image-compare-handle')
  const line = handle.locator('xpath=..')
  const positions = new Set<string>()
  // The hint starts once both photos decode, which can take longer than the animation itself.
  await expect
    .poll(
      async () => {
        positions.add(await line.evaluate((node) => (node as HTMLElement).style.left))
        await expect(slider).toHaveAttribute('aria-valuenow', '50')
        return positions.size
      },
      { intervals: [16] },
    )
    .toBeGreaterThan(2)
  await expect.poll(() => line.evaluate((node) => (node as HTMLElement).style.left)).toBe('50%')
  await expect(page.locator('#compare-value')).toHaveText('50')

  const box = (await slider.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2, { steps: 4 })
  const held = () =>
    handle.evaluate((node) => {
      const matrix = new DOMMatrix(getComputedStyle(node).transform)
      return { x: matrix.a, y: matrix.d }
    })
  await expect.poll(async () => (await held()).y).toBeGreaterThan(1.1)
  expect((await held()).x).toBeLessThan(1)
  await page.mouse.up()
  await expect.poll(async () => (await held()).y).toBeCloseTo(1, 2)

  await slider.focus()
  await page.keyboard.press('End')
  await expect(slider).toHaveAttribute('aria-valuenow', '100')
  await page.keyboard.press('ArrowRight')
  await expect
    .poll(() => handle.evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).e))
    .toBeGreaterThan(0.5)
  await expect(slider).toHaveAttribute('aria-valuenow', '100')
  expect(errors).toEqual([])
})

test('the first carousel slide resists a backward drag and stays chosen', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/carousel?lang=en')
  await page.evaluate(() => document.fonts.ready)
  const slide = page.getByRole('group', { name: /^Slide 1 \/ 3$/ })
  const box = (await slide.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.3, box.y + 80)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.3 + 160, box.y + 80, { steps: 10 })
  // WebKit paints Jolt frames lazily; wait for the resisted slide to reach the pointer.
  await expect.poll(async () => (await slide.boundingBox())!.x - box.x).toBeGreaterThan(0)
  expect((await slide.boundingBox())!.x - box.x).toBeLessThan(110)
  await page.mouse.up()
  await expect.poll(async () => (await slide.boundingBox())!.x).toBeCloseTo(box.x, 0)
  await expect(page.locator('#carousel-value')).toHaveText('explore')

  await page.getByRole('button', { name: 'Next slide' }).click()
  const next = page.getByRole('group', { name: /^Slide 2 \/ 3$/ })
  await expect
    .poll(() => next.evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).a))
    .toBeLessThan(0.999)
  await expect
    .poll(() => next.evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).a))
    .toBe(1)
  await expect(page.getByRole('status').filter({ hasText: '2 / 3' })).toBeVisible()
  expect(errors).toEqual([])
})

test('dragging a photo down fades the viewer around it and a page change slides in', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/image-viewer?lang=en')
  await page.getByRole('button', { name: 'Above the clouds', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Postcards', exact: true })
  const zoomIn = dialog.getByRole('button', { name: 'Zoom in', exact: true })
  await expect(zoomIn).toBeEnabled()
  const fade = () =>
    page.evaluate(() =>
      ['.m-image-viewer-backdrop', '.m-image-viewer-chrome'].map((selector) =>
        Number(getComputedStyle(document.querySelector(selector)!).opacity),
      ),
    )
  const photo = dialog.locator('.m-image-viewer-viewport img')
  const slide = dialog.locator('[data-mavis-pages] > :first-child')
  const box = (await photo.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 150, { steps: 10 })
  await expect.poll(async () => Math.max(...(await fade()))).toBeLessThan(0.9)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 6, { steps: 6 })
  await page.mouse.up()
  await expect.poll(fade).toEqual([1, 1])
  await expect(dialog).toBeVisible()

  await dialog.getByRole('button', { name: 'Next image', exact: true }).click()
  await expect(dialog.getByRole('status')).toContainText('2 / 3')
  await expect
    .poll(() => slide.evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).e))
    .toBeGreaterThan(1)
  await expect(zoomIn).toBeEnabled()
  await expect
    .poll(() => slide.evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).e))
    .toBe(0)
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  expect(errors).toEqual([])
})

test('the crop guides brighten during a drag and fade back afterwards', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/image-cropper?lang=en')
  const guides = page.locator('#studio-cropper .m-image-cropper-guides')
  await expect(guides).toHaveAttribute('aria-hidden', 'true')
  const opacity = () => guides.evaluate((node) => Number(getComputedStyle(node).opacity))
  await expect.poll(opacity).toBeCloseTo(0.35, 2)
  const box = (await guides.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 - 30, box.y + box.height / 2 - 20, { steps: 6 })
  await expect.poll(opacity).toBe(1)
  await page.mouse.up()
  await expect.poll(opacity).toBeCloseTo(0.35, 2)
  await page.getByRole('button', { name: 'Move right', exact: true }).click()
  await expect.poll(opacity).toBeGreaterThan(0.5)
  await expect.poll(opacity).toBeCloseTo(0.35, 2)
  expect(errors).toEqual([])
})
