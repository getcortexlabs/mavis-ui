import { expect, test, type Locator, type Page } from '@playwright/test'

test('keeps circles and bars inside the layout in both themes and narrow screens', async ({
  page,
}, info) => {
  await page.goto('/playground/#/components/skeleton')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const theme of ['mavis', 'midnight']) {
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      const shapes = page.locator('.m-skeleton')
      await expect(shapes).toHaveCount(7)
      const circle = await shapes.first().boundingBox()
      expect(circle!.width).toBe(48)
      expect(circle!.height).toBe(48)
      await expect(shapes.first()).toHaveAttribute('aria-hidden', 'true')
      await expect(shapes.first()).toHaveAttribute('inert', '')
      expect(await page.getByRole('main').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
        true,
      )
      await page.screenshot({ path: info.outputPath(`skeleton-${theme}-${width}.png`) })
    }
    if (theme === 'mavis') await page.getByRole('button', { name: 'Trocar tema' }).click()
  }
})

/** Opacity read every 50 ms for most of a second. */
const opacities = (shape: Locator) =>
  shape.evaluate(async (element) => {
    const values: number[] = []
    for (let i = 0; i < 14; i++) {
      values.push(Number(getComputedStyle(element).opacity))
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    return values
  })
const spread = (values: number[]) => Math.max(...values) - Math.min(...values)
const hide = (page: Page, hidden: boolean | undefined) =>
  page.evaluate((hidden) => {
    if (hidden === undefined) delete (document as unknown as { hidden?: boolean }).hidden
    else Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)

test('switches between the pulse and a static shape, including live reduced motion changes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/playground/#/components/skeleton')
  const shape = page.locator('.m-skeleton').first()
  const toggle = page.getByRole('switch', { name: 'Animar placeholders' })
  await expect.poll(async () => spread(await opacities(shape))).toBeGreaterThan(0.05)
  await toggle.click()
  await expect.poll(async () => spread(await opacities(shape))).toBe(0)
  await expect(shape).toHaveCSS('opacity', '1')
  await toggle.click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(async () => spread(await opacities(shape))).toBe(0)
  await expect(shape).toHaveCSS('opacity', '1')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(async () => spread(await opacities(shape))).toBeGreaterThan(0.05)
})

test('holds the pulse in a hidden document and goes on from where it was', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/playground/#/components/skeleton')
  const shape = page.locator('.m-skeleton').first()
  await expect.poll(async () => spread(await opacities(shape))).toBeGreaterThan(0.05)
  await hide(page, true)
  await page.waitForTimeout(100)
  const held = await opacities(shape)
  expect(spread(held)).toBe(0)
  await hide(page, false)
  // Two frames of the pulse move it a few hundredths; a clock that kept running would not.
  const resumed = Number(await shape.evaluate((element) => getComputedStyle(element).opacity))
  expect(Math.abs(resumed - held.at(-1)!)).toBeLessThan(0.1)
  await expect.poll(async () => spread(await opacities(shape))).toBeGreaterThan(0.05)
  // Pausing in the demo while hidden stays paused after the document shows again.
  await hide(page, true)
  await page.getByRole('switch', { name: 'Animar placeholders' }).click()
  await hide(page, undefined)
  await expect.poll(async () => spread(await opacities(shape))).toBe(0)
})

test('replaces loading shapes with content and releases them across navigation', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/components/skeleton')
  for (let n = 0; n < 3; n++) {
    await page.getByRole('button', { name: 'Mostrar conteúdo' }).click()
    await expect(page.locator('.m-skeleton')).toHaveCount(0)
    await expect(page.getByText('Ideias precisam respirar.', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Carregar novamente' }).click()
    await expect(page.locator('.m-skeleton')).toHaveCount(7)
  }
  await page.getByRole('button', { name: '← Componentes' }).click()
  // The gallery uses static shapes in its Skeleton artwork.
  await expect(page.locator('.m-skeleton[data-animated="true"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Explorar Skeleton', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Mostrar conteúdo' })).toBeVisible()
  expect(errors).toEqual([])
})

test('preserves Library selection and saved readings through a simulated refresh', async ({
  page,
}) => {
  await page.goto('/playground/#/showcase/library')
  const design = page.getByRole('button', { name: 'Design', exact: true })
  await design.focus()
  await design.press('Space')
  await expect(design).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('tab', { name: 'Salvos (1)' }).click()
  await page.getByRole('button', { name: 'Atualizar coleção' }).click()
  await expect(page.getByRole('button', { name: 'Atualizar coleção' })).toBeDisabled()
  await expect(page.locator('.m-skeleton')).toHaveCount(12)
  await expect(page.getByRole('button', { name: 'Remover dos salvos' })).toHaveCount(0)
  await expect(page.locator('.m-skeleton')).toHaveCount(0, { timeout: 4000 })
  await expect(page.getByRole('tab', { name: 'Salvos (1)' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.getByRole('button', { name: 'Remover dos salvos' })).toBeVisible()
  await page.getByRole('tab', { name: 'Explorar', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Design', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await page.getByRole('button', { name: 'Atualizar coleção' }).click()
  await page.getByRole('button', { name: '← Showcase' }).click()
  await expect(page.locator('.m-skeleton')).toHaveCount(0)
})
