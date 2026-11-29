import {
  animate,
  motionValue,
  set,
  stop,
  onReducedMotion,
  reducedMotion,
  type MotionValue,
} from '@rafaelaugusto/jolt'
import { defineComponent, h, ref, watch, nextTick, onBeforeUnmount } from 'nativescript-vue'
import type { EventData, TapGestureEventData, View } from '@nativescript/core'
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

const unit = (value: number) => Math.max(0, Math.min(1, value))

/** Bounded native geometry, without a WebView or a second animation scheduler. */
export const ChartPlot = defineComponent({
  name: 'MChartPlot',
  props: chartPlotProps,
  emits: { select: (_category: number, _series: number) => true },
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const width = ref(0)
    let progress: MotionValue | undefined,
      reveal: MotionValue | undefined,
      focus: MotionValue | undefined
    let playback: ReturnType<typeof animate> | undefined
    const offs: (() => void)[] = []
    let generation = 0
    let loaded = false
    let presentation: ChartGeometry | undefined
    let origin: ChartGeometry | undefined
    let destination = props.geometry
    let emphasisFrom: ChartEmphasis | undefined
    let emphasisTo = chartEmphasis(props.geometry, props.selected)
    let shown = props.revealed ? 1 : 0
    let mixed = 1
    const marks = new Map<string, View>()
    const animated = () => props.animated && !reducedMotion()
    function paint(geometry: ChartGeometry) {
      presentation = geometry
      const height = props.height
      const x = (point: ChartPoint) => point.x * width.value
      const y = (point: ChartPoint) => 8 + point.y * (height - 16)
      const zero = 8 + geometry.zero * (height - 16)
      const group = (width.value / Math.max(1, geometry.series[0]?.points.length ?? 0)) * 0.7
      const bar = group / Math.max(1, geometry.series.length)
      const emphasis = mixEmphasis(emphasisFrom, emphasisTo, mixed)
      const placed = geometry.series.flatMap((series) => series.points.filter(Boolean))
      const first = Math.min(...placed.map((point) => point!.x)),
        last = Math.max(...placed.map((point) => point!.x))
      const front = placed.length ? first + (last - first) * Math.min(1, shown) : 1
      const write = (key: string, values: Record<string, number>) => {
        const view = marks.get(key)
        if (view?.isLoaded) Object.assign(view, values)
      }
      geometry.series.forEach((series, seriesIndex) => {
        const opacity = unit(chartInk.line(emphasis.series[seriesIndex] ?? 1))
        const stroke = chartInk.stroke(emphasis.lift[seriesIndex] ?? 0)
        series.points.forEach((point, index) => {
          if (!point) return
          if (props.type === 'bar') {
            const share = entranceShare(shown, point.x)
            const full = Math.max(1, Math.abs(zero - y(point))) * share
            write(`bar:${seriesIndex}:${index}`, {
              left: x(point) - group / 2 + seriesIndex * bar,
              top: y(point) < zero ? zero - full : zero,
              width: Math.max(1, bar * 0.82),
              height: Math.max(share > 0 ? 1 : 0, full),
              opacity: unit(chartInk.bar(emphasis.marks[seriesIndex]?.[index] ?? 1)),
            })
            return
          }
          const arrived = shown >= 1 ? 1 : shown <= 0 ? 0 : unit((front - point.x) * 12 + 1)
          const radius = chartInk.radius(emphasis.focus[seriesIndex]?.[index] ?? 0) * arrived
          write(`point:${seriesIndex}:${index}`, {
            left: x(point) - radius,
            top: y(point) - radius,
            width: radius * 2,
            height: radius * 2,
            borderRadius: radius,
            opacity,
          })
          const previous = series.points[index - 1]
          if (previous) {
            const drawn =
              shown >= 1 ? 1 : unit((front - previous.x) / Math.max(1e-6, point.x - previous.x))
            const ex = x(previous) + (x(point) - x(previous)) * drawn,
              ey = y(previous) + (y(point) - y(previous)) * drawn
            const dx = ex - x(previous),
              dy = ey - y(previous)
            const length = Math.hypot(dx, dy)
            write(`line:${seriesIndex}:${index}`, {
              left: (ex + x(previous)) / 2 - length / 2,
              top: (ey + y(previous)) / 2 - stroke / 2,
              width: length,
              height: stroke,
              borderRadius: stroke / 2,
              rotate: (Math.atan2(y(point) - y(previous), x(point) - x(previous)) * 180) / Math.PI,
              opacity: drawn > 0 ? opacity : 0,
            })
          }
        })
      })
    }
    const repaint = () => paint(interpolateChart(origin, destination, progress?.get() ?? 1))
    function update() {
      destination = props.geometry
      emphasisTo = chartEmphasis(destination, props.selected)
      if (!progress) {
        presentation = destination
        return
      }
      origin = presentation
      const token = ++generation
      playback?.stop()
      if (!animated()) {
        stop(progress)
        set(progress, 1)
        paint(destination)
        return
      }
      set(progress, 0)
      paint(interpolateChart(origin, destination, 0))
      const current = animate(progress, 1, componentMotion(theme.value, 'data'))
      playback = current
      void current.finished.then((completed) => {
        if (completed && playback === current && progress && token === generation)
          paint(destination)
      })
    }
    function enter(from: number) {
      if (!reveal) return
      stop(reveal)
      const still = !animated() || !props.revealed
      shown = still ? (props.revealed ? 1 : 0) : from
      set(reveal, shown)
      repaint()
      if (!still) animate(reveal, 1, chartEntranceMotion(theme.value))
    }
    function emphasize() {
      emphasisFrom = mixEmphasis(emphasisFrom, emphasisTo, mixed)
      emphasisTo = chartEmphasis(destination, props.selected)
      if (!focus) return
      stop(focus)
      mixed = animated() ? 0 : 1
      set(focus, mixed)
      repaint()
      if (mixed < 1) animate(focus, 1, emphasisMotion(theme.value))
    }
    const settle = () => {
      if (!reducedMotion() || !progress || !reveal || !focus) return
      generation++
      shown = props.revealed ? 1 : 0
      mixed = 1
      for (const value of [progress, reveal, focus]) {
        stop(value)
        set(value, value === reveal ? shown : 1)
      }
      paint(destination)
    }
    function connect() {
      if (progress) return
      progress = motionValue(0)
      reveal = motionValue(shown)
      focus = motionValue(1)
      offs.push(onReducedMotion(settle))
      offs.push(progress.subscribe(repaint, { immediate: false }))
      offs.push(
        reveal.subscribe(
          (value) => {
            shown = value
            repaint()
          },
          { immediate: false },
        ),
      )
      offs.push(
        focus.subscribe(
          (value) => {
            mixed = value
            repaint()
          },
          { immediate: false },
        ),
      )
      emphasisFrom = undefined
      // The first presentation enters through its entrance, not by morphing from the baseline.
      presentation ??= props.geometry
      update()
    }
    function disconnect() {
      generation++
      for (const off of offs.splice(0)) off()
      playback?.stop()
      playback = undefined
      for (const value of [progress, reveal, focus]) if (value) stop(value)
      progress = reveal = focus = undefined
      // A retained page comes back complete; the entrance never replays.
      shown = props.revealed ? 1 : 0
      mixed = 1
      emphasisFrom = undefined
      presentation = props.geometry
    }
    watch(() => props.geometry, update, { flush: 'post' })
    watch(
      () => props.revealed,
      (value, previous) => {
        if (value !== previous) enter(0)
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
      () => props.height,
      () => {
        if (presentation) paint(presentation)
      },
      { flush: 'post' },
    )
    onBeforeUnmount(() => {
      loaded = false
      disconnect()
    })

    return () => {
      const height = props.height
      const x = (point: ChartPoint) => point.x * width.value
      const y = (point: ChartPoint) => 8 + point.y * (height - 16)
      const zero = 8 + props.geometry.zero * (height - 16)
      const count = props.geometry.series[0]?.points.length ?? 0
      const groupWidth = (width.value / Math.max(1, count)) * 0.7
      const barWidth = groupWidth / Math.max(1, props.geometry.series.length)
      const rest = chartEmphasis(props.geometry, props.selected)
      // Marks that wait for their entrance are created hidden and drawn by the first frame.
      const waiting = !props.revealed || shown < 1
      const shape = (key: string, values: Record<string, unknown>) =>
        h('ContentView', {
          key,
          accessibilityHidden: true,
          isUserInteractionEnabled: false,
          ...values,
          ...(waiting ? { opacity: 0 } : {}),
          onLoaded: (event: EventData) => {
            marks.set(key, event.object as View)
            if (waiting) void nextTick(repaint)
          },
          onUnloaded: () => marks.delete(key),
        })
      return h(
        'AbsoluteLayout',
        {
          class: 'm-chart-plot',
          onLoaded: () => {
            loaded = true
            void nextTick(() => {
              if (loaded) connect()
            })
          },
          onUnloaded: () => {
            loaded = false
            disconnect()
          },
          height,
          accessibilityHidden: true,
          onLayoutChanged: (event: EventData) => {
            const size = (event.object as View).getActualSize()
            if (width.value !== size.width) {
              width.value = size.width
              void nextTick(() => {
                if (presentation) paint(presentation)
              })
            }
          },
          onTap: (event: TapGestureEventData) => {
            if (props.disabled || !width.value || !count) return
            const hit = chartHitTest(
              props.geometry,
              props.type,
              event.getX() / width.value,
              (event.getY() - 8) / (height - 16),
            )
            if (hit) emit('select', hit.category, hit.series)
          },
        },
        width.value <= 0
          ? []
          : [
              ...props.geometry.ticks.map((_, i) =>
                h('ContentView', {
                  key: `grid:${i}`,
                  accessibilityHidden: true,
                  isUserInteractionEnabled: false,
                  left: 0,
                  top: 8 + ((height - 16) * i) / 4,
                  width: width.value,
                  height: 1,
                  backgroundColor: theme.value.colors.border,
                }),
              ),
              ...props.geometry.series.flatMap((series, seriesIndex) =>
                series.points.flatMap((point, index) => {
                  if (!point) return []
                  const color = props.colors[seriesIndex]
                  const opacity = unit(chartInk.line(rest.series[seriesIndex] ?? 1))
                  const stroke = chartInk.stroke(rest.lift[seriesIndex] ?? 0)
                  const previous = series.points[index - 1]
                  const line =
                    props.type === 'line' && previous
                      ? (() => {
                          const dx = x(point) - x(previous),
                            dy = y(point) - y(previous)
                          const length = Math.hypot(dx, dy)
                          return shape(`line:${seriesIndex}:${index}`, {
                            left: (x(point) + x(previous)) / 2 - length / 2,
                            top: (y(point) + y(previous)) / 2 - stroke / 2,
                            width: length,
                            height: stroke,
                            rotate: (Math.atan2(dy, dx) * 180) / Math.PI,
                            backgroundColor: color,
                            borderRadius: stroke / 2,
                            opacity,
                          })
                        })()
                      : null
                  const radius = chartInk.radius(rest.focus[seriesIndex]?.[index] ?? 0)
                  return [
                    line,
                    props.type === 'bar'
                      ? shape(`bar:${seriesIndex}:${index}`, {
                          left: x(point) - groupWidth / 2 + seriesIndex * barWidth,
                          top: Math.min(y(point), zero),
                          width: Math.max(1, barWidth * 0.82),
                          height: Math.max(1, Math.abs(zero - y(point))),
                          borderRadius: 3,
                          backgroundColor: color,
                          opacity: unit(chartInk.bar(rest.marks[seriesIndex]?.[index] ?? 1)),
                        })
                      : shape(`point:${seriesIndex}:${index}`, {
                          left: x(point) - radius,
                          top: y(point) - radius,
                          width: radius * 2,
                          height: radius * 2,
                          borderRadius: radius,
                          backgroundColor: color,
                          opacity,
                        }),
                  ]
                }),
              ),
            ],
      )
    }
  },
})
