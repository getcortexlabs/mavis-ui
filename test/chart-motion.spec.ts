import { describe, expect, it } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { renderer, node } from './renderer.js'
import {
  chartEmphasis,
  chartGeometry,
  donutGeometry,
  donutHitTest,
  donutPull,
  donutSweep,
  entranceShare,
  gaugeEscalates,
  gaugeZone,
  heatmapWave,
  mixEmphasis,
  validateGaugeZones,
} from '../packages/core/src/index.js'
import { mavis } from '../packages/core/src/theme/themes.js'
import { useChartEntrance } from '../packages/core/src/vue/chart-motion.js'
import { MDonutChart, MGauge, MSparkline, createMavis } from '../packages/web/src/index.js'

describe('chart entrance helpers', () => {
  it('staggers one progress across marks and always finishes together', () => {
    expect(entranceShare(0, 0)).toBe(0)
    expect(entranceShare(0.3, 0)).toBeGreaterThan(entranceShare(0.3, 1))
    expect(entranceShare(0.3, 1)).toBe(0)
    expect(entranceShare(1, 1)).toBe(1)
    expect(entranceShare(Number.NaN, 0.5)).toBe(0)
  })
  it('emphasizes one mark, quiets other series and mixes back to rest', () => {
    const geometry = chartGeometry(
      [
        { key: 'a', label: 'A' },
        { key: 'b', label: 'B' },
      ],
      [
        { key: 1, label: 'One', values: [1, 2] },
        { key: 2, label: 'Two', values: [3, null] },
      ],
    )
    const rest = chartEmphasis(geometry, null)
    const focused = chartEmphasis(geometry, { category: 1, series: 0 })
    expect(rest.series).toEqual([1, 1])
    expect(focused.series).toEqual([1, 0])
    expect(focused.lift).toEqual([1, 0])
    expect(focused.marks).toEqual([
      [0, 1],
      [0, 0],
    ])
    expect(mixEmphasis(rest, focused, 0.5).series).toEqual([1, 0.5])
    expect(mixEmphasis(undefined, focused, 0)).toBe(focused)
  })
  it('finds donut slices clockwise from twelve o’clock and pulls them outward', () => {
    const { segments } = donutGeometry([
      { id: 'a', label: 'A', value: 25 },
      { id: 'b', label: 'B', value: 75 },
    ])
    expect(donutHitTest(segments, 0.9, 0.5, 12)).toBe('b')
    expect(donutHitTest(segments, 0.62, 0.12, 12)).toBe('a')
    expect(donutHitTest(segments, 0.5, 0.5, 12)).toBeNull()
    expect(donutPull(segments[0]!, 10)).toEqual({ x: 7.07, y: -7.07 })
  })
  it('sweeps the ring continuously: each arc starts when the previous one ends', () => {
    const { segments } = donutGeometry([
      { id: 'a', label: 'A', value: 1 },
      { id: 'b', label: 'B', value: 0 },
      { id: 'c', label: 'C', value: 3 },
    ])
    const first = donutSweep(segments[0]!, segments, mavis),
      last = donutSweep(segments[2]!, segments, mavis)
    expect(first.delay).toBe(0)
    expect(first.ease).toBe('easeIn')
    expect(last.ease).toBe('easeOut')
    expect(last.delay).toBe(first.delay + first.duration)
  })
  it('validates gauge zones and only escalates into warning or danger', () => {
    const zones = validateGaugeZones(
      [
        { from: 50, tone: 'success' },
        { from: 80, tone: 'warning', label: 'High' },
      ],
      0,
      100,
    )
    expect(gaugeZone(40, 0, 100, zones)).toBeNull()
    expect(gaugeZone(85, 0, 100, zones)).toMatchObject({ tone: 'warning', start: 0.8, end: 1 })
    expect(() =>
      validateGaugeZones(
        [
          { from: 80, tone: 'warning' },
          { from: 60, tone: 'danger' },
        ],
        0,
        100,
      ),
    ).toThrow(RangeError)
    expect(() => validateGaugeZones([{ from: 120, tone: 'danger' }], 0, 100)).toThrow(RangeError)
    expect(() => validateGaugeZones([{ from: 10, tone: 'success', label: ' ' }], 0, 100)).toThrow(
      TypeError,
    )
    expect(gaugeEscalates('warning', 'success')).toBe(true)
    expect(gaugeEscalates('danger', undefined)).toBe(true)
    expect(gaugeEscalates('warning', 'danger')).toBe(false)
    expect(gaugeEscalates('success', undefined)).toBe(false)
  })
  it('lights the heatmap week by week, bounded in time', () => {
    expect(heatmapWave(0, 0, 53, mavis)).toBe(0)
    expect(heatmapWave(52, 0, 53, mavis)).toBeGreaterThan(heatmapWave(26, 0, 53, mavis))
    expect(heatmapWave(52, 6, 53, mavis)).toBeLessThan(1000)
  })
})

function entranceProbe(animated = () => true) {
  let state!: ReturnType<typeof useChartEntrance>
  const Probe = defineComponent({
    setup() {
      state = useChartEntrance(animated)
      return () => h('probe')
    },
  })
  renderer.createApp(Probe).mount(node('root'))
  return state
}

describe('chart entrance', () => {
  it('starts undrawn on the client, plays once in view and never replays', async () => {
    const entrance = entranceProbe()
    expect(entrance.revealed.value).toBe(false)
    entrance.sight({ visible: false, reduced: false })
    expect(entrance.revealed.value).toBe(false)
    entrance.sight({ visible: true, reduced: false })
    await nextTick()
    expect(entrance.revealed.value).toBe(true)
    expect(entrance.play).toBe(true)
    entrance.sight({ visible: false, reduced: false })
    expect(entrance.revealed.value).toBe(true)
  })
  it('settles without playing under reduced motion or when motion is off', () => {
    const reduced = entranceProbe()
    reduced.sight({ visible: true, reduced: true })
    expect(reduced.revealed.value).toBe(true)
    expect(reduced.play).toBe(false)
    const still = entranceProbe(() => false)
    expect(still.revealed.value).toBe(true)
  })
})

async function render(component: object, props: Record<string, unknown>) {
  const app = createSSRApp({ render: () => h(component as never, props) })
  app.use(createMavis())
  return renderToString(app)
}
describe('server markup stays complete', () => {
  it('draws every arc, the pose of a chosen slice and the zone in the meter text', async () => {
    const donut = await render(MDonutChart, {
      label: 'Hours',
      modelValue: 'a',
      segments: [
        { id: 'a', label: 'Design', value: 75 },
        { id: 'b', label: 'Research', value: 25 },
      ],
    })
    expect(donut).toContain('opacity:0.35')
    expect(donut).toContain('translate(')
    expect(donut).toContain('aria-pressed="true"')
    const gauge = await render(MGauge, {
      label: 'Load',
      value: 90,
      suffix: '%',
      zones: [{ from: 80, tone: 'danger', label: 'Overloaded' }],
    })
    expect(gauge).toContain('aria-valuetext="90% · Overloaded"')
    expect(gauge).toMatch(/stroke-dasharray="0 0\.8 0\.(2|19+\d*) 1"/)
    const sparkline = await render(MSparkline, {
      label: 'Trend',
      points: [
        { id: 'a', label: 'A', value: 1 },
        { id: 'b', label: 'B', value: 3 },
      ],
    })
    expect(sparkline).not.toContain('data-sparkline-marker')
  })
})
