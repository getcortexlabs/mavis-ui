import { expect, test } from '@playwright/test'

type Tile = { first: number; samples: number[] }

test('masonry tiles are hidden in their first painted frame and still rise when scripts arrive late', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  // Every script answers late, as on a slow network. Motion code that a surface waited for after
  // mounting would leave the tiles painted at full opacity for these frames.
  await page.route(/\/playground\/assets\/.+\.js$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    await route.continue()
  })
  await page.setViewportSize({ width: 1200, height: 1000 })
  await page.addInitScript(() => {
    const tiles = new Map<Element, { first: number; samples: number[] }>()
    const start = performance.now()
    const tick = () => {
      for (const tile of document.querySelectorAll('[data-masonry-tile]')) {
        const opacity = +getComputedStyle(tile).opacity
        const seen = tiles.get(tile)
        if (seen) seen.samples.push(opacity)
        else tiles.set(tile, { first: opacity, samples: [opacity] })
      }
      if (performance.now() - start < 15_000) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
    ;(window as unknown as { __tiles: () => Tile[] }).__tiles = () => [...tiles.values()]
  })
  await page.goto('/playground/#/preview/masonry?lang=en')
  const tiles = () =>
    page.evaluate(() => (window as unknown as { __tiles: () => Tile[] }).__tiles())
  await expect
    .poll(async () => {
      const seen = await tiles()
      return seen.length === 6 && seen.every(({ samples }) => samples.at(-1)! > 0.99)
    })
    .toBe(true)
  for (const { first, samples } of await tiles()) {
    expect(first).toBe(0)
    expect(samples.some((opacity) => opacity > 0.05 && opacity < 0.95)).toBe(true)
  }
  expect(errors).toEqual([])
})
