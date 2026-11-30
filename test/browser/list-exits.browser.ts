import { expect, test, type Page } from '@playwright/test'

const copies = (page: Page) => page.locator('[data-jolt-layout-exit]')
const rows = (page: Page) => page.locator('#exit-list > .m-card')
const order = (page: Page) => rows(page).evaluateAll((elements) => elements.map((el) => el.id))
async function open(page: Page) {
  await page.goto('/playground/#/checks/portable')
  await expect(rows(page)).toHaveCount(4)
  await page.locator('#exit-list').scrollIntoViewIfNeeded()
}

test('uses a static exit while one Vue update inserts, removes, reorders and resizes keyed cards', async ({
  page,
}) => {
  await open(page)
  const survivor = await page.locator('#exit-card-1').elementHandle()
  const before = await page.locator('#exit-card-1').boundingBox()
  await page.locator('#exit-mix').click()
  await expect
    .poll(() => order(page))
    .toEqual(['exit-card-5', 'exit-card-4', 'exit-card-3', 'exit-card-1'])
  await expect(copies(page)).toHaveCount(1)
  await expect(copies(page)).toContainText('Idea 2')
  // The original leaves the live collection immediately; the copy never steals pointer input.
  await expect(page.locator('#exit-card-2')).toHaveCount(0)
  await expect(copies(page)).toHaveCSS('pointer-events', 'none')
  expect(
    await copies(page).evaluate((copy) => Boolean(copy.closest('[inert][aria-hidden="true"]'))),
  ).toBe(true)
  expect(await page.locator('body').ariaSnapshot()).not.toContain('Idea 2')
  expect(
    await survivor!.evaluate((element) => element === document.getElementById('exit-card-1')),
  ).toBe(true)
  await expect(page.locator('#exit-status')).toHaveText('complete')
  await expect(copies(page)).toHaveCount(0)
  expect((await page.locator('#exit-card-1').boundingBox())!.height).toBeGreaterThan(before!.height)
})

test('retires old copies on reinsertion and repeated removal without replacing surviving rows', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await open(page)
  const survivor = await page.locator('#exit-card-3').elementHandle()
  await page.locator('#exit-mix').click()
  await expect(copies(page)).toContainText('Idea 2')
  await page.locator('#exit-restore').click()
  await expect
    .poll(() => order(page))
    .toEqual(['exit-card-1', 'exit-card-2', 'exit-card-3', 'exit-card-4'])
  await expect(copies(page)).toHaveCount(1)
  await expect(copies(page)).toContainText('Idea 5')
  await page.locator('#exit-remove').click()
  await expect(rows(page).first()).toHaveAttribute('id', 'exit-card-2')
  await page.locator('#exit-remove').click()
  await expect(rows(page).first()).toHaveAttribute('id', 'exit-card-3')
  await expect(copies(page)).toHaveCount(1)
  await expect(copies(page)).toContainText('Idea 2')
  await page.locator('#exit-stop').click()
  await expect(copies(page)).toHaveCount(0)
  await expect(page.locator('#exit-status')).toHaveText('cancelled')
  expect(
    await survivor!.evaluate((element) => element === document.getElementById('exit-card-3')),
  ).toBe(true)
  expect(errors).toEqual([])
})

test('falls back to immediate removal when the shared pixel budget cannot hold a copy', async ({
  page,
}) => {
  await open(page)
  await page.locator('#exit-budget').click()
  await page.locator('#exit-remove').click()
  await expect(rows(page)).toHaveCount(3)
  await expect(page.locator('#exit-status')).toHaveText('complete')
  await expect(copies(page)).toHaveCount(0)
  await page.locator('#exit-budget').click()
  await page.locator('#exit-remove').click()
  await expect(copies(page)).toHaveCount(1)
  await page.locator('#exit-stop').click()
  await expect(copies(page)).toHaveCount(0)
})

