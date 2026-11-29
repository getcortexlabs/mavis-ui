import { expect, test, type Page } from '@playwright/test'

const translate = (page: Page, selector: string) =>
  page
    .locator(selector)
    .evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m41)

async function dragCard(page: Page, distance: number) {
  const box = (await page.locator('#relation-card').boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + distance, y, { steps: 10 })
  // WebKit paints Jolt frames lazily; wait for the winner to reach the pointer.
  await expect
    .poll(async () =>
      Math.max(await translate(page, '#relation-tray'), await translate(page, '#relation-card')),
    )
    .toBeGreaterThan(distance / 2)
  const during = {
    tray: await translate(page, '#relation-tray'),
    card: await translate(page, '#relation-card'),
  }
  await page.mouse.up()
  return during
}

test('one contact on nested drags has the winner the application declared', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/checks/gesture-relations?lang=en')
  const state = page.locator('#relation-state')
  await expect(state).toHaveText(/^inner/)

  const inner = await dragCard(page, 80)
  expect(inner.card).toBeGreaterThan(40)
  expect(inner.tray).toBe(0)
  await expect.poll(() => translate(page, '#relation-card')).toBe(0)

  await page.getByRole('radio', { name: 'Tray first' }).click()
  await expect(state).toHaveText(/^outer · tray 0 · card 0/)
  const outer = await dragCard(page, 80)
  expect(outer.tray).toBeGreaterThan(40)
  expect(outer.card).toBe(0)
  await expect(state).toHaveText(/card 0$/)
  await expect.poll(() => translate(page, '#relation-tray')).toBe(0)

  expect(errors).toEqual([])
})

test('a remounted screen relates its new drags again', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/checks/gesture-relations?lang=en')
  await page.getByRole('radio', { name: 'Tray first' }).click()
  await page.evaluate(() => (location.hash = '#/showcase?lang=en'))
  await expect(page.locator('#showcase-voyage')).toBeVisible()
  await page.evaluate(() => (location.hash = '#/checks/gesture-relations?lang=en'))
  await expect(page.locator('#relation-state')).toHaveText(/^inner/)
  const inner = await dragCard(page, 80)
  expect(inner.tray).toBe(0)
  expect(inner.card).toBeGreaterThan(40)
  expect(errors).toEqual([])
})

const panelOffset = (page: Page) =>
  page
    .locator('.m-sheet-panel')
    .evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42)
const photoPose = (page: Page) =>
  page.locator('#relation-photo img').evaluate((element) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform)
    return { scale: matrix.a, x: matrix.m41, y: matrix.m42 }
  })

async function settledPanel(page: Page) {
  let previous = NaN
  await expect
    .poll(async () => {
      const current = await panelOffset(page)
      const still = current === previous
      previous = current
      return still
    })
    .toBe(true)
  return previous
}

async function slowDrag(page: Page, x: number, y: number, dx: number, dy: number, hold = true) {
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let step = 1; step <= 10; step++) {
    await page.mouse.move(x + (dx * step) / 10, y + (dy * step) / 10)
    await page.waitForTimeout(25)
  }
  if (!hold) await page.mouse.up()
}

test('a photo in a sheet yields its pan at minimum scale and keeps it when zoomed', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/checks/gesture-relations?lang=en')
  await page.locator('#relation-open-photo').click()
  await expect(page.locator('#relation-photo-link')).toHaveText('photo connected')
  const rest = await settledPanel(page)
  const box = (await page.locator('#relation-photo').boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2

  await slowDrag(page, x, y, 0, 90)
  await expect.poll(() => panelOffset(page)).toBeGreaterThan(rest + 40)
  expect((await photoPose(page)).scale).toBe(1)
  await page.mouse.move(x, y, { steps: 6 })
  await page.mouse.up()
  // A tap that catches the sheet mid-settle leaves it off rest (rafaelaugustos/jolt#548).
  expect(await settledPanel(page)).toBe(rest)

  await page.mouse.dblclick(x, y)
  await expect.poll(async () => (await photoPose(page)).scale).toBeGreaterThan(2)
  await slowDrag(page, x, y, 10, 90)
  await expect.poll(async () => (await photoPose(page)).y).toBeGreaterThan(40)
  expect(Math.abs((await panelOffset(page)) - rest)).toBeLessThan(1.5)
  await page.mouse.up()
  await expect(page.getByRole('dialog', { name: 'Above the clouds' })).toBeVisible()
  expect(errors).toEqual([])
})

