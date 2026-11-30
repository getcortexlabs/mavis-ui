import { expect, test, type Page } from '@playwright/test'

function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}
const stage = (page: Page) =>
  page.evaluate(() => document.querySelector('[data-jolt-shared-stage]')?.childElementCount ?? 0)

test('a shared screen flies its picture into the next route and back', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/showcase/voyage?lang=en')
  const card = page.locator('#voyage-card-valley')
  await expect(card).toBeVisible()
  // The entire transition can finish before a busy browser returns from click().
  // Observe its real layer from before the action through the first painted flight.
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector('[data-jolt-shared-stage]')?.childElementCount) return
      document.body.dataset.voyageFlightObserved = 'true'
      observer.disconnect()
    })
    observer.observe(document.body, { childList: true, subtree: true })
  })
  await card.click()
  await expect(page.locator('body')).toHaveAttribute('data-voyage-flight-observed', 'true')
  await expect(page.getByRole('heading', { name: 'Misty Valley' })).toBeVisible()
  await expect(page.locator('#voyage-status')).toHaveText('completed · committed')
  expect(await stage(page)).toBe(0)
  expect(
    await page
      .locator('[data-mavis-shared-tag="voyage-valley"]')
      .evaluate((element) => getComputedStyle(element).opacity),
  ).toBe('1')
  await page.locator('#voyage-back').click()
  await expect(page.locator('#voyage-card-valley')).toBeVisible()
  await expect(page.locator('#voyage-status')).toHaveText('completed · committed')
  await expect(page).toHaveURL(/#\/showcase\/voyage\?lang=en$|#\/showcase\/voyage$/)
  expect(errors).toEqual([])
})

test('refusals, rejections and timeouts never claim a committed route', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/shared-navigation')
  const result = page.locator('#check-result')
  await page.locator('#check-refuse').click()
  await expect(result).toHaveText(/not-committed/)
  await expect(page.locator('#check-calls')).toHaveText('1')
  await expect(page.locator('h1')).toHaveText('Shared navigation check')

  await page.locator('#check-reject').click()
  await expect(result).toHaveText('failed · navigation-error · not-committed')
  await expect(page.locator('#check-calls')).toHaveText('2')

  await page.locator('#check-hang').click()
  await expect(result).toHaveText('unavailable · navigation-timeout · not-committed', {
    timeout: 6000,
  })
  expect(await stage(page)).toBe(0)
  await expect(page.locator('[data-mavis-shared-tag="check-card"]')).toHaveCSS('opacity', '1')
  expect(errors).toEqual([])
})

test('a second request while flying is busy and does not run its route', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/shared-navigation')
  await page.locator('#check-twice').click()
  await expect(page.locator('h1')).toHaveText('Destination')
  await expect(page.locator('#check-result')).toHaveText('completed · committed')
  await page.locator('#check-back').click()
  await expect(page.locator('#check-second')).toHaveText('unavailable · busy · not-committed')
  await expect(page.locator('#check-calls')).toHaveText('1')
  expect(errors).toEqual([])
})