test('releases copies when motion is reduced, the region is detached or the route leaves', async ({
  page,
}) => {
  await open(page)
  await page.locator('#exit-remove').click()
  await expect(copies(page)).toHaveCount(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(copies(page)).toHaveCount(0)
  await page.locator('#exit-remove').click()
  await expect(rows(page)).toHaveCount(2)
  await expect(page.locator('#exit-status')).toHaveText('complete')
  await expect(copies(page)).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.locator('#exit-remove').click()
  await expect(copies(page)).toHaveCount(1)
  const cachedRow = await rows(page).last().elementHandle()
  await page.locator('#exit-toggle').click()
  await expect(page.locator('#exit-list')).toHaveCount(0)
  await expect(copies(page)).toHaveCount(0)
  await page.locator('#exit-toggle').click()
  await expect(rows(page)).toHaveCount(1)
  expect(
    await cachedRow!.evaluate((row) => row === document.querySelector('#exit-list > .m-card')),
  ).toBe(true)
  await page.locator('#exit-restore').click()
  await expect(page.locator('#exit-status')).toHaveText('complete')
  await page.locator('#exit-remove').click()
  await expect(copies(page)).toHaveCount(1)
  // Change the SPA route, so cleanup is checked without destroying the document itself.
  await page.evaluate(() => {
    location.hash = '#/components/button'
  })
  await expect(page.locator('#exit-list')).toHaveCount(0)
  await expect(copies(page)).toHaveCount(0)
})

for (const direction of ['ltr', 'rtl']) {
  test(`a growing draft keeps native input identity and its leading edges in ${direction}`, async ({
    page,
  }) => {
    await page.goto('/playground/#/checks/portable')
    const editor = page.getByRole('textbox', { name: 'Draft 1', exact: true })
    const host = page.locator('#portable-list')
    await host.evaluate((element, dir) => element.setAttribute('dir', dir), direction)
    await editor.fill('Retained draft')
    const sample = await host.evaluate(async (list, dir) => {
      const active = document.activeElement
      const first = list.querySelector('#portable-row-1')!
      const peer = list.querySelector('#portable-row-2')!
      const initial = first.getBoundingClientRect()
      const start = (rect: DOMRect) => (dir === 'rtl' ? rect.right : rect.left)
      const captured = { top: 0, inline: 0, peerTravel: 0, focused: true }
      // Invoke the application mutation while the editor owns focus, as an incoming
      // data update would. The two existing row elements must survive that update.
      document.getElementById('portable-grow')!.click()
      for (let n = 0; n < 36; n++) {
        await new Promise(requestAnimationFrame)
        const box = first.getBoundingClientRect()
        captured.top = Math.max(captured.top, Math.abs(initial.top - box.top))
        captured.inline = Math.max(captured.inline, Math.abs(start(initial) - start(box)))
        const transform = getComputedStyle(peer).transform
        if (transform !== 'none')
          captured.peerTravel = Math.max(
            captured.peerTravel,
            Math.abs(new DOMMatrixReadOnly(transform).m42),
          )
        captured.focused &&= document.activeElement === active
      }
      return {
        ...captured,
        growth: first.getBoundingClientRect().height - initial.height,
        order: [...list.children].map((el) => el.id),
      }
    }, direction)
    expect(sample.order).toEqual([
      'portable-row-1',
      'portable-row-5',
      'portable-row-2',
      'portable-row-3',
      'portable-row-4',
    ])
    expect(sample.top).toBeLessThan(1)
    expect(sample.inline).toBeLessThan(1)
    expect(sample.peerTravel).toBeGreaterThan(8)
    expect(sample.growth).toBeGreaterThan(10)
    expect(sample.focused).toBe(true)
    await expect(editor).toHaveValue('Retained draft')
  })
}

test('hiding the document releases a leaving copy while retaining committed rows', async ({
  page,
}) => {
  await open(page)
  await page.locator('#exit-remove').click()
  await expect(copies(page)).toHaveCount(1)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    try {
      document.dispatchEvent(new Event('visibilitychange'))
    } finally {
      Reflect.deleteProperty(document, 'hidden')
      document.dispatchEvent(new Event('visibilitychange'))
    }
  })
  await expect(copies(page)).toHaveCount(0)
  await expect(rows(page)).toHaveCount(3)
  await page.locator('#exit-remove').click()
  await expect(copies(page)).toHaveCount(1)
  await expect(rows(page)).toHaveCount(2)
})
