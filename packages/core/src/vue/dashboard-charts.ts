import {
  computed,
  defineComponent,
  h,
  markRaw,
  mergeProps,
  onMounted,
  onScopeDispose,
  ref,
  watch,
  type Component,
} from '@vue/runtime-core'
import { dashboardNumber, donutGeometry, donutPath, sparklineGeometry } from '../dashboard.js'
import {
  chartEntranceMotion,
  donutHitTest,
  donutPull,
  donutSweep,
  emphasisMotion,
} from '../chart-motion.js'
import { createMotionSurface, type MotionPlayback, type MotionShape } from '../experimental.js'
import { componentMotion, momentMotion } from '../motion.js'
import { useRemovalLayout } from './component-motion.js'
import { dashboardShapeProps, donutChartProps, sparklineProps } from './dashboard-props.js'
import { useChartEntrance } from './chart-motion.js'
import { useRollingMotion } from './date-calendar.js'
import { useMavisTheme } from './theme.js'

export interface DashboardUI {
  Box: Component
  Column: Component
  Row: Component
  Stack: Component
  Text: Component
  Button: Component
  NumberFlow: Component
  Shape: Component
  Environment: Component
  Plot: Component
  Sight: Component
}
const topology = (d: string) => d.replace(/[^MLAZ]/g, '')
type Pointer = { clientX: number; clientY: number; currentTarget: unknown }
type Bounds = { left: number; top: number; width: number; height: number }
type Tap = { getX(): number; getY(): number; object: unknown }
/** Same Jolt shape presentation on SVG and native layers, with canonical SSR fallback. */
export function createDashboardShape(
  Box: Component,
  Fallback: Component,
  platform: 'web' | 'native',
) {
  return defineComponent({
    name: 'MDashboardShape',
    inheritAttrs: false,
    props: dashboardShapeProps,
    emits: ['closed'],
    setup(props, { attrs, emit }) {
      const { theme } = useMavisTheme(),
        surface = markRaw(createMotionSurface()),
        ready = ref(false),
        posed = ref(false)
      let shape: MotionShape | undefined
      const pose = () => ({
        opacity: props.quiet ? 0.35 : 1,
        x: props.pull[0] ?? 0,
        y: props.pull[1] ?? 0,
      })
      const drawn = () => ({
        d: props.d,
        strokeStart: props.start,
        strokeEnd: props.revealed ? props.end : props.start,
      })
      onScopeDispose(
        surface.use((owner) => {
          owner.set(pose())
          posed.value = true
          // A new size, color or width redraws in place. Only the entrance draws a shape in.
          const stop = watch(
            () => [...props.viewBox, props.color, props.strokeWidth].join('|'),
            () => {
              shape?.dispose()
              shape = undefined
              ready.value = false
              if (!owner.supports('shape')) return
              shape = owner.shape({
                viewBox: props.viewBox,
                stroke: props.color,
                fill: 'transparent',
                strokeWidth: props.strokeWidth,
                lineCap: 'round',
                lineJoin: 'round',
                ...drawn(),
              })
              ready.value = true
            },
            { immediate: true },
          )
          return () => {
            stop()
            shape?.dispose()
            shape = undefined
            ready.value = false
            posed.value = false
          }
        }),
      )
      watch(
        () => props.revealed,
        (revealed) => {
          if (!shape) return
          shape.stop()
          if (revealed && props.animated && props.entrance) {
            shape.set({ d: props.d, strokeStart: props.start, strokeEnd: props.start })
            shape.animate({ strokeEnd: props.end }, props.entrance)
          } else shape.set(drawn())
        },
      )
      let closing = 0
      watch(
        () => [props.d, props.start, props.end, props.animated, props.closing] as const,
        (next, previous) => {
          const turn = ++closing
          const closed = (done: boolean) => {
            if (done && turn === closing && props.closing) emit('closed')
          }
          if (!shape) return closed(true)
          // Different null gaps/point counts cannot be interpolated as one path.
          const compatible = previous && topology(previous[0]) === topology(next[0])
          if (props.animated && props.revealed && compatible) {
            const playback = shape.animate(drawn(), componentMotion(theme.value, 'data'))
            void playback.finished.then(
              () => closed(true),
              () => closed(true),
            )
          } else {
            shape.stop()
            shape.set(drawn())
            closed(true)
          }
        },
      )
      watch(
        () => [props.quiet, props.pull[0], props.pull[1]],
        () => {
          if (!surface.available) return
          if (props.animated) surface.animate(pose(), emphasisMotion(theme.value))
          else surface.set(pose())
        },
      )
      return () =>
        h(
          Box,
          mergeProps(attrs, {
            motionSurface: surface,
            width: '100%',
            height: '100%',
            accessibilityHidden: true,
            ...(platform === 'web'
              ? {
                  style: {
                    gridArea: '1 / 1',
                    pointerEvents: 'none',
                    minWidth: 0,
                    minHeight: 0,
                    position: 'relative',
                    overflow: 'hidden',
                  },
                }
              : { isUserInteractionEnabled: false }),
          }),
          // Server markup carries the pose itself; once Jolt owns the box, the box does.
          () =>
            h(Fallback, {
              ...props,
              ...(posed.value ? { quiet: false, pull: [0, 0] } : {}),
              hidden: ready.value,
            }),
        )
    },
  })
}
export function createDonutChart(
  ui: Pick<DashboardUI, 'Box' | 'Column' | 'Text' | 'Button' | 'Shape' | 'Sight' | 'NumberFlow'>,
  platform: 'web' | 'native',
) {
  return defineComponent({
    name: 'MDonutChart',
    inheritAttrs: false,
    props: donutChartProps,
    emits: { 'update:modelValue': (_value: string | null) => true },
    setup(props, { attrs, emit }) {
      const { theme } = useMavisTheme(),
        geometry = computed(() => donutGeometry(props.segments))
      const format = (n: number) => props.formatValue?.(n) ?? String(Math.round(n * 100) / 100)
      const entrance = useChartEntrance(() => props.animated)
      let reduced = false
      const sight = (next: { visible: boolean; reduced: boolean }) => {
        reduced = next.reduced
        entrance.sight(next)
      }
      // A segment that leaves (removed, or down to zero) keeps drawing while its arc closes at
      // the point where its neighbours now meet; only then is it dropped.
      type Drawn = ReturnType<typeof donutGeometry>['segments'][number]
      const closing = ref(new Map<string, { segment: Drawn; color: string; at: number }>())
      let painted: { segment: Drawn; color: string }[] = []
      const legend = useRemovalLayout(() => geometry.value.segments.map((segment) => segment.id), {
        enabled: () => props.animated,
        focus: true,
      })
      watch(
        () => geometry.value.segments.filter((segment) => segment.ratio > 0),
        (now) => {
          const next = new Map(closing.value)
          for (const id of next.keys())
            if (now.some((segment) => segment.id === id)) next.delete(id)
          if (props.animated && !reduced && entrance.revealed.value)
            painted.forEach(({ segment, color }, index) => {
              if (now.some((s) => s.id === segment.id) || next.has(segment.id)) return
              const before = painted
                .slice(0, index)
                .reverse()
                .map(({ segment: s }) => now.find((n) => n.id === s.id))
                .find(Boolean)
              const after = painted
                .slice(index + 1)
                .map(({ segment: s }) => now.find((n) => n.id === s.id))
                .find(Boolean)
              const at = before?.end ?? after?.start ?? segment.start
              next.set(segment.id, { segment, color, at })
            })
          else next.clear()
          closing.value = next
        },
        { flush: 'pre' },
      )
      function closed(id: string) {
        if (!closing.value.has(id)) return
        const next = new Map(closing.value)
        next.delete(id)
        closing.value = next
      }
      // Pointer and focus exploration is presentation only; selection stays with the app.
      const hovered = ref<string | null>(null)
      const selected = computed(() =>
        geometry.value.segments.find((segment) => segment.id === props.modelValue),
      )
      const presented = computed(
        () =>
          geometry.value.segments.find(
            (segment) => segment.id === hovered.value && segment.ratio > 0,
          ) ?? selected.value,
      )
      watch(
        () => [props.disabled, props.segments],
        () => {
          hovered.value = null
        },
      )
      let rising = true
      watch(
        () => presented.value?.value ?? geometry.value.total,
        (next, previous) => {
          rising = next >= previous
        },
        { flush: 'sync' },
      )
      const caption = useRollingMotion(
        () => (props.animated ? (presented.value?.id ?? '') : ''),
        () => rising,
      )
      function toggle(id: string) {
        if (!props.disabled) emit('update:modelValue', props.modelValue === id ? null : id)
      }
      function hit(x: number, y: number) {
        return props.disabled
          ? null
          : donutHitTest(geometry.value.segments, x, y, props.strokeWidth + 2)
      }
      function pointer(event: Pointer) {
        const rect = (
          event.currentTarget as { getBoundingClientRect(): Bounds }
        ).getBoundingClientRect()
        return rect.width > 0
          ? hit((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height)
          : null
      }
      const preview = (id: string | null) => {
        if (hovered.value !== id) hovered.value = id
      }
      return () => {
        dashboardNumber(props.size, 100, 800, 'size')
        dashboardNumber(props.strokeWidth, 1, 20, 'strokeWidth')
        const chosen = selected.value,
          shown = presented.value
        const palette = [
          theme.value.colors.primary,
          '#51847B',
          '#BF733E',
          '#6366A4',
          '#B75959',
          '#527F9C',
        ]
        const drawn = geometry.value.segments.filter((s) => s.ratio > 0)
        const colorOf = (s: Drawn) =>
          s.color ?? palette[props.segments.findIndex((v) => v.id === s.id) % palette.length]!
        painted = drawn.map((segment) => ({ segment, color: colorOf(segment) }))
        return h(
          ui.Column,
          mergeProps(attrs, {
            id: props.id,
            gap: 'md',
            ...(platform === 'web'
              ? { class: 'm-donut-chart', role: 'group', 'aria-label': props.label }
              : { accessibilityLabel: props.label }),
          }),
          () => [
            h(ui.Text, { text: props.label, variant: 'heading' }),
            h(ui.Sight, { onSight: sight }, () =>
              h(
                ui.Box,
                {
                  width: props.size,
                  height: props.size,
                  ...(platform === 'web'
                    ? {
                        'data-donut-ring': '',
                        style: {
                          display: 'grid',
                          maxWidth: '100%',
                          aspectRatio: '1',
                          height: 'auto',
                          cursor: !props.disabled && hovered.value ? 'pointer' : undefined,
                        },
                        onPointermove: (event: Pointer & { pointerType: string }) =>
                          preview(event.pointerType === 'touch' ? null : pointer(event)),
                        onPointerleave: () => preview(null),
                        onClick: (event: Pointer) => {
                          const id = pointer(event)
                          if (id) toggle(id)
                        },
                      }
                    : {
                        onTap: (event: Tap) => {
                          const size = (
                            event.object as { getActualSize(): { width: number; height: number } }
                          ).getActualSize()
                          const id =
                            size.width > 0
                              ? hit(event.getX() / size.width, event.getY() / size.height)
                              : null
                          if (id) toggle(id)
                        },
                      }),
                  // Hidden from assistive technology but not inert: the ring still answers the pointer.
                  ...(platform === 'web'
                    ? { 'aria-hidden': 'true' }
                    : { accessibilityHidden: true }),
                },
                () => [
                  h(ui.Shape, {
                    d: donutPath,
                    viewBox: [0, 0, 100, 100],
                    color: theme.value.colors.border,
                    strokeWidth: props.strokeWidth,
                    animated: false,
                  }),
                  ...[...closing.value].map(([id, { segment, color, at }]) =>
                    h(ui.Shape, {
                      key: id,
                      d: donutPath,
                      viewBox: [0, 0, 100, 100],
                      color,
                      strokeWidth: props.strokeWidth,
                      start: at,
                      end: at,
                      animated: true,
                      revealed: true,
                      entrance: donutSweep(segment, [segment], theme.value),
                      closing: true,
                      onClosed: () => closed(id),
                    }),
                  ),
                  ...drawn.map((s) => {
                    const index = props.segments.findIndex((v) => v.id === s.id),
                      // Rounded ends meet at a hairline instead of overlapping their neighbors.
                      gap =
                        drawn.length > 1
                          ? Math.min(s.ratio / 4, (props.strokeWidth / 2 + 1) / (80 * Math.PI))
                          : 0
                    return h(ui.Shape, {
                      key: s.id,
                      d: donutPath,
                      viewBox: [0, 0, 100, 100],
                      color: colorOf(s),
                      strokeWidth: props.strokeWidth + (chosen?.id === s.id ? 2 : 0),
                      start: s.start + gap,
                      end: s.end - gap,
                      animated: props.animated,
                      revealed: entrance.revealed.value,
                      entrance: donutSweep(s, drawn, theme.value),
                      quiet: Boolean(shown && shown.id !== s.id),
                      pull:
                        chosen?.id === s.id && drawn.length > 1
                          ? (() => {
                              const pull = donutPull(s, props.size * 0.035)
                              return [pull.x, pull.y]
                            })()
                          : [0, 0],
                    })
                  }),
                  h(
                    ui.Column,
                    {
                      align: 'center',
                      justify: 'center',
                      ...(platform === 'web'
                        ? { style: { gridArea: '1 / 1', pointerEvents: 'none' } }
                        : { verticalAlignment: 'middle', isUserInteractionEnabled: false }),
                    },
                    () => [
                      h(ui.NumberFlow, {
                        value: shown?.value ?? geometry.value.total,
                        animated: props.animated && props.animateNumber,
                        formatValue: format,
                        variant: 'display',
                      }),
                      h(ui.Box, { motionSurface: caption }, () =>
                        h(ui.Text, {
                          text: shown?.label ?? props.totalLabel,
                          variant: 'caption',
                          tone: 'muted',
                          align: 'center',
                        }),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            h(ui.Text, {
              text: `${props.totalLabel}: ${format(geometry.value.total)}`,
              variant: 'caption',
              ...(platform === 'web' ? { 'aria-live': 'polite', class: 'm-sr-only' } : {}),
            }),
            geometry.value.total === 0
              ? h(ui.Text, { text: props.emptyLabel, tone: 'muted' })
              : null,
            h(ui.Column, { gap: 'md', motionRegion: legend }, () =>
              geometry.value.segments.map((s, index) =>
                h(
                  ui.Button,
                  {
                    key: s.id,
                    text: `${s.label} · ${format(s.value)} · ${Math.round(s.ratio * 100)}%`,
                    variant: chosen?.id === s.id ? 'secondary' : 'ghost',
                    disabled: props.disabled,
                    ...(platform === 'web'
                      ? {
                          'aria-pressed': chosen?.id === s.id,
                          onPointerenter: () => preview(props.disabled ? null : s.id),
                          onPointerleave: () => preview(null),
                          onFocus: () => preview(props.disabled ? null : s.id),
                          onBlur: () => preview(null),
                        }
                      : { accessibilityState: { selected: chosen?.id === s.id } }),
                    onClick: () => toggle(s.id),
                  },
                  {
                    leading: () =>
                      h(ui.Box, {
                        width: 10,
                        height: 10,
                        radius: 'full',
                        backgroundColor: s.color ?? palette[index % palette.length],
                        accessibilityHidden: true,
                      }),
                  },
                ),
              ),
            ),
          ],
        )
      }
    },
  })
}
/** The x range of one drawn path, read back from its own commands. */
function span(d: string) {
  const xs = [...d.matchAll(/[ML]\s*(-?[\d.]+)/g)].map((match) => Number(match[1]))
  return { from: Math.min(...xs), to: Math.max(...xs) }
}
/** The last drawn point of the last path: where the latest reading sits. */
function tail(d: string | undefined) {
  const pairs = [...(d ?? '').matchAll(/[ML]\s*(-?[\d.]+)\s+(-?[\d.]+)/g)]
  const last = pairs.at(-1)
  return last ? { x: Number(last[1]), y: Number(last[2]) } : null
}
export function createSparkline(
  ui: Pick<DashboardUI, 'Box' | 'Column' | 'Text' | 'Button' | 'Shape' | 'Sight' | 'Plot'>,
  platform: 'web' | 'native',
) {
  const Marker = defineComponent({
    name: 'MSparklineMarker',
    props: {
      x: { type: Number, required: true as const },
      y: { type: Number, required: true as const },
      color: { type: String, required: true as const },
      revealed: Boolean,
      play: Boolean,
      animated: Boolean,
      delay: { type: Number, default: 0 },
    },
    setup(props) {
      const { theme } = useMavisTheme(),
        surface = markRaw(createMotionSurface())
      let playback: MotionPlayback | undefined
      const at = () => ({ x: props.x - 6, y: props.y - 6 })
      onScopeDispose(
        surface.use((owner) => {
          owner.set({ ...at(), scale: props.revealed ? 1 : 0, opacity: props.revealed ? 1 : 0 })
          return () => playback?.stop()
        }),
      )
      watch(
        () => props.revealed,
        (revealed) => {
          if (!surface.available) return
          playback?.stop()
          if (revealed && props.play && props.animated) {
            const { keyframes, transition } = momentMotion(theme.value, 'pop')
            surface.set({ ...at(), scale: 0, opacity: 0 })
            playback = surface.animate(keyframes, { ...transition, delay: props.delay })
          } else surface.set({ ...at(), scale: revealed ? 1 : 0, opacity: revealed ? 1 : 0 })
        },
      )
      watch(
        () => [props.x, props.y],
        (_, previous) => {
          if (!surface.available || !props.revealed) return
          // The marker travels with the line when the line can morph; otherwise it moves with it.
          if (props.animated && previous)
            surface.animate(at(), componentMotion(theme.value, 'data'))
          else surface.set(at())
        },
      )
      return () =>
        h(ui.Box, {
          motionSurface: surface,
          width: 12,
          height: 12,
          radius: 'full',
          backgroundColor: props.color,
          accessibilityHidden: true,
          ...(platform === 'web'
            ? {
                'data-sparkline-marker': '',
                style: {
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  pointerEvents: 'none',
                  boxSizing: 'border-box',
                  border: `2px solid ${theme.value.colors.surface}`,
                },
              }
            : {
                horizontalAlignment: 'left',
                verticalAlignment: 'top',
                isUserInteractionEnabled: false,
                style: { borderWidth: 2, borderColor: theme.value.colors.surface },
              }),
        })
    },
  })
  return defineComponent({
    name: 'MSparkline',
    inheritAttrs: false,
    props: sparklineProps,
    setup(props, { attrs }) {
      const { theme } = useMavisTheme(),
        open = ref(false),
        width = ref(100),
        mounted = ref(false)
      const entrance = useChartEntrance(() => props.animated)
      const geometry = computed(() =>
        sparklineGeometry(props.points, props.domain, width.value, props.height),
      )
      // The marker is decoration placed from measured width: it exists only on the client.
      onMounted(() => {
        mounted.value = true
      })
      return () => {
        dashboardNumber(props.height, 24, 240, 'height')
        const data = props.points.filter((p) => p.value !== null),
          last = data.at(-1),
          first = data[0]
        const format = (n: number) => props.formatValue?.(n) ?? String(n)
        const summary =
          last && first
            ? `${props.label}: ${format(last.value!)} (${first.label}: ${format(first.value!)}, ${last.label}: ${format(last.value!)})`
            : `${props.label}: ${props.emptyLabel}`
        const motion = chartEntranceMotion(theme.value)
        const paths = geometry.value.paths
        const end = tail(paths.at(-1)?.d)
        const color = props.color ?? theme.value.colors.primary
        return h(
          ui.Column,
          mergeProps(attrs, {
            id: props.id,
            gap: 'xs',
            ...(platform === 'web'
              ? { class: 'm-sparkline', role: 'group', 'aria-label': props.label }
              : { accessibilityLabel: props.label }),
          }),
          () => [
            h(ui.Sight, { onSight: entrance.sight }, () =>
              h(
                ui.Plot,
                {
                  height: props.height,
                  onWidth: (value: number) => {
                    if (Number.isFinite(value) && value > 0) width.value = value
                  },
                  width: '100%',
                  accessibilityHidden: true,
                  ...(platform === 'web' ? { style: { display: 'grid', minWidth: 0 } } : {}),
                },
                () => [
                  ...paths.map((path) => {
                    // Gaps keep one pen: each piece starts when the line reaches it.
                    const range = span(path.d),
                      total = Math.max(1, width.value)
                    return h(ui.Shape, {
                      key: path.id,
                      d: path.d,
                      viewBox: [0, 0, width.value, props.height],
                      color,
                      strokeWidth: 2.5,
                      animated: props.animated,
                      revealed: entrance.revealed.value,
                      entrance: {
                        ...motion,
                        ease: 'linear',
                        delay: Math.round((range.from / total) * motion.duration),
                        duration: Math.max(
                          60,
                          Math.round(((range.to - range.from) / total) * motion.duration),
                        ),
                      },
                    })
                  }),
                  props.marker && mounted.value && end
                    ? h(Marker, {
                        key: 'marker',
                        x: end.x,
                        y: end.y,
                        color,
                        revealed: entrance.revealed.value,
                        play: entrance.play,
                        animated: props.animated,
                        delay: Math.round(motion.duration * 0.92),
                      })
                    : null,
                ],
              ),
            ),
            h(ui.Text, { text: summary, variant: 'caption', tone: 'muted' }),
            h(ui.Button, {
              text: props.dataLabel,
              size: 'sm',
              variant: 'ghost',
              ...(platform === 'web' ? { 'aria-expanded': open.value || props.showData } : {}),
              onClick: () => {
                open.value = !open.value
              },
            }),
            open.value || props.showData
              ? h(ui.Column, { gap: 'xs' }, () =>
                  props.points.map((p) =>
                    h(ui.Text, {
                      key: p.id,
                      text: `${p.label}: ${p.value === null ? '—' : format(p.value)}`,
                      variant: 'caption',
                    }),
                  ),
                )
              : null,
          ],
        )
      }
    },
  })
}
