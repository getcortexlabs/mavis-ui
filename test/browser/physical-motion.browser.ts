import { expect, test, type Page } from '@playwright/test'

const field = '/playground/#/showcase/field?lang=en'

function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}
const matrix = (page: Page, selector: string) =>
  page
    .locator(selector)
    .evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform))
const ballY = async (page: Page) => (await matrix(page, '#field-ball')).m42
const angle = async (page: Page, selector: string) => {
  const value = await matrix(page, selector)
  return (Math.atan2(value.b, value.a) * 180) / Math.PI
}
const offsetX = async (page: Page, selector: string) => (await matrix(page, selector)).m41

test.describe('gravity', () => {
  test('pauses, seeks, retargets and survives presentation replacement', async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto(field)
    await page.locator('#field-drop').click()
    await page.locator('#field-pause').click()
    await expect(page.locator('#field-pause')).toHaveText('Resume')
    const before = await ballY(page)
    await page.waitForTimeout(120)
    expect(Math.abs((await ballY(page)) - before)).toBeLessThan(1)
    await page.locator('#field-seek').click()
    expect(Math.abs((await ballY(page)) - before)).toBeGreaterThan(1)
    await page.locator('#field-toss').click()
    await expect(page.locator('#field-status')).toHaveText('Landed')
    await expect.poll(() => ballY(page)).toBeCloseTo(196, 0)
    await page.locator('#field-remount').click()
    await expect.poll(() => ballY(page)).toBeCloseTo(0, 0)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('#field-drop').click()
    await expect(page.locator('#field-status')).toHaveText('Landed')
    expect(errors).toEqual([])
  })

  test('a redirect keeps the falling speed and the shadow follows a gravity value', async ({
    page,
  }) => {
    const errors = watchErrors(page)
    await page.goto(field)
    const shadow = () => matrix(page, '#field-shadow').then((value) => value.a)
    expect(await shadow()).toBeCloseTo(0.4, 1)
    const pickup = await page.evaluate(async () => {
      const ball = document.getElementById('field-ball')!
      const shade = document.getElementById('field-shadow')!
      const press = (id: string) => document.getElementById(id)!.click()
      const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      const transform = (element: Element) =>
        new DOMMatrixReadOnly(getComputedStyle(element).transform)
      // Sample before the first bounce. A wall-clock delay can resume on the upward leg.
      for (let attempt = 0; attempt < 3; attempt++) {
        press('field-drop')
        let y = 0
        for (let i = 0; i < 60 && y < 8; i++) {
          await frame()
          y = transform(ball).m42
        }
        if (y < 8 || y > 100) continue
        press('field-pause')
        const from = transform(ball).m42
        const scale = transform(shade).a
        press('field-pause')
        press('field-redirect')
        const start = transform(ball).m42
        let next = start
        for (let i = 0; i < 10 && next === start; i++) {
          await frame()
          next = transform(ball).m42
        }
        return { from, start, next, scale }
      }
      throw new Error('Did not observe the falling ball before its first bounce.')
    })
    expect(pickup.scale).toBeGreaterThan(0.4)
    expect(Math.abs(pickup.start - pickup.from)).toBeLessThan(3)
    expect(pickup.next).toBeGreaterThan(pickup.start)
    await expect(page.locator('#field-status')).toHaveText('Landed')
    await expect.poll(() => ballY(page)).toBeCloseTo(140, 0)
    await expect.poll(shadow).toBeGreaterThan(0.8)
    await page.locator('#field-drop').click()
    await page.locator('#field-stop').click()
    await expect(page.locator('#field-status')).toHaveText('Interrupted')
    expect(errors).toEqual([])
  })
})

