import { useMotionContext } from '../motion-context.js'
import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  onActivated,
  onDeactivated,
  watch,
  ref,
} from 'vue'
import { chartPlotProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import {
  chartEmphasis,
  chartEntranceMotion,
  chartHitTest,
  chartInk,
  emphasisMotion,
  entranceShare,
  interpolateChart,
  mixEmphasis,
  componentMotion,
  type ChartEmphasis,
  type ChartGeometry,
  type ChartPoint,
} from '@getcortexlabs/mavis-core'
import { motionValue } from '@rafaelaugusto/jolt/web/values'

type Lease = ReturnType<ReturnType<typeof useMotionContext>['acquire']>
type Value = ReturnType<typeof motionValue>

/** SVG is presentation only; the shared selects and data list own assistive interaction. */
export const ChartPlot = defineComponent({
  name: 'MChartPlot',
  props: chartPlotProps,
  emits: {
    select: (_category: number, _series: number) => true,
    preview: (_hit: { category: number; series: number } | null) => true,
  },
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const plot = ref<SVGSVGElement>()
    const measuredWidth = ref(600)
    const context = useMotionContext()
    let lease: Lease | undefined
    let progress: Value | undefined, reveal: Value | undefined, focus: Value | undefined
    const offs: (() => void)[] = []
    let generation = 0
    let presentation: ChartGeometry | undefined
    let startGeometry: ChartGeometry | undefined
    let destination = props.geometry
    let emphasisFrom: ChartEmphasis | undefined
    let emphasisTo = chartEmphasis(props.geometry, props.selected)
    let shown = props.revealed ? 1 : 0
    let mixed = 1
    const marks = new Map<string, SVGElement>()
    const remember = (key: string) => (element: unknown) => {
      if (element) marks.set(key, element as SVGElement)
      else marks.delete(key)
    }
    const animated = () => props.animated && !!lease && !lease.runtime.reducedMotion()
    function paint(geometry: ChartGeometry) {
      presentation = geometry
      const width = measuredWidth.value,
        height = props.height
      const x = (point: ChartPoint) => point.x * width
      const y = (point: ChartPoint) => 8 + point.y * (height - 16)
      const zero = 8 + geometry.zero * (height - 16)
      const count = geometry.series[0]?.points.length ?? 0
      const group = (width / Math.max(1, count)) * 0.7
      const bar = group / Math.max(1, geometry.series.length)
      const emphasis = mixEmphasis(emphasisFrom, emphasisTo, mixed)
      const placed = geometry.series.flatMap((series) => series.points.filter(Boolean))
      const first = Math.min(...placed.map((point) => point!.x)),
        last = Math.max(...placed.map((point) => point!.x))
      // The line front sweeps from the first point to the last one as the entrance plays.
      const front = placed.length ? first + (last - first) * Math.min(1, shown) : 1
      const write = (key: string, values: Record<string, number | string>) => {
        const element = marks.get(key)
        if (element)
          for (const [name, value] of Object.entries(values))
            element.setAttribute(name, String(value))
      }
      geometry.series.forEach((series, seriesIndex) => {
        let path = '',
          segment = 0,
          length = 0,
          from: number | undefined,
          to = 0,
          previous: ChartPoint | undefined
        const opacity = chartInk.line(emphasis.series[seriesIndex] ?? 1)
        const flush = () => {
          if (!path) return
          const share =
            shown >= 1 ? 1 : to > from! ? (front - from!) / (to - from!) : front >= to ? 1 : 0
          const drawn = Math.max(0, Math.min(1, share))
          write(`path:${seriesIndex}:${segment++}`, {
            d: path,
            opacity,
            'stroke-width': chartInk.stroke(emphasis.lift[seriesIndex] ?? 0),
            'stroke-dasharray': drawn >= 1 ? 'none' : `${length + 1} ${length + 1}`,
            'stroke-dashoffset': drawn >= 1 ? 0 : (length + 1) * (1 - drawn),
          })
        }
        for (const point of series.points) {
          if (!point) {
            flush()
            path = ''
            length = 0
            from = undefined
            previous = undefined
            continue
          }
          if (previous) length += Math.hypot(x(point) - x(previous), y(point) - y(previous))
          from ??= point.x
          to = point.x
          previous = point
          path += `${path ? ' L' : 'M'}${x(point)} ${y(point)}`
          if (props.type === 'bar') {
            const share = entranceShare(shown, point.x)
            const full = Math.max(1, Math.abs(zero - y(point))) * share
            write(`bar:${seriesIndex}:${point.index}`, {
              x: x(point) - group / 2 + seriesIndex * bar,
              y: y(point) < zero ? zero - full : zero,
              width: bar * 0.82,
              height: Math.max(share > 0 ? 1 : 0, full),
              opacity: chartInk.bar(emphasis.marks[seriesIndex]?.[point.index] ?? 1),
            })
          } else {
            const arrived =
              shown >= 1 ? 1 : shown <= 0 ? 0 : Math.max(0, Math.min(1, (front - point.x) * 12 + 1))
            write(`point:${seriesIndex}:${point.index}`, {
              cx: x(point),
              cy: y(point),
              r: chartInk.radius(emphasis.focus[seriesIndex]?.[point.index] ?? 0) * arrived,
              opacity,
            })
          }
        }
        flush()
      })
    }
    const repaint = () => paint(interpolateChart(startGeometry, destination, progress?.get() ?? 1))
    function update() {
      destination = props.geometry
      emphasisTo = chartEmphasis(destination, props.selected)
      if (!lease || !progress) {
        presentation = destination
        return
      }
      startGeometry = presentation
      const token = ++generation
      lease.runtime.stop(progress)
      if (!animated()) {
        lease.runtime.set(progress, 1)
        paint(destination)
        return
      }
      lease.runtime.set(progress, 0)
      paint(interpolateChart(startGeometry, destination, 0))
      const playback = lease.runtime.animate(progress, 1, componentMotion(theme.value, 'data'))
      void playback.finished.then((completed) => {
        if (completed && lease && token === generation) paint(destination)
      })
    }
    function enter(from: number) {
      if (!lease || !reveal) return
      lease.runtime.stop(reveal)
      const still = !animated() || !props.revealed
      shown = still ? (props.revealed ? 1 : 0) : from
      lease.runtime.set(reveal, shown)
      repaint()
      if (!still) lease.runtime.animate(reveal, 1, chartEntranceMotion(theme.value))
    }
    function emphasize() {
      emphasisFrom = mixEmphasis(emphasisFrom, emphasisTo, mixed)
      emphasisTo = chartEmphasis(destination, props.selected)
      if (!lease || !focus) return
      lease.runtime.stop(focus)
      // Rendering already wrote the resting state; draw the starting frame before it shows.
      mixed = animated() ? 0 : 1
      lease.runtime.set(focus, mixed)
      repaint()
      if (mixed < 1) lease.runtime.animate(focus, 1, emphasisMotion(theme.value))
    }
    function settle() {
      if (!lease || !progress || !reveal || !focus) return
      generation++
      shown = props.revealed ? 1 : 0
      mixed = 1
      for (const value of [progress, reveal, focus]) {
        lease.runtime.stop(value)
        lease.runtime.set(value, value === reveal ? shown : 1)
      }
      paint(destination)
    }
    function connect() {
      if (lease || !plot.value) return
      lease = context.acquire(plot.value.ownerDocument)
      offs.push(
        lease.runtime.onReducedMotion((reduced) => {
          if (reduced) settle()
        }),
      )
      progress = motionValue(lease.runtime, 0)
      reveal = motionValue(lease.runtime, shown)
      focus = motionValue(lease.runtime, 1)
      offs.push(progress.subscribe(repaint))
      offs.push(
        reveal.subscribe((value) => {
          shown = value
          repaint()
        }),
      )
      offs.push(
        focus.subscribe((value) => {
          mixed = value
          repaint()
        }),
      )
      emphasisFrom = undefined
      // The first presentation enters through its entrance, not by morphing from the baseline.
      presentation ??= props.geometry
      update()
    }
    function disconnect() {
      emit('preview', null)
      generation++
      for (const off of offs.splice(0)) off()
      for (const value of [progress, reveal, focus]) value?.dispose()
      progress = reveal = focus = undefined
      lease?.release()
      lease = undefined
      // A cached chart comes back complete; its entrance never replays.
      shown = props.revealed ? 1 : 0
      mixed = 1
      emphasisFrom = undefined
      presentation = props.geometry
    }
    watch(() => props.geometry, update, { flush: 'post' })
    watch(
      () => props.revealed,
      (value, previous) => {
        if (value && !previous) enter(0)
        else if (!value) enter(0)
      },
      { flush: 'post' },
    )
    watch(
      () => props.type,
      () => {
        if (props.revealed) enter(0)
      },
      { flush: 'post' },
    )
    watch(
      () => [props.selected?.category, props.selected?.series],
      () => emphasize(),
      { flush: 'post' },
    )
    watch(
      () => [measuredWidth.value, props.height],
      () => {
        if (presentation) paint(presentation)
      },
      { flush: 'post' },
    )
    onMounted(connect)
    onActivated(connect)
    onDeactivated(disconnect)
    onBeforeUnmount(disconnect)

    let observer: ResizeObserver | undefined
    onMounted(() => {
      const element = plot.value
      if (!element) return
      const measure = () => {
        const width = element.getBoundingClientRect().width
        if (width > 0 && width !== measuredWidth.value) measuredWidth.value = width
      }
      measure()
      observer = new ResizeObserver(measure)
      observer.observe(element)
    })
    onBeforeUnmount(() => observer?.disconnect())
    return () => {
      const width = measuredWidth.value,
        height = props.height
      const x = (point: ChartPoint) => point.x * width
      const y = (point: ChartPoint) => 8 + point.y * (height - 16)
      const zero = 8 + props.geometry.zero * (height - 16)
      const count = props.geometry.series[0]?.points.length ?? 0
      const groupWidth = (width / Math.max(1, count)) * 0.7
      const barWidth = groupWidth / Math.max(1, props.geometry.series.length)
      const rest = chartEmphasis(props.geometry, props.selected)
      return h(
        'svg',
        {
          ref: plot,
          class: 'm-chart-plot',
          viewBox: `0 0 ${width} ${height}`,
          preserveAspectRatio: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
          onPointermove: (event: PointerEvent) => {
            if (props.disabled || event.pointerType === 'touch') {
              emit('preview', null)
              return
            }
            const rect = (event.currentTarget as SVGElement).getBoundingClientRect()
            if (rect.width <= 0 || rect.height <= 0) {
              emit('preview', null)
              return
            }
            const x = (event.clientX - rect.left) / rect.width
            const y = (((event.clientY - rect.top) / rect.height) * height - 8) / (height - 16)
            emit('preview', chartHitTest(props.geometry, props.type, x, y))
          },
          onPointerleave: () => emit('preview', null),
          onPointercancel: () => emit('preview', null),
          style: { display: 'block', width: '100%', height: `${height}px`, overflow: 'visible' },
        },
        [
          ...props.geometry.ticks.map((_, i) =>
            h('line', {
              key: `grid:${i}`,
              x1: 0,
              x2: width,
              y1: 8 + ((height - 16) * i) / 4,
              y2: 8 + ((height - 16) * i) / 4,
              stroke: theme.value.colors.border,
              'stroke-dasharray': '3 6',
              'vector-effect': 'non-scaling-stroke',
            }),
          ),
          ...props.geometry.series.flatMap((series, seriesIndex) => {
            const color = props.colors[seriesIndex]
            const paths: string[] = []
            let path = ''
            for (const point of series.points) {
              if (!point) {
                if (path) paths.push(path)
                path = ''
              } else path += `${path ? ' L' : 'M'}${x(point)} ${y(point)}`
            }
            if (path) paths.push(path)
            const opacity = chartInk.line(rest.series[seriesIndex] ?? 1)
            return [
              ...(props.type === 'line'
                ? paths.map((d, i) =>
                    h('path', {
                      key: `path:${seriesIndex}:${i}`,
                      ref: remember(`path:${seriesIndex}:${i}`),
                      d,
                      fill: 'none',
                      stroke: color,
                      opacity,
                      'stroke-width': chartInk.stroke(rest.lift[seriesIndex] ?? 0),
                      'stroke-linecap': 'round',
                      'stroke-linejoin': 'round',
                      'vector-effect': 'non-scaling-stroke',
                    }),
                  )
                : []),
              ...series.points.map((point) => {
                if (!point) return null
                return props.type === 'bar'
                  ? h('rect', {
                      key: `bar:${seriesIndex}:${point.index}`,
                      ref: remember(`bar:${seriesIndex}:${point.index}`),
                      x: x(point) - groupWidth / 2 + seriesIndex * barWidth,
                      y: Math.min(y(point), zero),
                      width: barWidth * 0.82,
                      height: Math.max(1, Math.abs(zero - y(point))),
                      rx: 3,
                      fill: color,
                      opacity: chartInk.bar(rest.marks[seriesIndex]?.[point.index] ?? 1),
                    })
                  : h('circle', {
                      key: `point:${seriesIndex}:${point.index}`,
                      ref: remember(`point:${seriesIndex}:${point.index}`),
                      cx: x(point),
                      cy: y(point),
                      r: chartInk.radius(rest.focus[seriesIndex]?.[point.index] ?? 0),
                      fill: color,
                      opacity,
                      stroke: theme.value.colors.surface,
                      'stroke-width': 2,
                      'vector-effect': 'non-scaling-stroke',
                    })
              }),
            ]
          }),
          // A full-height hit area works for short and zero-valued bars as well as points.
          ...Array.from({ length: count }, (_, index) =>
            h('rect', {
              key: `hit:${index}`,
              x: (index * width) / count,
              y: 0,
              width: width / count,
              height,
              fill: 'transparent',
              style: { cursor: props.disabled ? undefined : 'pointer' },
              onClick: (event: MouseEvent) => {
                if (props.disabled) return
                const rect = (event.currentTarget as SVGElement).getBoundingClientRect()
                const localX = (index + (event.clientX - rect.left) / rect.width) / count
                const localY =
                  (((event.clientY - rect.top) / rect.height) * height - 8) / (height - 16)
                const hit = chartHitTest(props.geometry, props.type, localX, localY)
                if (hit) emit('select', hit.category, hit.series)
              },
            }),
          ),
        ],
      )
    }
  },
})
