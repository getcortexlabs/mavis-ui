import { expect, test, type Page } from '@playwright/test'

async function snapshot(page: Page) {
  await page.locator('#scene-read').click()
  const status = JSON.parse((await page.locator('#scene-state').textContent())!)
  const surface = await page.locator('#scene-cover').evaluate((element) => {
    const style = getComputedStyle(element)
    return { x: new DOMMatrixReadOnly(style.transform).m41, color: style.backgroundColor }
  })
  const stamp = await page
    .locator('#scene-stamp')
    .evaluate((element) => Number(getComputedStyle(element).opacity))
  return { ...status, ...surface, stamp }
}

test('a shared scene rewinds a paused endpoint, preserves later owners and rejects a stale handle', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/checks/seekable-scene?lang=en')
  await expect(page.locator('#scene-state')).toContainText('"generation":1')
  const initial = await snapshot(page)
  expect(initial).toMatchObject({ paused: true, progress: 0, value: 0, x: -36, stamp: 0.4 })
  await page.locator('#scene-end').click()
  const end = await snapshot(page)
  expect(end).toMatchObject({ paused: true, progress: 1, value: 1, x: 36, stamp: 1 })
  expect(end.color).not.toBe(initial.color)
  await page.locator('#scene-start').click()
  expect(await snapshot(page)).toEqual(initial)
  await page.locator('#scene-mid').click()
  const halfway = await snapshot(page)
  expect(halfway.x).toBeCloseTo(0, 2)
  expect(halfway.value).toBeCloseTo(0.5, 2)
  expect(halfway.stamp).toBeCloseTo(0.7, 2)
  await page.locator('#scene-play').click()
  await expect.poll(async () => (await snapshot(page)).progress).toBeGreaterThan(0.5)
  await page.locator('#scene-pause').click()
  const frozen = await snapshot(page)
  expect(await snapshot(page)).toEqual(frozen)
  await page.locator('#scene-takeover').click()
  await page.locator('#scene-end').click()
  expect(await snapshot(page)).toMatchObject({ x: 9, value: 0.2, stamp: 1 })
  await page.locator('#scene-start').click()
  expect(await snapshot(page)).toMatchObject({ x: 9, value: 0.2, stamp: 0.4 })
  await page.locator('#scene-toggle').click()
  await expect(page.locator('#scene-cover')).toHaveCount(0)
  await page.locator('#scene-toggle').click()
  await expect(page.locator('#scene-state')).toContainText('"generation":2')
  await page.locator('#scene-stale').click()
  await expect(page.locator('#scene-state')).toHaveText('released')
  expect(await snapshot(page)).toMatchObject({ generation: 2, x: -36, value: 0, stamp: 0.4 })
  expect(errors).toEqual([])
})

test('reduced motion settles spatial tracks while the scene still scrubs opacity and color', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground/#/checks/seekable-scene?lang=en')
  await expect(page.locator('#scene-state')).toContainText('"generation":1')
  const initial = await snapshot(page)
  expect(initial).toMatchObject({ paused: true, x: 36, value: 0, stamp: 0.4 })
  await page.locator('#scene-mid').click()
  const middle = await snapshot(page)
  expect(middle.x).toBe(36)
  expect(middle.value).toBeCloseTo(0.5, 2)
  expect(middle.stamp).toBeCloseTo(0.7, 2)
  await page.locator('#scene-end').click()
  expect(await snapshot(page)).toMatchObject({ x: 36, value: 1, stamp: 1 })
  await page.locator('#scene-start').click()
  expect(await snapshot(page)).toEqual(initial)
})
