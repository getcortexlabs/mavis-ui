import { expect, test, type Page } from '@playwright/test'

test.use({ viewport: { width: 1280, height: 1000 } })

const copies = (page: Page) => page.locator('[data-jolt-layout-exit]')
const order = (page: Page) => page.locator('#removal-order')
const start = 'identity:ideas,editorial:ideas,poster:ideas,web:making,print:done'

async function open(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('/playground/#/checks/removals')
  await expect(order(page)).toHaveText(start)
  await page.evaluate(() => document.fonts.ready)
  await idle(page)
  return errors
}
async function idle(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().length), { timeout: 8000 })
    .toBe(0)
  await expect(copies(page)).toHaveCount(0)
}

/**
 * Clicks a control from inside the page, without moving focus, and follows the frames after it:
 * the furthest each watched element travels, the copies that leave, and whether a copy ever
 * took a hit, focus or an accessibility name.
 */
function follow(page: Page, trigger: string, watch: string[], frames = 24) {
  return page.evaluate(
    async ({ trigger, watch, frames }) => {
      const nodes = watch.map((selector) => document.querySelector(selector))
      const travel = watch.map(() => 0)
      const text: string[] = []
      let most = 0,
        exposed = false
      ;(document.querySelector(trigger) as HTMLElement).click()
      for (let n = 0; n < frames; n++) {
        await new Promise(requestAnimationFrame)
        nodes.forEach((node, index) => {
          if (!node?.isConnected) return
          const m = new DOMMatrixReadOnly(getComputedStyle(node).transform)
          travel[index] = Math.max(travel[index]!, Math.hypot(m.m41, m.m42))
        })
        const live = [...document.querySelectorAll<HTMLElement>('[data-jolt-layout-exit]')]
        most = Math.max(most, live.length)
        for (const copy of live) {
          text.push(copy.querySelector('[data-jolt-shared-copy]')?.shadowRoot?.textContent ?? '')
          const box = copy.getBoundingClientRect()
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
          exposed ||=
            !copy.closest('[inert][aria-hidden="true"]') ||
            getComputedStyle(copy).pointerEvents !== 'none' ||
            copy.contains(document.activeElement) ||
            (!!hit && copy.contains(hit))
        }
      }
      return { travel, copies: most, text: [...new Set(text)].join('|'), exposed }
    },
    { trigger, watch, frames },
  )
}

test('a Kanban card that leaves fades out while the cards below close in', async ({ page }) => {
  const errors = await open(page)
  const result = await follow(page, '#removal-card', ['[data-kanban-card="editorial"]'])
  expect(result.copies).toBe(1)
  expect(result.text).toContain('Identity')
  expect(result.exposed).toBe(false)
  expect(result.travel[0]).toBeGreaterThan(8)
  await expect(order(page)).toHaveText(start.replace('identity:ideas,', ''))
  await idle(page)
  expect(errors).toEqual([])
})

test('a card moved from outside lands without a ghost while both columns glide', async ({
  page,
}) => {
  const errors = await open(page)
  const result = await follow(page, '#removal-move', ['[data-kanban-card="poster"]'])
  expect(result.copies).toBe(0)
  expect(result.travel[0]).toBeGreaterThan(8)
  await expect(order(page)).toHaveText(
    'identity:ideas,poster:ideas,web:making,print:done,editorial:making',
  )
  await idle(page)
  expect(errors).toEqual([])
})

test('a card moved with its menu glides its old neighbours into place', async ({ page }) => {
  const errors = await open(page)
  await page
    .locator('[data-kanban-card="identity"]')
    .getByRole('button', { name: 'Move card', exact: true })
    .click()
  const making = page.getByRole('menuitem', { name: 'Making', exact: true })
  await expect(making).toBeVisible()
  const travelled = await making.evaluate(async (item) => {
    const poster = document.querySelector('[data-kanban-card="poster"]')!
    ;(item as HTMLElement).click()
    let most = 0
    for (let n = 0; n < 30; n++) {
      await new Promise(requestAnimationFrame)
      const m = new DOMMatrixReadOnly(getComputedStyle(poster).transform)
      most = Math.max(most, Math.abs(m.m42))
    }
    return most
  })
  expect(travelled).toBeGreaterThan(8)
  await expect(order(page)).toContainText('identity:making')
  await expect(copies(page)).toHaveCount(0)
  expect(errors).toEqual([])
})

