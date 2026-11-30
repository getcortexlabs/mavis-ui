import { expect, test, type Page } from '@playwright/test'

function errorsIn(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

test('glass keeps its own controls usable, retargets and falls back to a solid surface', async ({
  page,
}) => {
  const errors = errorsIn(page)
  await page.goto('/playground/#/showcase/prism?lang=en')
  const glass = page.locator('#prism-glass')
  await glass.scrollIntoViewIfNeeded()
  await expect(page.locator('#prism-glass-backend')).toHaveText('css-backdrop-filter')
  const filter = () => glass.evaluate((el) => getComputedStyle(el).backdropFilter)
  await expect.poll(filter).toContain('blur(')
  const frosted = await filter()
  await page.locator('#prism-frost').click()
  await expect(page.locator('#prism-frost')).toHaveText('Frost')
  await expect.poll(filter).not.toBe(frosted)
  await page.locator('#prism-frost').click()
  await expect.poll(filter).toBe(frosted)
  await page.emulateMedia({ forcedColors: 'active' })
  await page.locator('#prism-frost').click()
  await expect(page.locator('#prism-glass-backend')).toHaveText('solid · forced-colors')
  await expect.poll(filter).toMatch(/^(none|blur\(0px\))$/)
  await page.emulateMedia({ forcedColors: 'none' })
  await page.locator('#prism-replace').click()
  await expect(page.locator('#prism-glass-backend')).toHaveText('css-backdrop-filter')
  await page.locator('#prism-mount').click()
  await expect(glass).toHaveCount(0)
  await page.locator('#prism-mount').click()
  await expect(page.locator('#prism-glass-backend')).toHaveText('css-backdrop-filter')
  expect(errors).toEqual([])
})

test('particles stay decorative under application controls and confetti respects reduced motion', async ({
  page,
}) => {
  const errors = errorsIn(page)
  await page.goto('/playground/#/showcase/prism?lang=en')
  const sky = page.locator('#prism-sky')
  const layer = sky.locator('[data-jolt-effect="particles"]')
  await expect(layer).toHaveCount(1)
  await expect(layer).toHaveAttribute('aria-hidden', 'true')
  expect(await layer.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none')
  const wish = page.locator('#prism-wish')
  const hit = await wish.evaluate((el) => {
    const box = el.getBoundingClientRect()
    const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    return Boolean(top && el.contains(top))
  })
  expect(hit).toBe(true)
  await wish.click()
  await expect(wish).toHaveText('1 wish made')
  const width = () => layer.locator('canvas').evaluate((el) => (el as HTMLCanvasElement).width)
  const before = await width()
  await page.setViewportSize({ width: 600, height: 844 })
  await expect.poll(width).not.toBe(before)
  await page.locator('#prism-confetti').click()
  await expect(page.locator('body > [data-jolt-effect="confetti"]')).toHaveCount(1)
  await expect(page.locator('#prism-celebrated')).toHaveText('Celebrated 1×')
  await expect(page.locator('body > [data-jolt-effect="confetti"]')).toHaveCount(0, {
    timeout: 10000,
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('#prism-confetti').click()
  await expect(page.locator('#prism-celebrated')).toHaveText('Celebrated 2×')
  await expect(page.locator('body > [data-jolt-effect="confetti"]')).toHaveCount(0)
  await page.locator('#prism-particles').click()
  await expect(layer).toHaveCount(0)
  await page.locator('#prism-particles').click()
  await page.locator('#prism-mount').click()
  await expect(sky).toHaveCount(0)
  await expect(page.locator('[data-jolt-effect]')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('pointer distortion releases capture and touch styles when it ends', async ({
  page,
  browserName,
}) => {
  const errors = errorsIn(page)
  await page.goto('/playground/#/showcase/prism?lang=en')
  await expect(page.locator('#prism-ready')).toHaveText('Image ready')
  const image = page.locator('#prism-photo img')
  await image.scrollIntoViewIfNeeded()
  const touch = () => image.evaluate((el) => (el as HTMLElement).style.touchAction)
  const original = await touch()
  await page.locator('#prism-distortion').click()
  await expect(page.locator('#prism-status')).toHaveText('playing')
  expect(await touch()).toBe('none')
  const box = (await image.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  if (browserName === 'chromium')
    expect(await image.evaluate((el) => el.hasPointerCapture(1))).toBe(true)
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 20, { steps: 6 })
  await page.locator('#prism-stop').dispatchEvent('click')
  await expect(page.locator('#prism-status')).toHaveText('cancelled')
  expect(await touch()).toBe(original)
  expect(await image.evaluate((el) => el.hasPointerCapture(1))).toBe(false)
  await page.mouse.up()
  await expect(page.locator('#prism-error')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a gradient card follows the theme, keeps its press feedback and can be paused', async ({
  page,
}) => {
  const errors = errorsIn(page)
  await page.goto('/playground/#/showcase/lustre?lang=en')
  const paint = page.locator('#lustre-paint')
  const image = () => paint.evaluate((el) => getComputedStyle(el).backgroundImage)
  await expect.poll(image).toContain('linear-gradient')
  const light = await image()
  await page.getByRole('button', { name: 'Change theme' }).click()
  await expect.poll(image).not.toBe(light)
  await expect.poll(image).toContain('linear-gradient')
  const box = (await paint.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await expect
    .poll(() => paint.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).a))
    .toBeLessThan(1)
  expect(await image()).toContain('linear-gradient')
  await page.mouse.up()
  await expect(page.locator('#lustre-presses')).toHaveText('1 presses')
  await page.locator('#lustre-pause').click()
  await page.locator('#lustre-shift').click()
  await page.locator('#lustre-pause').click()
  await expect.poll(image).toContain('linear-gradient')
  expect(errors).toEqual([])
})

test('finite emission drains and blur seeking, disposal and replacement preserve the latest host filter', async ({
  page,
}) => {
  const errors = errorsIn(page)
  await page.goto('/playground/#/checks/surface-ownership')
  const host = page.locator('#owner-target'),
    filter = () => host.evaluate((node) => (node as HTMLElement).style.filter)
  await page.locator('#owner-finite').click()
  await expect(host.locator('canvas')).toHaveCount(1)
  await expect(host.locator('canvas')).toHaveCount(0)
  await host.evaluate((node) => {
    ;(node as HTMLElement).style.filter = 'contrast(1.4)'
  })
  await page.locator('#owner-scrub').click()
  await expect.poll(filter).toContain('blur(')
  await expect
    .poll(async () => Number(await page.locator('#owner-amount').innerText()))
    .toBeCloseTo(0.5, 1)
  await host.evaluate((node) => {
    ;(node as HTMLElement).style.filter = 'brightness(1.25)'
  })
  await page.locator('#owner-stop').click()
  expect(await filter()).toBe('brightness(1.25)')
  await page.locator('#owner-scrub').click()
  const old = await host.elementHandle()
  await page.locator('#owner-replace').click()
  expect(await old!.evaluate((node) => node.isConnected)).toBe(false)
  expect(await filter()).not.toContain('blur(')
  await expect(host).toHaveText('Original content')
  expect(errors).toEqual([])
})
