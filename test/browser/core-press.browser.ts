import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { build } from 'vite'

// Use a modular page: the full catalog installs every feature before mounting.
test('a shared press stays independent while an engine feature attaches', async ({ page }) => {
  const entry = resolve('test/fixtures/core-press.ts')
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      rollupOptions: { input: entry, output: { format: 'iife', inlineDynamicImports: true } },
    },
  })
  if (Array.isArray(result) || !('output' in result)) throw new Error('Expected a single build')
  const script = result.output.find((file) => file.type === 'chunk')
  if (!script || script.type !== 'chunk') throw new Error('Missing test page')
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent('<main id="app"></main>')
  await page.addScriptTag({ content: script.code })
  const button = page.locator('#press-target')
  const pose = () =>
    button.evaluate((el) => {
      const box = el.getBoundingClientRect()
      const transform = new DOMMatrixReadOnly(getComputedStyle(el).transform)
      return { x: transform.m41, scale: box.width / (el as HTMLElement).offsetWidth }
    })
  await expect.poll(async () => (await pose()).x).toBeCloseTo(20, 0)
  await button.focus()
  await page.keyboard.down('Space')
  await expect.poll(async () => (await pose()).scale).toBeLessThan(1.18)
  await page.evaluate(() => window.dispatchEvent(new Event('attach-engine')))
  await expect.poll(async () => (await pose()).x).toBeCloseTo(60, 0)
  expect((await pose()).scale).toBeLessThan(1.18)
  await page.keyboard.up('Space')
  await expect.poll(async () => (await pose()).scale).toBeCloseTo(1.2, 2)
  await expect(button).toBeFocused()
  await button.dispatchEvent('pointerdown', { isPrimary: true, pointerId: 42, button: 0 })
  await expect.poll(async () => (await pose()).scale).toBeLessThan(1.18)
  await button.dispatchEvent('pointercancel', { isPrimary: true, pointerId: 42 })
  await expect.poll(async () => (await pose()).scale).toBeCloseTo(1.2, 2)
  await page.evaluate(() => window.dispatchEvent(new Event('dispose-page')))
  await expect(button).toHaveCount(0)
  expect(errors).toEqual([])
})
