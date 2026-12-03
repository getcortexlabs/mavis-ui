import { expect, test, type Page } from '@playwright/test'

async function read(page: Page) {
  await page.locator('#combined-read').click()
  return JSON.parse((await page.locator('#combined-state').textContent())!)
}
async function position(page: Page) {
  return page.locator('#combined-surface').evaluate((element) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform)
    return { x: matrix.m41, scale: Math.hypot(matrix.a, matrix.b) }
  })
}
const open = async (page: Page) => {
  await page.goto('/playground/#/checks/combined-values?lang=en')
  await expect.poll(async () => (await read(page)).generation).toBe(1)
  await expect.poll(async () => Math.abs((await position(page)).x - 20)).toBeLessThan(0.05)
}

for (const interruption of ['pause', 'visibility'] as const) {
  test(`spring position, direct and derived velocities survive ${interruption}`, async ({
    page,
  }) => {
    await open(page)
    const states = await page.evaluate(async (interruption) => {
      const click = (id: string) => document.getElementById(id)!.click()
      const read = async () => {
        // Both getters sample the spring's clock. Read them at the same instant.
        const at = performance.now()
        Object.defineProperty(performance, 'now', { configurable: true, value: () => at })
        try {
          click('combined-read')
        } finally {
          Reflect.deleteProperty(performance, 'now')
        }
        await Promise.resolve()
        return JSON.parse(document.getElementById('combined-state')!.textContent!)
      }
      const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      // Dispatch the renderer's visibility event. No claim about the window manager is needed.
      const setHidden = (hidden: boolean) => {
        if (hidden) {
          Object.defineProperty(document, 'hidden', { configurable: true, value: true })
          Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            value: 'hidden',
          })
        } else {
          Reflect.deleteProperty(document, 'hidden')
          Reflect.deleteProperty(document, 'visibilityState')
        }
        document.dispatchEvent(new Event('visibilitychange'))
      }
      click('combined-retarget')
      await frame()
      await frame()
      const moving = await read()
      if (interruption === 'pause') click('combined-pause')
      else setHidden(true)
      try {
        const held = await read()
        await new Promise((resolve) => setTimeout(resolve, 90))
        const still = await read()
        if (interruption === 'pause') click('combined-resume')
        else setHidden(false)
        return { moving, held, still, resumed: await read() }
      } finally {
        if (interruption === 'visibility' && document.hidden) setHidden(false)
      }
    }, interruption)
    expect(Math.abs(states.moving.directSpeed)).toBeGreaterThan(0)
    expect(states.moving.doubledSpeed).toBeCloseTo(2 * states.moving.directSpeed, 2)
    for (const state of [states.held, states.still])
      expect(state).toMatchObject({ directSpeed: 0, speed: 0, doubledSpeed: 0 })
    expect(states.still.position).toBe(states.held.position)
    // Pausing samples the engine clock after the 'moving' snapshot. Its saved velocity
    // is already nonzero on synchronous resume, before a new animation frame.
    expect(Math.sign(states.resumed.directSpeed)).toBe(Math.sign(states.moving.directSpeed))
    expect(states.resumed.doubledSpeed).toBeCloseTo(2 * states.resumed.directSpeed, 2)
    await expect.poll(async () => Math.abs((await position(page)).x - 40)).toBeLessThan(0.05)
  })
}

test('two shared sources retarget one Jolt graph, pause and resume without Vue frame updates', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await open(page)
  await expect.poll(async () => (await read(page)).moving).toBe(false)
  await page.locator('#combined-pause').click()
  const held = (await position(page)).x
  await page.locator('#combined-retarget').click()
  expect(await read(page)).toMatchObject({ a: 120, b: -40, total: 40, paused: true })
  await page.waitForTimeout(160)
  expect((await position(page)).x).toBeCloseTo(held, 2)
  const snapshot = await page.locator('#combined-state').textContent()
  await page.locator('#combined-resume').click()
  const atResume = await page.locator('#combined-state').textContent()
  expect(atResume).not.toBe(snapshot)
  await expect.poll(async () => Math.abs((await position(page)).x - 40)).toBeLessThan(0.05)
  expect(await page.locator('#combined-state').textContent()).toBe(atResume)
  await page.locator('#combined-b').click()
  expect(await read(page)).toMatchObject({ a: 120, b: -50, total: 35 })
  await expect.poll(async () => Math.abs((await position(page)).x - 35)).toBeLessThan(0.05)
  expect(errors).toEqual([])
})

test('disposing a graph borrows inputs and leaves unrelated scale alive; remount invalidates old handles', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await open(page)
  await page.locator('#combined-dispose-graph').click()
  expect(await read(page)).toMatchObject({
    totalDisposed: true,
    followerDisposed: true,
    doubledSpeed: null,
    inputDisposed: false,
  })
  await page.locator('#combined-a').click()
  expect(await read(page)).toMatchObject({ a: 40, b: 20, total: null })
  await page.locator('#combined-scale').click()
  await expect.poll(async () => (await position(page)).scale).toBeCloseTo(1.08, 3)
  await page.locator('#combined-toggle').click()
  await expect(page.locator('#combined-surface')).toHaveCount(0)
  await page.locator('#combined-toggle').click()
  await expect.poll(async () => (await read(page)).generation).toBe(2)
  await page.locator('#combined-stale').click()
  expect(await read(page)).toMatchObject({ a: 20, b: 20, total: 20, staleRejected: true })
  await page.locator('#combined-dispose-input').click()
  expect(await read(page)).toMatchObject({
    inputDisposed: true,
    totalDisposed: true,
    followerDisposed: true,
    doubledSpeed: null,
    b: 20,
  })
  expect(errors).toEqual([])
})