test('cancelling ends only the flight; a route replaced mid-flight leaves nothing behind', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/shared-navigation')
  await page.locator('#check-ok').waitFor()
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('#check-ok')!.click()
    document.querySelector<HTMLElement>('#check-cancel')!.click()
  })
  await expect(page.locator('#check-result')).toHaveText('cancelled · cancelled · committed')
  await expect(page.locator('h1')).toHaveText('Destination')
  expect(await stage(page)).toBe(0)
  await expect(page.locator('[data-mavis-shared-tag="check-card"]')).toHaveCSS('opacity', '1')
  await page.locator('#check-back').click()
  await expect(page.locator('h1')).toHaveText('Shared navigation check')
  await expect(page.locator('#check-calls')).toHaveText('1')

  await page.evaluate(() => {
    document.querySelector<HTMLElement>('#check-ok')!.click()
    location.hash = '#/showcase'
  })
  await expect(page.locator('#showcase-voyage')).toBeVisible()
  await expect.poll(() => stage(page), { timeout: 6000 }).toBe(0)
  await page.locator('#showcase-voyage').click()
  await page.locator('#voyage-card-coast').click()
  await expect(page.getByRole('heading', { name: /Costa Serena|Quiet Coast/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('reduced motion routes at once with an intact destination', async ({ page }) => {
  const errors = watchErrors(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground/#/showcase/voyage?lang=pt')
  await page.locator('#voyage-card-dune').click()
  await expect(page.getByRole('heading', { name: 'Duna Dourada' })).toBeVisible()
  await expect(page.locator('#voyage-status')).toHaveText(/committed$/)
  await expect(page.locator('#voyage-status')).not.toHaveText(/not-committed/)
  expect(await stage(page)).toBe(0)
  await expect(page.locator('[data-mavis-shared-tag="voyage-dune"]')).toHaveCSS('opacity', '1')
  expect(errors).toEqual([])
})

test('catalog links open their hash address on a modified click and route in-app on a plain click', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/showcase/voyage?lang=en')
  const card = page.locator('#voyage-card-valley')
  await expect(card).toHaveAttribute('href', '#/showcase/voyage/valley')
  const outcome = await card.evaluate((element) => {
    let prevented: boolean | undefined
    const listener = (event: MouseEvent) => {
      prevented = event.defaultPrevented
      event.preventDefault()
    }
    document.addEventListener('click', listener)
    element.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true, ctrlKey: true }),
    )
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 1 }))
    document.removeEventListener('click', listener)
    return { prevented, href: (element as HTMLAnchorElement).href }
  })
  expect(outcome.prevented).toBe(false)
  expect(new URL(outcome.href).hash).toBe('#/showcase/voyage/valley')
  await expect(page).toHaveURL(/#\/showcase\/voyage(\?lang=en)?$/)
  await card.click()
  await expect(page).toHaveURL(/#\/showcase\/voyage\/valley$/)
  expect(errors).toEqual([])
})

test('a KeepAlive swap or teardown during a flight leaves no layer or stale callback', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/shared-navigation-keepalive')
  const result = page.locator('#kept-result')
  await page.locator('#kept-swap').click()
  await expect(result).toHaveText('completed · committed')
  await expect(page.locator('#kept-second')).toHaveCSS('opacity', '1')
  await page.locator('#kept-swap').click()
  await expect(result).toHaveText('completed · committed')
  await expect(page.locator('#kept-first')).toHaveCSS('opacity', '1')
  await expect(page.locator('#kept-calls')).toHaveText('2')
  expect(await stage(page)).toBe(0)

  await page.locator('#kept-drop').click()
  await expect(result).not.toHaveText('flying', { timeout: 6000 })
  await expect.poll(() => stage(page), { timeout: 6000 }).toBe(0)
  await expect(page.locator('#kept-calls')).toHaveText('3')
  await page.locator('#kept-restore').click()
  await expect(page.locator('#kept-first')).toHaveCSS('opacity', '1')
  await page.locator('#kept-swap').click()
  await expect(result).toHaveText('completed · committed')
  await expect(page.locator('#kept-second')).toHaveCSS('opacity', '1')
  await expect(page.locator('#kept-calls')).toHaveText('4')
  await page.waitForTimeout(3500)
  await expect(page.locator('#kept-calls')).toHaveText('4')
  expect(await stage(page)).toBe(0)
  expect(errors).toEqual([])
})

