import { computed, defineComponent, h, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import {
  colorHex,
  componentMotion,
  removalMotion,
  dashboardNumber,
  donutGeometry,
  donutPull,
  gaugeBands,
  gaugeGeometry,
  gaugeZone,
  parseColor,
  sparklineGeometry,
  validateGaugeZones,
  type GaugeTone,
} from '@getcortexlabs/mavis-core'
import {
  donutChartProps,
  gaugeProps,
  sparklineProps,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { hostAttrs } from '../style.js'
import { MButton } from './actions.js'
import { MBox, MColumn } from './layout.js'
import { MText } from './text.js'
import { ringArc, useChartEntrance, useFrameWidth } from './chart-drawing.js'

/** A ring of arcs with the total, or the chosen segment, in its middle; a legend selects. */
export const MDonutChart = defineComponent({
  name: 'MDonutChart',
  inheritAttrs: false,
  props: donutChartProps,
  emits: { 'update:modelValue': (_value: string | null) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const ring = useNode()
    useChartEntrance(
      ring,
      () => props.animated,
      () => theme.value,
    )
    const geometry = computed(() => donutGeometry(props.segments))
    const host = useDesktopHost()
    const segments = computed(() => {
      const palette = [
        theme.value.colors.primary,
        '#51847B',
        '#BF733E',
        '#6366A4',
        '#B75959',
        '#527F9C',
      ]
      return geometry.value.segments.map((segment, index) => ({
        ...segment,
        color: props.segments[index]?.color ?? palette[index % palette.length]!,
      }))
    })
    const arcs = computed(() => segments.value.filter((segment) => segment.ratio > 0))
    type Arc = (typeof arcs.value)[number]
    type Exit = { arc: Arc; at: number; start: number }
    const exits = new Map<string, Exit>()
    const closing = shallowRef<{ id: string; path: string; color: string }[]>([])
    let timer: ReturnType<typeof setTimeout> | undefined
    function clearExits() {
      clearTimeout(timer)
      timer = undefined
      exits.clear()
      closing.value = []
    }
    function drawExits() {
      timer = undefined
      const now = performance.now()
      const duration = componentMotion(theme.value, 'data').duration
      const paths = []
      for (const [id, { arc, at, start }] of exits) {
        const t = duration ? Math.min(1, (now - start) / duration) : 1
        if (t >= 1) {
          exits.delete(id)
          continue
        }
        const remaining = (1 - t) ** 2
        paths.push({
          id,
          color: arc.color,
          path: ringArc(at + (arc.start - at) * remaining, at + (arc.end - at) * remaining),
        })
      }
      closing.value = paths
      if (paths.length) timer = setTimeout(drawExits, 16)
    }
    watch(arcs, (next, previous) => {
      if (!props.animated || host.reducedMotion() || !host.visible()) return clearExits()
      const positions = new Map(next.map((arc) => [arc.id, arc]))
      for (const arc of next) exits.delete(arc.id)
      let boundary: number | undefined
      const limit = removalMotion(theme.value).maxSnapshotPixels
      for (const arc of previous) {
        const survivor = positions.get(arc.id)
        if (survivor) {
          boundary = survivor.end
          continue
        }
        if (exits.size * props.size ** 2 + props.size ** 2 > limit) break
        exits.set(arc.id, {
          arc,
          at: boundary ?? next[0]?.start ?? arc.start,
          start: performance.now(),
        })
      }
      clearTimeout(timer)
      drawExits()
    })
    const preference = host.onReducedMotion(() => {
      if (host.reducedMotion()) clearExits()
    })
    const visibility = host.onVisibility(() => {
      if (!host.visible()) clearExits()
    })
    watch(
      () => props.animated,
      (enabled) => {
        if (!enabled) clearExits()
      },
    )
    onBeforeUnmount(() => {
      preference()
      visibility()
      clearExits()
    })
    const format = (n: number) => props.formatValue?.(n) ?? String(Math.round(n * 100) / 100)
    function toggle(id: string) {
      if (!props.disabled) emit('update:modelValue', props.modelValue === id ? null : id)
    }
    return () => {
      dashboardNumber(props.size, 100, 800, 'size')
      dashboardNumber(props.strokeWidth, 1, 20, 'strokeWidth')
      const { colors } = theme.value
      const own = hostAttrs('MDonutChart', { id: props.id }, attrs)
      const chosen = geometry.value.segments.find((segment) => segment.id === props.modelValue)
      const colorOf = (id: string) => segments.value.find((segment) => segment.id === id)!.color
      const drawn = arcs.value
      // The ring is drawn in a box of 100; its stroke is measured in the same units.
      const scale = props.size / 100
      return h(
        MColumn,
        {
          gap: 'md',
          native: { ...own, label: own.label ?? props.label, role: own.role ?? 'group' },
        },
        () => [
          h(MText, { text: props.label, variant: 'heading' }),
          h(
            'view',
            {
              ref: ring,
              identifier: props.id ? `${props.id}-ring` : undefined,
              layout: 'layers',
              width: props.size,
              height: props.size,
              accessibilityHidden: true,
            },
            [
              h('shape', {
                key: 'track',
                path: ringArc(0, 1),
                viewBox: '0 0 100 100',
                stroke: colors.border,
                strokeWidth: props.strokeWidth * scale,
              }),
              ...drawn.map((segment) => {
                // Rounded ends meet at a hairline instead of overlapping their neighbours.
                const gap =
                  drawn.length > 1
                    ? Math.min(segment.ratio / 4, (props.strokeWidth / 2 + 1) / (80 * Math.PI))
                    : 0
                const pulled =
                  chosen?.id === segment.id && drawn.length > 1
                    ? donutPull(segment, props.size * 0.035)
                    : { x: 0, y: 0 }
                return h('shape', {
                  key: segment.id,
                  identifier: props.id ? `${props.id}-segment-${segment.id}` : undefined,
                  path: ringArc(segment.start + gap, segment.end - gap),
                  viewBox: '0 0 100 100',
                  stroke: colorOf(segment.id),
                  strokeWidth: (props.strokeWidth + (chosen?.id === segment.id ? 2 : 0)) * scale,
                  lineCap: 'round',
                  opacity: chosen && chosen.id !== segment.id ? 0.35 : 1,
                  offsetX: pulled.x || undefined,
                  offsetY: pulled.y || undefined,
                })
              }),
              ...closing.value.map((arc) =>
                h('shape', {
                  key: 'closing:' + arc.id,
                  identifier: props.id ? props.id + '-closing-' + arc.id : undefined,
                  path: arc.path,
                  viewBox: '0 0 100 100',
                  stroke: arc.color,
                  strokeWidth: props.strokeWidth * scale,
                  lineCap: 'round',
                  accessibilityHidden: true,
                }),
              ),
              h(
                MColumn,
                { align: 'center', justify: 'center', native: { passthrough: true } },
                () => [
                  h(MText, {
                    text: format(chosen?.value ?? geometry.value.total),
                    variant: 'display',
                    align: 'center',
                  }),
                  h(MText, {
                    text: chosen?.label ?? props.totalLabel,
                    variant: 'caption',
                    tone: 'muted',
                    align: 'center',
                  }),
                ],
              ),
            ],
          ),
          h(MText, {
            text: `${props.totalLabel}: ${format(geometry.value.total)}`,
            variant: 'caption',
          }),
          geometry.value.total === 0 ? h(MText, { text: props.emptyLabel, tone: 'muted' }) : null,
          ...geometry.value.segments.map((segment) =>
            h(
              MButton,
              {
                key: segment.id,
                id: props.id ? `${props.id}-legend-${segment.id}` : undefined,
                text: `${segment.label} · ${format(segment.value)} · ${Math.round(segment.ratio * 100)}%`,
                variant: chosen?.id === segment.id ? 'secondary' : 'ghost',
                disabled: props.disabled,
                onClick: () => toggle(segment.id),
              },
              {
                leading: () =>
                  h(MBox, {
                    width: 10,
                    height: 10,
                    radius: 'full',
                    backgroundColor: colorOf(segment.id),
                    accessibilityHidden: true,
                  }),
              },
            ),
          ),
        ],
      )
    }
  },
})

/** The last drawn point of the last path: where the latest reading sits. */
function tail(d: string | undefined) {
  const pairs = [...(d ?? '').matchAll(/[ML]\s*(-?[\d.]+)\s+(-?[\d.]+)/g)]
  const last = pairs.at(-1)
  return last ? { x: Number(last[1]), y: Number(last[2]) } : null
}

/** A small line of recent values with the latest one marked, and its values as text. */
export const MSparkline = defineComponent({
  name: 'MSparkline',
  inheritAttrs: false,
  props: sparklineProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const plot = useNode()
    const width = useFrameWidth(plot)
    const open = ref(false)
    useChartEntrance(
      plot,
      () => props.animated,
      () => theme.value,
    )
    return () => {
      dashboardNumber(props.height, 24, 240, 'height')
      const own = hostAttrs('MSparkline', { id: props.id }, attrs)
      const geometry = sparklineGeometry(
        props.points,
        props.domain,
        Math.max(1, width.value),
        props.height,
      )
      const data = props.points.filter((point) => point.value !== null)
      const first = data[0]
      const last = data.at(-1)
      const format = (n: number) => props.formatValue?.(n) ?? String(n)
      const summary =
        last && first
          ? `${props.label}: ${format(last.value!)} (${first.label}: ${format(first.value!)}, ${last.label}: ${format(last.value!)})`
          : `${props.label}: ${props.emptyLabel}`
      const color = props.color ?? theme.value.colors.primary
      const end = tail(geometry.paths.at(-1)?.d)
      const measured = width.value > 0
      return h(
        MColumn,
        {
          gap: 'xs',
          native: { ...own, label: own.label ?? props.label, role: own.role ?? 'group' },
        },
        () => [
          h(
            'view',
            {
              ref: plot,
              identifier: props.id ? `${props.id}-plot` : undefined,
              layout: 'layers',
              height: props.height,
              accessibilityHidden: true,
            },
            measured
              ? [
                  ...geometry.paths.map((path) =>
                    h('shape', {
                      key: path.id,
                      path: path.d,
                      stroke: color,
                      strokeWidth: 2.5,
                      lineCap: 'round',
                      lineJoin: 'round',
                    }),
                  ),
                  props.marker && end
                    ? h('view', {
                        key: 'marker',
                        identifier: props.id ? `${props.id}-marker` : undefined,
                        width: 12,
                        height: 12,
                        radius: 6,
                        backgroundColor: color,
                        borderWidth: 2,
                        borderColor: theme.value.colors.surface,
                        justifySelf: 'start',
                        alignSelf: 'start',
                        offsetX: end.x - 6,
                        offsetY: end.y - 6,
                      })
                    : null,
                ]
              : [],
          ),
          h(MText, { text: summary, variant: 'caption', tone: 'muted' }),
          h(MButton, {
            text: props.dataLabel,
            size: 'sm',
            variant: 'ghost',
            onClick: () => {
              open.value = !open.value
            },
          }),
          open.value || props.showData
            ? h(MColumn, { gap: 'xs' }, () =>
                props.points.map((point) =>
                  h(MText, {
                    key: point.id,
                    text: `${point.label}: ${point.value === null ? '—' : format(point.value)}`,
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

/** A dial of one value between a minimum and a maximum, with optional zones along it. */
export const MGauge = defineComponent({
  name: 'MGauge',
  inheritAttrs: false,
  props: gaugeProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const dial = useNode()
    useChartEntrance(
      dial,
      () => props.animated,
      () => theme.value,
    )
    const geometry = computed(() => gaugeGeometry(props.value, props.min, props.max, props.semi))
    const zones = computed(() => validateGaugeZones(props.zones, props.min, props.max))
    const zone = computed(() => gaugeZone(geometry.value.value, props.min, props.max, zones.value))
    // A zone band is its tone faded into the track: the reading stays the strongest colour.
    const tint = (tone: GaugeTone) => {
      const base = parseColor(theme.value.colors.border)
      const ink = parseColor(theme.value.colors[tone])
      if (!base || !ink) return theme.value.colors.border
      const mix = (a: number, b: number) => a + (b - a) * 0.4
      return colorHex({ r: mix(base.r, ink.r), g: mix(base.g, ink.g), b: mix(base.b, ink.b), a: 1 })
    }
    return () => {
      if (
        !Number.isFinite(props.size) ||
        props.size < 80 ||
        !Number.isFinite(props.strokeWidth) ||
        props.strokeWidth <= 0 ||
        props.strokeWidth > 18
      )
        throw new RangeError('Gauge size must be at least 80 and strokeWidth in (0, 18].')
      const { colors } = theme.value
      const own = hostAttrs('MGauge', { id: props.id }, attrs)
      const g = geometry.value
      const value = g.value
      const display = (props.formatValue?.(value) ?? String(value)) + props.suffix
      const spoken = zone.value?.label ? `${display} · ${zone.value.label}` : display
      const box = `0 0 ${g.viewBox[2]} ${g.viewBox[3]}`
      const scale = props.size / 100
      const stroke = props.strokeWidth * scale
      const reading = zone.value ? colors[zone.value.tone] : (props.color ?? colors.primary)
      return h(
        MColumn,
        {
          gap: 'sm',
          align: 'center',
          native: {
            ...own,
            label: own.label ?? `${props.label}: ${spoken}`,
            role: own.role ?? 'img',
          },
        },
        () => [
          h(
            'view',
            {
              ref: dial,
              identifier: props.id ? `${props.id}-dial` : undefined,
              layout: 'layers',
              width: props.size,
              height: props.size * (props.semi ? 0.58 : 1),
              accessibilityHidden: true,
            },
            [
              h('shape', {
                key: 'track',
                path: ringArc(0, 1, props.semi),
                viewBox: box,
                stroke: colors.border,
                strokeWidth: stroke,
                lineCap: 'round',
              }),
              ...gaugeBands(props.min, props.max, zones.value).map((band, index) =>
                h('shape', {
                  key: `band:${index}`,
                  path: ringArc(band.start, band.end, props.semi),
                  viewBox: box,
                  stroke: tint(band.tone),
                  strokeWidth: stroke,
                }),
              ),
              g.ratio > 0
                ? h('shape', {
                    key: 'reading',
                    identifier: props.id ? `${props.id}-reading` : undefined,
                    path: ringArc(0, g.ratio, props.semi),
                    viewBox: box,
                    stroke: reading,
                    strokeWidth: stroke,
                    lineCap: 'round',
                  })
                : null,
            ],
          ),
          h(MText, {
            text:
              (props.formatValue?.(value) ?? String(Math.round(value * 100) / 100)) + props.suffix,
            variant: 'display',
            accessibilityHidden: true,
          }),
          h(MText, {
            text: zone.value?.label ? `${props.label} · ${zone.value.label}` : props.label,
            variant: 'caption',
            accessibilityHidden: true,
          }),
        ],
      )
    }
  },
})
