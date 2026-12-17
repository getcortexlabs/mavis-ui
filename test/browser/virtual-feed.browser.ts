import { expect, test, type Locator, type Page } from '@playwright/test'

// Counts what the list's resize observer holds and delivers. Other observers on the page are
// left alone: only the one that observes the list root is reported.
const instrument = () => {
  const Native = window.ResizeObserver
  const observers: { held: Set<Element>; calls: number }[] = []
  ;(window as unknown as { __observers: typeof observers }).__observers = observers
  window.ResizeObserver = class extends Native {
    record = { held: new Set<Element>(), calls: 0 }
    constructor(callback: ResizeObserverCallback) {
      super((entries, observer) => {
        this.record.calls++
        callback(entries, observer)
      })
      observers.push(this.record)
    }
    observe(target: Element, options?: ResizeObserverOptions) {
      this.record.held.add(target)
      super.observe(target, options)
    }
    unobserve(target: Element) {
      this.record.held.delete(target)
      super.unobserve(target)
    }
    disconnect() {
      this.record.held.clear()
      super.disconnect()
    }
  }
}

async function open(page: Page) {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.addInitScript(instrument)
  await page.goto('/playground/#/checks/virtual-feed')
  const list = page.locator('#virtual-feed')
  await expect(list).toBeVisible()
  return { list, errors }
}

/** The rows on screen, top to bottom, with their offset from the top of the viewport. */
const visible = (list: Locator) =>
  list.evaluate((node) => {
    const top = node.getBoundingClientRect().top
    const rows = Array.from(node.querySelectorAll<HTMLElement>('[data-m-list-key]'))
    return {
      realized: rows.length,
      heights: new Set(rows.map((row) => Math.round(row.getBoundingClientRect().height))).size,
      scrollTop: node.scrollTop,
      rows: rows
        .map((row) => ({
          key: row.dataset.mListKey!,
          at: row.getBoundingClientRect().top - top,
          height: row.getBoundingClientRect().height,
          position: Number(row.getAttribute('aria-posinset')),
          size: Number(row.getAttribute('aria-setsize')),
        }))
        .filter((row) => row.at + row.height > 0.5 && row.at < node.clientHeight)
        .sort((a, b) => a.at - b.at),
    }
  })
const reading = async (list: Locator) => {
  const { rows } = await visible(list)
  return { key: rows[0]!.key, at: Math.round(rows[0]!.at) }
}
/** The reading position, or `expected` when it is within a pixel of it. */
const near = async (list: Locator, expected: { key: string; at: number }) => {
  const now = await reading(list)
  return now.key === expected.key && Math.abs(now.at - expected.at) <= 1 ? expected : now
}
const observer = (page: Page) =>
  page.evaluate(() => {
    const list = document.querySelector('#virtual-feed')!
    const record = (
      window as unknown as { __observers: { held: Set<Element>; calls: number }[] }
    ).__observers.find((entry) => entry.held.has(list))
    return record ? { held: record.held.size, calls: record.calls } : undefined
  })

test('realizes only the viewport of ten thousand rows whose heights differ', async ({ page }) => {
  const { list, errors } = await open(page)
  // Rows stack one after the other with no gap or overlap, once pictures have taken their ratio.
  const stacked = async () => {
    const { rows } = await visible(list)
    return rows.slice(1).every((row, index) => {
      const previous = rows[index]!
      return (
        Math.abs(row.at - previous.at - previous.height) < 1 &&
        row.position === previous.position + 1
      )
    })
  }
  for (const step of [0, 1, 2]) {
    if (step) await page.locator(step === 1 ? '#feed-jump-center' : '#feed-reset').click()
    await expect.poll(stacked).toBe(true)
    const { realized, rows, heights } = await visible(list)
    // The rows on screen plus the three overscan rows on each side.
    expect(realized).toBeLessThanOrEqual(rows.length + 6)
    expect(rows[0]!.size).toBe(10_000)
    expect(heights).toBeGreaterThan(1)
  }
  const { realized } = await visible(list)
  await expect
    .poll(() => observer(page).then((value) => value?.held))
    .toBeLessThanOrEqual(realized + 1)
  expect(errors).toEqual([])
})