for (const axis of ['x', 'y'] as const) {
  test(`the shared Voyage entry cancels a short ${axis} drag and commits a long return once`, async ({
    page,
  }) => {
    const errors = watchErrors(page)
    await page.goto('/playground/#/showcase/voyage?lang=en')
    if (axis === 'y') await page.getByRole('radio', { name: 'Pull down' }).click()
    const link = page.locator('#voyage-card-valley')
    await link.focus()
    await page.keyboard.press('Enter')
    const region = page.locator('#voyage-return-region')
    await expect(page.locator('#voyage-status')).toHaveText('completed · committed')
    const bounds = (await region.boundingBox())!
    const start = {
      x: bounds.x + (axis === 'x' ? 6 : bounds.width / 2),
      y: bounds.y + bounds.height / 3,
    }
    const amount = () =>
      region.evaluate((el, axis) => {
        const t = new DOMMatrixReadOnly(getComputedStyle(el).transform)
        return axis === 'x' ? t.m41 : t.m42
      }, axis)
    async function pull(distance: number) {
      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      await page.mouse.move(
        start.x + (axis === 'x' ? distance : 0),
        start.y + (axis === 'y' ? distance : 0),
        { steps: 12 },
      )
      await expect.poll(amount).toBeGreaterThan(distance / 2)
      await page.waitForTimeout(120)
      await page.mouse.up()
    }
    await pull(34)
    await expect.poll(amount).toBeCloseTo(0, 0)
    await expect(page).toHaveURL(/voyage\/valley$/)
    const distance =
      axis === 'y'
        ? Math.round(page.viewportSize()!.height * 0.47)
        : Math.round(page.viewportSize()!.width * 0.52)
    await pull(distance)
    await expect(link).toBeFocused()
    await expect(page).toHaveURL(/voyage(?:\?lang=en)?$/)
    await expect.poll(() => stage(page)).toBe(0)
    expect(errors).toEqual([])
  })
}

test('keyboard return after a direct visit remains available and the original card regains focus after a linked return', async ({
  page,
}) => {
  await page.goto('/playground/#/showcase/voyage?lang=en')
  const card = page.locator('#voyage-card-coast')
  await card.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#voyage-status')).toHaveText('completed · committed')
  const back = page.locator('#voyage-back')
  await back.focus()
  await page.keyboard.press('Space')
  await expect(card).toBeFocused()
  await page.goto('/playground/#/showcase/voyage/coast?lang=en')
  await back.focus()
  await page.keyboard.press('Enter')
  await expect(card).toBeVisible()
})

test('guards can refuse, reject or cancel an interactive return and the same detail stays usable', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/shared-entry')
  await page.locator('#entry-open').click()
  const state = page.locator('#entry-state'),
    counts = page.locator('#entry-counts')
  await expect(state).toHaveText('idle')
  await page.locator('#entry-nested').click()
  await page.getByRole('textbox', { name: 'Draft' }).fill('kept')
  await expect(counts).toHaveText('0 / 0 / 1 / 0')
  for (const [i, mode] of ['refuse', 'reject'].entries()) {
    await page.locator('#entry-' + mode).click()
    const surface = page.locator('#entry-region')
    const bounds = (await surface.boundingBox())!
    await page.mouse.move(bounds.x + 20, bounds.y + 18)
    await page.mouse.down()
    await page.mouse.move(bounds.x + 20, bounds.y + 450, { steps: 12 })
    await page.mouse.up()
    await expect(counts).toHaveText(i + 1 + ' / 0 / 1 / 0')
    await expect(state).toHaveText('idle')
    await expect
      .poll(() =>
        surface.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42),
      )
      .toBeCloseTo(0, 0)
  }
  await page.locator('#entry-hang').click()
  await page.locator('#entry-back').click()
  await expect(state).toHaveText('returning')
  await page.locator('#entry-cancel').click()
  await expect(counts).toHaveText('3 / 0 / 1 / 1')
  await expect(state).toHaveText('idle')
  await expect(page.getByRole('textbox', { name: 'Draft' })).toHaveValue('kept')
  await page.locator('#entry-allow').click()
  await page.locator('#entry-back').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Entry collection')
  await expect(counts).toHaveText('4 / 1 / 1 / 1')
  expect(errors).toEqual([])
})
