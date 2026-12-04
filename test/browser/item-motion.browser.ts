import { expect, test, type Locator, type Page } from '@playwright/test'

const shift = (element: Locator) =>
  element.evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).m41)
const scale = (element: Locator) =>
  element.evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).a)
function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

test('a chip check pops in, leaves before it hides and the reserved room never changes', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/chip')
  const chip = page.locator('#long-chip')
  const action = chip.getByRole('button')
  const mark = chip.locator('.m-chip-mark')
  const width = (await chip.boundingBox())!.width
  await expect(mark).toHaveCSS('visibility', 'hidden')
  await action.click()
  await expect(action).toHaveAttribute('aria-pressed', 'true')
  await expect(mark).toHaveCSS('visibility', 'visible')
  await expect.poll(() => scale(mark)).toBeCloseTo(1, 2)
  await action.click()
  await expect(action).toHaveAttribute('aria-pressed', 'false')
  await expect(mark).toHaveCSS('visibility', 'visible')
  await expect(mark).toHaveCSS('visibility', 'hidden')
  expect((await chip.boundingBox())!.width).toBe(width)
  expect(errors).toEqual([])
})

test('a removed chip leaves through the parent list while the removal stays immediate', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/components/chip')
  await page.getByRole('button', { name: 'Remover NativeScript', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Remover NativeScript', exact: true })).toHaveCount(
    0,
  )
  await expect(page.locator('[data-jolt-layout-exit]')).toHaveCount(1)
  await expect(page.locator('[data-jolt-layout-exit]')).toHaveCSS('pointer-events', 'none')
  await expect(page.locator('[data-jolt-layout-exit]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Restaurar tags', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Remover NativeScript', exact: true }),
  ).toBeVisible()
  expect(errors).toEqual([])
})

test('an interactive row leans its chevron on hover and press, then settles', async ({ page }) => {
  await page.goto('/playground/#/components/list-item')
  const row = page.getByRole('button', { name: /^Biblioteca de ideias/ })
  const card = page.locator('.m-card', { has: row }).last()
  const chevron = card.locator('.m-list-item-chevron')
  expect(await shift(chevron)).toBe(0)
  const box = (await row.boundingBox())!
  await page.mouse.move(box.x + 24, box.y + box.height / 2)
  await expect.poll(() => shift(chevron)).toBeCloseTo(3, 0)
  await page.mouse.down()
  await expect.poll(() => shift(chevron)).toBeCloseTo(6, 0)
  await page.mouse.up()
  await page.mouse.move(1, 1)
  await expect.poll(() => shift(chevron)).toBeCloseTo(0, 0)
  await expect(page.locator('#list-selection')).toHaveText('Selecionado: Biblioteca de ideias')
})

test('an avatar stack opens on hover, closes on leave and bumps a changed overflow count', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/preview/avatar-group?lang=en')
  const group = page.locator('.m-avatar-group')
  const cells = group.locator(':scope > * > *')
  const left = () => cells.evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().left))
  await expect(group.locator('.m-avatar')).toHaveCount(3)
  const rest = await left()
  await group.hover()
  await expect.poll(async () => (await left())[0]! < rest[0]!).toBe(true)
  await expect.poll(async () => (await left()).at(-1)! > rest.at(-1)!).toBe(true)
  await page.mouse.move(1, 1)
  await expect.poll(left).toEqual(rest)
  const count = group.locator(':scope > :last-child > * > *')
  const peak = await count.evaluateHandle((node) => {
    const seen = { max: 1 }
    const sample = () => {
      seen.max = Math.max(seen.max, new DOMMatrix(getComputedStyle(node).transform).a)
      if (node.isConnected) requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
    return seen
  })
  await page.getByRole('button', { name: 'Invite a guest', exact: true }).click()
  await expect(group).toContainText('+3')
  await expect.poll(() => peak.evaluate((seen) => seen.max)).toBeGreaterThan(1.02)
  await expect.poll(() => scale(count)).toBeCloseTo(1, 2)
  await expect(page.getByRole('button', { name: 'Show all 6 credits' })).toBeVisible()
  expect(errors).toEqual([])
})

