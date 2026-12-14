import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test'

async function swipe(page: Page, card: Locator, direction: 1 | -1, touch?: CDPSession) {
  await card.scrollIntoViewIfNeeded()
  const bounds = (await card.boundingBox())!
  const x = Math.round(bounds.x + bounds.width / 2)
  const y = Math.round(bounds.y + bounds.height / 2)
  if (touch) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let step = 1; step <= 8; step++)
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + step * 14 * direction, y }],
      })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 112 * direction, y, { steps: 8 })
    await page.mouse.up()
  }
}

for (const [lang, star, unstar, archive, undo] of [
  ['en', 'Star', 'Unstar', 'Archive', 'Undo archive'],
  ['pt', 'Favoritar', 'Desmarcar', 'Arquivar', 'Desfazer'],
] as const) {
  test(`both swipe actions uncover their entire 96px target and label (${lang})`, async ({
    page,
    browserName,
  }) => {
    const touch = browserName === 'chromium' ? await page.context().newCDPSession(page) : undefined
    if (touch)
      await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
    await page.goto(`/playground/#/preview/swipe-actions?lang=${lang}`)
    const card = page.locator('.m-swipe-actions > .m-box > .m-box').last()
    await expect(card).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const initial = (await card.boundingBox())!
    for (const [action, direction] of [
      [star, 1],
      [unstar, 1],
      [archive, -1],
    ] as const) {
      await expect.poll(async () => (await card.boundingBox())!.x).toBeCloseTo(initial.x, 0)
      await swipe(page, card, direction, touch)
      const button = page.getByRole('button', { name: action, exact: true })
      const expectedLeft = direction === 1 ? initial.x : initial.x + initial.width - 96
      await expect
        .poll(async () => (await card.boundingBox())!.x)
        .toBeCloseTo(initial.x + direction * 96, 0)
      await expect.poll(async () => (await button.boundingBox())!.width).toBeCloseTo(96, 0)
      await expect.poll(async () => (await button.boundingBox())!.x).toBeCloseTo(expectedLeft, 0)
      await expect
        .poll(() =>
          button.evaluate((element) => {
            const box = element.getBoundingClientRect()
            const label = element.querySelector('.m-button-label')!
            const text = document.createRange()
            text.selectNodeContents(label)
            const bounds = text.getBoundingClientRect()
            const hit = (x: number) =>
              element.contains(document.elementFromPoint(x, box.y + box.height / 2))
            return {
              lines: text.getClientRects().length,
              labelInside:
                bounds.left >= box.left &&
                bounds.right <= box.right &&
                bounds.top >= box.top &&
                bounds.bottom <= box.bottom,
              bothEdgesExposed: hit(box.left + 2) && hit(box.right - 2),
            }
          }),
        )
        .toEqual({ lines: 1, labelInside: true, bothEdgesExposed: true })
      if (touch) {
        const box = (await button.boundingBox())!
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
        })
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      } else await button.click()
      await expect(page.locator('#swipe-result')).toHaveText(
        direction === 1 ? 'favorite' : 'archive',
      )
    }
    await expect(card).toHaveCount(0)
    await page.getByRole('button', { name: undo, exact: true }).click()
    await expect(card).toBeVisible()
  })
}

test('a single position drives the action pose across a blocked frame and a cancelled swipe', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/preview/swipe-actions?lang=en')
  await page.evaluate(() => document.fonts.ready)
  const row = page.locator('.m-swipe-actions > .m-box')
  const card = row.locator(':scope > .m-box').last()
  await card.scrollIntoViewIfNeeded()
  const rect = (await card.boundingBox())!
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2
  await card.evaluate((el) =>
    el.addEventListener(
      'pointerdown',
      (event) => {
        el.setAttribute('data-test-pointer', String((event as PointerEvent).pointerId))
      },
      { capture: true, once: true },
    ),
  )
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 48, y, { steps: 8 })
  const pose = () =>
    row.evaluate((root) => {
      const items = root.querySelectorAll(':scope > .m-box')
      const action = getComputedStyle(items[0]!)
      const transform = new DOMMatrixReadOnly(getComputedStyle(items[2]!).transform)
      return {
        x: transform.m41,
        opacity: Number(action.opacity),
        scale: new DOMMatrixReadOnly(action.transform).a,
      }
    })
  await expect.poll(async () => (await pose()).x).toBeCloseTo(48, 0)
  // Block after input. Compare the rendered channels together; this makes no FPS claim.
  await page.evaluate(() => {
    const start = performance.now()
    while (performance.now() - start < 85) {
      /* simulate application work */
    }
  })
  const sample = await pose()
  expect(sample.opacity).toBeCloseTo(0.35 + (0.65 * sample.x) / 96, 2)
  expect(sample.scale).toBeCloseTo(0.82 + (0.18 * sample.x) / 96, 2)
  await card.evaluate((el) =>
    el.dispatchEvent(
      new PointerEvent('pointercancel', {
        pointerId: Number(el.getAttribute('data-test-pointer')),
        pointerType: 'mouse',
        bubbles: true,
      }),
    ),
  )
  await page.mouse.up()
  await expect.poll(async () => (await pose()).x).toBeCloseTo(0, 1)
  await expect.poll(async () => (await pose()).opacity).toBeCloseTo(0.35, 2)
  const group = row.locator(':scope > .m-box').first()
  await expect(group).toHaveJSProperty('inert', true)
  await expect(group).toHaveAttribute('aria-hidden', 'true')
  expect(
    await group
      .locator('button')
      .first()
      .evaluate((b) => {
        b.focus()
        return b.ownerDocument.activeElement === b
      }),
  ).toBe(false)
  await expect(page.locator('#swipe-result')).toHaveText('No action yet')
  expect(errors).toEqual([])
})
