import type { Page } from '@playwright/test'
import { resolve } from 'node:path'
import { build } from 'vite'

async function bundle(input: string) {
  const result = await build({
    configFile: false,
    define: { __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true' },
    logLevel: 'error',
    build: { write: false, rollupOptions: { input: resolve(input) } },
  })
  if (Array.isArray(result) || !('output' in result)) throw Error('Expected a single build')
  return result.output
}

export const frames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  )

export async function productionPage(input: string) {
  const output = await bundle(input)
  return async function open(
    page: Page,
    screen: string,
    html = '',
    intercept?: (path: string) => Promise<boolean>,
  ) {
    const entry = output.find((file) => file.type === 'chunk' && file.isEntry)!
    const css = output.find((file) => file.fileName.endsWith('.css'))!
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('http://mavis.test/**', async (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === '/')
        return route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/${css.fileName}"><div id="app">${html}</div><script type="module" src="/${entry.fileName}"></script>`,
        })
      if (await intercept?.(path)) return route.abort()
      const file = output.find((file) => '/' + file.fileName === path)
      if (!file) return route.abort()
      return file.type === 'chunk'
        ? route.fulfill({ contentType: 'text/javascript', body: file.code })
        : route.fulfill({ contentType: 'text/css', body: Buffer.from(file.source) })
    })
    await page.goto('http://mavis.test/?' + screen, { waitUntil: 'domcontentloaded' })
    await frames(page)
    return errors
  }
}
