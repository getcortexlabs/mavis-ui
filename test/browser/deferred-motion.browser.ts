import { expect, test, type Page } from '@playwright/test'
import { renderToString } from 'vue/server-renderer'
import { fixture } from '../fixtures/deferred-motion'
import { frames, productionPage } from './production-page'

declare global {
  interface Window {
    fixture: ReturnType<typeof fixture>
  }
}
// Share one production build per browser. Each test still gets its own page.
test.describe.configure({ mode: 'default' })
let open: Awaited<ReturnType<typeof productionPage>>
test.beforeAll(async () => {
  open = await productionPage('test/fixtures/deferred-client.ts')
})
const counts = (page: Page) => page.evaluate(() => window.fixture.counts())
const change = (page: Page, text: string) =>
  page.evaluate((text) => window.fixture.change(text), text)
const width = (page: Page) => page.locator('#load').evaluate((el) => el.style.width)
const layout = /\/button-size-.*\.js$/
const graph = /\/interaction-.*\.js$/

async function hydrate(page: Page, intercept?: (path: string) => Promise<boolean>) {
  const html = await renderToString(fixture().app)
  expect(html).toContain('Forest')
  expect(html).toContain('Go')
  const warnings: string[] = []
  page.on('console', (msg) => {
    if (/hydration/i.test(msg.text())) warnings.push(msg.text())
  })
  const errors = await open(page, 'hydrate', html, intercept)
  await expect(page.locator('#load')).toBeVisible()
  expect(warnings).toEqual([])
  return errors
}

test('retarget a loading label across the size import and an interrupted animation', async ({
  page,
}) => {
  let resume!: () => void
  const wait = new Promise<void>((done) => (resume = done))
  const errors = await hydrate(page, async (path) => {
    if (layout.test(path)) await wait
    return false
  })
  const button = page.locator('#load')
  const before = (await button.boundingBox())!.width
  const request = page.waitForRequest(layout)
  await change(page, 'Saving changes')
  await request
  expect(await width(page)).not.toBe('')
  await change(page, 'Checking your application')
  await frames(page)
  resume()
  await expect.poll(async () => (await button.boundingBox())!.width).toBeGreaterThan(before + 1)
  await change(page, 'Done')
  await change(page, '')
  await expect.poll(() => width(page)).toBe('')
  await expect(button.locator('.m-button-ghost')).toHaveCount(0)
  await expect(button).toHaveAccessibleName('Go')
  expect((await button.boundingBox())!.width).toBeCloseTo(before, 0)
  expect(errors).toEqual([])
})

test('an unavailable layout chunk releases width and clipping', async ({ page }) => {
  let failed = false
  const errors = await hydrate(page, async (path) => layout.test(path) && (failed = true))
  await change(page, 'Saving changes')
  await expect.poll(() => failed).toBe(true)
  await expect.poll(() => width(page)).toBe('')
  const button = page.locator('#load')
  expect(await button.evaluate((el) => [el.style.overflow, el.style.whiteSpace])).toEqual(['', ''])
  await expect(button).toHaveAccessibleName('Saving changes')
  expect(errors).toEqual([])
})

test('reduced motion restores button dimensions and cached decks own only one graph', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = await hydrate(page)
  await expect.poll(() => counts(page)).toEqual([1, 1, 0])
  await change(page, 'Waiting for updates')
  await expect(page.locator('#load')).toHaveAccessibleName('Waiting for updates')
  await expect.poll(() => width(page)).toBe('')
  await page.evaluate(() => window.fixture.toggle())
  await expect.poll(() => counts(page)).toEqual([1, 0, 0])
  await page.evaluate(() => window.fixture.toggle())
  await expect.poll(() => counts(page)).toEqual([2, 1, 0])
  await page.evaluate(() => window.fixture.detach())
  await expect.poll(() => counts(page)).toEqual([2, 0, 0])
  expect(errors).toEqual([])
})

test('late layout and graph chunks cannot bind after unmount', async ({ page }) => {
  let resume!: () => void
  const wait = new Promise<void>((done) => (resume = done))
  const loaded = [page.waitForResponse(graph), page.waitForResponse(layout)]
  let pending = 0
  const errors = await hydrate(page, async (path) => {
    if (layout.test(path) || graph.test(path)) {
      pending++
      await wait
    }
    return false
  })
  const old = await page.locator('#load').elementHandle()
  await change(page, 'Saving changes')
  await expect.poll(() => pending).toBe(2)
  await page.evaluate(() => window.fixture.detach())
  await expect(page.locator('#load')).toHaveCount(0)
  resume()
  await Promise.all(loaded.map(async (response) => (await response).finished()))
  await frames(page)
  expect(await counts(page)).toEqual([0, 0, 0])
  expect(
    await old!.evaluate((el) => [
      el.isConnected,
      (el as HTMLElement).style.width,
      el.getAnimations().length,
    ]),
  ).toEqual([false, '', 0])
  expect(errors).toEqual([])
})
