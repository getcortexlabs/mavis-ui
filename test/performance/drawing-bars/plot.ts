import { createApp, defineComponent, h, nextTick, shallowRef } from 'vue'
import { chartGeometry, type ChartGeometry } from '@getcortexlabs/mavis-core'
import {
  createMotionSurface,
  type MotionDrawing,
  type MotionDrawingItem,
} from '@getcortexlabs/mavis-core/experimental'
import { createMavis, MBox } from '@getcortexlabs/mavis-web'
import { ChartPlot } from '../../../packages/web/src/components/ChartPlot.js'

const width = 600,
  height = 200
const colors = ['#933d95', '#245d91', '#288969', '#c66240', '#806d39', '#526094']
const frame = () => new Promise<number>((done) => requestAnimationFrame(done))
function drawings(g: ChartGeometry): MotionDrawingItem[] {
  const n = g.series[0]!.points.length
  const group = (width / n) * 0.7,
    bar = group / g.series.length
  const items: MotionDrawingItem[] = g.ticks.map((_, i) => ({
    kind: 'path',
    id: 'grid' + i,
    style: 'grid',
    d: `M0 ${8 + (i * (height - 16)) / 4} L600 ${8 + (i * (height - 16)) / 4}`,
  }))
  for (const [i, series] of g.series.entries())
    for (const pt of series.points)
      if (pt) {
        const y = 8 + pt.y * (height - 16),
          baseline = 8 + g.zero * (height - 16)
        items.push({
          kind: 'rect',
          id: `b${i}-${pt.index}`,
          style: 's' + i,
          x: pt.x * width - group / 2 + i * bar,
          y: Math.min(y, baseline),
          width: bar,
          height: Math.max(1, Math.abs(y - baseline)),
        })
      }
  return items
}
async function run(backend: 'svg' | 'drawing', categories: number, seriesCount: number) {
  const labels = Array.from({ length: categories }, (_, i) => ({ key: i, label: String(i + 1) }))
  function geometry(step: number) {
    return chartGeometry(
      labels,
      Array.from({ length: seriesCount }, (_, i) => ({
        key: i,
        label: 'Series ' + i,
        values: labels.map((_, k) => 10 + ((step * 7 + k * 11 + i * 3) % 90)),
      })),
      [0, 100],
    )
  }
  const data = shallowRef(geometry(0)),
    surface = createMotionSurface()
  let drawing: MotionDrawing | undefined
  const detach = surface.use((motion) => {
    drawing = motion.drawing({
      viewBox: [0, 0, width, height],
      items: drawings(data.value),
      styles: {
        grid: { stroke: '#cccccc', strokeWidth: 1 },
        ...Object.fromEntries(colors.map((color, i) => ['s' + i, { fill: color }])),
      },
    })
    return () => {
      drawing = undefined
    }
  })
  const stage = document.querySelector<HTMLElement>('#plot')!
  const app = createApp(
    defineComponent({
      setup: () => () =>
        backend === 'svg'
          ? h(ChartPlot, { type: 'bar', geometry: data.value, colors, height, animated: false })
          : h(MBox, { motionSurface: surface, width, height, accessibilityHidden: true }),
    }),
  ).use(createMavis())
  app.mount(stage)
  try {
    await nextTick()
    await frame()
    await frame()
    if (backend === 'drawing' && !drawing) throw new Error('Drawing did not attach.')
    const updates: number[] = [],
      intervals: number[] = []
    let last = await frame()
    for (let i = 0; i < 36; i++) {
      const begin = performance.now()
      const next = geometry(i + 1)
      if (backend === 'svg') data.value = next
      else drawing!.update(drawings(next))
      await nextTick()
      const elapsed = performance.now() - begin
      const now = await frame()
      if (i >= 6) {
        updates.push(elapsed)
        intervals.push(now - last)
      }
      last = now
    }
    const median = (values: number[]) =>
      Number([...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!.toFixed(3))
    return {
      backend,
      categories,
      series: seriesCount,
      bars: categories * seriesCount,
      descendants: stage.querySelectorAll('*').length,
      marks: stage.querySelectorAll('rect,path').length,
      medianSubmitMs: median(updates),
      medianFrameIntervalMs: median(intervals),
    }
  } finally {
    app.unmount()
    detach()
    if (stage.childElementCount) throw new Error('Plot leaked DOM after unmount.')
  }
}
Object.assign(window, { runMavisChartComparison: run })