test('recreating the same cards does not move anything', async ({ page }) => {
  const errors = await open(page)
  const result = await follow(page, '#removal-recreate', [
    '[data-kanban-card="identity"]',
    '[data-kanban-card="web"]',
  ])
  expect(result).toMatchObject({ copies: 0, travel: [0, 0] })
  expect(errors).toEqual([])
})

test('a drag picked up while the cards settle commits once, where it was dropped', async ({
  page,
}) => {
  const errors = await open(page)
  const grip = page.locator('[data-kanban-handle="poster"]')
  const target = page.locator('[data-kanban-column="done"]')
  // Poster settles where Editorial's grip is now: wait there and press once it passes under.
  const rest = (await page.locator('[data-kanban-handle="editorial"]').boundingBox())!
  const point = { x: Math.round(rest.x + rest.width / 2), y: Math.round(rest.y + rest.height / 2) }
  await page.mouse.move(point.x, point.y)
  await grip.evaluate(async (grip, point) => {
    const card = grip.closest('[data-kanban-card]')!
    ;(document.querySelector('#removal-card') as HTMLElement).click()
    const deadline = performance.now() + 3000
    while (performance.now() < deadline) {
      await new Promise(requestAnimationFrame)
      const travel = Math.abs(new DOMMatrixReadOnly(getComputedStyle(card).transform).m42)
      if (travel < 10 || !grip.contains(document.elementFromPoint(point.x, point.y))) continue
      window.addEventListener(
        'pointerdown',
        () => {
          const at = new DOMMatrixReadOnly(getComputedStyle(card).transform).m42
          ;(grip as HTMLElement).dataset.pressedTravel = String(Math.abs(at))
        },
        { capture: true, once: true },
      )
      return
    }
    throw new Error('The card did not pass under the pointer while it settled.')
  }, point)
  await page.mouse.down()
  expect(Number(await grip.getAttribute('data-pressed-travel'))).toBeGreaterThan(0.5)
  const to = (await target.boundingBox())!
  await page.mouse.move(to.x + to.width / 2, to.y + to.height - 20, { steps: 12 })
  await page.mouse.up()
  await expect(order(page)).toHaveText('editorial:ideas,web:making,print:done,poster:done')
  await idle(page)
  await expect(order(page)).toHaveText('editorial:ideas,web:making,print:done,poster:done')
  await expect(page.locator('#removal-moves')).toHaveText('1')
  expect(errors).toEqual([])
})

test('with reduced motion a removal leaves at once and nothing travels', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = await open(page)
  const board = await follow(page, '#removal-card', ['[data-kanban-card="editorial"]'])
  expect(board).toMatchObject({ copies: 0, travel: [0] })
  const tiles = await follow(page, '#removal-tile', ['#removal-tile-south'])
  expect(tiles).toMatchObject({ copies: 0 })
  expect(errors).toEqual([])
})

test('table rows, timeline steps, tiles and tracks leave as inert copies', async ({ page }) => {
  const errors = await open(page)
  for (const [trigger, leaving] of [
    ['#removal-row', 'Atlas'],
    ['#removal-step', 'Brief'],
    ['#removal-tile', 'north'],
    ['#removal-track', 'Morning light'],
  ] as const) {
    await page.locator(trigger).scrollIntoViewIfNeeded()
    await idle(page)
    const result = await follow(page, trigger, [])
    expect(result.copies, trigger).toBeGreaterThan(0)
    expect(result.text, trigger).toContain(leaving)
    expect(result.exposed, trigger).toBe(false)
  }
  await idle(page)
  expect(errors).toEqual([])
})

