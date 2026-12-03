import assert from 'node:assert/strict'
import { chromium, webkit, expect } from '@playwright/test'

export async function checkNuxtListDetail(origin, mode) {
  const path = mode === 'ssg' ? '/list-detail-static/' : '/list-detail/',
    response = await fetch(origin + path)
  assert.equal(response.status, 200)
  const html = await response.text()
  // The server cannot measure: it renders the initial stack, one detail tree and an inert list.
  assert(html.includes('data-layout="stack"'), 'SSR renders the initial layout')
  assert.equal(html.match(/class="m-list-detail-content"/g)?.length, 1, 'One detail tree')
  assert.match(html, /<section class="m-list-detail-list"[^>]*inert/)
  assert(html.includes('Letter B'), 'SSR renders the selected detail')
  assert(html.includes('data-mavis-focus-key="B"'), 'Rows carry their keys')
  const results = []
  for (const [engine, launcher] of Object.entries({ chromium, webkit })) {
    const browser = await launcher.launch()
    try {
      const page = await browser.newPage({ viewport: { width: 1100, height: 800 } }),
        errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (/hydration|\[Vue warn\]/i.test(m.text())) errors.push(m.text())
      })
      await page.goto(origin + path)
      await expect(page.locator('#list-detail-ready')).toHaveText('ready')
      // Measured wide after hydration: the same detail moves beside the list.
      await expect(page.locator('#list-detail-state')).toHaveText('B|split|1')
      await expect(page.locator('.m-list-detail-content')).toHaveCount(1)
      const reply = page.getByRole('textbox', { name: 'Reply', exact: true })
      await reply.fill('Written before the change')
      await page.setViewportSize({ width: 500, height: 800 })
      await expect(page.locator('#list-detail-state')).toHaveText('B|stack|1')
      await expect(reply).toHaveValue('Written before the change')
      // Safari does not focus a button it clicks, so Back is pressed from the keyboard.
      await page.getByRole('button', { name: 'Back', exact: true }).focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('#list-detail-state')).toHaveText('none|stack|1')
      await expect
        .poll(() =>
          page.evaluate(() => document.activeElement?.getAttribute('data-mavis-focus-key')),
        )
        .toBe('B')
      assert.deepEqual(errors, [])
      results.push({
        mode,
        engine,
        test: 'list-detail SSR structure, hydration without a second detail and layout changes',
        passed: true,
      })
    } finally {
      await browser.close()
    }
  }
  return results
}
