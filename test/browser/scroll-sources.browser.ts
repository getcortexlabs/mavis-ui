import { resolve } from 'node:path'
import { test, expect, type Page } from '@playwright/test'
import { build } from 'vite'

test('fixed rows and a horizontal MScreen drive declared numeric surface links', async ({
  page,
}) => {
  await page.goto('/playground/#/checks/scroll-sources?lang=en')
  const marker = page.locator('#sources-marker')
  const position = () =>
    marker.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41)
  await page.locator('#sources-jump').click()
  await expect.poll(position).toBeCloseTo(96, 0)
  await page.locator('#sources-reset').click()
  await expect.poll(position).toBeCloseTo(0, 0)
  await page.locator('#sources-toggle').click()
  const screen = page.locator('#sources-screen')
  for (const direction of ['ltr', 'rtl']) {
    await screen.evaluate((el, dir) => {
      el.setAttribute('dir', dir)
      el.scrollLeft = dir === 'rtl' ? -120 : 120
    }, direction)
    await expect
      .poll(async () => {
        const [a, b] = await Promise.all([
          position(),
          page
            .locator('#sources-peer')
            .evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41),
        ])
        return a > 0 && Math.abs(a - b) < 1
      })
      .toBe(true)
  }
  await screen.evaluate((el) => {
    el.setAttribute('dir', 'ltr')
    el.scrollLeft = 0
  })
  await page.locator('#sources-toggle').click()
  await expect.poll(position).toBeCloseTo(0, 0)
})

// Build only the consumer with the catalog's Vite config. Serve its chunks to the
// running catalog without adding test calls or another runtime to the application.
async function compiledConsumer(page: Page) {
  const base = '/compiled-consumer/'
  const bundle = await build({
    root: resolve('examples/catalog-web'),
    base,
    logLevel: 'error',
    build: {
      write: false,
      rollupOptions: {
        input: resolve('test/fixtures/compiled-motion.ts'),
        preserveEntrySignatures: 'strict',
      },
    },
  })
  if (!('output' in bundle)) throw new Error('Expected one catalog build')
  const scripts = bundle.output.filter((asset) => asset.type === 'chunk')
  const entry = scripts.find((script) => script.isEntry)!
  const containing = (file: string) =>
    scripts.find((script) => script.moduleIds.some((id) => id.endsWith('/web/' + file)))
  const player = containing('compiled.js')
  const fallback = containing('compiled-scroll.js')
  expect(player).toBeDefined()
  expect(fallback).toBeDefined()
  expect(player!.dynamicImports).toContain(fallback!.fileName)
  expect(containing('functions/scroll-linked.js')).toBe(fallback)
  let requests = 0
  await page.route('**/compiled-consumer/**', (route) => {
    const name = new URL(route.request().url()).pathname.slice(base.length)
    const script = scripts.find((chunk) => chunk.fileName === name)!
    if (script === fallback) requests++
    return route.fulfill({ contentType: 'application/javascript', body: script.code })
  })
  const consumer = await page.evaluateHandle(
    async (url) => (await import(url)) as typeof import('../fixtures/compiled-motion'),
    base + entry.fileName,
  )
  return { consumer, fallbackRequests: () => requests }
}

test('a compiled consumer follows Mavis sources while the shared surface keeps its own link', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/checks/scroll-sources?lang=en')
  const mode = page.locator('#sources-mode')
  await expect(mode).toHaveText(/^(scheduler|scroll-timeline)$/)
  const { consumer, fallbackRequests } = await compiledConsumer(page)
  const timeline = await page.evaluate(
    () => 'ScrollTimeline' in window && CSS.supports('animation-range-start', '1px'),
  )
  // The consumer owns the title and caption. Mavis owns the marker.
  expect(
    await consumer.evaluate(({ enter }) =>
      enter(
        document.querySelector<HTMLElement>('#sources-screen .m-text')!,
        document.getElementById('sources-mode')!,
      ),
    ),
  ).toBe(true)
  await expect(mode).toHaveCSS('opacity', '0.75')
  expect(fallbackRequests()).toBe(0)

  const positions = () =>
    page.evaluate(() =>
      ['#sources-marker', '#sources-mode', '#sources-screen .m-text'].map((selector) => {
        const transform = getComputedStyle(document.querySelector(selector)!).transform
        return transform === 'none' ? 0 : Math.round(new DOMMatrixReadOnly(transform).m41)
      }),
    )
  const listLink = await consumer.evaluateHandle(({ list }) => {
    const source = document.getElementById('sources-list')!
    // A link released before the fallback import resolves must never start.
    list(source, document.querySelector<HTMLElement>('#sources-screen .m-text')!).dispose()
    return list(source, document.getElementById('sources-mode')!)
  })
  const list = page.locator('#sources-list')
  await list.evaluate((element) => (element.scrollTop = 120))
  await expect.poll(positions).toEqual([48, 48, 0])
  const execution = await listLink.evaluate((link) => link.execution)
  test.info().annotations.push({ type: 'compiled scroll', description: execution })
  expect(execution).toBe(timeline ? 'scroll-timeline' : 'scheduler')
  expect(fallbackRequests()).toBe(timeline ? 0 : 1)
  await list.evaluate((element) => (element.scrollTop = 0))
  await expect.poll(positions).toEqual([0, 0, 0])
  expect(
    await listLink.evaluate((link) => {
      link.dispose()
      return link.execution
    }),
  ).toBe('released')
  await list.evaluate((element) => (element.scrollTop = 180))
  await expect.poll(positions).toEqual([72, 0, 0])

  await page.locator('#sources-toggle').click()
  await expect(list).toHaveCount(0)
  const screenLink = await consumer.evaluateHandle(({ screen }) =>
    screen(document.getElementById('sources-screen')!, document.getElementById('sources-mode')!),
  )
  const screen = page.locator('#sources-screen')
  await screen.evaluate((element) => (element.scrollLeft = 60))
  await expect.poll(positions).toEqual([24, 24, 0])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(positions).toEqual([96, 96, 0])
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(positions).toEqual([24, 24, 0])
  await screenLink.evaluate((link) => link.dispose())
  await screen.evaluate((element) => (element.scrollLeft = 120))
  await expect.poll(positions).toEqual([48, 24, 0])
  expect(fallbackRequests()).toBe(timeline ? 0 : 1)
  expect(errors).toEqual([])
})
