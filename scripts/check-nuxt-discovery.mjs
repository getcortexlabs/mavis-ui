import assert from 'node:assert/strict'
import { chromium, webkit, expect } from '@playwright/test'

export async function checkNuxtDiscovery(origin, mode) {
  const path = mode === 'ssg' ? '/discovery-static/' : '/discovery/'
  const response = await fetch(origin + path)
  assert.equal(response.status, 200)
  const html = await response.text()
  assert(html.includes('November 2026'))
  assert(html.includes('aria-valuenow="20"'))
  assert(html.includes('role="treeitem"'))
  // Editable cells are server-rendered as buttons; the editor only exists once someone opens it.
  assert(html.includes('m-data-table-cell-trigger'))
  assert(!html.includes('-editor"'))
  const results = []
  for (const [engine, launcher] of Object.entries({ chromium, webkit })) {
    const browser = await launcher.launch()
    try {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (/hydration|\[Vue warn\]/i.test(message.text())) errors.push(message.text())
      })
      let release
      const gate = new Promise((resolve) => {
        release = resolve
      })
      await page.route('**/_nuxt/**', async (route) => {
        if (new URL(route.request().url()).pathname.endsWith('.js')) await gate
        await route.continue()
      })
      try {
        await page.goto(origin + path, { waitUntil: 'commit' })
        const input = page.getByRole('slider', { name: 'Budget: Minimum', exact: true })
        await input.focus()
        await input.press('ArrowRight')
        await expect(input).toHaveValue('21')
      } finally {
        release()
      }
      await expect(page.locator('#discovery-ready')).toHaveText('ready')
      await expect(page.locator('#discovery-range')).toHaveText('21,80')
      // A CSS transition would block Jolt from binding the halo on hydration.
      await expect(page.locator('.m-range-halo').first()).toHaveCSS('transition-duration', '0s')
      await page.getByRole('button', { name: 'Name', exact: true }).click()
      await page.getByRole('checkbox', { name: 'Select one', exact: true }).check()
      await page.getByRole('button', { name: 'Next slide', exact: true }).click()
      await page.locator('[data-date="2026-11-12"]').click()
      await page.getByRole('button', { name: 'Score: 4 / 5', exact: true }).click()
      const root = page.getByRole('treeitem', { name: 'Root', exact: true })
      await root.focus()
      await root.press('ArrowRight')
      await root.press('ArrowRight')
      await page.keyboard.press('Enter')
      await expect(page.locator('#discovery-state')).toHaveText(
        'two|ascending|one|2026-11-12|4|child',
      )
      await page.getByRole('button', { name: 'Two', exact: true }).click()
      const field = page.getByRole('textbox', { name: 'Name', exact: true })
      await expect(field).toBeFocused()
      await field.fill('Second')
      await field.press('Enter')
      await expect(page.locator('#discovery-edit')).toHaveText('two=Second')
      await expect(page.getByRole('button', { name: 'Second', exact: true })).toBeFocused()
      assert.deepEqual(errors, [])
      results.push({
        mode,
        engine,
        test: 'six controls, early range edit, cell edit and hydration',
        passed: true,
      })
    } finally {
      await browser.close()
    }
  }
  return results
}
