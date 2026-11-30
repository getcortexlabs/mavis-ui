import { createApp, defineComponent, h, nextTick, shallowRef } from 'vue'
import { chartSeries, drawings, colors, width, height } from './geometry.js'
import { createMotionSurface, type MotionDrawing } from '@getcortexlabs/mavis-core/experimental'
import { createMavis, MBox } from '@getcortexlabs/mavis-web'
import { ChartPlot } from '../../../packages/web/src/components/ChartPlot.js'

const frame = () => new Promise<number>((done) => requestAnimationFrame(done))
async function run(backend: 'svg' | 'drawing', categories: number, seriesCount: number) {
  const geometry = chartSeries(categories, seriesCount)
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