test('the pagination marker follows the current page and stays under it after the window shifts', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/components/pagination')
  const navigation = page.getByRole('navigation', { name: 'Páginas de destinos' })
  const marker = navigation.locator('.m-pagination-marker')
  const under = async (name: string) => {
    const button = (await navigation.getByRole('button', { name, exact: true }).boundingBox())!
    const bar = (await marker.boundingBox())!
    const center = bar.x + bar.width / 2
    return center > button.x && center < button.x + button.width && bar.y >= button.y
  }
  await expect(marker).toHaveCount(1)
  expect(await under('Página 1')).toBe(true)
  for (const page of ['Página 2', 'Página 5', 'Página 4']) {
    await navigation.getByRole('button', { name: page, exact: true }).click()
    await expect(navigation.getByRole('button', { name: page, exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(marker).toHaveCount(1)
    await expect.poll(() => under(page)).toBe(true)
  }
  await expect(marker).toHaveAttribute('aria-hidden', 'true')
  expect(errors).toEqual([])
})

test('a page chosen from the keyboard does not travel while it keeps focus', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/components/pagination')
  const navigation = page.getByRole('navigation', { name: 'Páginas de destinos' })
  const choose = async (name: string) => {
    const button = navigation.getByRole('button', { name, exact: true })
    await button.focus()
    expect(await button.evaluate((node) => node.matches(':focus-visible'))).toBe(true)
    return button
  }
  const second = await choose('Página 2')
  await page.keyboard.press('Enter')
  await expect(second).toHaveAttribute('aria-current', 'page')
  const fifth = await choose('Página 5')
  const before = (await fifth.boundingBox())!.x
  await page.evaluate(() => {
    const seen: number[] = []
    ;(window as unknown as { seen: number[] }).seen = seen
    const started = performance.now()
    const sample = () => {
      const active = document.activeElement as HTMLElement
      seen.push(Math.round(active.getBoundingClientRect().x * 2) / 2)
      if (performance.now() - started < 700) requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  await page.keyboard.press('Enter')
  await expect(fifth).toHaveAttribute('aria-current', 'page')
  await expect(fifth).toBeFocused()
  await page.waitForTimeout(750)
  const positions = await page.evaluate(() => (window as unknown as { seen: number[] }).seen)
  const after = (await fifth.boundingBox())!.x
  expect(Math.abs(after - before)).toBeGreaterThan(4)
  expect(positions.filter((x) => Math.abs(x - before) > 1 && Math.abs(x - after) > 1)).toEqual([])
  expect(errors).toEqual([])
})

test('a page receiving focus during a window change immediately settles its row', async ({
  page,
}) => {
  await page.goto('/playground/#/preview/pagination?lang=en')
  const nav = page.getByRole('navigation', { name: 'Destination pages' })
  const second = nav.getByRole('button', { name: 'Page 2', exact: true })
  const last = nav.getByRole('button', { name: 'Page 5', exact: true })
  await second.click()
  await expect(second).toHaveAttribute('aria-current', 'page')
  // The app accepts asynchronously. Move focus outside the pager first so the
  // upcoming window is allowed to animate, then return while it is in flight.
  await last.click()
  await page.getByRole('textbox').focus()
  const sample = await last.evaluate(async (button) => {
    const wrapper = button.parentElement!
    const translation = () => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(wrapper).transform)
      return Math.hypot(matrix.e, matrix.f)
    }
    const deadline = performance.now() + 3000
    while (performance.now() < deadline) {
      await new Promise(requestAnimationFrame)
      const moving = translation()
      if (moving < 2 || button.getAttribute('aria-current') !== 'page') continue
      button.focus({ preventScroll: true })
      const focused = translation()
      await new Promise(requestAnimationFrame)
      return { moving, focused, next: translation() }
    }
    throw new Error('Page 5 never presented the pending page-window animation.')
  })
  expect(sample.moving).toBeGreaterThan(2)
  expect(sample.focused).toBeLessThan(0.25)
  expect(sample.next).toBeLessThan(0.25)
  await expect(last).toBeFocused()
  await expect(nav.getByRole('button', { name: 'Page 4', exact: true })).toBeVisible()
})

test('pagination restores a disabled action after loading and respects focus outside the pager', async ({
  page,
}) => {
  await page.goto('/playground/#/preview/pagination?lang=en')
  const nav = page.getByRole('navigation', { name: 'Destination pages' })
  const button = (name: string) => nav.getByRole('button', { name, exact: true })
  const field = page.getByRole('textbox')
  const last = button('Page 5')
  await last.click()
  await field.focus()
  await expect(last).toHaveAttribute('aria-current', 'page')
  await expect(field).toBeFocused()
  await button('Page 4').click()
  await expect(button('Page 4')).toHaveAttribute('aria-current', 'page')
  await button('Next').focus()
  await page.keyboard.press('Enter')
  await expect(button('Next')).toBeDisabled()
  await expect(last).toBeFocused()
  await expect(last).toHaveAttribute('aria-current', 'page')
})

test('reduced motion settles every item gesture immediately', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/chip')
  const action = page.locator('#long-chip').getByRole('button')
  await action.click()
  await expect(page.locator('#long-chip .m-chip-mark')).toHaveCSS('visibility', 'visible')
  await action.click()
  await expect(page.locator('#long-chip .m-chip-mark')).toHaveCSS('visibility', 'hidden')
  await page.goto('/playground/#/components/avatar')
  for (const name of ['Iniciais', 'Imagem indisponível', 'Imagem'])
    await page.getByRole('button', { name, exact: true }).click()
  const avatar = page.locator('#avatar-preview')
  await expect(avatar.locator('img:not([data-leaving])')).toBeVisible()
  await expect(avatar.locator('img[data-leaving]')).toHaveCount(0)
  await expect(avatar.locator('img')).toHaveCSS('opacity', '1')
  expect(errors).toEqual([])
})