test('the table swaps its empty and loading states with the same exit', async ({ page }) => {
  const errors = await open(page)
  await page.locator('#removal-rows').scrollIntoViewIfNeeded()
  const emptied = await follow(page, '#removal-rows', [])
  expect(emptied.copies).toBeGreaterThan(0)
  await idle(page)
  // The loading state keeps spinning, so only the swap itself is followed.
  const loading = await follow(page, '#removal-loading', [])
  expect(loading.copies).toBe(1)
  expect(loading.exposed).toBe(false)
  expect(errors).toEqual([])
})

test('focus held in a track that leaves moves to the next track first', async ({ page }) => {
  const errors = await open(page)
  const grip = page.locator('#removal-sortable').getByRole('button', { name: /Morning light/ })
  await grip.first().focus()
  await page.evaluate(() => (document.querySelector('#removal-track') as HTMLElement).click())
  await expect(page.locator('#removal-sortable')).not.toContainText('Morning light')
  expect(
    await page.evaluate(() => document.activeElement?.closest('#removal-sortable')?.id ?? 'none'),
  ).toBe('removal-sortable')
  expect(await page.evaluate(() => document.activeElement?.textContent ?? '')).not.toContain(
    'Morning light',
  )
  expect(errors).toEqual([])
})

test('a transferred option travels from one list into the other', async ({ page }) => {
  const errors = await open(page)
  const transfer = page.locator('#removal-transfer')
  await transfer.scrollIntoViewIfNeeded()
  await idle(page)
  const center = (box: { x: number; y: number; width: number; height: number }) => ({
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
  })
  const shelf = center((await transfer.getByRole('checkbox', { name: 'Camera' }).boundingBox())!)
  const sample = await page.evaluate(async () => {
    ;(document.querySelector('#removal-pack') as HTMLElement).click()
    const travel: { x: number; y: number }[] = []
    for (let n = 0; n < 30; n++) {
      await new Promise(requestAnimationFrame)
      const boxes = [...document.querySelectorAll('#removal-transfer input[type="checkbox"]')]
        .filter((box) => box.closest('label')?.textContent?.includes('Camera'))
        .map((box) => box.getBoundingClientRect())
      if (boxes.length !== 1) return { travel, count: boxes.length }
      const box = boxes[0]!
      travel.push({ x: box.x + box.width / 2, y: box.y + box.height / 2 })
    }
    return { travel, count: 1 }
  })
  expect(sample.count).toBe(1)
  const bag = center((await transfer.getByRole('checkbox', { name: 'Camera' }).boundingBox())!)
  const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y)
  // The option starts next to where it left the shelf and runs to its place in the bag.
  expect(distance(bag, shelf)).toBeGreaterThan(40)
  expect(distance(sample.travel[0]!, shelf)).toBeLessThan(distance(bag, shelf) / 2)
  expect(distance(sample.travel.at(-1)!, bag)).toBeLessThan(distance(sample.travel[0]!, bag) / 4)
  expect(errors).toEqual([])
})

test('a member leaves the stack and a guest fades in', async ({ page }) => {
  const errors = await open(page)
  await page.locator('#removal-avatars').scrollIntoViewIfNeeded()
  await idle(page)
  const removed = await follow(page, '#removal-member', [])
  expect(removed.copies).toBe(1)
  expect(removed.exposed).toBe(false)
  await idle(page)
  const added = await follow(page, '#removal-guest', [])
  expect(added.copies).toBe(0)
  expect(errors).toEqual([])
})

