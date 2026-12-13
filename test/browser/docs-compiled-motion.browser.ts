import { expect, test, type Page } from '@playwright/test'

test.use({
  baseURL: process.env.MAVIS_DOCS_ORIGIN ?? 'http://127.0.0.1:4173',
  viewport: { width: 1440, height: 1000 },
})

const entrances = [
  '.hero-display',
  '.hero-character img',
  '.character-glints span',
  '.board-note',
  '.board-main',
  '.board-settings',
]

function presentation(page: Page) {
  return page.evaluate(
    (selectors) =>
      selectors.flatMap((selector) =>
        [...document.querySelectorAll(selector)].map((element) => {
          const style = getComputedStyle(element)
          return {
            selector,
            opacity: style.opacity,
            transform: style.transform,
            animations: element
              .getAnimations()
              .map((animation) => (animation instanceof CSSAnimation ? 'css' : 'script')),
          }
        }),
      ),
    entrances,
  )
}

function settled(page: Page) {
  return page.evaluate(
    (selectors) =>
      Promise.all(
        selectors.flatMap((selector) =>
          [...document.querySelectorAll(selector)].flatMap((element) =>
            element.getAnimations().map((animation) => animation.finished),
          ),
        ),
      ).then(() => undefined),
    entrances,
  )
}

const resting = (transform: string) =>
  transform === 'none' ||
  transform
    .slice(7, -1)
    .split(',')
    .map(Number)
    .every((value, index) => Math.abs(value - [1, 0, 0, 1, 0, 0][index]!) < 0.01)

const hydrated = (page: Page) =>
  page.evaluate(() =>
    Boolean((document.querySelector('#app') as { __vue_app__?: unknown } | null)?.__vue_app__),
  )

// The landing's Jolt scope is attached once the portrait follows the pointer.
const attached = (page: Page) =>
  expect(page.locator('.character-portrait')).toHaveAttribute('style', /transform/)

test('home entrances play from the server-rendered CSS and are not replayed by hydration', async ({
  page,
}) => {
  let release!: () => void
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route(/\/assets\/(?:app|chunks\/theme)\.[\w-]+\.js$/, async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.locator('.board-settings')).toBeAttached()
  await expect
    .poll(async () => (await presentation(page)).map(({ animations }) => animations.join()))
    .toEqual(Array(8).fill('css,css'))
  expect(await hydrated(page)).toBe(false)
  await settled(page)
  const played = await presentation(page)
  expect(
    played.every(({ transform }) => resting(transform)),
    JSON.stringify(played),
  ).toBe(true)
  expect(played.map(({ opacity }) => opacity)).toEqual(Array(8).fill('1'))
  expect(await hydrated(page)).toBe(false)
  release()
  await attached(page)
  const current = await presentation(page)
  expect(current.flatMap(({ animations }) => animations).filter((kind) => kind !== 'css')).toEqual(
    [],
  )
  expect(current.map(({ opacity }) => opacity)).toEqual(Array(8).fill('1'))
})

test('reduced motion presents the home entrances in place', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await attached(page)
  const shown = await presentation(page)
  expect(shown.flatMap(({ animations }) => animations)).toEqual([])
  expect(shown.every(({ transform }) => transform === 'none')).toBe(true)
  expect(shown.map(({ opacity }) => opacity)).toEqual(['1', '1', '1', '1', '0.6', '1', '1', '1'])
})
