import { useReducedMotion, type MotionPreference } from './reduced-motion.js'
import {
  computed,
  defineComponent,
  h,
  markRaw,
  mergeProps,
  nextTick,
  onScopeDispose,
  ref,
  useId,
  watch,
  type Component,
} from '@vue/runtime-core'
import {
  treeSelectRows,
  visibleTreeSelection,
  toggleTreeSelection,
  masonryLayout,
  heatmapCalendar,
  heatmapColor,
  updateNotifications,
  uniqueAdvanced,
  type MavisNotification,
} from '../advanced-collections.js'
import { createMotionSurface, type MotionGradient, type MotionPlayback } from '../experimental.js'
import { componentMotion, momentMotion } from '../motion.js'
import { emphasisMotion, heatmapWave } from '../chart-motion.js'
import { useChartEntrance } from './chart-motion.js'
import { resolveSpace } from '../theme/resolve.js'
import { dateLocales, type CivilDate } from '../date.js'
import { parseColor, colorHex } from '../creative-controls.js'
import {
  treeSelectProps,
  masonryProps,
  heatmapProps,
  notificationCenterProps,
} from './advanced-props.js'
import {
  useComponentLayoutWith,
  useComponentMoment,
  useComponentState,
  useRemovalLayout,
} from './component-motion.js'
import {
  arrivalFrames,
  createAttentionIcon,
  createStatusDot,
  createWorkspaceCell,
} from './workspace-motion.js'
import { pill } from './pill.js'
import { useMavisTheme } from './theme.js'
import type { MavisTheme } from '../theme/types.js'
import { createSelectionMark, useSettled } from './collection-motion.js'
import { momentStagger } from '../motion.js'
export interface AdvancedUI {
  Box: Component
  Column: Component
  Row: Component
  Stack: Component
  Card: Component
  Text: Component
  Button: Component
  Input: Component
  Checkbox: Component
  Slider: Component
  Popover: Component
  Segmented: Component
  Image: Component
  Host: Component
  Measure: Component
  Canvas: Component
  Cell: Component
  Scroll: Component
  Gesture: Component
  Sight: Component
}
export interface AdvancedFocus {
  focus(id?: string): void
}
const web = (platform: string, attrs: Record<string, unknown>) => (platform === 'web' ? attrs : {})
export function createAdvancedPaint(ui: Pick<AdvancedUI, 'Box'>) {
  return defineComponent({
    props: {
      color: { type: String, required: true },
      animated: Boolean,
      revealed: { type: Boolean, default: true },
      play: Boolean,
      delay: { type: Number, default: 0 },
      raised: Boolean,
      selected: Boolean,
    },
    setup(props, { slots }) {
      const surface = markRaw(createMotionSurface()),
        { theme } = useMavisTheme()
      let playback: MotionPlayback | undefined
      const rest = () => (props.raised ? 1.12 : 1)
      onScopeDispose(
        surface.use((owner) => {
          let paint: MotionGradient | undefined
          owner.set({ opacity: props.revealed ? 1 : 0, scale: props.revealed ? rest() : 0.55 })
          const stop = watch(
            () => [props.color, props.animated],
            () => {
              if (!/^#[\da-f]{6}$/i.test(props.color)) {
                paint?.dispose()
                paint = undefined
                return
              }
              if (!owner.supports('gradient')) return
              const colors = [props.color, props.color]
              if (!paint) paint = owner.gradient({ type: 'linear', colors, angle: 0 })
              else if (props.animated)
                paint.animate({ colors }, componentMotion(theme.value, 'data'))
              else {
                paint.stop()
                paint.set({ colors })
              }
            },
            { immediate: true },
          )
          return () => {
            stop()
            playback?.stop()
            paint?.dispose()
          }
        }),
      )
      // The entrance wave and the pointer lift are decoration; the cell's control never moves.
      watch(
        () => props.revealed,
        (revealed) => {
          if (!surface.available) return
          playback?.stop()
          if (revealed && props.play && props.animated) {
            const { transition } = momentMotion(theme.value, 'arrive')
            surface.set({ opacity: 0, scale: 0.55 })
            playback = surface.animate(
              { opacity: [0, 1], scale: [0.55, rest()] },
              { ...transition, delay: props.delay },
            )
          } else surface.set({ opacity: revealed ? 1 : 0, scale: revealed ? rest() : 0.55 })
        },
      )
      watch(
        () => props.raised,
        () => {
          if (!surface.available || !props.revealed) return
          if (props.animated)
            playback = surface.animate({ scale: rest() }, emphasisMotion(theme.value))
          else surface.set({ scale: rest() })
        },
      )
      watch(
        () => props.selected,
        (selected) => {
          if (!selected || !surface.available || !props.revealed || !props.animated) return
          const lift = (1 - theme.value.motion.pressScale) * 5
          playback = surface.animate(
            { scale: [rest(), rest() * (1 + lift * 2), rest()] },
            momentMotion(theme.value, 'bump').transition,
          )
        },
      )
      return () =>
        h(
          ui.Box,
          {
            motionSurface: surface,
            backgroundColor: props.color,
            radius: 'sm',
            width: '100%',
            height: '100%',
          },
          slots,
        )
    },
  })
}
export function createTreeSelect(
  ui: Pick<
    AdvancedUI,
    'Box' | 'Column' | 'Row' | 'Button' | 'Checkbox' | 'Input' | 'Popover' | 'Text'
  > & {
    Icon: Component
    /** The renderer's reduced-motion reading; arriving rows are skipped under it. */
    reduced?: MotionPreference
  },
  platform: 'web' | 'native',
) {
  const Mark = createSelectionMark(ui)
  const Chevron = defineComponent({
    props: { expanded: Boolean },
    setup(props, { attrs }) {
      const surface = useComponentState(() => ({ rotate: props.expanded ? 90 : 0 }), 'feedback')
      return () =>
        h(
          ui.Button,
          { ...attrs, variant: 'ghost', size: 'sm' },
          {
            leading: () =>
              h(ui.Icon, {
                name: 'chevron-right',
                size: 16,
                motionSurface: surface,
                accessibilityHidden: true,
              }),
          },
        )
    },
  })
  const Row = defineComponent({
    name: 'MTreeSelectRow',
    props: { animated: Boolean, order: { type: Number, default: 0 } },
    setup(props, { slots }) {
      const reduced = useReducedMotion(ui.reduced)
      const { theme } = useMavisTheme()
      const surface = markRaw(createMotionSurface())
      onScopeDispose(
        surface.use((owner) => {
          // Moving existing options across newly inserted ones lets a different control
          // intercept a click mid-expansion. New rows settle into their final boxes, one after
          // another, from just under the parent that revealed them.
          const entry =
            props.animated && !reduced()
              ? owner.animate(
                  { opacity: [0, 1], y: [-6, 0] },
                  {
                    ...componentMotion(theme.value, 'overlay'),
                    delay: momentStagger(theme.value, props.order, 5),
                  },
                )
              : undefined
          return watch(
            () => props.animated,
            (animated) => {
              if (!animated) {
                entry?.stop()
                owner.set({ opacity: 1, y: 0 })
              }
            },
          )
        }),
      )
      return () =>
        h(ui.Box, { motionSurface: surface }, () =>
          h(ui.Row, { gap: 'xs', align: 'center' }, slots),
        )
    },
  })
  return defineComponent({
    name: 'MTreeSelect',
    inheritAttrs: false,
    props: treeSelectProps,
    emits: {
      'update:modelValue': (_v: string[]) => true,
      'update:expanded': (_v: string[]) => true,
    },
    setup(props, { attrs, emit }) {
      const open = ref(false),
        query = ref(''),
        rows = computed(() => treeSelectRows(props.nodes)),
        visible = computed(() => visibleTreeSelection(rows.value, props.expanded, query.value))
      const mutable = (id: string) =>
        rows.value.some((r) => r.node.id === id && !r.disabled && r.node.selectable !== false)
      function choose(id: string) {
        if (props.disabled) return
        emit(
          'update:modelValue',
          toggleTreeSelection(props.nodes, props.modelValue, id, props.multiple),
        )
        if (!props.multiple) open.value = false
      }
      watch(
        () => props.disabled,
        (v) => {
          if (v) open.value = false
        },
      )
      // A row that collapses or filters away fades where it was; the rows that stay take their new
      // places at once, so a target never slides under the pointer.
      const fading = useRemovalLayout(
        () => [
          ':search',
          ...visible.value.map((row) => row.node.id),
          ...(visible.value.length ? [] : [':empty']),
          ':clear',
        ],
        {
          kind: 'still',
          focus: true,
          // Native layout rejects the per-axis overrides needed for stationary siblings
          // (rafaelaugustos/jolt#710). Keep focus handoff even without an exit snapshot.
          enabled: () => platform === 'web' && props.animated && open.value,
        },
      )
      let shown = new Set<string>()
      return () => {
        if (!props.multiple && props.modelValue.length > 1)
          throw new RangeError('Single TreeSelect accepts at most one selected ID.')
        // Rows that appear in this render arrive in order; rows that stayed keep their place.
        const previous = open.value ? shown : new Set<string>()
        let arriving = 0
        const order = new Map<string, number>()
        for (const row of visible.value)
          if (!previous.has(row.node.id)) order.set(row.node.id, arriving++)
        shown = open.value ? new Set(visible.value.map((row) => row.node.id)) : new Set()
        const selected = props.modelValue.map(
          (id) => rows.value.find((r) => r.node.id === id)?.node.label ?? id,
        )
        return h(
          ui.Column,
          mergeProps(attrs, {
            id: props.id,
            gap: 'sm',
            ...web(platform, { class: 'm-tree-select' }),
          }),
          () => [
            h(ui.Text, { text: props.label, variant: 'body', weight: '600' }),
            h(
              ui.Popover,
              {
                open: open.value,
                'onUpdate:open': (v: boolean) => (open.value = v),
                label: props.label,
                triggerLabel: selected.join(', ') || props.placeholder,
                disabled: props.disabled,
                width: 360,
              },
              () =>
                h(ui.Column, { gap: 'sm', motionRegion: fading }, () => [
                  h(ui.Input, {
                    label: props.searchLabel,
                    modelValue: query.value,
                    'onUpdate:modelValue': (v: string) => (query.value = v),
                    disabled: props.disabled,
                  }),
                  ...visible.value.map((row) =>
                    h(
                      Row,
                      {
                        key: row.node.id,
                        animated: props.animated,
                        order: order.get(row.node.id) ?? 0,
                      },
                      () => [
                        row.depth
                          ? h(ui.Box, { width: row.depth * 16, accessibilityHidden: true })
                          : null,
                        row.node.children?.length
                          ? h(Chevron, {
                              expanded: !!query.value || props.expanded.includes(row.node.id),
                              accessibilityLabel: `${query.value || props.expanded.includes(row.node.id) ? props.collapseLabel : props.expandLabel}: ${row.node.label}`,
                              disabled: props.disabled || !!query.value,
                              ...web(platform, {
                                'aria-expanded':
                                  !!query.value || props.expanded.includes(row.node.id),
                              }),
                              onClick: () => {
                                if (props.disabled) return
                                emit(
                                  'update:expanded',
                                  props.expanded.includes(row.node.id)
                                    ? props.expanded.filter((id) => id !== row.node.id)
                                    : [...props.expanded, row.node.id],
                                )
                              },
                            })
                          : h(ui.Box, { width: 24 }),
                        props.multiple
                          ? h(ui.Checkbox, {
                              label: row.node.label,
                              modelValue: props.modelValue.includes(row.node.id),
                              disabled:
                                props.disabled || row.disabled || row.node.selectable === false,
                              'onUpdate:modelValue': () => choose(row.node.id),
                            })
                          : h(ui.Button, {
                              text: row.node.label,
                              variant: props.modelValue.includes(row.node.id)
                                ? 'secondary'
                                : 'ghost',
                              disabled:
                                props.disabled || row.disabled || row.node.selectable === false,
                              ...(platform === 'native'
                                ? {
                                    accessibilityState: props.modelValue.includes(row.node.id)
                                      ? 'selected'
                                      : '',
                                  }
                                : {}),
                              ...web(platform, {
                                'aria-pressed': props.modelValue.includes(row.node.id),
                              }),
                              onClick: () => choose(row.node.id),
                            }),
                        !props.multiple
                          ? h(Mark, { selected: props.modelValue.includes(row.node.id) })
                          : null,
                      ],
                    ),
                  ),
                  !visible.value.length
                    ? h(ui.Text, { text: props.emptyLabel, tone: 'muted' })
                    : null,
                  h(ui.Button, {
                    text: props.clearLabel,
                    variant: 'ghost',
                    disabled: props.disabled || !props.modelValue.some(mutable),
                    onClick: () => {
                      if (!props.disabled)
                        emit(
                          'update:modelValue',
                          props.modelValue.filter((id) => !mutable(id)),
                        )
                    },
                  }),
                ]),
            ),
          ],
        )
      }
    },
  })
}
/** A masonry tile's first sight falls in reading order, top to bottom, like a curtain. */
function masonryWave(order: number, theme: Readonly<MavisTheme>) {
  return Math.min(order, 12) * Math.round(theme.motion.enterDuration / 3)
}
function createMasonryTile(ui: Pick<AdvancedUI, 'Box'>, platform: 'web' | 'native') {
  return defineComponent({
    name: 'MavisMasonryTile',
    props: {
      revealed: { type: Boolean, default: true },
      play: Boolean,
      appear: Boolean,
      delay: { type: Number, default: 0 },
    },
    setup(props, { slots }) {
      const { theme } = useMavisTheme()
      const surface = markRaw(createMotionSurface())
      let playback: MotionPlayback | undefined
      function rise(delay: number) {
        if (!surface.available) return
        const { transition } = momentMotion(theme.value, 'arrive')
        playback = surface.animate(arrivalFrames(theme.value, 'below', 2.5), {
          ...transition,
          ...(delay ? { delay } : {}),
        })
      }
      onScopeDispose(
        surface.use((owner) => {
          if (props.appear) rise(0)
          else owner.set({ opacity: props.revealed ? 1 : 0, y: 0, scale: 1 })
          return () => playback?.stop()
        }),
      )
      watch(
        () => props.revealed,
        (revealed) => {
          if (!surface.available) return
          playback?.stop()
          if (revealed && props.play) rise(props.delay)
          else surface.set({ opacity: revealed ? 1 : 0, y: 0, scale: 1 })
        },
      )
      function settle() {
        playback?.stop()
        if (surface.available) surface.set({ opacity: 1, y: 0, scale: 1 })
      }
      return () =>
        h(
          ui.Box,
          {
            motionSurface: surface,
            ...web(platform, { onFocusin: settle, 'data-masonry-tile': '' }),
          },
          slots,
        )
    },
  })
}
export function createMasonry(
  ui: Pick<AdvancedUI, 'Box' | 'Canvas' | 'Cell' | 'Host' | 'Measure' | 'Sight' | 'Text'>,
  platform: 'web' | 'native',
) {
  const Tile = createMasonryTile(ui, platform)
  return defineComponent({
    name: 'MMasonry',
    inheritAttrs: false,
    props: masonryProps,
    setup(props, { attrs, slots }) {
      const width = ref(props.minColumnWidth),
        heights = ref(new Map<string, number>()),
        { theme } = useMavisTheme(),
        settled = useSettled(),
        entrance = useChartEntrance(() => props.animated)
      const layout = computed(() =>
        masonryLayout(
          props.items,
          width.value,
          props.minColumnWidth,
          resolveSpace(theme.value, props.gap),
          props.columns,
          heights.value,
        ),
      )
      let measured = false
      // Tiles glide to their new places and a removed tile fades out where it was.
      const region = useRemovalLayout(
        () =>
          layout.value.placements.map(({ id, x, y, width, height }) => [id, x, y, width, height]),
        {
          enabled: () => props.animated && measured,
          identity: (placement) => (placement as unknown[])[0],
          focus: true,
        },
      )
      watch(
        width,
        () => {
          measured = width.value > 0
        },
        { flush: 'post' },
      )
      watch(
        () => props.items,
        () => {
          const next = new Map(heights.value)
          for (const id of next.keys())
            if (!props.items.some((item) => item.id === id)) next.delete(id)
          heights.value = next
        },
      )
      function measure(id: string, height: number) {
        if (
          height >= 0 &&
          Number.isFinite(height) &&
          Math.abs((heights.value.get(id) ?? -1) - height) > 0.5
        )
          heights.value = new Map(heights.value).set(id, height)
      }
      let shown = new Set<string>()
      return () => {
        const placements = layout.value.placements
        const order = new Map(
          [...placements]
            .sort((a, b) => a.y - b.y || a.x - b.x)
            .map((item, index) => [item.id, index]),
        )
        const previous = shown
        shown = new Set(props.items.map((item) => item.id))
        const joining = (id: string) =>
          settled.value && props.animated && entrance.revealed.value && !previous.has(id)
        return h(
          ui.Host,
          mergeProps(attrs, {
            id: props.id,
            label: props.label,
            ...web(platform, { class: 'm-masonry' }),
          }),
          () =>
            h(
              ui.Measure,
              {
                onWidth: (v: number) => {
                  if (Math.abs(width.value - v) > 0.5) width.value = v
                },
              },
              () =>
                h(ui.Sight, { onSight: entrance.sight }, () =>
                  h(ui.Box, () => [
                    !props.items.length
                      ? h(ui.Text, { key: 'empty', text: props.emptyLabel, tone: 'muted' })
                      : null,
                    // The canvas stays while it empties, so the last tile can leave too.
                    h(
                      ui.Canvas,
                      { key: 'canvas', height: layout.value.height, motionRegion: region },
                      () =>
                        placements.map((item, index) =>
                          h(
                            ui.Cell,
                            {
                              ...item,
                              key: item.id,
                              measure: true,
                              height: undefined,
                              onHeight: (height: number) => measure(item.id, height),
                            },
                            () =>
                              h(
                                Tile,
                                {
                                  revealed: entrance.revealed.value,
                                  play: entrance.play,
                                  appear: joining(item.id),
                                  delay: masonryWave(order.get(item.id) ?? index, theme.value),
                                },
                                () =>
                                  slots.item?.({
                                    item: props.items[index],
                                    index,
                                    width: item.width,
                                  }) ?? h(ui.Text, { text: item.id }),
                              ),
                          ),
                        ),
                    ),
                  ]),
                ),
            ),
        )
      }
    },
  })
}
export function createHeatmap(
  ui: Pick<
    AdvancedUI,
    'Box' | 'Button' | 'Canvas' | 'Cell' | 'Column' | 'Host' | 'Row' | 'Scroll' | 'Sight' | 'Text'
  >,
  platform: 'web' | 'native',
) {
  const Paint = createAdvancedPaint(ui)
  return defineComponent({
    name: 'MHeatmap',
    inheritAttrs: false,
    props: heatmapProps,
    emits: { 'update:modelValue': (_v: CivilDate) => true },
    setup(props, { attrs, emit }) {
      const uid = useId(),
        host = ref<AdvancedFocus>(),
        showData = ref(false),
        hovered = ref<CivilDate | null>(null)
      const { theme } = useMavisTheme()
      const entrance = useChartEntrance(() => props.animated)
      watch(
        () => props.disabled,
        () => {
          hovered.value = null
        },
      )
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
      function choose(date: CivilDate) {
        const cell = geometry.value.cells.find((c) => c.date === date)
        if (!props.disabled && cell && !cell.disabled) emit('update:modelValue', date)
      }
      const title = (cell: (typeof geometry.value.cells)[number]) =>
        `${cell.label ?? cell.date}: ${cell.value === null ? props.missingLabel : (props.formatValue?.(cell.value) ?? String(cell.value))}`
      function key(event: { key: string; preventDefault(): void }, index: number) {
        const delta: Record<string, number> = {
          ArrowUp: -1,
          ArrowDown: 1,
          ArrowLeft: -7,
          ArrowRight: 7,
          Home: -index,
          End: geometry.value.cells.length - 1 - index,
        }
        if (event.key in delta) {
          event.preventDefault()
          const cell =
            geometry.value.cells[
              Math.max(0, Math.min(geometry.value.cells.length - 1, index + delta[event.key]!))
            ]
          if (cell && !cell.disabled) host.value?.focus(`${uid}-${cell.date}`)
        }
      }
      return () => {
        if (!Number.isFinite(props.cellSize) || props.cellSize < 28 || props.cellSize > 80)
          throw new RangeError('Heatmap cellSize must be 28–80.')
        const g = geometry.value,
          step = props.cellSize + 4,
          axisWidth = 36,
          axisHeight = 26,
          inset = 3,
          radius = Math.min(6, props.cellSize / 5),
          words = dateLocales[props.locale],
          colors = palette.value
        // A month owns the column containing its first day. Skip a short initial
        // fragment when its label would collide with the next month's label.
        const months = g.cells
          .filter((cell, index) => index === 0 || cell.date.endsWith('-01'))
          .filter(
            (cell, index, all) => !all[index + 1] || all[index + 1]!.column - cell.column >= 2,
          )
        return h(
          ui.Host,
          mergeProps(attrs, {
            id: props.id,
            label: props.label,
            ref: host,
            ...web(platform, { class: 'm-heatmap' }),
          }),
          () =>
            h(ui.Column, { gap: 'md' }, () => [
              h(ui.Text, { text: props.label, variant: 'heading' }),
              h(ui.Sight, { onSight: entrance.sight }, () =>
                h(ui.Scroll, {}, () =>
                  h(
                    ui.Canvas,
                    {
                      width: axisWidth + g.columns * step + inset * 2,
                      height: axisHeight + 7 * step + inset * 2,
                    },
                    () => [
                      ...months.map((cell) =>
                        h(
                          ui.Cell,
                          {
                            key: `month-${cell.date}`,
                            x: axisWidth + cell.column * step + inset,
                            y: 0,
                            width: Math.max(step, Math.min(3, g.columns - cell.column) * step),
                            height: axisHeight,
                          },
                          () =>
                            h(ui.Text, {
                              text: words.months[Number(cell.date.slice(5, 7)) - 1]!.slice(0, 3),
                              variant: 'caption',
                              tone: 'muted',
                            }),
                        ),
                      ),
                      ...Array.from({ length: 7 }, (_, row) =>
                        h(
                          ui.Cell,
                          {
                            key: `weekday-${row}`,
                            x: 0,
                            y: axisHeight + row * step + inset,
                            width: axisWidth - 6,
                            height: props.cellSize,
                          },
                          () =>
                            h(ui.Column, { height: '100%', justify: 'center' }, () =>
                              h(ui.Text, {
                                text: words.weekdays[(props.weekStartsOn + row) % 7]!.slice(0, 3),
                                variant: 'caption',
                                tone: 'muted',
                              }),
                            ),
                        ),
                      ),
                      ...g.cells.map((cell, index) => {
                        const selected = props.modelValue === cell.date,
                          color = heatmapColor(cell.value, g.max, colors),
                          rgb = parseColor(color),
                          channels = rgb
                            ? [rgb.r, rgb.g, rgb.b].map((v) => {
                                const c = v / 255
                                return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
                              })
                            : null,
                          ink = channels
                            ? 0.2126 * channels[0]! +
                                0.7152 * channels[1]! +
                                0.0722 * channels[2]! >
                              0.179
                              ? '#000000'
                              : '#FFFFFF'
                            : theme.value.colors.text
                        return h(
                          ui.Cell,
                          {
                            key: cell.date,
                            x: axisWidth + cell.column * step + inset,
                            y: axisHeight + cell.row * step + inset,
                            width: props.cellSize,
                            height: props.cellSize,
                          },
                          () =>
                            h(
                              Paint,
                              {
                                color,
                                radius,
                                animated: props.animated,
                                revealed: entrance.revealed.value,
                                play: entrance.play,
                                delay: heatmapWave(cell.column, cell.row, g.columns, theme.value),
                                raised: hovered.value === cell.date,
                                selected,
                              },
                              () =>
                                h(ui.Button, {
                                  id: `${uid}-${cell.date}`,
                                  text: selected ? '✓' : cell.missing ? '·' : ' ',
                                  accessibilityLabel: title(cell),
                                  variant: 'ghost',
                                  size: 'sm',
                                  height: props.cellSize,
                                  width: props.cellSize,
                                  disabled: props.disabled || cell.disabled,
                                  style: {
                                    minWidth: 0,
                                    minHeight: 0,
                                    padding: 0,
                                    borderRadius: radius,
                                    borderWidth: selected ? 2 : cell.missing ? 1 : 0,
                                    borderColor: selected ? ink : theme.value.colors.border,
                                    color: ink,
                                    ...web(platform, {
                                      borderRadius: `${radius}px`,
                                      border: selected
                                        ? `2px solid ${ink}`
                                        : cell.missing
                                          ? `1px dashed ${theme.value.colors.border}`
                                          : '0',
                                    }),
                                  },
                                  ...(platform === 'native'
                                    ? {
                                        accessibilityState: selected ? 'selected' : '',
                                      }
                                    : {}),
                                  ...web(platform, {
                                    'aria-pressed': selected,
                                    title: title(cell),
                                    onKeydown: (e: { key: string; preventDefault(): void }) =>
                                      key(e, index),
                                    onPointerenter: (e: { pointerType: string }) => {
                                      if (
                                        e.pointerType !== 'touch' &&
                                        !props.disabled &&
                                        !cell.disabled
                                      )
                                        hovered.value = cell.date
                                    },
                                    onPointerleave: () => {
                                      if (hovered.value === cell.date) hovered.value = null
                                    },
                                  }),
                                  onClick: () => choose(cell.date),
                                }),
                            ),
                        )
                      }),
                    ],
                  ),
                ),
              ),
              h(ui.Row, { gap: 'sm', align: 'center', justify: 'between', wrap: true }, () => [
                h(ui.Row, { gap: 'xs', align: 'center' }, () => [
                  h(ui.Text, { text: props.lessLabel, variant: 'caption', tone: 'muted' }),
                  ...colors.map((color, index) =>
                    h(ui.Box, {
                      key: index,
                      width: 12,
                      height: 12,
                      radius: 3,
                      backgroundColor: color,
                      accessibilityHidden: true,
                    }),
                  ),
                  h(ui.Text, { text: props.moreLabel, variant: 'caption', tone: 'muted' }),
                ]),
                h(ui.Button, {
                  text: props.dataLabel,
                  variant: 'ghost',
                  size: 'sm',
                  ...web(platform, { 'aria-expanded': showData.value }),
                  onClick: () => (showData.value = !showData.value),
                }),
              ]),
              showData.value
                ? h(ui.Column, { gap: 'xs' }, () =>
                    g.cells.map((cell) =>
                      h(ui.Button, {
                        key: cell.date,
                        text: title(cell),
                        variant: props.modelValue === cell.date ? 'secondary' : 'ghost',
                        disabled: props.disabled || cell.disabled,
                        onClick: () => choose(cell.date),
                      }),
                    ),
                  )
                : null,
            ]),
        )
      }
    },
  })
}
export function createNotificationCenter(
  ui: Pick<AdvancedUI, 'Box' | 'Button' | 'Card' | 'Column' | 'Host' | 'Row' | 'Stack' | 'Text'> & {
    Icon: Component
  },
  platform: 'web' | 'native',
) {
  const Cell = createWorkspaceCell(ui, platform)
  const Dot = createStatusDot(ui)
  const Bell = createAttentionIcon(ui)
  return defineComponent({
    name: 'MNotificationCenter',
    inheritAttrs: false,
    props: notificationCenterProps,
    emits: {
      'update:modelValue': (_v: MavisNotification[]) => true,
      'update:filter': (_v: 'all' | 'unread') => true,
      action: (_id: string) => true,
    },
    setup(props, { attrs, emit }) {
      const uid = useId(),
        host = ref<AdvancedFocus>(),
        { theme } = useMavisTheme(),
        settled = useSettled()
      const visible = computed(() =>
        props.modelValue.filter((item) => props.filter === 'all' || !item.read),
      )
      const unread = computed(() => props.modelValue.filter((item) => !item.read).length)
      const region = useComponentLayoutWith(
        () => visible.value.map((item) => [item.group ?? props.ungroupedLabel, item.id]),
        { exit: { opacity: 0, x: 28, scale: 0.97 } },
        () => props.animated,
      )
      const count = useComponentMoment(unread, (next, previous) =>
        !props.animated ? false : !previous && next ? 'pop' : 'bump',
      )
      let shown = new Set<string>()
      function change(ids: string[], action: 'read' | 'unread' | 'dismiss') {
        if (props.disabled) return
        emit('update:modelValue', updateNotifications(props.modelValue, ids, action))
        if (action === 'dismiss' || (action === 'read' && props.filter === 'unread'))
          void nextTick(() => host.value?.focus(`${uid}-filter`))
      }
      return () => {
        uniqueAdvanced(props.modelValue, 'NotificationCenter', 1000)
        if (props.modelValue.some((item) => !item.title.trim()))
          throw new TypeError('Notifications require a title.')
        const groups = [...new Set(visible.value.map((item) => item.group ?? props.ungroupedLabel))]
        // Only cards that join after mount arrive; a first paint and a filter switch do not.
        const previous = shown,
          joining = new Map<string, number>()
        for (const item of visible.value)
          if (settled.value && props.animated && !previous.has(item.id) && props.filter === 'all')
            joining.set(item.id, joining.size)
        shown = new Set(props.modelValue.map((item) => item.id))
        return h(
          ui.Host,
          mergeProps(attrs, {
            id: props.id,
            label: props.label,
            ref: host,
            ...web(platform, { class: 'm-notification-center' }),
          }),
          () =>
            h(ui.Column, { gap: 'md' }, () => [
              h(ui.Row, { gap: 'sm', align: 'center' }, () => [
                h(Bell, { name: 'bell', count: unread.value, still: !props.animated }),
                h(ui.Text, { text: props.label, variant: 'heading', grow: 1 }),
                platform === 'web'
                  ? h(
                      ui.Box,
                      { role: 'img', 'aria-label': `${props.unreadLabel}: ${unread.value}` },
                      () =>
                        pill(ui, false, theme.value, {
                          text: String(unread.value),
                          surface: count.surface,
                        }),
                    )
                  : pill(ui, true, theme.value, {
                      text: String(unread.value),
                      surface: count.surface,
                    }),
              ]),
              h(ui.Row, { gap: 'sm', wrap: true }, () => [
                h(ui.Button, {
                  id: `uid-${uid}-all`,
                  text: props.allLabel,
                  variant: props.filter === 'all' ? 'secondary' : 'ghost',
                  disabled: props.disabled,
                  ...(platform === 'native'
                    ? { accessibilityState: props.filter === 'all' ? 'selected' : '' }
                    : {}),
                  ...web(platform, { 'aria-pressed': props.filter === 'all' }),
                  onClick: () => {
                    if (!props.disabled) emit('update:filter', 'all')
                  },
                }),
                h(ui.Button, {
                  id: `${uid}-filter`,
                  text: props.unreadLabel,
                  variant: props.filter === 'unread' ? 'secondary' : 'ghost',
                  disabled: props.disabled,
                  ...(platform === 'native'
                    ? { accessibilityState: props.filter === 'unread' ? 'selected' : '' }
                    : {}),
                  ...web(platform, { 'aria-pressed': props.filter === 'unread' }),
                  onClick: () => {
                    if (!props.disabled) emit('update:filter', 'unread')
                  },
                }),
                h(ui.Button, {
                  text: props.readAllLabel,
                  variant: 'ghost',
                  disabled:
                    props.disabled ||
                    !props.modelValue.some((item) => !item.read && !item.disabled),
                  onClick: () =>
                    change(
                      props.modelValue.map((item) => item.id),
                      'read',
                    ),
                }),
              ]),
              h(ui.Column, { gap: 'sm', motionRegion: region }, () => [
                !visible.value.length
                  ? h(Cell, { key: 'empty', appear: settled.value && props.animated }, () =>
                      h(ui.Card, { padding: 'lg' }, () =>
                        h(ui.Text, { text: props.emptyLabel, tone: 'muted' }),
                      ),
                    )
                  : null,
                ...groups.flatMap((group, groupIndex) => [
                  h(
                    ui.Box,
                    {
                      key: `group:${group}`,
                      style: groupIndex
                        ? {
                            paddingTop:
                              platform === 'native'
                                ? theme.value.space.sm
                                : `${theme.value.space.sm}px`,
                          }
                        : undefined,
                    },
                    () =>
                      h(ui.Text, { text: group, variant: 'body', weight: '600', tone: 'muted' }),
                  ),
                  ...visible.value
                    .filter((item) => (item.group ?? props.ungroupedLabel) === group)
                    .map((item) =>
                      h(
                        Cell,
                        {
                          key: item.id,
                          appear: joining.has(item.id),
                          index: joining.get(item.id) ?? 0,
                          from: 'above',
                        },
                        () =>
                          h(
                            ui.Card,
                            {
                              padding: 'md',
                              borderColor: item.read
                                ? theme.value.colors.border
                                : theme.value.colors.primary,
                            },
                            () =>
                              h(ui.Column, { gap: 'sm' }, () => [
                                h(ui.Row, { gap: 'sm', align: 'center' }, () => [
                                  h(ui.Text, {
                                    text: item.title,
                                    variant: 'heading',
                                    grow: 1,
                                    shrink: 1,
                                  }),
                                  h(Dot, {
                                    ...web(platform, { 'data-unread-dot': item.id }),
                                    on: !item.read,
                                    index: visible.value.indexOf(item),
                                    color: theme.value.colors.primary,
                                  }),
                                ]),
                                item.description
                                  ? h(ui.Text, { text: item.description, tone: 'muted' })
                                  : null,
                                item.time
                                  ? h(ui.Text, {
                                      text: item.time,
                                      variant: 'caption',
                                      tone: 'muted',
                                    })
                                  : null,
                                h(
                                  ui.Stack,
                                  {
                                    direction: 'column',
                                    responsive: { at: 520, direction: 'row' },
                                    gap: 'xs',
                                  },
                                  () => [
                                    item.actionLabel
                                      ? h(ui.Button, {
                                          text: item.actionLabel,
                                          disabled: props.disabled || item.disabled,
                                          onClick: () => {
                                            if (!props.disabled && !item.disabled)
                                              emit('action', item.id)
                                          },
                                        })
                                      : null,
                                    h(ui.Button, {
                                      text: item.read ? props.unreadActionLabel : props.readLabel,
                                      variant: 'ghost',
                                      disabled: props.disabled || item.disabled,
                                      accessibilityLabel: `${item.read ? props.unreadActionLabel : props.readLabel}: ${item.title}`,
                                      onClick: () =>
                                        change([item.id], item.read ? 'unread' : 'read'),
                                    }),
                                    item.dismissible !== false
                                      ? h(ui.Button, {
                                          text: props.dismissLabel,
                                          variant: 'ghost',
                                          disabled: props.disabled || item.disabled,
                                          accessibilityLabel: `${props.dismissLabel}: ${item.title}`,
                                          onClick: () => change([item.id], 'dismiss'),
                                        })
                                      : null,
                                  ],
                                ),
                              ]),
                          ),
                      ),
                    ),
                ]),
              ]),
            ]),
        )
      }
    },
  })
}