test('a removed donut segment closes its arc before it goes', async ({ page }) => {
  const errors = await open(page)
  const donut = page.locator('#removal-donut')
  await donut.scrollIntoViewIfNeeded()
  // The arcs draw in once the chart is first seen.
  await expect
    .poll(() =>
      donut.evaluate(
        (chart) =>
          [...chart.querySelectorAll('svg path')].filter((path) => {
            const [dash = 0, gap = 0] = getComputedStyle(path)
              .strokeDasharray.split(',')
              .map((part) => parseFloat(part))
            return gap > 2 && dash > 1
          }).length,
      ),
    )
    .toBe(3)
  await idle(page)
  // Each drawn arc is one shape, with one painted and one measuring SVG.
  const arcs = () => donut.locator('svg').count()
  const before = await arcs()
  const closing = await page.evaluate(async () => {
    ;(document.querySelector('#removal-segment') as HTMLElement).click()
    const counts: number[] = []
    let most = 0
    for (let n = 0; n < 6; n++) {
      await new Promise(requestAnimationFrame)
      counts.push(document.querySelectorAll('#removal-donut svg').length)
      most = Math.max(most, document.querySelectorAll('[data-jolt-layout-exit]').length)
    }
    return { counts, copies: most }
  })
  // The removed arc keeps drawing while it closes, and its legend entry fades out.
  expect(closing.counts.every((count) => count === before)).toBe(true)
  expect(closing.copies).toBe(1)
  await expect.poll(arcs).toBe(before - 2)
  expect(errors).toEqual([])
})

test('tree rows that collapse fade where they were and no option slides', async ({ page }) => {
  const errors = await open(page)
  const tree = page.locator('#removal-tree')
  await tree.scrollIntoViewIfNeeded()
  await tree.getByRole('button').first().click()
  const archive = page.getByRole('button', { name: 'Archive', exact: true })
  await expect(archive).toBeVisible()
  await idle(page)
  const result = await page.evaluate(async () => {
    const archive = [...document.querySelectorAll('button')].find(
      (button) => button.textContent === 'Archive',
    )!
    const row = archive.closest('.m-box')!
    const top = archive.getBoundingClientRect().y
    const collapse = [...document.querySelectorAll('button')].find((button) =>
      button.getAttribute('aria-label')?.startsWith('Collapse'),
    )!
    collapse.click()
    let travel = 0,
      most = 0,
      moved = false
    for (let n = 0; n < 20; n++) {
      await new Promise(requestAnimationFrame)
      const m = new DOMMatrixReadOnly(getComputedStyle(row).transform)
      travel = Math.max(travel, Math.hypot(m.m41, m.m42))
      most = Math.max(most, document.querySelectorAll('[data-jolt-layout-exit]').length)
      moved ||= archive.getBoundingClientRect().y !== top
    }
    return { travel, copies: most, moved }
  })
  expect(result).toEqual({ travel: 0, copies: 2, moved: true })
  expect(errors).toEqual([])
})

test('the outgoing card preserves displayed form values, inline SVG and generated text', async ({
  page,
}) => {
  await open(page)
  const content = await page.evaluate(async () => {
    const card = document.querySelector<HTMLElement>('[data-kanban-card="identity"]')!
    const field = document.createElement('input')
    field.value = 'In progress'
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    icon.setAttribute('viewBox', '0 0 10 10')
    const path = document.createElementNS(icon.namespaceURI, 'path')
    path.setAttribute('d', 'M1 2L8 9')
    icon.append(path)
    const badge = document.createElement('span')
    badge.className = 'capture-note'
    const sheet = document.createElement('style')
    sheet.textContent = '.capture-note::before { content: "Pending review" }'
    document.head.append(sheet)
    card.append(field, icon, badge)
    document.querySelector<HTMLElement>('#removal-card')!.click()
    await new Promise(requestAnimationFrame)
    const stage = document.querySelector<HTMLElement>('[data-jolt-layout-exit]')
    const copy = stage?.querySelector('[data-jolt-shared-copy]')?.shadowRoot
    return {
      value: copy?.querySelector('input')?.value,
      path: copy?.querySelector('path[d="M1 2L8 9"]')?.getAttribute('d'),
      text: copy?.textContent,
      inert: stage?.inert && stage.getAttribute('aria-hidden') === 'true',
    }
  })
  expect(content.value).toBe('In progress')
  expect(content.path).toBe('M1 2L8 9')
  expect(content.text).toContain('Pending review')
  expect(content.inert).toBe(true)
  await idle(page)
})
