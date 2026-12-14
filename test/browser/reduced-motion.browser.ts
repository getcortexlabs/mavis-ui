import { expect, test, type Page } from '@playwright/test'
test.use({ video: 'on' })

let errors: string[]
test.afterEach(() => expect(errors).toEqual([]))

type Region = { bar: number; ratio: number }
const read = (page: Page) =>
  page.evaluate(
    () =>
      Object.fromEntries(
        ['calm', 'open'].map((id) => {
          const root = document.getElementById(id)!
          const grid = root.querySelector<HTMLElement>('.m-resizable-panels > div')!
          return [
            id,
            {
              bar: Number(root.querySelector('.m-chart-plot rect')!.getAttribute('height')),
              ratio: parseFloat(grid.style.gridTemplateColumns),
            },
          ]
        }),
      ) as Record<'calm' | 'open', Region>,
  )
// Activates a control and reads three frames later, before any animation could have ended.
const after = async (page: Page, id: string) => {
  await page.evaluate(async (id) => {
    document.getElementById(id)!.click()
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
  }, id)
  return read(page)
}
const settled = async (page: Page) => {
  await expect
    .poll(async () => {
      const first = await read(page)
      await page.waitForTimeout(120)
      return JSON.stringify(first) === JSON.stringify(await read(page))
    })
    .toBe(true)
  return read(page)
}
const policy = async (page: Page, name: 'User' | 'Always' | 'Never') => {
  await page.getByRole('button', { name, exact: true }).click()
  await expect(page.locator('#policy')).toHaveText(`Second region: ${name.toLowerCase()}`)
}
const open = async (page: Page, reducedMotion: 'reduce' | 'no-preference') => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.emulateMedia({ reducedMotion })
  await page.goto('/playground/#/checks/reduced-motion')
  // A chart that may animate draws itself the first time it is seen.
  await page.locator('#open .m-chart-plot').scrollIntoViewIfNeeded()
  await expect(page.locator('#open .m-chart-plot rect').first()).toBeVisible()
  // A busy browser may hold the same intermediate chart frame for 120 ms.
  // Both regions start with the same data; wait for the animated one to reach
  // the already-final reduced region instead of mistaking that pause for rest.
  const initial = (await read(page)).calm
  await expect.poll(async () => (await read(page)).open).toEqual(initial)
  return settled(page)
}

test('each region applies its own policy to charts and animated numbers', async ({ page }) => {
  const rest = await open(page, 'no-preference')
  expect(rest.calm).toEqual(rest.open)
  const week = await after(page, 'week')
  const end = await settled(page)
  expect(end.calm.bar).not.toBe(rest.calm.bar)
  expect(week.calm.bar).toBe(end.calm.bar)
  expect(week.open.bar).not.toBe(end.open.bar)
  expect(end.open.bar).toBe(end.calm.bar)

  const divider = await after(page, 'divider')
  expect(divider.calm.ratio).toBe(70)
  expect(divider.open.ratio).toBeGreaterThan(30)
  expect(divider.open.ratio).toBeLessThan(70)
  expect((await settled(page)).open.ratio).toBe(70)
})

test('user follows the system, always and never override it', async ({ page }) => {
  const rest = await open(page, 'reduce')
  let step = await after(page, 'week')
  let end = await settled(page)
  expect(end.open.bar).not.toBe(rest.open.bar)
  expect(step.open.bar).toBe(end.open.bar)

  await policy(page, 'Never')
  step = await after(page, 'week')
  end = await settled(page)
  expect(step.open.bar).not.toBe(end.open.bar)
  expect(step.calm.bar).toBe(end.calm.bar)
  step = await after(page, 'divider')
  expect(step.open.ratio).toBeGreaterThan(30)
  expect(step.open.ratio).toBeLessThan(70)
  expect(step.calm.ratio).toBe(70)
  await settled(page)

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await policy(page, 'Always')
  step = await after(page, 'week')
  end = await settled(page)
  expect(step.open.bar).toBe(end.open.bar)

  await policy(page, 'User')
  step = await after(page, 'week')
  end = await settled(page)
  expect(step.open.bar).not.toBe(end.open.bar)
})

