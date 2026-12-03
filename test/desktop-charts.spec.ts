import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import {
  MChart,
  MDonutChart,
  MGauge,
  MHeatmap,
  MScreen,
  MSparkline,
  mavis,
  type ChoiceValue,
  type CivilDate,
  type NativeNode,
} from '../packages/desktop/src/index'
import { ringArc } from '../packages/desktop/src/components/chart-drawing'
import { harness } from './desktop-harness'

const categories = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
]
const series = [
  { key: 'runs', label: 'Runs', values: [2, null, 6] },
  { key: 'walks', label: 'Walks', values: [1, 3, 2] },
]
const key = (node: NativeNode, name: string) =>
  node.props.onKey({ key: name, shift: false, mod: false, alt: false })
const shapes = (node: NativeNode): NativeNode[] =>
  node.kind === 'shape' ? [node] : node.children.flatMap(shapes)

describe('desktop charts', () => {
  it('draws a line chart from the shared geometry and reads its points by keyboard', async () => {
    const view = harness()
    const selection = ref<unknown>(null)
    const hidden = ref<ChoiceValue[]>([])
    await view.mount(() =>
      h(MChart, {
        id: 'chart',
        label: 'Activity',
        categories,
        series,
        hiddenSeries: hidden.value,
        modelValue: selection.value as never,
        animated: false,
        'onUpdate:modelValue': (value: unknown) => (selection.value = value),
        'onUpdate:hiddenSeries': (value: ChoiceValue[]) => (hidden.value = value),
      }),
    )
    await view.settle()
    const plot = view.find('chart-plot')
    expect(plot.kind).toBe('press')
    // A gap in the first series breaks its line into two lone points.
    const runs = view.find('chart-series-0').props.path as string
    expect(runs.match(/M/g)).toHaveLength(2)
    expect(runs).not.toContain('L')
    expect((view.find('chart-series-1').props.path as string).match(/L/g)).toHaveLength(2)
    expect(view.find('chart-series-1').props.stroke).toBe(mavis.colors.accent)

    expect(key(plot, 'ArrowRight')).toBe(true)
    expect(view.log.announcements.at(-1)).toBe('Monday · Runs: 2')
    key(plot, 'ArrowRight')
    key(plot, 'ArrowDown')
    expect(view.log.announcements.at(-1)).toBe('Tuesday · Walks: 3')
    key(plot, 'ArrowLeft')
    key(plot, 'ArrowUp')
    expect(view.log.announcements.at(-1)).toBe('Monday · Runs: 2')
    await view.settle()
    const tooltip = view.find('chart-tooltip')
    expect(tooltip.parent).toBe(view.host.overlay)
    expect(view.texts()).toContain('Walks: 1')
    // Each category is a hover area as tall as the plot; the tooltip sits above it.
    expect(view.find('chart-column-1').frame!.height).toBe(plot.frame!.height)
    expect(view.host.frameInWindow(tooltip).y).toBeLessThan(view.host.frameInWindow(plot).y)
    plot.props.onPress()
    await view.settle()
    expect(selection.value).toEqual({ category: 'mon', series: 'runs' })

    view.find('chart-column-1').props.onHover(true)
    await view.settle()
    expect(view.texts()).toContain('Tuesday · Runs: No value')
    expect(view.texts()).toContain('Runs: No value')
    view.find('chart-column-1').props.onHover(false)
    await view.settle()
    expect(view.host.find('chart-tooltip')).toBeUndefined()

    view
      .all()
      .find((node) => node.props.label === 'Walks')!
      .props.onPress()
    await view.settle()
    expect(hidden.value).toEqual(['walks'])
    expect(view.host.find('chart-series-1')).toBeUndefined()
  })

  it('closes a removed arc and immediately releases it when reduced motion is requested', async () => {
    const view = harness()
    const segments = ref([
      { id: 'a', label: 'First', value: 1 },
      { id: 'b', label: 'Second', value: 2 },
    ])
    await view.mount(() =>
      h(MDonutChart, { id: 'live', label: 'Shares', segments: segments.value }),
    )
    segments.value = segments.value.slice(1)
    await view.settle()
    const leaving = view.find('live-closing-a')
    expect(leaving.props.accessibilityHidden).toBe(true)
    expect(leaving.props.onPress).toBeUndefined()
    const start = leaving.props.path
    await new Promise((resolve) => setTimeout(resolve, 40))
    await view.settle()
    expect(leaving.props.path).not.toBe(start)
    view.host.setReducedMotion(true)
    await view.settle()
    expect(view.host.find('live-closing-a')).toBeUndefined()
  })

  it('pulls the chosen segment out of the donut and selects from its legend', async () => {
    const view = harness()
    const chosen = ref<string | null>(null)
    await view.mount(() =>
      h(MDonutChart, {
        id: 'donut',
        label: 'Budget',
        size: 200,
        animated: false,
        segments: [
          { id: 'rent', label: 'Rent', value: 3 },
          { id: 'food', label: 'Food', value: 1 },
          { id: 'none', label: 'Savings', value: 0 },
        ],
        modelValue: chosen.value,
        'onUpdate:modelValue': (value: string | null) => (chosen.value = value),
      }),
    )
    const rent = view.find('donut-segment-rent')
    expect(rent.props.strokeWidth).toBe(24)
    expect(view.host.find('donut-segment-none')).toBeUndefined()
    expect(view.texts()).toContain('4')
    view.find('donut-legend-rent').props.onPress()
    await view.settle()
    expect(chosen.value).toBe('rent')
    expect(rent.props.strokeWidth).toBe(28)
    expect(rent.props.offsetX).toBeGreaterThan(0)
    expect(view.find('donut-segment-food').props.opacity).toBe(0.35)
    expect(view.texts()).toEqual(expect.arrayContaining(['3', 'Rent', 'Rent · 3 · 75%']))
  })

  it('draws a sparkline across the width it is given and marks the latest value', async () => {
    const view = harness({ width: 400, height: 300 })
    await view.mount(() =>
      h(MSparkline, {
        id: 'spark',
        label: 'Visits',
        height: 40,
        points: [
          { id: 'a', label: 'May', value: 1 },
          { id: 'b', label: 'June', value: 4 },
        ],
      }),
    )
    await view.settle()
    const plot = view.find('spark-plot')
    expect(plot.frame!.width).toBe(400)
    const line = shapes(plot)[0]!.props.path as string
    expect(line).toMatch(/^M8 /)
    const marker = view.find('spark-marker')
    expect(marker.frame!.x + 6).toBeCloseTo(0.98 * 400, 0)
    expect(view.texts()).toContain('Visits: 4 (May: 1, June: 4)')
    // The drawing fades in once.
    expect(view.log.animations.filter((entry) => entry.node === plot)).toEqual([
      { node: plot, property: 'opacity', to: 0 },
      { node: plot, property: 'opacity', to: 1 },
    ])
  })

  it('moves through the days of a heatmap and selects one', async () => {
    const view = harness()
    const chosen = ref<CivilDate | null>(null)
    await view.mount(() =>
      h(MHeatmap, {
        id: 'heat',
        label: 'Practice',
        start: '2026-03-02',
        end: '2026-03-15',
        animated: false,
        values: [
          { date: '2026-03-02', value: 4 },
          { date: '2026-03-03', value: 1 },
          { date: '2026-03-04', value: 2, disabled: true },
        ],
        modelValue: chosen.value,
        'onUpdate:modelValue': (value: CivilDate) => (chosen.value = value),
      }),
    )
    const grid = view.find('heat-grid')
    expect(view.find('heat-2026-03-02').props.backgroundColor).toBe(mavis.colors.primary)
    expect(view.find('heat-2026-03-05').props.borderWidth).toBe(1)
    key(grid, 'ArrowDown')
    expect(view.log.announcements.at(-1)).toBe('2026-03-02: 4')
    key(grid, 'ArrowDown')
    expect(view.log.announcements.at(-1)).toBe('2026-03-03: 1')
    // A day that cannot be chosen is skipped over by the keys.
    key(grid, 'ArrowDown')
    expect(view.log.announcements.at(-1)).toBe('2026-03-03: 1')
    key(grid, 'ArrowRight')
    expect(view.log.announcements.at(-1)).toBe('2026-03-10: No data')
    grid.props.onPress()
    await view.settle()
    expect(chosen.value).toBe('2026-03-10')
    expect(view.find('heat-2026-03-10').props.borderWidth).toBe(2)
  })

  it('drops the keyboard cursor and its tooltip when the focus leaves a chart or heatmap', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, () => [
        h(MChart, { id: 'chart', label: 'Activity', categories, series, animated: false }),
        h(MHeatmap, {
          id: 'heat',
          label: 'Practice',
          start: '2026-03-02',
          end: '2026-03-15',
          animated: false,
          values: [{ date: '2026-03-02', value: 4 }],
        }),
      ]),
    )
    const plot = view.find('chart-plot')
    const grid = view.find('heat-grid')
    key(plot, 'ArrowRight')
    key(grid, 'ArrowDown')
    await view.settle()
    expect(view.host.find('chart-tooltip')).toBeDefined()
    expect(view.host.find('heat-tooltip')).toBeDefined()
    plot.props.onBlur()
    grid.props.onBlur()
    await view.settle()
    expect(view.host.find('chart-tooltip')).toBeUndefined()
    expect(view.host.find('heat-tooltip')).toBeUndefined()
    expect(grid.props.label).toBe('Practice')
  })

  it('fills a gauge to its value in the colour of its zone', async () => {
    const view = harness({ width: 800, height: 600 }, 'windows')
    // Under reduced motion the dial is shown at once, with no entrance.
    view.host.setReducedMotion(true)
    const value = ref(30)
    await view.mount(() =>
      h(MGauge, {
        id: 'gauge',
        label: 'Load',
        value: value.value,
        semi: true,
        size: 200,
        suffix: '%',
        zones: [
          { from: 0, tone: 'success' },
          { from: 70, tone: 'danger', label: 'High' },
        ],
      }),
    )
    const reading = view.find('gauge-reading')
    expect(view.find('gauge-dial').frame).toMatchObject({ width: 200, height: 116 })
    expect(reading.props.path).toBe(ringArc(0, 0.3, true))
    expect(reading.props.stroke).toBe(mavis.colors.success)
    expect(reading.props.strokeWidth).toBe(14)
    expect(view.log.animations.filter((entry) => entry.node === view.find('gauge-dial'))).toEqual(
      [],
    )
    value.value = 90
    await view.settle()
    expect(reading.props.stroke).toBe(mavis.colors.danger)
    expect(view.all().some((node) => node.props.label === 'Load: 90% · High')).toBe(true)
    await expect(
      harness().mount(() => h(MGauge, { label: 'Bad', value: 1, size: 40 })),
    ).rejects.toThrow('Gauge size must be at least 80')
  })

  it('draws arcs clockwise from twelve and a semicircle over the top', () => {
    expect(ringArc(0, 0.25)).toBe('M 50 10 A 40 40 0 0 1 90 50')
    expect(ringArc(0, 0.75)).toContain('A 40 40 0 1 1 10 50')
    expect(ringArc(0, 1, true)).toBe('M 10 50 A 40 40 0 0 1 90 50')
    expect(ringArc(0.5, 0.5)).toBe('')
  })

  it('still refuses an attribute outside the contract', async () => {
    const view = harness()
    const Root = defineComponent(() => () => h(MGauge, { label: 'Load', value: 3, style: 'x' }))
    await expect(view.mount(Root)).rejects.toThrow('MGauge does not take style on desktop.')
  })
})