test.describe('haptics', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const calls: unknown[] = []
      Object.defineProperty(window, '__vibrations', { value: calls })
      Object.defineProperty(Navigator.prototype, 'vibrate', {
        configurable: true,
        value: (pattern: unknown) => {
          calls.push(pattern)
          return true
        },
      })
    })
  })
  const vibrations = (page: Page) =>
    page.evaluate(() => (window as unknown as { __vibrations: unknown[] }).__vibrations.slice())

  test('reports each requested weight without claiming tactile output', async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto(field)
    await page.locator('#field-feel-light').click()
    await expect(page.locator('#field-felt')).toHaveText(
      'Vibration · requested, the device may still stay silent',
    )
    await page.locator('#field-feel-heavy').click()
    expect(await vibrations(page)).toEqual([10, 30])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('#field-feel-medium').click()
    await expect(page.locator('#field-felt')).toHaveText('Vibration · off under reduced motion')
    expect(await vibrations(page)).toEqual([10, 30])
    expect(errors).toEqual([])
  })

  test('a landing cue fires once, and stopped or replaced falls stay silent', async ({ page }) => {
    await page.goto(field)
    await page.locator('#field-feedback').click()
    await page.locator('#field-drop').click()
    await expect(page.locator('#field-status')).toHaveText('Landed')
    await page.waitForTimeout(150)
    expect(await vibrations(page)).toEqual([10])
    await page.locator('#field-drop').click()
    await page.locator('#field-stop').click()
    await page.locator('#field-drop').click()
    await page.locator('#field-remount').click()
    await page.waitForTimeout(1500)
    expect(await vibrations(page)).toEqual([10])
    await page.locator('#field-drop').click()
    await page.locator('#field-pause').click()
    await page.locator('#field-seek').click()
    await page.locator('#field-pause').click()
    await expect(page.locator('#field-status')).toHaveText('Landed')
    await page.waitForTimeout(150)
    expect(await vibrations(page)).toEqual([10, 10])
  })

  test('a browser without vibration says so', async ({ page }) => {
    await page.addInitScript(() => {
      delete (Navigator.prototype as { vibrate?: unknown }).vibrate
    })
    await page.goto(field)
    await page.locator('#field-feel-medium').click()
    await expect(page.locator('#field-felt')).toHaveText('No haptics · not available here')
  })
})

