import { expect, test, type Page } from '@playwright/test'
import { resolve } from 'node:path'
import { build } from 'vite'

async function open(page: Page, board = false) {
  test.setTimeout(90_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      rollupOptions: { input: resolve('test/fixtures/collection-windows.ts') },
    },
  })
  if (Array.isArray(result) || !('output' in result)) throw Error('Expected a single build')
  const entry = result.output.find((c) => c.type === 'chunk' && c.isEntry)!
  const css = result.output.find((c) => c.fileName.endsWith('.css'))!
  await page.setViewportSize({ width: 1024, height: 780 })
  await page.route('http://mavis.test/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body:
          '<!doctype html><link rel="stylesheet" href="/' +
          css.fileName +
          '"><div id="app"></div><script type="module" src="/' +
          entry.fileName +
          '"></script>',
      })
    const file = result.output.find((c) => '/' + c.fileName === path)
    if (!file) return route.abort()
    return file.type === 'chunk'
      ? route.fulfill({ contentType: 'text/javascript', body: file.code })
      : route.fulfill({
          contentType: path.endsWith('css') ? 'text/css' : 'font/woff2',
          body: Buffer.from(file.source),
        })
  })
  await page.goto('http://mavis.test/' + (board ? '?board' : ''))
  return async () => {
    await page.evaluate(() => window.dispatchEvent(new Event('close-view')))
    await expect(page.locator('#app')).toBeEmpty()
    expect(errors).toEqual([])
  }
}

test('10,000 orders keep a bounded DOM, global selection and the active draft across scrolling', async ({
  page,
}) => {
  const close = await open(page)
  const view = page.locator('.m-data-table-scroll')
  const rows = view.locator('tbody tr[aria-rowindex]')
  await expect(view.locator('table')).toHaveAttribute('aria-rowcount', '10001')
  await expect(rows.first()).toHaveAttribute('aria-rowindex', '2')
  expect(await rows.count()).toBeLessThan(24)
  await view.getByRole('checkbox').first().check()
  await expect(page.locator('output')).toHaveText('10000 selected')
  await rows.first().locator('.m-data-table-cell-trigger').click()
  const field = view.locator('td input:not([type=checkbox])')
  await field.fill('Review order')
  await view.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  await expect(rows.last()).toHaveAttribute('aria-rowindex', '10001')
  await expect(field).toBeFocused()
  await expect(field).toHaveValue('Review order')
  expect(await rows.count()).toBeLessThan(24)
  await field.press('Tab')
  await expect(view.locator('tr[aria-rowindex="3"] .m-data-table-cell-trigger')).toBeFocused()
  await expect(rows.first()).toContainText('Review order')
  await close()
})

test('2,000 stories keep global positions, keyboard focus, filtering and real drops between windows', async ({
  page,
}) => {
  const close = await open(page, true)
  const lane = page.locator('[data-kanban-column="print"]')
  const all = page.locator('[data-kanban-card]')
  const handle = page.locator('[data-kanban-handle="c0"]')
  await expect(handle).toBeVisible()
  expect(await all.count()).toBeLessThan(30)
  await handle.press('ArrowRight')
  await expect(lane.locator('[data-kanban-card="c0"]')).toHaveAttribute('aria-posinset', '1001')
  await expect(handle).toBeFocused()
  await handle.press('ArrowUp')
  await expect(lane.locator('[data-kanban-card="c0"]')).toHaveAttribute('aria-posinset', '1000')
  await expect(handle).toBeFocused()
  await page.getByRole('searchbox').fill('Story 1624')
  await expect(all).toHaveCount(1)
  await expect(all).toHaveAttribute('aria-setsize', '1')
  await page.getByRole('searchbox').clear()
  await lane.evaluate((el) => {
    el.scrollTop = el.scrollHeight / 2
  })
  const target = lane.locator('[data-kanban-card]').first()
  await expect
    .poll(async () => Number(await target.getAttribute('aria-posinset')))
    .toBeGreaterThan(400)
  const grip = page.locator('[data-kanban-handle="c1"]')
  await expect(grip).toBeVisible()
  await page.mouse.move(0, 0)
  const from = (await grip.boundingBox())!
  const card = (await page.locator('[data-kanban-card="c1"] > .m-box').boundingBox())!
  const to = (await lane.boundingBox())!
  const shift = card.y + card.height / 2 - (from.y + from.height / 2)
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2 - shift, { steps: 14 })
  await expect(lane.locator('[data-kanban-gap]')).toHaveCount(1)
  await page.mouse.up()
  await expect(page.locator('output')).toHaveText('3 moved')
  const moved = lane.locator('[data-kanban-card="c1"]')
  await expect(moved).toBeVisible()
  expect(Number(await moved.getAttribute('aria-posinset'))).toBeGreaterThan(400)
  expect(Number(await moved.getAttribute('aria-posinset'))).toBeLessThan(600)
  expect(await all.count()).toBeLessThan(30)
  await close()
})

test('virtual table Home and End bubble through the editor without being cancelled', async ({
  page,
}) => {
  const close = await open(page)
  const view = page.locator('.m-data-table-scroll')
  await view.locator('.m-data-table-cell-trigger').first().click()
  const field = view.locator('td input:not([type=checkbox])')
  await field.fill('Review order')
  // Browsers differ on caret movement on macOS. Inspect the key after bubbling.
  await view.evaluate((el) => {
    el.addEventListener('keydown', (event) => {
      if (!(event instanceof KeyboardEvent)) return
      if (event.key === 'Home' || event.key === 'End')
        el.setAttribute('data-' + event.key, String(event.defaultPrevented))
    })
  })
  for (const key of ['Home', 'End']) {
    await field.press(key)
    await expect(view).toHaveAttribute('data-' + key.toLowerCase(), 'false')
    await expect(field).toBeFocused()
    await expect(field).toHaveValue('Review order')
  }
  await close()
})
