import { computed, defineComponent, h, ref, watch } from 'vue'
import {
  colorHex,
  dateLocales,
  heatmapCalendar,
  heatmapColor,
  parseColor,
  resolveSpace,
  type CivilDate,
} from '@getcortexlabs/mavis-core'
import { heatmapProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { Anchored } from './anchored.js'
import { MButton } from './actions.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './text.js'
import { inkOn, useChartEntrance } from './chart-drawing.js'

const keys: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }

/**
 * A calendar of daily values, week by week. The grid is one control: the arrow keys move a day
 * at a time and a week at a time and announce the day, Return selects it, and the pointer shows
 * the day in a tooltip.
 */
export const MHeatmap = defineComponent({
  name: 'MHeatmap',
  inheritAttrs: false,
  props: heatmapProps,
  emits: { 'update:modelValue': (_date: CivilDate) => true },
  setup(props, { attrs, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const grid = useNode()
    useChartEntrance(
      grid,
      () => props.animated,
      () => theme.value,
    )
    const showData = ref(false)
    const hovered = ref<CivilDate | null>(null)
    const cursor = ref<CivilDate | null>(null)
    const cells: Record<string, NativeNode | undefined> = {}
    const palette = computed(() => {
      if (props.colors) return props.colors
      const low = parseColor(theme.value.colors.elevated) ?? parseColor('#F0EBF3')!
      const high = parseColor(theme.value.colors.primary) ?? parseColor('#B83670')!
      return [0, 0.18, 0.42, 0.7, 1].map((weight) =>
        colorHex({
          r: low.r + (high.r - low.r) * weight,
          g: low.g + (high.g - low.g) * weight,
          b: low.b + (high.b - low.b) * weight,
          a: 1,
        }),
      )
    })
    const geometry = computed(() =>
      heatmapCalendar(props.start, props.end, props.values, props.weekStartsOn),
    )
    watch([() => props.disabled, geometry], () => {
      hovered.value = null
      cursor.value = null
    })
    type Cell = (typeof geometry.value.cells)[number]
    const title = (cell: Cell) =>
      `${cell.label ?? cell.date}: ${cell.value === null ? props.missingLabel : (props.formatValue?.(cell.value) ?? String(cell.value))}`
    function choose(date: CivilDate | null) {
      const cell = geometry.value.cells.find((item) => item.date === date)
      if (!props.disabled && cell && !cell.disabled) emit('update:modelValue', cell.date)
    }
    function key(event: KeyEvent) {
      const list = geometry.value.cells
      if (props.disabled || event.mod || event.alt) return false
      const from = cursor.value ?? hovered.value ?? props.modelValue
      const index = list.findIndex((cell) => cell.date === from)
      const delta =
        event.key === 'Home'
          ? -index
          : event.key === 'End'
            ? list.length - 1 - index
            : keys[event.key]
      if (delta === undefined) return false
      const target =
        index < 0
          ? list.find((cell) => !cell.disabled)
          : list[Math.max(0, Math.min(list.length - 1, index + delta))]
      // A day that cannot be chosen is not a stop, as on the other renderers.
      if (!target || target.disabled) return true
      hovered.value = null
      cursor.value = target.date
      host.backend.announce(title(target))
      return true
    }
    return () => {
      if (!Number.isFinite(props.cellSize) || props.cellSize < 28 || props.cellSize > 80)
        throw new RangeError('Heatmap cellSize must be 28–80.')
      const { colors } = theme.value
      const own = hostAttrs('MHeatmap', { id: props.id }, attrs)
      const g = geometry.value
      const step = props.cellSize + 4
      const axisWidth = 36
      const axisHeight = 26
      const inset = 3
      const radius = Math.min(6, props.cellSize / 5)
      const words = dateLocales[props.locale]
      const shades = palette.value
      const id = (suffix: string) => (props.id ? `${props.id}-${suffix}` : undefined)
      // A month owns the column holding its first day; a short first fragment is skipped when
      // its name would run into the next month's.
      const months = g.cells
        .filter((cell, index) => index === 0 || cell.date.endsWith('-01'))
        .filter((cell, index, all) => !all[index + 1] || all[index + 1]!.column - cell.column >= 2)
      const explored = g.cells.find((cell) => cell.date === (hovered.value ?? cursor.value))
      const place = (x: number, y: number) => ({
        justifySelf: 'start',
        alignSelf: 'start',
        offsetX: x,
        offsetY: y,
      })
      return h(
        MColumn,
        {
          gap: 'md',
          native: { ...own, label: own.label ?? props.label, role: own.role ?? 'group' },
        },
        () => [
          h(MText, { text: props.label, variant: 'heading' }),
          h('scroll', { scroll: 'x', direction: 'row' }, [
            h(
              'press',
              {
                ref: grid,
                identifier: id('grid'),
                layout: 'layers',
                width: axisWidth + g.columns * step + inset * 2,
                height: axisHeight + 7 * step + inset * 2,
                shrink: 0,
                focusColor: colors.primary,
                disabled: props.disabled || undefined,
                role: 'group',
                label: explored ? `${props.label}. ${title(explored)}` : props.label,
                onKey: key,
                onPress: () => choose(hovered.value ?? cursor.value),
                onBlur: () => {
                  cursor.value = null
                },
                onHover: (inside: boolean) => {
                  if (!inside) hovered.value = null
                },
              },
              [
                ...months.map((cell) =>
                  h(MText, {
                    key: `month-${cell.date}`,
                    text: words.months[Number(cell.date.slice(5, 7)) - 1]!.slice(0, 3),
                    variant: 'caption',
                    tone: 'muted',
                    accessibilityHidden: true,
                    native: place(axisWidth + cell.column * step + inset, 0),
                  }),
                ),
                ...Array.from({ length: 7 }, (_, row) =>
                  h(
                    'view',
                    {
                      key: `weekday-${row}`,
                      direction: 'column',
                      justify: 'center',
                      width: axisWidth - 4,
                      height: props.cellSize,
                      accessibilityHidden: true,
                      ...place(0, axisHeight + row * step + inset),
                    },
                    [
                      h(MText, {
                        text: words.weekdays[(props.weekStartsOn + row) % 7]!.slice(0, 3),
                        variant: 'caption',
                        tone: 'muted',
                        wrap: false,
                      }),
                    ],
                  ),
                ),
                ...g.cells.map((cell) => {
                  const selected = props.modelValue === cell.date
                  const active = cursor.value === cell.date
                  const color = heatmapColor(cell.value, g.max, shades)
                  const fill = color === 'transparent' ? undefined : color
                  const ink = fill ? inkOn(fill, colors.text) : colors.text
                  return h(
                    'view',
                    {
                      key: cell.date,
                      ref: (node: unknown) => {
                        cells[cell.date] = (node ?? undefined) as NativeNode | undefined
                      },
                      identifier: id(cell.date),
                      layout: 'layers',
                      width: props.cellSize,
                      height: props.cellSize,
                      radius,
                      backgroundColor: fill,
                      borderWidth: selected || active ? 2 : cell.missing ? 1 : 0,
                      borderColor: selected ? ink : active ? colors.primary : colors.border,
                      opacity: cell.disabled ? 0.45 : undefined,
                      accessibilityHidden: true,
                      ...place(
                        axisWidth + cell.column * step + inset,
                        axisHeight + cell.row * step + inset,
                      ),
                      onHover: (inside: boolean) => {
                        if (inside && !props.disabled && !cell.disabled) hovered.value = cell.date
                        else if (!inside && hovered.value === cell.date) hovered.value = null
                      },
                    },
                    selected || cell.missing
                      ? [
                          h('text', {
                            text: selected ? '✓' : '·',
                            fontSize: 12,
                            color: ink,
                            textAlign: 'center',
                            maxLines: 1,
                            alignSelf: 'center',
                            justifySelf: 'center',
                            accessibilityHidden: true,
                          }),
                        ]
                      : [],
                  )
                }),
              ],
            ),
          ]),
          h(MRow, { gap: 'sm', align: 'center', justify: 'between', wrap: true }, () => [
            h(MRow, { gap: 'xs', align: 'center' }, () => [
              h(MText, { text: props.lessLabel, variant: 'caption', tone: 'muted' }),
              ...shades.map((shade, index) =>
                h(MBox, {
                  key: index,
                  width: 12,
                  height: 12,
                  radius: 3,
                  backgroundColor: shade,
                  accessibilityHidden: true,
                }),
              ),
              h(MText, { text: props.moreLabel, variant: 'caption', tone: 'muted' }),
            ]),
            h(MButton, {
              text: props.dataLabel,
              variant: 'ghost',
              size: 'sm',
              onClick: () => {
                showData.value = !showData.value
              },
            }),
          ]),
          showData.value
            ? h(MColumn, { gap: 'xs' }, () =>
                g.cells.map((cell) =>
                  h(MButton, {
                    key: cell.date,
                    text: title(cell),
                    variant: props.modelValue === cell.date ? 'secondary' : 'ghost',
                    disabled: props.disabled || cell.disabled,
                    onClick: () => choose(cell.date),
                  }),
                ),
              )
            : null,
          h(
            Anchored,
            {
              open: Boolean(explored),
              anchor: () => (explored ? cells[explored.date] : undefined),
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
              explored
                ? h(
                    'view',
                    {
                      paddingX: resolveSpace(theme.value, 'sm'),
                      paddingY: resolveSpace(theme.value, 'xs'),
                      radius: theme.value.radius.md,
                      backgroundColor: colors.elevated,
                      borderWidth: 1,
                      borderColor: colors.border,
                      accessibilityHidden: true,
                    },
                    [h(MText, { text: title(explored), variant: 'caption' })],
                  )
                : null,
          ),
        ],
      )
    }
  },
})
