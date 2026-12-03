import { computed, defineComponent, h, ref, watch } from 'vue'
import {
  chartEmphasis,
  chartGeometry,
  chartInk,
  choiceKey,
  resolveSpace,
  type ChartPoint,
  type ChartSelection,
  type ChoiceValue,
} from '@getcortexlabs/mavis-core'
import { chartProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { Anchored } from './anchored.js'
import { MButton } from './actions.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MReveal } from './MReveal.js'
import { MText } from './text.js'
import { circles, rectangles, useChartEntrance, useFrameWidth } from './chart-drawing.js'

type Spot = { category: number; series: number }

/**
 * Line and grouped bar charts from the geometry the Web and mobile renderers share. The plot
 * is one control: the arrow keys move between points and announce them, Return selects, and
 * the pointer previews a category with a tooltip above it.
 */
export const MChart = defineComponent({
  name: 'MChart',
  inheritAttrs: false,
  props: chartProps,
  emits: {
    'update:modelValue': (_selection: ChartSelection | null) => true,
    'update:hiddenSeries': (_keys: ChoiceValue[]) => true,
  },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const plot = useNode()
    const drawing = useNode()
    const width = useFrameWidth(plot)
    useChartEntrance(
      drawing,
      () => props.animated,
      () => theme.value,
    )
    // The hover areas of the categories: what the tooltip is placed beside.
    const columns: (NativeNode | undefined)[] = []
    const dataOpen = ref(props.showData)
    watch(
      () => props.showData,
      (value) => {
        dataOpen.value = value
      },
    )
    const all = computed(() => chartGeometry(props.categories, props.series, props.domain))
    const visible = computed(() =>
      props.series.filter((series) => !props.hiddenSeries.includes(series.key)),
    )
    const geometry = computed(() => ({
      ...all.value,
      series: all.value.series.filter((series) => !props.hiddenSeries.includes(series.key)),
    }))
    const locate = (value: ChartSelection | null): Spot | null => {
      if (!value) return null
      const category = props.categories.findIndex((item) => item.key === value.category)
      const series = visible.value.findIndex((item) => item.key === value.series)
      return category < 0 || series < 0 ? null : { category, series }
    }
    const selected = computed(() => locate(props.modelValue))
    // The pointer and the keyboard explore; only Return or a click selects.
    const hovered = ref<Spot | null>(null)
    const cursor = ref<Spot | null>(null)
    const explored = computed(() => hovered.value ?? cursor.value)
    const presented = computed(() => explored.value ?? selected.value)
    watch(
      [geometry, () => props.type, () => props.disabled, () => props.modelValue],
      () => {
        hovered.value = null
        cursor.value = null
      },
      { flush: 'sync' },
    )
    const format = (value: number | null | undefined) =>
      value == null ? props.missingLabel : (props.formatValue?.(value) ?? String(value))
    const colors = computed(() => {
      const { colors } = theme.value
      const palette = [
        colors.primary,
        colors.accent,
        colors.success,
        colors.warning,
        colors.danger,
        colors.muted,
        colors.text,
        colors.border,
      ]
      return visible.value.map(
        (series) => series.color ?? palette[props.series.indexOf(series) % palette.length]!,
      )
    })
    const describe = (spot: Spot) => {
      const series = visible.value[spot.series]!
      return `${props.categories[spot.category]!.label} · ${series.label}: ${format(series.values[spot.category])}`
    }
    const summary = computed(() =>
      presented.value ? describe(presented.value) : (props.description ?? props.label),
    )
    function choose(spot: Spot | null) {
      if (props.disabled || !spot) return
      const category = props.categories[spot.category]
      const series = visible.value[spot.series]
      if (category && series)
        emit('update:modelValue', { category: category.key, series: series.key })
    }
    /** The series a category is read in: the one being explored, else one with a value. */
    function seriesAt(category: number) {
      const current = (explored.value ?? selected.value)?.series
      if (current !== undefined && current < visible.value.length) return current
      const found = geometry.value.series.findIndex((series) => series.points[category])
      return Math.max(0, found)
    }
    function key(event: KeyEvent) {
      const count = props.categories.length
      if (props.disabled || !count || !visible.value.length) return false
      const from = cursor.value ?? hovered.value ?? selected.value
      const last = { category: count - 1, series: visible.value.length - 1 }
      const clamp = (spot: Spot) => ({
        category: Math.max(0, Math.min(last.category, spot.category)),
        series: Math.max(0, Math.min(last.series, spot.series)),
      })
      const moves: Record<string, (spot: Spot) => Spot> = {
        ArrowRight: (spot) => ({ ...spot, category: spot.category + 1 }),
        ArrowLeft: (spot) => ({ ...spot, category: spot.category - 1 }),
        ArrowDown: (spot) => ({ ...spot, series: spot.series + 1 }),
        ArrowUp: (spot) => ({ ...spot, series: spot.series - 1 }),
        Home: (spot) => ({ ...spot, category: 0 }),
        End: (spot) => ({ ...spot, category: last.category }),
      }
      const move = moves[event.key]
      if (!move || event.mod || event.alt) return false
      const next = from ? clamp(move(from)) : { category: 0, series: 0 }
      hovered.value = null
      cursor.value = next
      host.backend.announce(describe(next))
      return true
    }

    function marks(plotWidth: number) {
      const height = props.height
      const g = geometry.value
      const x = (point: ChartPoint) => point.x * plotWidth
      const y = (point: ChartPoint) => 8 + point.y * (height - 16)
      const zero = 8 + g.zero * (height - 16)
      const count = g.series[0]?.points.length ?? 0
      const group = (plotWidth / Math.max(1, count)) * 0.7
      const bar = group / Math.max(1, g.series.length)
      const rest = chartEmphasis(g, presented.value)
      const focus = presented.value
      const { colors: palette } = theme.value
      const grid = g.ticks
        .map((_, index) => {
          const at = 8 + ((height - 16) * index) / 4
          return `M 0 ${at} H ${plotWidth}`
        })
        .join(' ')
      const shapes = [
        h('shape', {
          key: 'grid',
          path: grid,
          stroke: palette.border,
          strokeWidth: 1,
          dash: [3, 6],
          accessibilityHidden: true,
        }),
      ]
      g.series.forEach((series, index) => {
        const color = colors.value[index]!
        const points = series.points.filter((point): point is ChartPoint => Boolean(point))
        const focused = focus?.series === index ? series.points[focus.category] : null
        if (props.type === 'bar') {
          const box = (point: ChartPoint) => ({
            x: x(point) - group / 2 + index * bar,
            y: Math.min(y(point), zero),
            width: bar * 0.82,
            height: Math.max(1, Math.abs(zero - y(point))),
          })
          shapes.push(
            h('shape', {
              key: `bars:${index}`,
              identifier: props.id ? `${props.id}-series-${index}` : undefined,
              path: rectangles(points.map(box)),
              fill: color,
              opacity: chartInk.bar(focus ? 0 : 1),
              accessibilityHidden: true,
            }),
          )
          if (focused)
            shapes.push(
              h('shape', {
                key: `bar:${index}`,
                path: rectangles([box(focused)]),
                fill: color,
                accessibilityHidden: true,
              }),
            )
          return
        }
        let path = ''
        let open = false
        for (const point of series.points) {
          if (!point) {
            open = false
            continue
          }
          path += `${open ? ' L' : `${path ? ' ' : ''}M`} ${x(point)} ${y(point)}`
          open = true
        }
        const opacity = chartInk.line(rest.series[index] ?? 1)
        shapes.push(
          h('shape', {
            key: `line:${index}`,
            identifier: props.id ? `${props.id}-series-${index}` : undefined,
            path,
            stroke: color,
            strokeWidth: chartInk.stroke(rest.lift[index] ?? 0),
            lineCap: 'round',
            lineJoin: 'round',
            opacity,
            accessibilityHidden: true,
          }),
          h('shape', {
            key: `points:${index}`,
            path: circles(
              points.map((point) => ({ x: x(point), y: y(point) })),
              chartInk.radius(0),
            ),
            fill: color,
            stroke: palette.surface,
            strokeWidth: 2,
            opacity,
            accessibilityHidden: true,
          }),
        )
        if (focused)
          shapes.push(
            h('shape', {
              key: `point:${index}`,
              path: circles([{ x: x(focused), y: y(focused) }], chartInk.radius(1)),
              fill: color,
              stroke: palette.surface,
              strokeWidth: 2,
              accessibilityHidden: true,
            }),
          )
      })
      return shapes
    }

    return () => {
      if (!props.label.trim()) throw new TypeError('Chart requires a label.')
      if (!Number.isFinite(props.height) || props.height < 120 || props.height > 800)
        throw new RangeError('Chart height must be between 120 and 800.')
      if (!['line', 'bar'].includes(props.type))
        throw new TypeError('Chart type must be line or bar.')
      const domain = all.value
      const { colors: palette } = theme.value
      const own = hostAttrs('MChart', { id: props.id }, attrs)
      const hasData = geometry.value.series.some((series) => series.points.some(Boolean))
      const count = props.categories.length
      const tip = explored.value
      const id = (suffix: string) => (props.id ? `${props.id}-${suffix}` : undefined)
      return h(
        MColumn,
        {
          gap: 'md',
          native: { ...own, label: own.label ?? props.label, role: own.role ?? 'group' },
        },
        () => [
          h(MColumn, { gap: 'xs' }, () => [
            h(MText, { text: props.label, as: 'h2', variant: 'heading' }),
            props.description
              ? h(MText, { text: props.description, tone: 'muted', variant: 'caption' })
              : null,
          ]),
          h(MRow, { gap: 'xs', wrap: true }, () =>
            props.series.map((series) => {
              const shown = !props.hiddenSeries.includes(series.key)
              return h(
                MButton,
                {
                  key: choiceKey(series.key),
                  text: series.label,
                  variant: shown ? 'secondary' : 'ghost',
                  size: 'sm',
                  disabled: props.disabled,
                  onClick: () => {
                    if (!props.disabled)
                      emit(
                        'update:hiddenSeries',
                        shown
                          ? [...props.hiddenSeries, series.key]
                          : props.hiddenSeries.filter((key) => key !== series.key),
                      )
                  },
                },
                {
                  leading: () =>
                    h(MBox, {
                      width: 8,
                      height: 8,
                      radius: 'full',
                      backgroundColor: shown
                        ? colors.value[visible.value.indexOf(series)]
                        : palette.border,
                      accessibilityHidden: true,
                    }),
                },
              )
            }),
          ),
          h(MRow, { gap: 'xs', align: 'stretch' }, () => [
            h(MColumn, { justify: 'between', width: 56, shrink: 0, height: props.height }, () =>
              [...domain.ticks].reverse().map((value, index) =>
                h(MText, {
                  key: index,
                  text: format(value),
                  variant: 'caption',
                  tone: 'muted',
                  align: 'right',
                  accessibilityHidden: true,
                }),
              ),
            ),
            hasData
              ? h(
                  'press',
                  {
                    ref: plot,
                    identifier: id('plot'),
                    layout: 'layers',
                    grow: 1,
                    shrink: 1,
                    width: 0,
                    height: props.height,
                    focusColor: palette.primary,
                    disabled: props.disabled || undefined,
                    role: 'group',
                    label: `${props.label}. ${summary.value}`,
                    onKey: key,
                    onPress: () => choose(explored.value),
                    onBlur: () => {
                      cursor.value = null
                    },
                    onHover: (inside: boolean) => {
                      if (!inside) hovered.value = null
                    },
                  },
                  [
                    h(
                      'view',
                      { ref: drawing, layout: 'layers', passthrough: true },
                      width.value > 0 ? marks(width.value) : [],
                    ),
                    h(
                      'view',
                      { direction: 'row', align: 'stretch', accessibilityHidden: true },
                      props.categories.map((category, index) =>
                        h('view', {
                          key: choiceKey(category.key),
                          ref: (node: unknown) => {
                            columns[index] = (node ?? undefined) as NativeNode | undefined
                          },
                          identifier: id(`column-${index}`),
                          grow: 1,
                          shrink: 1,
                          width: 0,
                          onHover: (inside: boolean) => {
                            if (inside && !props.disabled)
                              hovered.value = { category: index, series: seriesAt(index) }
                            else if (!inside && hovered.value?.category === index)
                              hovered.value = null
                          },
                        }),
                      ),
                    ),
                  ],
                )
              : h(
                  MColumn,
                  { grow: 1, width: 0, height: props.height, justify: 'center', align: 'center' },
                  () => h(MText, { text: props.emptyLabel, tone: 'muted' }),
                ),
          ]),
          count
            ? h(MRow, { justify: 'between', gap: 'sm' }, () => [
                h(MText, {
                  text: props.categories[0]!.label,
                  variant: 'caption',
                  tone: 'muted',
                }),
                count > 1
                  ? h(MText, {
                      text: props.categories[count - 1]!.label,
                      variant: 'caption',
                      tone: 'muted',
                      align: 'right',
                    })
                  : null,
              ])
            : null,
          h(MText, { text: summary.value, weight: '600', native: { role: 'status' } }),
          h(MRow, { gap: 'sm', wrap: true }, () => [
            h(MButton, {
              text: dataOpen.value ? props.hideDataLabel : props.showDataLabel,
              icon: 'table-2',
              variant: 'ghost',
              onClick: () => {
                dataOpen.value = !dataOpen.value
              },
            }),
            selected.value
              ? h(MButton, {
                  text: props.clearLabel,
                  variant: 'ghost',
                  disabled: props.disabled,
                  onClick: () => {
                    if (!props.disabled) emit('update:modelValue', null)
                  },
                })
              : null,
          ]),
          h(MReveal, { show: dataOpen.value, gap: 'sm' }, () =>
            props.categories.map((category, index) =>
              h(
                MColumn,
                {
                  key: choiceKey(category.key),
                  gap: 'xs',
                  padding: 'sm',
                  radius: 'md',
                  backgroundColor: palette.surface,
                },
                () => [
                  h(MText, { text: category.label, weight: '600' }),
                  ...props.series.map((series) =>
                    h(MText, {
                      key: choiceKey(series.key),
                      text: `${series.label}: ${format(series.values[index])}`,
                      variant: 'caption',
                      tone: 'muted',
                    }),
                  ),
                ],
              ),
            ),
          ),
          h(
            Anchored,
            {
              open: Boolean(tip && hasData && !props.disabled),
              anchor: () => (tip ? columns[tip.category] : undefined),
              placement: 'top-start',
              trap: false,
              modal: false,
              identifier: id('tooltip'),
              onDismiss: () => {
                hovered.value = null
                cursor.value = null
              },
            },
            () =>
              tip
                ? h(
                    'view',
                    {
                      direction: 'column',
                      gap: resolveSpace(theme.value, 'xs'),
                      paddingX: resolveSpace(theme.value, 'sm'),
                      paddingY: resolveSpace(theme.value, 'xs'),
                      radius: theme.value.radius.md,
                      backgroundColor: palette.elevated,
                      borderWidth: 1,
                      borderColor: palette.border,
                      accessibilityHidden: true,
                    },
                    [
                      h(MText, {
                        text: props.categories[tip.category]?.label ?? '',
                        weight: '600',
                        variant: 'caption',
                      }),
                      ...visible.value.map((series, index) =>
                        h(MRow, { key: choiceKey(series.key), gap: 'xs', align: 'center' }, () => [
                          h(MBox, {
                            width: 8,
                            height: 8,
                            radius: 'full',
                            backgroundColor: colors.value[index],
                          }),
                          h(MText, {
                            text: `${series.label}: ${format(series.values[tip.category])}`,
                            variant: 'caption',
                            weight: index === tip.series ? '600' : undefined,
                          }),
                        ]),
                      ),
                    ],
                  )
                : null,
          ),
        ],
      )
    }
  },
})