test('the photo relation reconnects after replacement, closing and remounting', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/checks/gesture-relations?lang=en')
  const link = page.locator('#relation-photo-link')
  await expect(link).toHaveText('photo waiting')
  await page.locator('#relation-open-photo').click()
  await expect(link).toHaveText('photo connected')
  for (let round = 0; round < 3; round++) {
    await page.locator('#relation-swap-photo').click()
    await expect(link).toHaveText('photo connected')
  }
  const box = (await page.locator('#relation-photo').boundingBox())!
  const rest = await settledPanel(page)
  await slowDrag(page, box.x + box.width / 2, box.y + box.height / 2, 0, 90)
  await expect.poll(() => panelOffset(page)).toBeGreaterThan(rest + 40)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 })
  await page.mouse.up()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Above the clouds' })).toBeHidden()
  await expect(link).toHaveText('photo waiting')
  await page.locator('#relation-open-photo').click()
  await expect(link).toHaveText('photo connected')
  await page.keyboard.press('Escape')
  await page.evaluate(() => (location.hash = '#/showcase?lang=en'))
  await expect(page.locator('#showcase-voyage')).toBeVisible()
  await page.evaluate(() => (location.hash = '#/checks/gesture-relations?lang=en'))
  await page.locator('#relation-open-photo').click()
  await expect(link).toHaveText('photo connected')
  expect(errors).toEqual([])
})

test('a swipe that starts on a pressable card travels and a tap on it opens', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/checks/gesture-relations?lang=en')
  const state = page.locator('#relation-carousel-state')
  const card = page.locator('#relation-slide-harbor')
  await card.scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: 'Open Harbor walk' }).click()
  await expect(state).toHaveText('harbor · opened harbor')
  const box = (await card.boundingBox())!
  await slowDrag(page, box.x + box.width * 0.8, box.y + box.height * 0.85, -170, 0, false)
  await expect(state).toHaveText('ridge · opened harbor')
  await page.getByRole('button', { name: 'Open Ridge at dawn' }).click()
  await expect(state).toHaveText('ridge · opened harbor,ridge')
  expect(errors).toEqual([])
})

test('a held handle reorders and a swipe finishes a row, each committing once', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/checks/gesture-relations?lang=en')
  const state = page.locator('#relation-list-state')
  await state.scrollIntoViewIfNeeded()
  await expect(state).toHaveText(/^pack,map,water · reorders 0 · done — · rows connected$/)

  const text = (await page.locator('#relation-row-pack').boundingBox())!
  await slowDrag(page, text.x + text.width / 2, text.y + text.height / 2, -110, 0, false)
  const done = page.getByRole('button', { name: 'Done', exact: true }).first()
  await expect(done).toBeVisible()
  await expect
    .poll(() => done.evaluate((element) => element.closest('[inert]') === null))
    .toBe(true)
  await done.click()
  await expect(state).toHaveText(/reorders 0 · done pack/)
  const openRows = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('#relation-list .m-swipe-actions')]
        .filter((row) =>
          [...row.querySelectorAll('.m-button')].some(
            (button) => button.textContent?.includes('Done') && !button.closest('[inert]'),
          ),
        )
        .map((row) => row.getAttribute('aria-label')),
    )
  await expect.poll(openRows).toEqual([])
  // Reorder measures its rows when the press begins; let the closed card come to rest first.
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('#relation-list .m-swipe-actions .m-box')].every(
          (box) => new DOMMatrixReadOnly(getComputedStyle(box).transform).m41 === 0,
        ),
      ),
    )
    .toBe(true)

  await page.locator('#relation-list-state').scrollIntoViewIfNeeded()
  const handle = (await page
    .getByRole('button', { name: 'Reorder: Pack the tent', exact: true })
    .boundingBox())!
  const target = (await page
    .getByRole('button', { name: 'Reorder: Print the trail map', exact: true })
    .boundingBox())!
  const from = { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 }
  const to = { x: target.x + target.width / 2, y: target.y + target.height - 2 }
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  // Hold well past the long press, so a loaded browser does not see movement first.
  await page.waitForTimeout(700)
  for (let step = 1; step <= 16; step++) {
    await page.mouse.move(from.x, from.y + ((to.y - from.y) * step) / 16)
    await page.waitForTimeout(20)
  }
  await page.mouse.up()
  await expect(state).toHaveText(/^map,pack,water · reorders 1 · done pack · rows connected$/)
  await expect.poll(openRows).toEqual([])
  expect(errors).toEqual([])
})