test('keeps the row being read through changes above it and through new heights', async ({
  page,
}) => {
  const { list, errors } = await open(page)
  await page.locator('#feed-jump-start').click()
  // Pictures above it load and take their real ratio: the row stays at the top.
  await expect.poll(() => near(list, { key: 'n:7777', at: 0 })).toEqual({ key: 'n:7777', at: 0 })
  await list.evaluate((node) => {
    node.scrollTop += 37
  })
  await expect
    .poll(() => near(list, { key: 'n:7777', at: -37 }))
    .toEqual({ key: 'n:7777', at: -37 })
  for (const action of ['prepend', 'remove-top', 'reorder-top', 'rapid', 'filter']) {
    await page.locator(`#feed-${action}`).click()
    if (action === 'rapid')
      await expect(page.locator('#virtual-feed-state')).toContainText(/^10003\|/)
    await expect
      .poll(() => near(list, { key: 'n:7777', at: -37 }), action)
      .toEqual({ key: 'n:7777', at: -37 })
  }
  // The anchor goes: the row below it, which survives, stays where it was on screen.
  const { rows } = await visible(list)
  const next = rows[1]!
  await page.locator('#feed-remove-anchor').click()
  await expect.poll(() => reading(list)).not.toEqual({ key: 'n:7777', at: -37 })
  await expect
    .poll(async () => (await visible(list)).rows.find((row) => row.key === next.key)?.at)
    .toBeCloseTo(next.at, 0)
  // A new width and larger text change every height; the first row and its offset stay.
  const before = await reading(list)
  for (const toggle of ['#feed-narrow', '#feed-large', '#feed-narrow', '#feed-large']) {
    await page.locator(toggle).click()
    await expect.poll(() => near(list, before), toggle).toEqual(before)
  }
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '24px'
  })
  await expect.poll(() => near(list, before)).toEqual(before)
  expect(errors).toEqual([])
})

test('does not write the scroll position while the user scrolls through new heights', async ({
  page,
}) => {
  const { list } = await open(page)
  await page.locator('#feed-jump-start').click()
  await expect.poll(() => near(list, { key: 'n:7777', at: 0 })).toEqual({ key: 'n:7777', at: 0 })
  // A finger on the list: scrolling up realizes rows measured for the first time above it.
  // Desktop Firefox lacks the TouchEvent constructor. The hold listener only reads the event type.
  const touch = async (type: 'touchstart' | 'touchend') =>
    list.evaluate((node, type) => {
      const EventType = window.TouchEvent ?? Event
      node.dispatchEvent(new EventType(type, { bubbles: true }))
    }, type)
  await touch('touchstart')
  const missed = await list.evaluate(async (node) => {
    const misses: number[] = []
    for (let step = 0; step < 15; step++) {
      const target = node.scrollTop - 150
      node.scrollTop = target
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      if (Math.abs(node.scrollTop - target) > 1) misses.push(node.scrollTop - target)
    }
    return misses
  })
  expect(missed).toEqual([])
  const held = await reading(list)
  const before = (await visible(list)).scrollTop
  await page.waitForTimeout(300)
  expect(await near(list, held)).toEqual(held)
  // Once it lets go, the drawing offset folds into the scroll position without moving a row.
  await touch('touchend')
  await expect.poll(async () => (await visible(list)).scrollTop).not.toBe(before)
  expect(await near(list, held)).toEqual(held)
})

test('scrolls to a far key at the start, centre or end, and refuses a missing key', async ({
  page,
}) => {
  const { list } = await open(page)
  const bounds = async (key: string) => {
    const { rows } = await visible(list)
    const row = rows.find((entry) => entry.key === key)
    return row && { top: row.at, bottom: row.at + row.height }
  }
  // Scroll positions land on device pixels: within a pixel of the requested edge.
  const within = (value: number | undefined, expected: number) =>
    value !== undefined && Math.abs(value - expected) <= 1
  await page.locator('#feed-jump-end').click()
  await expect.poll(async () => within((await bounds('n:7777'))?.bottom, 400)).toBe(true)
  await page.locator('#feed-jump-center').click()
  await expect
    .poll(async () => {
      const row = await bounds('n:7777')
      return within(row && (row.top + row.bottom) / 2, 200)
    })
    .toBe(true)
  await page.locator('#feed-jump-start').click()
  await expect.poll(async () => within((await bounds('n:7777'))?.top, 0)).toBe(true)
  const before = (await visible(list)).scrollTop
  await page.locator('#feed-jump-missing').click()
  await expect(page.locator('#virtual-feed-state')).toContainText('-99999:start:false')
  expect((await visible(list)).scrollTop).toBe(before)
})