test('a change of the system preference settles an update in flight', async ({ page }) => {
  await open(page, 'no-preference')
  const step = await after(page, 'week')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const now = await after(page, 'policy')
  const end = await settled(page)
  expect(step.open.bar).not.toBe(end.open.bar)
  expect(now.open.bar).toBe(end.open.bar)
  // WebKit acknowledges emulation before existing MediaQueryLists update. Observe one
  // created under `reduce`, just like Jolt's, before starting the next animation.
  const preference = await page.evaluateHandle(() => matchMedia('(prefers-reduced-motion: reduce)'))
  expect(await preference.evaluate((query) => query.matches)).toBe(true)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(() => preference.evaluate((query) => query.matches)).toBe(false)
  await preference.dispose()
  const again = await after(page, 'week')
  expect(again.open.bar).not.toBe((await settled(page)).open.bar)

  const moving = await after(page, 'divider')
  expect(moving.open.ratio).toBeLessThan(70)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect((await after(page, 'policy')).open.ratio).toBe(70)
})

test('a box follows the region it is given while mounted', async ({ page }) => {
  await open(page, 'no-preference')
  await page.getByRole('button', { name: 'Swap regions', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Restore regions', exact: true })).toBeVisible()
  let step = await after(page, 'week')
  let end = await settled(page)
  expect(step.open.bar).toBe(end.open.bar)
  expect(step.calm.bar).not.toBe(end.calm.bar)
  await page.getByRole('button', { name: 'Restore regions', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Swap regions', exact: true })).toBeVisible()
  step = await after(page, 'week')
  end = await settled(page)
  expect(step.calm.bar).toBe(end.calm.bar)
  expect(step.open.bar).not.toBe(end.open.bar)
})

test('marquees follow the region, and policies survive remounting and KeepAlive', async ({
  page,
}) => {
  await open(page, 'no-preference')
  const offset = (id: string) =>
    page.evaluate((id) => {
      const marquee = document.querySelector(`#${id} [aria-label="Small reminders"]`)!
      return (
        [...marquee.querySelectorAll('*')]
          .map((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).e)
          .find((value) => value !== 0) ?? 0
      )
    }, id)
  await page.locator('#open [aria-label="Small reminders"]').scrollIntoViewIfNeeded()
  await expect.poll(() => offset('open')).toBeLessThan(-4)
  const first = await offset('open')
  await expect.poll(() => offset('open')).toBeLessThan(first - 4)
  expect(await offset('calm')).toBe(0)

  for (let round = 0; round < 3; round++) {
    await page.getByRole('button', { name: 'Unmount', exact: true }).click()
    await expect(page.locator('#open')).toHaveCount(0)
    await page.getByRole('button', { name: 'Mount', exact: true }).click()
    await page.locator('#open .m-chart-plot').scrollIntoViewIfNeeded()
    await expect(page.locator('#open .m-chart-plot rect').first()).toBeVisible()
  }
  // Kept alive and brought back while the system preference flips back and forth.
  for (let round = 0; round < 2; round++) {
    await page.getByRole('button', { name: 'Deactivate', exact: true }).click()
    await expect(page.locator('#open')).toHaveCount(0)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: 'Activate', exact: true }).click()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(page.locator('#open .m-chart-plot rect').first()).toBeVisible()
  }
  await settled(page)
  const step = await after(page, 'week')
  const end = await settled(page)
  expect(step.calm.bar).toBe(end.calm.bar)
  expect(step.open.bar).not.toBe(end.open.bar)
  const divider = await after(page, 'divider')
  expect(divider.calm.ratio).toBe(70)
  expect(divider.open.ratio).toBeLessThan(70)
  await page.locator('#open [aria-label="Small reminders"]').scrollIntoViewIfNeeded()
  const resumed = await offset('open')
  await expect.poll(() => offset('open')).not.toBe(resumed)
  expect(await offset('calm')).toBe(0)
})

/** How far a value travels over most of a second, read every 50 ms. */
const travel = (page: Page, selector: string, read: 'opacity' | 'x' | 'scale') =>
  page.evaluate(
    async ({ selector, read }) => {
      const element = document.querySelector<HTMLElement>(selector)!
      const values: number[] = []
      for (let i = 0; i < 18; i++) {
        const style = getComputedStyle(element)
        const matrix = new DOMMatrixReadOnly(style.transform)
        values.push(read === 'opacity' ? Number(style.opacity) : read === 'x' ? matrix.e : matrix.a)
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
      return Math.max(...values) - Math.min(...values)
    },
    { selector, read },
  )
const loops = (page: Page, id: 'calm' | 'open') =>
  Promise.all([
    travel(page, `#${id}-skeleton`, 'opacity'),
    travel(page, `#${id}-badge .m-badge-ring`, 'scale'),
    travel(page, `#${id}-progress .m-progress-fill`, 'x'),
  ])

test('the skeleton pulse, badge ring and busy progress follow the region', async ({ page }) => {
  await open(page, 'no-preference')
  const still = async (id: 'calm' | 'open') => {
    await page.locator(`#${id}-loops`).scrollIntoViewIfNeeded()
    await expect.poll(async () => Math.max(...(await loops(page, id)))).toBeLessThan(0.001)
    await expect(page.locator(`#${id}-skeleton`)).toHaveCSS('opacity', '1')
    await expect(page.locator(`#${id}-badge .m-badge-ring`)).toHaveCSS('opacity', '0')
    // Reduced motion holds the busy segment in the middle of its track.
    const sides = await page.locator(`#${id}-progress .m-progress-fill`).evaluate((fill) => {
      const segment = fill.getBoundingClientRect(),
        track = fill.parentElement!.getBoundingClientRect()
      return [segment.left - track.left, track.right - segment.right]
    })
    expect(Math.abs(sides[0]! - sides[1]!)).toBeLessThanOrEqual(1)
  }
  const moving = async (id: 'calm' | 'open') => {
    await page.locator(`#${id}-loops`).scrollIntoViewIfNeeded()
    await expect
      .poll(async () => {
        const [pulse, ring, segment] = await loops(page, id)
        return pulse! > 0.05 && ring! > 0.01 && segment! > 5
      })
      .toBe(true)
  }
  await moving('open')
  await still('calm')
  await policy(page, 'Always')
  await still('open')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await policy(page, 'Never')
  await moving('open')
  await still('calm')
  await policy(page, 'User')
  await still('open')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // A view kept alive starts its loops again when it comes back.
  await page.getByRole('button', { name: 'Deactivate', exact: true }).click()
  await expect(page.locator('#open')).toHaveCount(0)
  await page.getByRole('button', { name: 'Activate', exact: true }).click()
  await moving('open')
  await still('calm')
})

const decisions = async (page: Page, expectedMotion: boolean) => {
  const item = page.getByRole('checkbox', { name: 'Compass' })
  const packed = await page
    .getByRole('group', { name: 'In your bag' })
    .getByRole('checkbox', { name: 'Compass' })
    .count()
  await item.check()
  const travel = await page
    .getByRole('button', { name: packed ? 'Leave selected' : 'Pack selected' })
    .evaluate(async (button) => {
      ;(button as HTMLElement).click()
      let distance = 0
      for (let frame = 0; frame < 20; frame++) {
        await new Promise(requestAnimationFrame)
        const target = document
          .querySelector('.m-transfer-list input[aria-label="Compass"]')!
          .closest('.m-box')!
        const matrix = new DOMMatrix(getComputedStyle(target).transform)
        distance = Math.max(distance, Math.hypot(matrix.e, matrix.f))
      }
      return distance
    })
  await expect(page.locator('#transfer-values')).toHaveText(packed ? 'camera' : 'camera, compass')
  if (expectedMotion) expect.soft(travel, 'option travels into its new list').toBeGreaterThan(8)
  else expect.soft(travel, 'option rests in its new list').toBe(0)

  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  const held = await page.getByRole('menuitem', { name: 'Duplicate' }).evaluate(async (button) => {
    ;(button as HTMLElement).click()
    await Promise.resolve() // Vue has patched the selection but a hold timer cannot have expired.
    return !!document.querySelector('.m-menu-item[data-chosen]')
  })
  expect.soft(held, 'the menu holds the chosen action').toBe(expectedMotion)
  await expect(page.locator('#menu-selection')).toHaveText('duplicate')
  await expect(page.getByRole('menu')).toHaveCount(0)

  const route = page.locator('#route')
  const next = (await route.textContent()) === 'View kit' ? 'Back to shelf' : 'View kit'
  const before = Number(await page.locator('html').getAttribute('data-snapshots'))
  await route.click()
  await expect(route).toHaveText(next)
  expect
    .soft(
      Number(await page.locator('html').getAttribute('data-snapshots')),
      'route starts a view transition',
    )
    .toBe(before + Number(expectedMotion))
}

for (const [system, override, animate] of [
  ['no-preference', 'Always', false],
  ['reduce', 'Never', true],
] as const) {
  test(`arrivals, menu holds and route transitions follow ${override} over ${system}`, async ({
    page,
  }) => {
    await open(page, system)
    await page.evaluate(() => {
      const start = document.startViewTransition.bind(document)
      let count = 0
      document.startViewTransition = (callback) => {
        document.documentElement.dataset.snapshots = String(++count)
        return start(callback)
      }
    })
    await policy(page, override)
    await decisions(page, animate)
    await policy(page, 'User')
    await decisions(page, !animate)

    // The same controls stay mounted while the browser preference changes.
    const media = await page.evaluateHandle(() => matchMedia('(prefers-reduced-motion: reduce)'))
    await page.emulateMedia({ reducedMotion: animate ? 'no-preference' : 'reduce' })
    await expect.poll(() => media.evaluate((query) => query.matches)).toBe(!animate)
    await media.dispose()
    await decisions(page, animate)
  })
}

test('a change of region policy settles a menu choice and skips a running route transition', async ({
  page,
}) => {
  await open(page, 'no-preference')
  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  const always = await page.getByRole('button', { name: 'Always', exact: true }).elementHandle()
  const choice = await page
    .getByRole('menuitem', { name: 'Duplicate' })
    .evaluate(async (button, always) => {
      ;(button as HTMLElement).click()
      await Promise.resolve()
      const held = !!document.querySelector('.m-menu-item[data-chosen]')
      ;(always as HTMLElement).click()
      await Promise.resolve()
      // The closing popover can still contain the last rendered action while inert.
      const trigger = document.querySelector('#open [aria-haspopup="menu"]')
      return { held, settled: trigger?.getAttribute('aria-expanded') === 'false' }
    }, always)
  expect(choice).toEqual({ held: true, settled: true })
  await expect(page.getByRole('menu')).toHaveCount(0)
  await policy(page, 'User')

  // Switch as the real browser snapshot becomes ready, before its animation can finish.
  await page.evaluate((always) => {
    const start = document.startViewTransition.bind(document)
    document.startViewTransition = (callback) => {
      const transition = start(callback)
      const skip = transition.skipTransition.bind(transition)
      transition.skipTransition = () => {
        document.documentElement.dataset.skipped = 'true'
        skip()
      }
      void transition.ready.then(() => (always as HTMLElement).click())
      return transition
    }
  }, always)
  await page.locator('#route').click()
  await expect(page.locator('#route')).toHaveText('Back to shelf')
  await expect(page.locator('html')).toHaveAttribute('data-skipped', 'true')
  await expect(page.locator('#policy')).toHaveText('Second region: always')
})
