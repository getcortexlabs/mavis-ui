import { expect, test, type Locator, type Page } from '@playwright/test'

const matrix = (locator: Locator) =>
  locator.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform))
const animating = (locator: Locator) =>
  locator.evaluate((element) => element.getAnimations().length)
function errors(page: Page) {
  const list: string[] = []
  page.on('pageerror', (error) => list.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') list.push(message.text())
  })
  return list
}
// Short moments are sampled every frame in the page; polling from here can miss them.
const record = (locator: Locator) =>
  locator.evaluate((element) => {
    const peak = { x: 0, scale: 0 }
    Object.assign(element, { peak })
    const sample = () => {
      if ((element as unknown as { peak: object }).peak !== peak) return
      const transform = new DOMMatrix(getComputedStyle(element).transform)
      peak.x = Math.max(peak.x, Math.abs(transform.e))
      peak.scale = Math.max(peak.scale, Math.abs(transform.a - 1))
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
const peak = (locator: Locator) =>
  locator.evaluate((element) => ({
    ...(element as unknown as { peak: { x: number; scale: number } }).peak,
  }))
// The catalog loads demos lazily; let it settle so focus is not taken by a late mount.
async function open(page: Page, id: string) {
  await page.goto(`/playground/#/components/${id}`)
  await page.waitForLoadState('networkidle')
}
const center = async (locator: Locator) => {
  const box = (await locator.boundingBox())!
  return box.y + box.height / 2
}

test('A floating label rests in the empty field, rises into the border and keeps its name', async ({
  page,
}) => {
  const failures = errors(page)
  await open(page, 'input')
  const editor = page.getByLabel('Cidade', { exact: true })
  const field = page.locator('.m-input-field').filter({ has: editor })
  const label = field.locator('.m-input-float')
  const ring = field.locator('.m-input-ring')
  await expect(editor).toBeVisible()
  await expect(editor).not.toHaveAttribute('placeholder')
  const box = (await editor.boundingBox())!
  await expect
    .poll(async () => Math.abs((await center(label)) - (box.y + box.height / 2)))
    .toBeLessThan(3)
  await expect(ring).toHaveCSS('opacity', '0')

  await editor.focus()
  await expect(editor).toBeFocused()
  await expect.poll(async () => Math.abs((await center(label)) - box.y)).toBeLessThan(2)
  await expect.poll(async () => (await matrix(label)).a).toBeLessThan(0.9)
  await expect(ring).toHaveCSS('opacity', '1')
  await expect(editor).toHaveAttribute('placeholder', 'Onde você mora?')

  await editor.pressSequentially('Recife')
  await editor.blur()
  await expect(ring).toHaveCSS('opacity', '0')
  await page.waitForTimeout(500)
  expect(Math.abs((await center(label)) - box.y)).toBeLessThan(2)

  await editor.fill('')
  await editor.blur()
  await expect
    .poll(async () => Math.abs((await center(label)) - (box.y + box.height / 2)))
    .toBeLessThan(3)
  expect(failures).toEqual([])
})

test('A field shakes once when its error appears, but never while it is being typed in', async ({
  page,
}) => {
  const failures = errors(page)
  await open(page, 'input')
  const email = page.getByLabel('E-mail', { exact: true })
  const field = page.locator('.m-input-field').filter({ has: email })
  await record(field)
  await page.getByRole('button', { name: 'Validar e-mail' }).click()
  await expect(page.getByText('Confira o endereço de e-mail.')).toBeVisible()
  await expect.poll(async () => (await peak(field)).x).toBeGreaterThan(1)
  await expect.poll(async () => animating(field)).toBe(0)
  expect((await matrix(field)).e).toBe(0)

  await email.fill('marina@mavis.dev')
  await expect(page.getByText('Confira o endereço de e-mail.')).toHaveCount(0)
  await email.fill('marina@')
  await expect(page.getByText('Confira o endereço de e-mail.')).toBeVisible()
  await expect(email).toBeFocused()
  await page.waitForTimeout(120)
  expect(await animating(field)).toBe(0)
  expect(failures).toEqual([])
})

test('Fields settle at once under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const failures = errors(page)
  await open(page, 'input')
  const email = page.getByLabel('E-mail', { exact: true })
  const field = page.locator('.m-input-field').filter({ has: email })
  await page.getByRole('button', { name: 'Validar e-mail' }).click()
  await expect(page.getByText('Confira o endereço de e-mail.')).toBeVisible()
  for (let sample = 0; sample < 4; sample++) {
    expect(Math.abs((await matrix(field)).e)).toBeLessThan(0.5)
    await page.waitForTimeout(40)
  }
  const city = page.getByLabel('Cidade', { exact: true })
  await city.focus()
  await page.waitForTimeout(60)
  const box = (await city.boundingBox())!
  expect(Math.abs((await center(page.locator('.m-input-float'))) - box.y)).toBeLessThan(2)
  expect(failures).toEqual([])
})

test('NumberInput bumps the step it took and shakes a step refused at its limit', async ({
  page,
}) => {
  const failures = errors(page)
  await open(page, 'number-input')
  const editor = page.getByLabel('Quantidade', { exact: true })
  const plus = page.getByRole('button', { name: 'Aumentar: Quantidade' })
  const box = plus.locator('xpath=..')
  await record(box)
  await plus.click()
  await expect(editor).toHaveValue('2,5')
  await expect.poll(async () => (await peak(box)).scale).toBeGreaterThan(0.02)
  await expect.poll(async () => animating(box)).toBe(0)

  await editor.fill('12')
  await record(box)
  await editor.press('ArrowUp')
  await expect(editor).toHaveValue('12')
  await expect(editor).toBeFocused()
  await expect.poll(async () => (await peak(box)).x).toBeGreaterThan(1)
  await expect(plus).toBeDisabled()
  expect(failures).toEqual([])
})

test('PinInput pops each digit, greets a full code with a wave and shakes on an error', async ({
  page,
}) => {
  const failures = errors(page)
  await open(page, 'pin-input')
  const editor = page.getByLabel('Código de verificação', { exact: true })
  const digits = page.locator('.m-pin-cell > .m-text')
  await editor.focus()
  await expect(editor).toBeFocused()
  await record(digits.nth(0))
  await page.keyboard.type('1')
  await expect.poll(async () => (await peak(digits.nth(0))).scale).toBeGreaterThan(0.1)
  await expect.poll(async () => (await matrix(digits.nth(0))).a).toBe(1)
  await page.keyboard.type('2345')
  await record(digits.nth(5))
  await page.keyboard.type('6')
  await expect(page.locator('#pin-complete')).toHaveText('123456')
  await expect.poll(async () => (await peak(digits.nth(5))).scale).toBeGreaterThan(0.02)
  await expect.poll(async () => animating(digits.nth(5))).toBe(0)
  await expect(digits).toHaveText(['1', '2', '3', '4', '5', '6'])

  const cells = page.locator('.m-pin-cells')
  await record(cells)
  await page.getByRole('switch', { name: 'Mostrar erro' }).click()
  await expect.poll(async () => (await peak(cells)).x).toBeGreaterThan(1)
  await expect(editor).toHaveAttribute('aria-invalid', 'true')
  expect(failures).toEqual([])
})

test('Input icons, trailing action, padding and resting label follow the writing direction', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto('/playground/#/preview/input?lang=pt')
  await page.waitForLoadState('networkidle')
  const sides = async () => {
    const password = page.locator('.m-input-field', {
      has: page.getByLabel('Senha', { exact: true }),
    })
    const editor = (await password.locator('.m-input-editor').boundingBox())!
    const lock = (await password.locator('.m-icon').first().boundingBox())!
    const action = (await password.getByRole('button').boundingBox())!
    const padding = await password.locator('.m-input-editor').evaluate((node) => {
      const style = getComputedStyle(node)
      return { left: parseFloat(style.paddingLeft), right: parseFloat(style.paddingRight) }
    })
    const city = page.locator('.m-input-field', { has: page.locator('#demo-city') })
    const pin = (await city.locator('.m-icon').first().boundingBox())!
    const label = (await city.locator('.m-input-float').boundingBox())!
    const middle = editor.x + editor.width / 2
    return { middle, lock, action, padding, pin, label }
  }
  const ltr = await sides()
  expect(ltr.lock.x + ltr.lock.width).toBeLessThan(ltr.middle)
  expect(ltr.action.x).toBeGreaterThan(ltr.middle)
  expect(ltr.padding.left).toBeLessThan(ltr.padding.right)
  expect(ltr.label.x).toBeGreaterThanOrEqual(ltr.pin.x + ltr.pin.width)

  await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'))
  const rtl = await sides()
  expect(rtl.lock.x).toBeGreaterThan(rtl.middle)
  expect(rtl.action.x + rtl.action.width).toBeLessThan(rtl.middle)
  expect(rtl.padding.right).toBeCloseTo(ltr.padding.left, 0)
  expect(rtl.padding.left).toBeCloseTo(ltr.padding.right, 0)
  expect(rtl.label.x + rtl.label.width).toBeLessThanOrEqual(rtl.pin.x)
  expect(failures).toEqual([])
})

for (const theme of ['mavis', 'midnight']) {
  test(`PinInput editor text, caret and selection stay invisible in ${theme}`, async ({ page }) => {
    const failures = errors(page)
    await page.goto(
      `/playground/#/preview/pin-input?lang=pt${theme === 'midnight' ? '&theme=midnight' : ''}`,
    )
    await page.waitForLoadState('networkidle')
    const editor = page.getByLabel('Código de verificação', { exact: true })
    const field = page.locator('.m-pin-field').first()
    const digits = field.locator('.m-pin-cell > .m-text')
    await editor.focus()
    await page.keyboard.type('123456')
    await expect(digits).toHaveText(['1', '2', '3', '4', '5', '6'])
    await expect
      .poll(() => field.evaluate((node) => node.getAnimations({ subtree: true }).length))
      .toBe(0)
    await editor.evaluate((node: HTMLInputElement) => node.select())
    await expect(editor).toBeFocused()
    const shown = await field.screenshot({ animations: 'disabled', caret: 'initial' })
    await editor.evaluate((node) => node.style.setProperty('opacity', '0'))
    const hidden = await field.screenshot({ animations: 'disabled', caret: 'initial' })
    await expect(editor).toBeFocused()
    expect(shown.equals(hidden)).toBe(true)
    expect(failures).toEqual([])
  })
}

test('Select turns its chevron, lets the options arrive in turn and pops the chosen check', async ({
  page,
}) => {
  const failures = errors(page)
  await open(page, 'select')
  const trigger = page.locator('.m-select-trigger').first()
  const chevron = trigger.locator('.m-select-chevron')
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Seu universo' })
  await expect(dialog).toBeVisible()
  const rows = dialog.locator('.m-select-list > div')
  await expect.poll(async () => animating(rows.first())).toBe(1)
  await expect.poll(async () => (await matrix(chevron)).a).toBeLessThan(-0.99)
  await expect.poll(async () => animating(rows.last())).toBe(0)
  expect((await matrix(rows.last())).isIdentity).toBe(true)
  const option = dialog.getByRole('option').nth(1)
  const name = await option.getAttribute('aria-label')
  await option.click()
  await expect(dialog).toBeHidden()
  await expect.poll(async () => (await matrix(chevron)).a).toBeGreaterThan(0.99)

  await trigger.click()
  const chosen = dialog.getByRole('option', { name: name!, exact: true })
  await expect(chosen).toHaveAttribute('aria-selected', 'true')
  const check = chosen.locator('.m-icon').last().locator('xpath=..')
  await expect.poll(async () => (await matrix(check)).a).toBeLessThan(0.95)
  await expect.poll(async () => animating(check)).toBe(0)
  await expect(dialog.getByRole('listbox')).toBeFocused()
  expect(failures).toEqual([])
})

test('Combobox results arrive in turn while each row keeps its option role', async ({ page }) => {
  const failures = errors(page)
  await open(page, 'combobox')
  const editor = page.getByRole('combobox').first()
  await editor.click()
  await editor.fill('a')
  const options = page.getByRole('option')
  await expect(options.first()).toBeVisible()
  const content = options.first().locator('> div').first()
  await expect.poll(async () => animating(content)).toBe(0)
  expect((await matrix(content)).isIdentity).toBe(true)
  await expect(editor).toBeFocused()
  await expect(page.locator('.m-combobox .m-input-ring').first()).toHaveCSS('opacity', '1')
  expect(failures).toEqual([])
})
