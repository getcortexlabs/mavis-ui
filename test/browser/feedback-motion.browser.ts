import { expect, test, type Locator, type Page } from '@playwright/test'

const transform = (locator: Locator) =>
  locator.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform))
function errors(page: Page) {
  const list: string[] = []
  page.on('pageerror', (error) => list.push(error.message))
  return list
}

test('Toast springs in, drains with the real clock, holds while paused and leaves along a swipe', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto('/playground/#/components/toast')
  const toast = page.locator('.m-toast')
  await page.getByRole('button', { name: 'Sucesso', exact: true }).click()
  await expect(toast).toHaveCSS('opacity', '1')
  const fill = toast.locator('.m-toast-countdown-fill')
  await expect(fill).toBeVisible()
  const before = (await fill.boundingBox())!.width
  await expect.poll(async () => (await fill.boundingBox())!.width).toBeLessThan(before - 10)
  await toast.hover()
  await page.waitForTimeout(150)
  const held = (await fill.boundingBox())!.width
  await page.waitForTimeout(600)
  expect(Math.abs((await fill.boundingBox())!.width - held)).toBeLessThan(1)
  const box = (await toast.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  for (let step = 1; step <= 8; step++)
    await page.mouse.move(box.x + box.width / 2 + step * 20, box.y + box.height / 2)
  await expect.poll(async () => (await transform(toast)).e).toBeGreaterThan(80)
  await page.mouse.up()
  await expect(toast).toHaveCount(0)

  await page.getByRole('button', { name: 'Sem fechar sozinho' }).click()
  await expect(toast).toHaveCSS('opacity', '1')
  await expect(toast.locator('.m-toast-countdown')).toHaveCount(0)
  const start = (await toast.boundingBox())!
  await page.mouse.move(start.x + 80, start.y + 30)
  await page.mouse.down()
  await page.mouse.move(start.x + 110, start.y + 30, { steps: 4 })
  await page.mouse.up()
  await expect.poll(async () => Math.abs((await transform(toast)).e)).toBeLessThan(1)
  await expect(toast).toHaveCount(1)
  await page.getByRole('button', { name: 'Fechar aviso', exact: true }).click()
  await expect(toast).toHaveCount(0)
  expect(failures).toEqual([])
})

test('Toast countdown and arrival stay still under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground/#/components/toast')
  await page.getByRole('button', { name: 'Sucesso', exact: true }).click()
  const fill = page.locator('.m-toast-countdown-fill')
  await expect(fill).toBeVisible()
  const first = (await fill.boundingBox())!.width
  await page.waitForTimeout(500)
  expect(Math.abs((await fill.boundingBox())!.width - first)).toBeLessThan(1)
})

test('Alert collapses through v-model:open and its icon reacts to a new tone', async ({ page }) => {
  const failures = errors(page)
  await page.goto('/playground/#/components/alert')
  const notice = page.locator('#alert-example')
  await page.getByRole('button', { name: 'Erro', exact: true }).click()
  await expect(notice).toHaveAttribute('data-tone', 'error')
  await expect(notice.getByRole('button', { name: 'Fechar aviso' })).toBeVisible()
  const height = (await notice.boundingBox())!.height
  await page.getByRole('button', { name: 'Fechar aviso', exact: true }).click()
  await expect
    .poll(async () =>
      notice.evaluateAll(
        (elements, before) =>
          !elements.length || elements[0]!.getBoundingClientRect().height < before,
        height,
      ),
    )
    .toBe(true)
  await expect(notice).toHaveCount(0)
  await page.getByRole('button', { name: 'Mostrar aviso', exact: true }).click()
  await expect(notice).toBeVisible()
  expect(failures).toEqual([])
})