test.describe('sensors', () => {
  const fakeEvents = async (page: Page) =>
    page.addInitScript(() => {
      for (const name of ['DeviceOrientationEvent', 'DeviceMotionEvent'])
        Object.defineProperty(window, name, { configurable: true, value: class extends Event {} })
    })
  const orient = (page: Page, alpha: number) =>
    page.evaluate((alpha) => {
      const event = new Event('deviceorientation')
      Object.assign(event, { alpha, beta: 0, gamma: 0 })
      window.dispatchEvent(event)
    }, alpha)

  test('injected readings drive the bindings, pause and release on replacement', async ({
    page,
  }) => {
    // Synthetic events validate integration, never physical sensor availability.
    await fakeEvents(page)
    await page.goto(field)
    await page.locator('#field-enable').click()
    await orient(page, 0)
    await expect(page.locator('#field-kind-rotation')).toHaveText('Live')
    await orient(page, 60)
    await expect.poll(() => angle(page, '#field-compass')).toBeCloseTo(60, 0)
    await page.locator('#field-sensor-pause').click()
    await orient(page, 120)
    expect(await angle(page, '#field-compass')).toBeCloseTo(60, 0)
    await page.locator('#field-remount').click()
    await expect.poll(() => angle(page, '#field-compass')).toBeCloseTo(0, 0)
    await page.goto('/playground/#/showcase')
    await orient(page, 180)
    await expect(page.locator('#field-compass')).toHaveCount(0)
  })

  test('gravity waits for both linear and total acceleration', async ({ page }) => {
    await fakeEvents(page)
    await page.goto(field)
    await page.locator('#field-enable').click()
    const motion = (withLinear: boolean) =>
      page.evaluate((withLinear) => {
        const event = new Event('devicemotion')
        Object.assign(event, {
          accelerationIncludingGravity: { x: 0, y: -9.80665, z: 0 },
          acceleration: withLinear ? { x: 0, y: 0, z: 0 } : null,
          rotationRate: null,
          interval: 16,
        })
        window.dispatchEvent(event)
      }, withLinear)
    await motion(false)
    await expect(page.locator('#field-kind-acceleration')).toHaveText('Live')
    await expect(page.locator('#field-kind-gravity')).not.toHaveText('Live')
    await expect(page.locator('#field-kind-linearAcceleration')).not.toHaveText('Live')
    await motion(true)
    await expect(page.locator('#field-kind-gravity')).toHaveText('Live')
    await expect(page.locator('#field-kind-magneticField')).toHaveText('Not on this device')
  })

  test('a sample tilt is labelled as a replay and leaves other consumers alone', async ({
    page,
  }) => {
    const errors = watchErrors(page)
    await page.goto(field)
    await page.locator('#field-replay').click()
    await expect(page.locator('#field-kind-rotation')).toHaveText('Playing a sample')
    await expect(page.locator('#field-kind-gyroscope')).toHaveText('Playing a sample')
    await expect(page.locator('#field-kind-acceleration')).not.toHaveText('Playing a sample')
    await expect.poll(() => angle(page, '#field-compass')).not.toBeCloseTo(0, 0)
    await expect(page.locator('#field-source')).toHaveText('Source: sample, not this device')
    await expect(page.locator('#field-kind-rotation')).not.toHaveText('Live')
    expect(errors).toEqual([])
  })

  test('replay cancellation, demand and provenance stay local to the sensor', async ({ page }) => {
    await page.goto('/playground/#/checks/field?lang=en')
    await page.locator('#sensor-ownership').click()
    await expect(page.locator('#sensor-ownership-result')).toContainText('sibling completes')
  })

  test('a manual clock, recenter and both coordinate policies stay deterministic', async ({
    page,
  }) => {
    const errors = watchErrors(page)
    await page.goto('/playground/#/checks/field?lang=en')
    await page.locator('#sensor-manual').click()
    await page.waitForTimeout(80)
    expect(await angle(page, '#sensor-turned')).toBeCloseTo(0, 0)
    await page.locator('#sensor-advance-0').click()
    await page.locator('#sensor-advance-100').click()
    await expect.poll(() => angle(page, '#sensor-turned')).toBeCloseTo(60, 0)
    await page.locator('#sensor-recenter').click()
    await page.locator('#sensor-advance-200').click()
    await expect.poll(() => angle(page, '#sensor-turned')).toBeCloseTo(0, 0)
    await page.locator('#sensor-advance-300').click()
    await expect.poll(() => angle(page, '#sensor-turned')).toBeCloseTo(30, 0)
    await expect(page.locator('#sensor-outcome')).toHaveText('finished')
    expect(await angle(page, '#sensor-bystander')).toBeCloseTo(0, 0)
    await expect(page.locator('#sensor-states')).not.toContainText('/ replaying')
    await page.locator('#sensor-sideways').click()
    await expect
      .poll(async () => Math.abs(await offsetX(page, '#sensor-interface')))
      .toBeCloseTo(56, 0)
    expect(await offsetX(page, '#sensor-device')).toBeCloseTo(0, 0)
    expect(errors).toEqual([])
  })
})

test('KeepAlive and route replacement release falls, cues and sensors cleanly', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await page.goto('/playground/#/checks/field?lang=en')
  await page.locator('#field-drop').click()
  await page.locator('#field-check-toggle').click()
  await expect(page.locator('#field-ball')).toHaveCount(0)
  await page.locator('#field-check-toggle').click()
  await page.locator('#field-drop').click()
  await expect(page.locator('#field-status')).toHaveText('Landed')
  await page.locator('#field-replay').click()
  await page.locator('#field-check-toggle').click()
  await page.locator('#field-check-toggle').click()
  await page.locator('#field-drop').click()
  await page.locator('#field-check-leave').click()
  await expect(page).toHaveURL(/#\/showcase$/)
  await page.waitForTimeout(1500)
  expect(errors).toEqual([])
})
