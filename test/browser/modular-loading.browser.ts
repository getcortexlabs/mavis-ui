import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { build } from 'vite'

test('a delayed photo and symbol driver cannot block the field, revive a stopped effect or replace newer artwork', async ({
  page,
}) => {
  test.setTimeout(60_000)
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      rollupOptions: { input: resolve('test/fixtures/modular-loading.ts') },
    },
  })
  if (Array.isArray(result) || !('output' in result)) throw Error('Expected a single build')
  const files = result.output.filter((c) => c.type === 'chunk')
  const entry = files.find((c) => c.isEntry)!
  const held = new Set<string>()
  let resume!: () => void
  const pending = new Promise<void>((done) => {
    resume = done
  })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  // Serve the production modules from memory, including the two delayed boundaries.
  await page.route('http://mavis.test/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<div id="app"></div><script type="module" src="/' + entry.fileName + '"></script>',
      })
    if (path === '/photo.svg')
      return route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"/>',
      })
    const file = files.find((c) => '/' + c.fileName === path)
    if (!file) return route.abort()
    for (const name of ['MImage', 'icon-replacement']) {
      if (file.facadeModuleId?.endsWith('/components/' + name + '.js')) {
        held.add(name)
        await pending
      }
    }
    return route.fulfill({ contentType: 'text/javascript', body: file.code })
  })
  const advance = () => page.evaluate(() => window.dispatchEvent(new Event('advance')))
  try {
    await page.goto('http://mavis.test/', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('body')).toHaveAttribute('data-cancelled', 'true')
    await expect.poll(() => held.has('icon-replacement')).toBe(true)
    expect(held.has('MImage')).toBe(false)
    const glyph = page.locator('[data-jolt-symbol-layer]')
    const original = await glyph.innerText()
    await advance()
    await expect.poll(() => held.has('MImage')).toBe(true)
    await expect(page.getByText('Required')).toBeVisible()
    await expect(page.locator('img')).toHaveCSS('height', '120px')
    await expect(glyph).not.toHaveText(original)
    await advance()
    await expect(glyph).toHaveText(original)
    resume()
    await expect(page.locator('.m-image img')).toHaveAttribute('src', '/photo.svg')
    await expect(glyph).toHaveText(original)
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    await page.evaluate(() => window.dispatchEvent(new Event('dispose-page')))
    expect(errors).toEqual([])
  } finally {
    resume()
  }
})