test('Progress celebrates reaching max once, and only when asked', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/playground/#/components/progress')
  const track = page.getByRole('progressbar', { name: 'Download da coleção' })
  await page.getByRole('button', { name: 'Zerar', exact: true }).click()
  for (let n = 0; n < 5; n++)
    await page.getByRole('button', { name: 'Avançar', exact: true }).click()
  await expect(track).toHaveAttribute('aria-valuenow', '100')
  await expect(page.locator('canvas')).toHaveCount(1)
  const fill = track.locator('.m-progress-fill')
  await expect
    .poll(async () =>
      Math.abs((await fill.boundingBox())!.width - (await track.boundingBox())!.width),
    )
    .toBeLessThan(0.5)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: 'Zerar', exact: true }).click()
  for (let n = 0; n < 5; n++)
    await page.getByRole('button', { name: 'Avançar', exact: true }).click()
  await expect(track).toHaveAttribute('aria-valuenow', '100')
  await expect(page.locator('canvas')).toHaveCount(0)
})

test('Skeleton waves together and hands over to content in place', async ({ page }) => {
  const failures = errors(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/playground/#/components/skeleton')
  const shapes = page.locator('.m-skeleton')
  await expect(shapes).toHaveCount(7)
  await expect(shapes.first()).toHaveAttribute('data-effect', 'wave')
  // One clock, offset by place: shapes on different rows are at different points of the pulse.
  await expect
    .poll(() =>
      shapes.evaluateAll(
        (elements) =>
          new Set(elements.map((element) => Number(getComputedStyle(element).opacity).toFixed(2)))
            .size,
      ),
    )
    .toBeGreaterThan(1)
  await page.getByRole('button', { name: 'Mostrar conteúdo' }).click()
  await expect(shapes).toHaveCount(0)
  const heading = page.getByText('Ideias precisam respirar.', { exact: true })
  await expect(heading).toBeVisible()
  await expect.poll(async () => (await transform(heading.locator('..'))).f).toBeCloseTo(0, 0)
  expect(failures).toEqual([])
})

test('Badge pops in, bumps on change and leaves the layout only after its exit', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto('/playground/#/components/badge')
  const badge = page.locator('#badge-alerts')
  await expect(badge).toHaveText('1')
  await expect(badge).toHaveAttribute('data-pulse', 'true')
  await page.getByRole('button', { name: 'Chegou um aviso' }).click()
  await expect(badge).toHaveText('2')
  await expect(badge).toHaveAccessibleName('2 avisos novos')
  await page.getByRole('button', { name: 'Limpar avisos' }).click()
  await expect(badge).toHaveAttribute('inert', '')
  await expect(badge).toHaveCount(0)
  await page.getByRole('button', { name: 'Chegou um aviso' }).click()
  await expect(badge).toHaveText('1')
  await expect.poll(async () => (await transform(badge)).a).toBeCloseTo(1, 2)
  // The ring is the loop every renderer shares; reduced motion keeps it at rest.
  const ring = badge.locator('.m-badge-ring')
  const scales = () =>
    ring.evaluate(async (element) => {
      const values: number[] = []
      for (let i = 0; i < 18; i++) {
        values.push(new DOMMatrixReadOnly(getComputedStyle(element).transform).a)
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
      return Math.max(...values) - Math.min(...values)
    })
  await expect.poll(scales).toBeGreaterThan(0.01)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(scales).toBe(0)
  await expect(ring).toHaveCSS('opacity', '0')
  expect(failures).toEqual([])
})

test('EmptyState arrives in stages and gives its artwork pointer depth', async ({ page }) => {
  const failures = errors(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/playground/#/components/empty-state')
  const state = page.locator('.m-empty-state').first()
  await state.scrollIntoViewIfNeeded()
  const title = state.locator('h1, h2, h3').first()
  await expect
    .poll(async () => Number(await title.evaluate((el) => getComputedStyle(el).opacity)))
    .toBe(1)
  const icon = state.locator('.m-icon').first()
  const box = (await state.boundingBox())!
  await page.mouse.move(box.x + box.width - 8, box.y + 12)
  await expect.poll(async () => (await transform(icon)).e).toBeGreaterThan(0.5)
  await page.mouse.move(box.x + 8, box.y + 12)
  await expect.poll(async () => (await transform(icon)).e).toBeLessThan(-0.5)
  expect(failures).toEqual([])
})
