import { CollectionLane, useDesktopRemoval } from './collection-motion.js'
import {
  computed,
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
  watch,
  type VNodeChild,
} from 'vue'
import {
  choiceKey,
  moveItem,
  moveKanban,
  positiveSize,
  resolveRadius,
  resolveSpace,
  validateKanban,
  virtualKeys,
  type ChoiceValue,
  type KanbanCard,
  type KanbanColumn,
  type KanbanMove,
  type SortableMove,
} from '@getcortexlabs/mavis-core'
import {
  kanbanProps,
  sortableListProps,
  useMavisTheme,
  type SortableListComponent,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import type { DragEvent, KeyEvent, NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { MButton } from './actions.js'
import { ListMenu } from './list-menu.js'
import { MIcon, MText } from './text.js'

type Rect = { x: number; y: number; width: number; height: number }
const centre = (rect: Rect) => ({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 })

/** Where a drag began, in the window: the pointer then follows `dx` and `dy`. */
function pointerOf(host: ReturnType<typeof useDesktopHost>, node: NativeNode, event: DragEvent) {
  const frame = host.frameInWindow(node)
  return { x: frame.x + event.x, y: frame.y + event.y }
}

export const MKanban = defineComponent({
  name: 'MKanban',
  inheritAttrs: false,
  props: kanbanProps,
  emits: {
    'update:modelValue': (_cards: KanbanCard[]) => true,
    move: (_move: KanbanMove) => true,
  },
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const cards = new Map<string, NativeNode>()
    const columns = new Map<string, NativeNode>()
    const menu = ref<string | null>(null)
    const drag = shallowRef<{
      id: string
      start: { x: number; y: number }
      dx: number
      dy: number
      drop: { column: string; before: string | null } | null
      /** Where the columns and cards were when the drag began: the gap it opens moves them. */
      frames: Map<string, Rect>
    }>()
    const visible = computed(() =>
      props.modelValue.filter((card) =>
        `${card.title} ${card.description ?? ''}`
          .toLowerCase()
          .includes(props.query.trim().toLowerCase()),
      ),
    )
    watch(
      () => [props.modelValue, props.columns, props.query, props.disabled, props.draggable],
      () => {
        menu.value = null
        drag.value = undefined
      },
      { deep: true },
    )
    function commit(id: string, column: string, before: string | null) {
      if (props.disabled) return
      const result = moveKanban(props.columns, props.modelValue, id, column, before)
      if (!result) return
      // Moving the card between columns takes its views out of the window for a moment.
      const focused = host.backend.focused()
      emit('update:modelValue', result.cards)
      emit('move', result.move)
      const card = result.cards.find((entry) => entry.id === id)
      const target = props.columns.find((entry) => entry.id === column)
      if (card && target) host.backend.announce(`${card.title} · ${target.title}`)
      void nextTick(() => {
        if (focused && host.nodes.has(focused)) host.backend.focus(focused)
      })
    }
    function keyboard(id: string, direction: 'up' | 'down' | 'left' | 'right') {
      const card = props.modelValue.find((entry) => entry.id === id)
      if (!card || props.disabled || card.disabled) return
      const list = visible.value.filter((entry) => entry.column === card.column)
      const index = list.findIndex((entry) => entry.id === id)
      if (direction === 'up' && index > 0) commit(id, card.column, list[index - 1]!.id)
      if (direction === 'down' && index < list.length - 1)
        commit(id, card.column, list[index + 2]?.id ?? null)
      if (direction === 'left' || direction === 'right') {
        const at = props.columns.findIndex((entry) => entry.id === card.column)
        const column = props.columns[at + (direction === 'left' ? -1 : 1)]
        if (column) commit(id, column.id, null)
      }
    }
    const arrows: Record<string, 'up' | 'down' | 'left' | 'right'> = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
    }
    /** The column under the pointer, and the card it would go before. */
    function destination(id: string, at: { x: number; y: number }, frames: Map<string, Rect>) {
      for (const column of props.columns) {
        const frame = frames.get(`column:${column.id}`)
        if (!frame || at.x < frame.x || at.x > frame.x + frame.width) continue
        const before =
          visible.value.find((card) => {
            const box = frames.get(card.id)
            return card.column === column.id && card.id !== id && box && at.y < centre(box).y
          })?.id ?? null
        return moveKanban(props.columns, props.modelValue, id, column.id, before)
          ? { column: column.id, before }
          : null
      }
      return null
    }
    function dragged(card: KanbanCard, event: DragEvent) {
      const node = cards.get(card.id)
      if (props.disabled || !props.draggable || card.disabled || !node) return
      if (event.phase === 'start') {
        const frames = new Map<string, Rect>()
        for (const [id, column] of columns) frames.set(`column:${id}`, host.frameInWindow(column))
        for (const [id, entry] of cards) frames.set(id, host.frameInWindow(entry))
        const start = pointerOf(host, node, event)
        drag.value = { id: card.id, start, dx: 0, dy: 0, drop: null, frames }
        return
      }
      const session = drag.value
      if (session?.id !== card.id) return
      if (event.phase === 'move') {
        const at = { x: session.start.x + event.dx, y: session.start.y + event.dy }
        const drop = destination(card.id, at, session.frames)
        drag.value = { ...session, dx: event.dx, dy: event.dy, drop }
        return
      }
      drag.value = undefined
      if (event.phase === 'end' && session.drop)
        commit(card.id, session.drop.column, session.drop.before)
    }
    const gap = (column: string, before: string | null) =>
      drag.value?.drop?.column === column && drag.value.drop.before === before
        ? h('view', {
            key: `drop:${before}`,
            height: 40,
            radius: resolveRadius(theme.value, 'md'),
            backgroundColor: theme.value.colors.primary,
            opacity: 0.2,
            accessibilityHidden: true,
          })
        : null
    function card(entry: KanbanCard, column: KanbanColumn, index: number, count: number) {
      const { colors } = theme.value
      const unavailable = props.disabled || entry.disabled
      const moving = drag.value?.id === entry.id
      const movable = !unavailable && props.draggable
      const targets = props.columns
        .filter((other) => other.id !== entry.column)
        .map((other) => ({
          value: other.id,
          label: other.title,
          disabled:
            unavailable ||
            (other.limit !== undefined &&
              props.modelValue.filter((value) => value.column === other.id).length >= other.limit),
        }))
      return h(
        'view',
        {
          key: entry.id,
          ref: (node: unknown) => {
            if (node) cards.set(entry.id, node as NativeNode)
            else cards.delete(entry.id)
          },
          direction: 'column',
          align: 'stretch',
          gap: 8,
          paddingX: 16,
          paddingY: 16,
          radius: resolveRadius(theme.value, 'md'),
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: moving ? colors.primary : colors.border,
          opacity: entry.disabled ? 0.6 : 1,
          offsetX: moving ? drag.value!.dx : undefined,
          offsetY: moving ? drag.value!.dy : undefined,
          cursor: movable ? 'grab' : undefined,
          onDrag: movable ? (event: DragEvent) => dragged(entry, event) : undefined,
        },
        [
          ...(slots.card?.({ card: entry, column }) ?? [
            h(MText, { text: entry.title, variant: 'heading' }),
            entry.description
              ? h(MText, { text: entry.description, tone: 'muted', variant: 'caption' })
              : null,
          ]),
          h('view', { direction: 'row', gap: 4, wrap: true, align: 'center' }, [
            h(MButton, {
              text: props.moveLabel,
              variant: 'secondary',
              size: 'sm',
              shrink: 1,
              disabled: unavailable,
              accessibilityLabel: `${props.moveLabel}: ${entry.title}`,
              native: {
                onKey: (event: KeyEvent) => {
                  const direction = arrows[event.key]
                  if (!direction || event.mod || event.alt) return false
                  keyboard(entry.id, direction)
                  return true
                },
              },
              onClick: () => {
                menu.value = menu.value === entry.id ? null : entry.id
              },
            }),
            h(MButton, {
              icon: 'chevron-up',
              variant: 'ghost',
              size: 'sm',
              accessibilityLabel: `${props.upLabel}: ${entry.title}`,
              disabled: unavailable || index === 0,
              onClick: () => keyboard(entry.id, 'up'),
            }),
            h(MButton, {
              icon: 'chevron-down',
              variant: 'ghost',
              size: 'sm',
              accessibilityLabel: `${props.downLabel}: ${entry.title}`,
              disabled: unavailable || index === count - 1,
              onClick: () => keyboard(entry.id, 'down'),
            }),
          ]),
          h(ListMenu, {
            open: menu.value === entry.id,
            anchor: () => cards.get(entry.id),
            label: `${props.moveLabel}: ${entry.title}`,
            items: targets,
            onSelect: (to: ChoiceValue) => commit(entry.id, String(to), null),
            onClose: () => {
              if (menu.value === entry.id) menu.value = null
            },
          }),
        ],
      )
    }
    return () => {
      validateKanban(props.columns, props.modelValue)
      const { colors } = theme.value
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: 16,
          role: 'group',
          ...hostAttrs('MKanban', { id: props.id, accessibilityLabel: props.label }, attrs),
        },
        [
          h(MText, { text: props.label, variant: 'heading' }),
          h(
            'view',
            { direction: 'row', align: 'stretch', gap: 16 },
            props.columns.map((column) => {
              const list = visible.value.filter((entry) => entry.column === column.id)
              const all = props.modelValue.filter((entry) => entry.column === column.id)
              const full = column.limit !== undefined && all.length >= column.limit
              const content: VNodeChild[] = [
                ...list.flatMap((entry, index) => [
                  gap(column.id, entry.id),
                  card(entry, column, index, list.length),
                ]),
                gap(column.id, null),
                list.length
                  ? null
                  : h(MText, { text: props.emptyLabel, tone: 'muted', variant: 'caption' }),
              ]
              return h(
                'view',
                {
                  key: column.id,
                  ref: (node: unknown) => {
                    if (node) columns.set(column.id, node as NativeNode)
                    else columns.delete(column.id)
                  },
                  direction: 'column',
                  align: 'stretch',
                  gap: 8,
                  width: 0,
                  grow: 1,
                  minHeight: 180,
                  paddingX: 8,
                  paddingY: 8,
                  radius: resolveRadius(theme.value, 'lg'),
                  backgroundColor: colors.elevated,
                  role: 'list',
                  label: column.title,
                },
                [
                  h('view', { direction: 'row', align: 'center', gap: 8 }, [
                    h('view', { direction: 'column', width: 0, grow: 1 }, [
                      h(MText, { text: column.title, variant: 'heading' }),
                    ]),
                    h(
                      'view',
                      {
                        paddingX: 10,
                        paddingY: 4,
                        radius: 999,
                        backgroundColor: colors.primarySoft,
                        shrink: 0,
                      },
                      [
                        h(MText, {
                          text: `${all.length}${column.limit ? ` / ${column.limit}` : ''}`,
                          variant: 'caption',
                          weight: '600',
                          tone: 'primary',
                        }),
                      ],
                    ),
                  ]),
                  full
                    ? h(MText, { text: props.fullLabel, variant: 'caption', tone: 'muted' })
                    : null,
                  h(
                    CollectionLane,
                    {
                      as: column.scrollHeight === undefined ? 'view' : 'scroll',
                      scroll: column.scrollHeight === undefined ? undefined : 'y',
                      height: column.scrollHeight,
                      identities: [
                        list.map((card) => card.id),
                        drag.value?.drop?.column === column.id ? [drag.value.drop.before] : [],
                      ],
                      animated: props.animated,
                      direction: 'column',
                      align: 'stretch',
                      gap: 8,
                    },
                    () => content,
                  ),
                ],
              )
            }),
          ),
        ],
      )
    }
  },
})

