import { createSSRApp, h } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { describe, expect, it } from 'vitest'
import * as web from '../packages/web/src/index'
import { civilDate } from '../packages/core/src/date'
import { defineTheme, mavis, midnight } from '../packages/core/src/theme/themes'
import { arrivalFrames, ringMotion } from '../packages/core/src/vue/workspace-motion'

const day = civilDate('2026-11-02')
const render = (component: unknown, props: Record<string, unknown>, slots = {}) =>
  renderToString(createSSRApp(() => h(component as never, props, slots)).use(web.createMavis()))

describe('workspace moments', () => {
  it('rings a bell less in a calm theme and always returns to rest', () => {
    const calm = defineTheme({
      ...mavis,
      name: 'calm',
      motion: { ...mavis.motion, releaseBounce: 0 },
    })
    const lively = ringMotion(mavis).keyframes.rotate as number[]
    const quiet = ringMotion(calm).keyframes.rotate as number[]
    expect(Math.max(...quiet.map(Math.abs))).toBeLessThan(Math.max(...lively.map(Math.abs)))
    expect(lively.at(-1)).toBe(0)
    expect(quiet.at(-1)).toBe(0)
  })
  it('arrives from the side it was paged in from and settles at its resting place', () => {
    expect(arrivalFrames(midnight, 'end')).toMatchObject({ opacity: [0, 1], scale: [0.96, 1] })
    expect((arrivalFrames(midnight, 'end').x as number[])[0]).toBeGreaterThan(0)
    expect((arrivalFrames(midnight, 'start').x as number[])[0]).toBeLessThan(0)
    expect((arrivalFrames(midnight, 'above').y as number[])[0]).toBeLessThan(0)
    expect((arrivalFrames(midnight, 'below').y as number[]).at(-1)).toBe(0)
  })
})

describe('workspace components', () => {
  it('marks the current time on its own day only, as decoration', async () => {
    const scheduler = (now: number | null, days: 1 | 7 = 1) =>
      render(web.MScheduler, {
        modelValue: [],
        date: day,
        timeZone: 'UTC',
        label: 'Agenda',
        days,
        startHour: 8,
        endHour: 16,
        now,
      })
    expect(await scheduler(Date.parse('2026-11-02T11:20:00Z'))).toContain('data-scheduler-now')
    expect(await scheduler(null)).not.toContain('data-scheduler-now')
    expect(await scheduler(Date.parse('2026-11-02T19:00:00Z'))).not.toContain('data-scheduler-now')
    expect(await scheduler(Date.parse('2026-11-05T09:00:00Z'))).not.toContain('data-scheduler-now')
    expect(await scheduler(Date.parse('2026-11-05T09:00:00Z'), 7)).toContain('data-scheduler-now')
    await expect(scheduler(Number.NaN)).rejects.toThrow(/finite instant/)
  })
  it('keeps the inbox count readable beside a decorative bell and dots', async () => {
    const html = await render(web.MNotificationCenter, {
      modelValue: [
        { id: 'a', title: 'First', group: 'Today' },
        { id: 'b', title: 'Second', group: 'Today', read: true },
        { id: 'c', title: 'Third', group: 'Earlier' },
      ],
      label: 'Inbox',
      unreadLabel: 'Unread',
    })
    expect(html).toContain('aria-label="Unread: 2"')
    expect(html).toContain('>Today<')
    expect(html).toContain('>Earlier<')
    expect(html.indexOf('First')).toBeLessThan(html.indexOf('Earlier'))
  })
  it('splits a Kanban column title from its count without losing either', async () => {
    const html = await render(web.MKanban, {
      label: 'Board',
      columns: [
        { id: 'a', title: 'Ideas' },
        { id: 'b', title: 'Making', limit: 2 },
      ],
      modelValue: [
        { id: '1', title: 'One', column: 'a' },
        { id: '2', title: 'Two', column: 'b' },
        { id: '3', title: 'Three', column: 'b' },
      ],
    })
    expect(html).toContain('>Ideas<')
    expect(html).toContain('>1<')
    expect(html).toContain('>2 / 2<')
    expect(html).not.toContain('Ideas · ')
  })
  it('renders masonry tiles drawn on the server, without waiting for sight', async () => {
    const html = await render(
      web.MMasonry,
      { items: [{ id: 'a' }, { id: 'b' }], label: 'Collection' },
      { item: ({ item }: { item: { id: string } }) => h(web.MText, { text: `Tile ${item.id}` }) },
    )
    expect(html).toContain('Tile a')
    expect(html).toContain('Tile b')
    expect(html).not.toContain('opacity:0')
  })
})