test('keeps a focused row and the reply drafted in it, and moves through rows with Tab', async ({
  page,
  browserName,
}) => {
  const { list, errors } = await open(page)
  await page.locator('#feed-jump-start').click()
  await expect.poll(() => near(list, { key: 'n:7777', at: 0 })).toEqual({ key: 'n:7777', at: 0 })
  await page.locator('#feed-expand-7778').click()
  const reply = page.getByRole('textbox', { name: 'Reply to 7778', exact: true })
  await reply.fill('kept by key')
  await expect(page.locator('#virtual-feed-state')).toContainText('|kept by key')
  // The focused row stays while the list scrolls far away: one row beyond the window.
  await list.evaluate((node) => {
    node.scrollTop = 0
  })
  await expect.poll(async () => (await visible(list)).rows[0]?.key).toBe('n:0')
  await expect(reply).toBeFocused()
  const { realized, rows } = await visible(list)
  expect(realized).toBeLessThanOrEqual(rows.length + 6 + 1)
  // Once the focus leaves, the row goes; its draft and open replies belong to the page.
  await page.locator('#feed-reset').focus()
  await expect(list.locator('[data-m-list-key="n:7778"]')).toHaveCount(0)
  await page.locator('#feed-jump-start').click()
  await expect(reply).toHaveValue('kept by key')
  // Tab walks forward through the rows in reading order.
  await page.locator('#feed-expand-7779').focus()
  await page.keyboard.press(
    browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab',
  )
  await expect(page.locator(':focus')).toHaveAttribute('id', 'feed-expand-7780')
  expect(
    await page.evaluate(() =>
      document.activeElement?.closest('[data-m-list-key]')?.getAttribute('aria-posinset'),
    ),
  ).toBe('7781')
  expect(errors).toEqual([])
})

test('rests with no work and releases its observer when the list goes away', async ({ page }) => {
  const { list } = await open(page)
  await page.locator('#feed-jump-center').click()
  await page.waitForTimeout(600)
  const settled = (await observer(page))!
  const mutations = await list.evaluate(
    (node) =>
      new Promise<number>((resolve) => {
        let count = 0
        const watcher = new MutationObserver((records) => (count += records.length))
        watcher.observe(node, { subtree: true, childList: true, attributes: true })
        setTimeout(() => {
          watcher.disconnect()
          resolve(count)
        }, 1000)
      }),
  )
  expect(mutations).toBe(0)
  const rested = (await observer(page))!
  expect(rested.calls).toBe(settled.calls)
  expect(rested.held).toBeLessThanOrEqual((await visible(list)).realized + 1)
  await page.locator('#feed-hide').click()
  await expect(list).toHaveCount(0)
  await expect.poll(() => observer(page)).toBeUndefined()
  await page.locator('#feed-hide').click()
  await expect(list).toBeVisible()
  await expect.poll(async () => (await visible(list)).rows[0]?.key).toBe('n:0')
})

test('reports mount, scroll and update costs for ten thousand measured rows', async ({
  page,
  browserName,
}, info) => {
  await page.addInitScript(instrument)
  await page.goto('/playground/#/checks/virtual-changes')
  await expect(page.locator('#virtual-changes-list')).toBeVisible()
  const mount = await page.evaluate(async () => {
    const started = performance.now()
    location.hash = '#/checks/virtual-feed'
    while (!document.querySelector('#virtual-feed [data-m-list-key]'))
      await new Promise(requestAnimationFrame)
    return performance.now() - started
  })
  const list = page.locator('#virtual-feed')
  const scroll = await list.evaluate(async (node) => {
    const costs: number[] = []
    for (let step = 0; step < 60; step++) {
      const started = performance.now()
      node.scrollTop += 240
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      costs.push(performance.now() - started)
    }
    costs.sort((a, b) => a - b)
    // Two frames per step: the scroll event's render, then the frame that paints it.
    return { medianTwoFrames: costs[30]!, worstTwoFrames: costs.at(-1)! }
  })
  const update = await page.evaluate(async () => {
    const started = performance.now()
    ;(document.querySelector('#feed-prepend') as HTMLElement).click()
    await new Promise(requestAnimationFrame)
    return performance.now() - started
  })
  const result = { browser: browserName, mount, scroll, update, observed: await observer(page) }
  await info.attach('virtual-feed-costs.json', { body: JSON.stringify(result, null, 2) })
  console.log(`virtual feed costs ${JSON.stringify(result)}`)
  expect((await visible(list)).realized).toBeLessThanOrEqual(16)
})

test('fixed rows reach the last key without retaining the whole list', async ({ page }) => {
  await page.goto('/playground/#/checks/steps')
  const list = page.locator('#steps-list')
  for (const count of [1000, 10000, 100000]) {
    await page.locator('#size-' + count).click()
    await expect(list.locator('[aria-setsize]').first()).toHaveAttribute(
      'aria-setsize',
      String(count),
    )
    await page.locator('#steps-end').click()
    await expect(list.locator('#level-' + (count - 1))).toBeInViewport()
    expect(await list.locator('[data-m-list-key]').count()).toBeLessThanOrEqual(16)
  }
})
