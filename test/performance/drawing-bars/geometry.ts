import { chartGeometry, type ChartGeometry } from '@getcortexlabs/mavis-core'
import type { MotionDrawingItem } from '@getcortexlabs/mavis-core/experimental'
export const width = 600,
  height = 200
export const colors = ['#933d95', '#245d91', '#288969', '#c66240', '#806d39', '#526094']
export function drawings(g: ChartGeometry): MotionDrawingItem[] {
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
export function chartSeries(categories: number, seriesCount: number) {
  const labels = Array.from({ length: categories }, (_, i) => ({ key: i, label: String(i + 1) }))
  return function geometry(step: number) {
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
}
