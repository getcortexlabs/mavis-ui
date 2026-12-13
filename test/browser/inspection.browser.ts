import { test, expect } from '@playwright/test'
test('declared inspection controls, samples and repeated semantic drag remain scoped', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground/#/checks/inspection?lang=en')
  await page.locator('#inspect-start').click()
  await page.locator('#inspect-seek').click()
  await expect(page.locator('#inspect-sample')).toContainText('computed-style')
  await expect(page.locator('#inspect-collector')).toHaveText('catalog-inspection')
  await page.locator('#inspect-stop').click()
  await page.locator('#inspect-tune').click()
  await expect(page.locator('#inspect-code')).toContainText('"duration":800')
  await page.locator('#inspect-remount').click()
  await expect(page.locator('#inspect-tile')).toHaveCount(0)
  await expect(page.locator('#inspect-seek')).toBeDisabled()
  await page.locator('#inspect-remount').click()
  await page.locator('#inspect-start').click()
  await page.locator('#inspect-seek').click()
  for (let i = 0; i < 2; i++) {
    await page.locator('#inspect-replay').click()
    await expect(page.locator('#inspect-outcome')).toHaveText('3/3 · 0 resources')
  }
  await page.locator('#inspect-measure').click()
  await expect(page.locator('#inspect-cost')).toContainText('64 reads')
  await page.locator('#inspect-disconnect').click()
  await expect(page.locator('#inspect-collector')).toHaveText('catalog-inspection · active')
  await page.goto('/playground/#/showcase')
  expect(errors).toEqual([])
})

test('transferring a connected surface revokes inspection and preserves its new owner', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', async (message) => {
    if (message.type() !== 'error') return
    for (const arg of message.args()) errors.push(await arg.evaluate((value) => String(value)))
  })
  await page.goto('/playground/#/checks/inspection?lang=en')
  await page.locator('#inspect-start').click()
  const tile = page.locator('#inspect-tile')
  const transform = await tile.evaluate((element) => {
    const destination = document.createElement('section')
    document.body.append(destination)
    destination.append(element)
    const animation = element.animate({ opacity: [1, 0.5] }, { duration: 1000 })
    animation.id = 'destination-owner'
    animation.pause()
    animation.currentTime = 200
    return getComputedStyle(element).transform
  })

  await page.locator('#inspect-seek').click()
  await expect
    .poll(() => errors.join('\n'))
    .toMatch(/Track an application-owned playback|Jolt JKJV3E8/)
  await expect(tile).toHaveCSS('transform', transform)
  const reads = await tile.evaluate((element) => {
    const original = window.getComputedStyle
    let count = 0
    window.getComputedStyle = (node, pseudo) => {
      if (node === element) count++
      return original.call(window, node, pseudo)
    }
    try {
      document.querySelector<HTMLElement>('#inspect-measure')!.click()
      return count
    } finally {
      window.getComputedStyle = original
    }
  })
  expect(reads).toBe(0)
  await expect(page.locator('#inspect-cost')).toContainText('64 reads')
  await page.locator('#inspect-disconnect').click()
  await expect(page.locator('#inspect-collector')).toHaveText('catalog-inspection · active')
  const destinationState = await tile.evaluate((element) => {
    const animation = element.getAnimations().find((item) => item.id === 'destination-owner')!
    const state = { paused: animation.playState, time: animation.currentTime }
    animation.currentTime = 800
    return { ...state, opacity: getComputedStyle(element).opacity }
  })
  expect(destinationState).toEqual({ paused: 'paused', time: 200, opacity: '0.6' })
})