export const MSortableList = defineComponent({
  name: 'MSortableList',
  inheritAttrs: false,
  props: sortableListProps,
  emits: {
    'update:modelValue': (_items: unknown[]) => true,
    reorder: (_move: SortableMove) => true,
  },
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const rows = new Map<string, NativeNode>()
    const handles = new Map<string, NativeNode>()
    const drag = shallowRef<{
      id: string
      dx: number
      dy: number
      /** Where the items were when the drag began. */
      frames: Map<string, Rect>
    }>()
    const keys = computed(() => virtualKeys(props.modelValue, props.itemKey))
    const list = useDesktopRemoval(() => keys.value, { focus: true })
    const labelAt = (index: number) =>
      props.itemLabel?.(props.modelValue[index]) ?? String(keys.value[index])
    function commit(key: ChoiceValue, before: ChoiceValue | null) {
      if (props.disabled) return
      const result = moveItem(props.modelValue, props.itemKey, key, before)
      if (!result) return
      emit('update:modelValue', result.items)
      emit('reorder', result.move)
      void nextTick(() => {
        const index = keys.value.indexOf(key)
        if (index >= 0)
          host.backend.announce(`${labelAt(index)} · ${index + 1} / ${keys.value.length}`)
        const handle = handles.get(choiceKey(key))
        if (handle) host.backend.focus(handle)
      })
    }
    function move(index: number, delta: number) {
      const key = keys.value[index]
      if (key === undefined || index + delta < 0 || index + delta >= keys.value.length) return
      const before = delta < 0 ? keys.value[index - 1]! : (keys.value[index + 2] ?? null)
      commit(key, before)
    }
    /** The dragged item takes the place whose centre is nearest its own centre. */
    function place(index: number, frames: Map<string, Rect>, dx: number, dy: number) {
      const own = frames.get(choiceKey(keys.value[index]!))
      if (!own) return
      const at = { x: centre(own).x + dx, y: centre(own).y + dy }
      let nearest = index
      let distance = Math.hypot(dx, dy)
      keys.value.forEach((key, other) => {
        const frame = frames.get(choiceKey(key))
        if (!frame || other === index) return
        const middle = centre(frame)
        const length = Math.hypot(middle.x - at.x, middle.y - at.y)
        if (length < distance) {
          distance = length
          nearest = other
        }
      })
      if (nearest === index) return
      commit(
        keys.value[index]!,
        nearest < index ? keys.value[nearest]! : (keys.value[nearest + 1] ?? null),
      )
    }
    function dragged(index: number, event: DragEvent) {
      const key = keys.value[index]
      if (props.disabled || key === undefined) return
      const id = choiceKey(key)
      if (event.phase === 'start') {
        const frames = new Map<string, Rect>()
        for (const [entry, row] of rows) frames.set(entry, host.frameInWindow(row))
        drag.value = { id, dx: 0, dy: 0, frames }
        return
      }
      const session = drag.value
      if (session?.id !== id) return
      if (event.phase === 'move') {
        drag.value = { ...session, dx: event.dx, dy: event.dy }
        return
      }
      drag.value = undefined
      if (event.phase === 'end') place(index, session.frames, event.dx, event.dy)
    }
    return () => {
      if (!Number.isSafeInteger(props.gridColumns) || props.gridColumns < 1)
        throw new RangeError('gridColumns must be a positive integer.')
      const grid = props.gridColumns > 1
      if (grid && props.orientation !== 'vertical')
        throw new TypeError('Grid reorder requires vertical scrolling.')
      const horizontal = props.orientation === 'horizontal'
      const { colors } = theme.value
      const previous = horizontal ? 'chevron-left' : 'chevron-up'
      const next = horizontal ? 'chevron-right' : 'chevron-down'
      const items = keys.value.map((key, index) => {
        const id = choiceKey(key)
        const label = labelAt(index)
        const moving = drag.value?.id === id
        return h(
          'view',
          {
            key: id,
            ref: (node: unknown) => {
              if (node) rows.set(id, node as NativeNode)
              else rows.delete(id)
            },
            direction: 'row',
            align: 'center',
            gap: resolveSpace(theme.value, 'sm'),
            paddingX: 8,
            paddingY: 8,
            shrink: 0,
            radius: resolveRadius(theme.value, 'md'),
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: moving ? colors.primary : colors.border,
            offsetX: moving ? drag.value!.dx : undefined,
            offsetY: moving ? drag.value!.dy : undefined,
            role: 'listitem',
          },
          [
            h(
              'press',
              {
                ref: (node: unknown) => {
                  if (node) handles.set(id, node as NativeNode)
                  else handles.delete(id)
                },
                direction: 'row',
                justify: 'center',
                align: 'center',
                width: 32,
                height: 44,
                shrink: 0,
                role: 'button',
                label: `${props.handleLabel}: ${label}`,
                disabled: props.disabled || undefined,
                cursor: props.disabled ? undefined : 'grab',
                focusColor: colors.primary,
                onDrag: (event: DragEvent) => dragged(index, event),
                onKey: (event: KeyEvent) => {
                  if (event.mod || event.alt) return false
                  const delta =
                    event.key === 'ArrowUp' || event.key === 'ArrowLeft'
                      ? -1
                      : event.key === 'ArrowDown' || event.key === 'ArrowRight'
                        ? 1
                        : 0
                  if (!delta) return false
                  move(index, delta)
                  return true
                },
              },
              [h(MIcon, { name: 'grip-vertical', size: 18, tone: 'muted' })],
            ),
            h(
              'view',
              horizontal
                ? { direction: 'column', shrink: 0 }
                : { direction: 'column', width: 0, grow: 1, shrink: 1 },
              slots.default?.({ item: props.modelValue[index], index, itemKey: key }) ?? [
                h(MText, { text: label }),
              ],
            ),
            h('view', { direction: grid ? 'row' : 'column', gap: 4, shrink: 0 }, [
              h(MButton, {
                icon: previous,
                variant: 'ghost',
                size: 'sm',
                disabled: props.disabled || index === 0,
                accessibilityLabel: `${props.moveUpLabel}: ${label}`,
                onClick: () => move(index, -1),
              }),
              h(MButton, {
                icon: next,
                variant: 'ghost',
                size: 'sm',
                disabled: props.disabled || index === keys.value.length - 1,
                accessibilityLabel: `${props.moveDownLabel}: ${label}`,
                onClick: () => move(index, 1),
              }),
            ]),
          ],
        )
      })
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          role: 'list',
          ...hostAttrs('MSortableList', { id: props.id, accessibilityLabel: props.label }, attrs),
        },
        [
          h(
            'scroll',
            {
              scroll: horizontal ? 'x' : 'y',
              height: positiveSize(props.height, 'height'),
              direction: 'column',
              align: 'stretch',
            },
            [
              h(
                'view',
                grid
                  ? {
                      ref: list,
                      layout: 'grid',
                      columns: props.gridColumns,
                      gap: 8,
                      paddingX: 6,
                      paddingY: 6,
                    }
                  : {
                      ref: list,
                      direction: horizontal ? 'row' : 'column',
                      align: horizontal ? 'start' : 'stretch',
                      gap: 8,
                      paddingX: 6,
                      paddingY: 6,
                    },
                items,
              ),
              items.length
                ? null
                : h(
                    'view',
                    { paddingX: 6, paddingY: 6 },
                    slots.empty?.() ?? [h(MText, { text: props.emptyLabel, tone: 'muted' })],
                  ),
            ],
          ),
        ],
      )
    }
  },
}) as unknown as SortableListComponent
