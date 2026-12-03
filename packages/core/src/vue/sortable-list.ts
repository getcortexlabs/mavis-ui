import type { SortableListComponent } from './interactive-components.js'
import {
  computed,
  defineComponent,
  h,
  markRaw,
  mergeProps,
  nextTick,
  onScopeDispose,
  ref,
  watch,
  type Component,
  type PropType,
} from '@vue/runtime-core'
import { choiceKey } from '../choice.js'
import { virtualKeys } from '../collections.js'
import { moveItem, positiveSize, type SortableMove } from '../interactive.js'
import {
  createMotionRegion,
  createMotionSurface,
  createMotionScrollSource,
  type MotionSurface,
  type MotionReorder,
} from '../experimental.js'
import { sortableListProps } from './interactive-props.js'
import { useMavisTheme } from './theme.js'
import { useRemovalLayout } from './component-motion.js'
import { momentStagger } from '../motion.js'

export const sortableScrollProps = {
  source: {
    type: Object as PropType<ReturnType<typeof createMotionScrollSource>>,
    required: true as const,
  },
  height: { type: Number, required: true as const },
  orientation: sortableListProps.orientation,
  direction: sortableListProps.direction,
}
export function createSortableList(
  ui: {
    Box: Component
    Column: Component
    Row: Component
    Text: Component
    Button: Component
    Scroll: Component
    ListBody: Component
    input?: (fresh: () => void) => Record<string, unknown>
  },
  platform: 'web' | 'native',
) {
  return defineComponent({
    name: 'MSortableList',
    inheritAttrs: false,
    props: sortableListProps,
    emits: {
      'update:modelValue': (_items: unknown[]) => true,
      reorder: (_move: SortableMove) => true,
    },
    setup(props, { attrs, slots, emit }) {
      const { theme } = useMavisTheme()
      const grid = computed(() => {
        if (!Number.isSafeInteger(props.gridColumns) || props.gridColumns < 1)
          throw new RangeError('gridColumns must be a positive integer.')
        if (props.gridColumns === 1) return false
        if (platform === 'native')
          throw new TypeError('Native grid reorder requires a CollectionView-backed source.')
        if (props.orientation !== 'vertical')
          throw new TypeError('Grid reorder requires vertical scrolling.')
        return true
      })
      const keys = computed(() => virtualKeys(props.modelValue, props.itemKey))
      const region = markRaw(createMotionRegion())
      // Reordering is Jolt's reorder; an item added or removed from outside moves the rest, and a
      // removed one fades out where it was.
      const removal = useRemovalLayout(
        () => (keys.value.length ? keys.value.map(choiceKey) : [':empty']),
        {
          focus: true,
          exit: (next, previous) =>
            next.length === previous.length && previous.every((key) => next.includes(key))
              ? null
              : true,
        },
      )
      const container = markRaw(createMotionSurface())
      const scroll = markRaw(createMotionScrollSource())
      const rows = new Map<
        string,
        {
          target: MotionSurface
          handle: MotionSurface
          landing: MotionSurface
          release: () => void
        }
      >()
      let seeded = false
      const arrivals: string[] = []
      function flash(id: string, delay = 0, haptic = false) {
        const landing = rows.get(id)?.landing
        if (!landing?.available) return
        landing.animate(
          { opacity: [0, 1, 0] },
          {
            type: 'tween',
            duration: theme.value.motion.releaseDuration * 2,
            ease: 'easeOut',
            ...(delay ? { delay } : {}),
            ...(haptic && platform === 'native' ? { haptic: 'light' as const } : {}),
          },
        )
      }
      const announcement = ref('')
      let control: MotionReorder | undefined
      let afterDrop = false
      let disposed = false
      let queued = false
      const dispose = () => {
        control?.dispose()
        control = undefined
      }
      function commit(id: string, before: string | null) {
        if (props.disabled) return
        const key = keys.value.find((key) => choiceKey(key) === id)
        const beforeKey =
          before === null ? null : keys.value.find((key) => choiceKey(key) === before)
        if (key === undefined || beforeKey === undefined) return
        const result = moveItem(props.modelValue, props.itemKey, key, beforeKey)
        if (!result) return
        const dropped = afterDrop
        emit('update:modelValue', result.items)
        emit('reorder', result.move)
        void nextTick(() => {
          flash(id, 0, dropped)
          const index = keys.value.indexOf(key)
          if (index >= 0)
            announcement.value = `${labelAt(index)} · ${index + 1} / ${keys.value.length}`
          control?.refresh()
        })
      }
      function schedule() {
        if (queued || disposed) return
        queued = true
        void nextTick(() => {
          queued = false
          if (disposed || !region.available || !container.available || !scroll.available) return
          if (
            !keys.value.every((key) => {
              const row = rows.get(choiceKey(key))
              return row?.target.available && row.handle.available
            })
          )
            return
          if (!control)
            control = region.reorder({
              container,
              scroll,
              axis: props.orientation === 'horizontal' ? 'x' : 'y',
              direction: props.orientation === 'horizontal' ? props.direction : undefined,
              ...(grid.value ? { layout: 'grid' } : {}),
              gesture: props.gesture,
              items: () =>
                keys.value.map((key) => ({ key: choiceKey(key), ...rows.get(choiceKey(key))! })),
              onCommit: (move) => {
                afterDrop = true
                commit(move.key, move.beforeKey)
              },
              accessibility: {
                moveUp: props.moveUpLabel,
                moveDown: props.moveDownLabel,
                label: (id) => labelAt(keys.value.findIndex((key) => choiceKey(key) === id)),
              },
            })
          else control.refresh()
          if (props.disabled) control.pause()
          else control.play()
        })
      }
      for (const owner of [region, container, scroll])
        onScopeDispose(
          owner.onAvailable(() => {
            schedule()
            return dispose
          }),
        )
      watch(
        [
          () => props.gesture,
          () => props.orientation,
          () => props.direction,
          () => props.gridColumns,
        ],
        () => {
          dispose()
          schedule()
        },
      )
      watch(
        keys,
        (next) => {
          for (const key of next) {
            const id = choiceKey(key)
            if (rows.has(id)) continue
            const target = markRaw(createMotionSurface()),
              handle = markRaw(createMotionSurface()),
              landing = markRaw(createMotionSurface())
            const a = target.onAvailable(schedule),
              b = handle.onAvailable(schedule),
              c = landing.use((owner) => {
                owner.set({ opacity: 0 })
                const order = arrivals.indexOf(id)
                if (order >= 0) {
                  arrivals.splice(order, 1)
                  flash(id, momentStagger(theme.value, order))
                }
              })
            if (seeded) arrivals.push(id)
            rows.set(id, {
              target,
              handle,
              landing,
              release: () => {
                a()
                b()
                c()
              },
            })
          }
          for (const [id, row] of rows)
            if (!next.some((key) => choiceKey(key) === id)) {
              row.release()
              rows.delete(id)
            }
          seeded = true
          schedule()
        },
        { immediate: true, flush: 'sync' },
      )
      watch(() => props.modelValue, schedule, { deep: true, flush: 'post' })
      watch(
        () => props.disabled,
        () => {
          if (props.disabled) {
            control?.cancel()
            control?.pause()
          } else schedule()
        },
      )
      onScopeDispose(() => {
        disposed = true
        dispose()
        for (const row of rows.values()) row.release()
      })
      function labelAt(index: number) {
        return index < 0
          ? ''
          : (props.itemLabel?.(props.modelValue[index]) ?? String(keys.value[index]))
      }
      function move(index: number, delta: number) {
        const key = keys.value[index]
        if (key === undefined || index + delta < 0 || index + delta >= keys.value.length) return
        const before = delta < 0 ? keys.value[index - 1] : keys.value[index + 2]
        const beforeId = before === undefined ? null : choiceKey(before)
        if (control) control.move(choiceKey(key), beforeId)
        else commit(choiceKey(key), beforeId)
      }
      const horizontal = () => props.orientation === 'horizontal'
      const previousIcon = () =>
        horizontal() ? (props.direction === 'rtl' ? 'chevron-right' : 'chevron-left') : 'chevron-up'
      const nextIcon = () =>
        horizontal()
          ? props.direction === 'rtl'
            ? 'chevron-left'
            : 'chevron-right'
          : 'chevron-down'
      const input =
        ui.input?.(() => {
          // Jolt suppresses the click synthesized by a completed drag. A distinct
          // pointer sequence on another control must be usable immediately.
          if (afterDrop && !control?.activeKey) {
            afterDrop = false
            dispose()
            schedule()
          }
        }) ?? {}
      return () =>
        h(
          ui.Column,
          mergeProps(attrs, {
            id: props.id,
            motionRegion: region,
            ...(platform === 'web'
              ? { class: 'm-sortable-list', role: 'group', 'aria-label': props.label }
              : { accessibilityLabel: props.label }),
          }),
          () => [
            h(
              ui.Scroll,
              {
                key: props.orientation + props.direction,
                source: scroll,
                height: positiveSize(props.height, 'height'),
                orientation: props.orientation,
                direction: props.direction,
              },
              () =>
                h(
                  ui.ListBody,
                  {
                    ...input,
                    motionSurface: container,
                    motionRegion: removal,
                    ...(platform === 'native'
                      ? { orientation: props.orientation, direction: props.direction }
                      : {}),
                    ...(platform === 'web'
                      ? {
                          role: 'list',
                          style: {
                            ...(grid.value
                              ? {
                                  display: 'grid',
                                  gridTemplateColumns: `repeat(${props.gridColumns}, minmax(0, 1fr))`,
                                  gridAutoRows: '1fr',
                                }
                              : {
                                  display: 'flex',
                                  flexDirection: horizontal() ? 'row' : 'column',
                                }),
                            ...(horizontal()
                              ? { width: 'max-content', direction: props.direction }
                              : {}),
                            gap: '8px',
                            padding: '6px',
                          },
                        }
                      : {}),
                  },
                  () =>
                    keys.value.length
                      ? keys.value.map((key, index) => {
                          const row = rows.get(choiceKey(key))!
                          const label = labelAt(index)
                          return h(
                            ui.Box,
                            {
                              key: choiceKey(key),
                              motionSurface: row.target,
                              radius: 'md',
                              padding: 'sm',
                              backgroundColor: theme.value.colors.surface,
                              ...(platform === 'web'
                                ? {
                                    role: 'listitem',
                                    'data-key': String(key),
                                    style: {
                                      border: `1px solid ${theme.value.colors.border}`,
                                      ...(grid.value ? { gridArea: 'auto', minWidth: 0 } : {}),
                                    },
                                  }
                                : horizontal()
                                  ? { flexShrink: 0, marginRight: 8 }
                                  : { marginBottom: 8 }),
                            },
                            () => [
                              h(ui.Box, {
                                motionSurface: row.landing,
                                radius: 'md',
                                backgroundColor: theme.value.colors.primarySoft,
                                accessibilityHidden: true,
                                ...(platform === 'web'
                                  ? {
                                      'aria-hidden': 'true',
                                      style: {
                                        gridArea: '1 / 1',
                                        alignSelf: 'stretch',
                                        margin: '-8px',
                                        pointerEvents: 'none',
                                        boxShadow: `inset 3px 0 0 ${theme.value.colors.primary}`,
                                      },
                                    }
                                  : {
                                      margin: -8,
                                      borderLeftWidth: 3,
                                      borderColor: theme.value.colors.primary,
                                      isUserInteractionEnabled: false,
                                    }),
                              }),
                              h(
                                ui.Row,
                                {
                                  gap: 'sm',
                                  align: 'center',
                                  ...(platform === 'web'
                                    ? {
                                        style: {
                                          position: 'relative',
                                          zIndex: 1,
                                          ...(grid.value
                                            ? {
                                                display: 'grid',
                                                gridTemplateColumns: 'minmax(0, 1fr) auto',
                                                alignContent: 'space-between',
                                              }
                                            : {}),
                                        },
                                      }
                                    : {}),
                                },
                                () => [
                                  h(ui.Button, {
                                    text: '⋮⋮',
                                    variant: 'ghost',
                                    reorderHandle: true,
                                    ...(platform === 'web' ? { 'data-sort-handle': '' } : {}),
                                    motionSurface: row.handle,
                                    disabled: props.disabled,
                                    accessibilityLabel: `${props.handleLabel}: ${label}`,
                                  }),
                                  h(
                                    ui.Column,
                                    {
                                      grow: 1,
                                      shrink: 1,
                                      ...(grid.value
                                        ? { style: { gridRow: 1, gridColumn: '1 / -1' } }
                                        : {}),
                                    },
                                    () =>
                                      slots.default?.({
                                        item: props.modelValue[index],
                                        index,
                                        itemKey: key,
                                      }) ?? h(ui.Text, { text: label }),
                                  ),
                                  h(grid.value ? ui.Row : ui.Column, { gap: 'xs' }, () => [
                                    h(ui.Button, {
                                      icon: previousIcon(),
                                      variant: 'ghost',
                                      disabled: props.disabled || index === 0,
                                      accessibilityLabel: `${props.moveUpLabel}: ${label}`,
                                      onClick: () => move(index, -1),
                                    }),
                                    h(ui.Button, {
                                      icon: nextIcon(),
                                      variant: 'ghost',
                                      disabled: props.disabled || index === keys.value.length - 1,
                                      accessibilityLabel: `${props.moveDownLabel}: ${label}`,
                                      onClick: () => move(index, 1),
                                    }),
                                  ]),
                                ],
                              ),
                            ],
                          )
                        })
                      : (slots.empty?.() ?? h(ui.Text, { text: props.emptyLabel, tone: 'muted' })),
                ),
            ),
            h(ui.Text, {
              text: announcement.value,
              variant: 'caption',
              ...(platform === 'web'
                ? {
                    class: 'm-sr-only',
                    role: 'status',
                    'aria-live': 'polite',
                    'aria-atomic': 'true',
                  }
                : { accessibilityLiveRegion: 'polite' }),
            }),
          ],
        )
    },
  }) as unknown as SortableListComponent
}
