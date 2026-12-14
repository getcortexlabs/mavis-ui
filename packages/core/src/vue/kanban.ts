import {
  computed,
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onScopeDispose,
  provide,
  ref,
  watch,
  type Component,
  type InjectionKey,
  type Ref,
} from '@vue/runtime-core'
import {
  moveKanban,
  validateKanban,
  type DashboardRect,
  type KanbanCard,
  type KanbanColumn,
  type KanbanMove,
} from '../dashboard.js'
import { resolveSpace } from '../theme/resolve.js'
import type { CollectionWindow, CreateCollectionWindow } from './collection-window.js'
import { kanbanProps } from './dashboard-props.js'
import { useMavisTheme } from './theme.js'
import {
  createComponentRegion,
  layoutKeys,
  leavingKeys,
  playRemovalLayout,
  useComponentMoment,
} from './component-motion.js'
import { useSettled } from './collection-motion.js'
import { handoffMotionFocus, type MotionPlayback, type MotionRegion } from '../experimental.js'
import { pill } from './pill.js'
import { createWorkspaceCell } from './workspace-motion.js'
import type { DashboardUI } from './dashboard-charts.js'

export interface KanbanDrop {
  column: string
  before: string | null
}
/** Extra room below a column that still drops into it, in CSS pixels or DIPs. */
export const kanbanDropAllowance = 60
export interface KanbanScrollPort {
  offset(): number
  viewport(): { top: number; bottom: number } | undefined
  scrollBy(delta: number): boolean
  frame(tick: () => void): () => void
  now(): number
}
interface TransferEvent {
  id: string
  source: string
  target: string
  method: 'drag'
}
type TransferMove = { beforeKey: string | null }
type TransferFactory = (options: {
  key: string
  target: string
  sourceKeys(): readonly string[]
  targetKeys(): readonly string[]
  centers(): readonly { key: string; center: number }[]
  edgeScroll: KanbanScrollPort
  revision(): unknown
  accept(move: TransferMove): boolean
  preview(move?: TransferMove): void
  commit(move: TransferMove): void
}) => {
  targets: readonly { accept?: (event: TransferEvent, bounds?: DashboardRect) => boolean }[]
  onStart?: () => void
  onMove?: (event: {
    id: string | undefined
    source: string
    bounds: DashboardRect
    method: 'drag'
  }) => void
  onLeave?: (event: TransferEvent) => void
  onCancel?: () => void
  onDrop?: (event: TransferEvent) => unknown
}
export interface KanbanTarget<T = unknown> {
  id: string
  target: T
  padding: { bottom: number }
  accept: (event?: unknown, bounds?: DashboardRect) => boolean
}
export interface KanbanRegistry<T = unknown> {
  zones: Map<string, T>
  scrollPorts: Map<string, KanbanScrollPort>
  /** A card's resting box: where it sits once the layout motion around it settles. */
  cards: Map<string, () => DashboardRect | undefined>
  focus: Map<string, () => void>
  /** Lets a column's cards paint outside it while they glide; returns the restore. */
  unclip: Map<string, () => () => void>
  /** Changes when a column mounts, unmounts or swaps its element or view. */
  revision: Ref<number>
  /** Mounted columns as drop targets for the card, in column order. */
  targets(id: string): KanbanTarget<T>[]
  begin(id: string, cancel: () => void): boolean
  /** The dragged card's bounds and the target under it, in the targets' coordinates. */
  move(target: string | undefined, bounds: DashboardRect): void
  leave(): void
  drop(target?: string): void
  finish(id: string): void
  keyboard(id: string, direction: 'up' | 'down' | 'left' | 'right'): void
}
export const kanbanRegistryKey: InjectionKey<KanbanRegistry> = Symbol('Mavis Kanban registry')
export const kanbanZoneProps = {
  column: { type: String, required: true as const },
  raised: Boolean,
  scrollHeight: Number,
}
export const kanbanDragProps = {
  cardId: { type: String, required: true as const },
  label: String,
  disabled: Boolean,
  animated: Boolean,
}

export function createKanban(
  ui: Pick<DashboardUI, 'Box' | 'Column' | 'Row' | 'Stack' | 'Text' | 'Button'> & {
    window?: CreateCollectionWindow
    Zone: Component
    Drag: Component
    Menu: Component
  },
  platform: 'web' | 'native',
  transferOptions?: TransferFactory,
) {
  const Cell = createWorkspaceCell(ui, platform)
  /** A column's card count. It bumps when the count changes and shakes when a full column refuses a card. */
  const Count = defineComponent({
    name: 'MavisKanbanCount',
    props: {
      text: { type: String, required: true },
      count: { type: Number, required: true },
      refused: { type: Number, default: 0 },
      animated: Boolean,
    },
    setup(props) {
      const { theme } = useMavisTheme()
      const moment = useComponentMoment(
        () => [props.count, props.refused] as const,
        (next, previous) =>
          !props.animated || !previous
            ? false
            : next[1] !== previous[1]
              ? 'shake'
              : next[0] !== previous[0]
                ? 'bump'
                : false,
      )
      return () =>
        pill(ui, platform === 'native', theme.value, {
          text: props.text,
          surface: moment.surface,
          class: 'm-kanban-count',
        })
    },
  })
  return defineComponent({
    name: 'MKanban',
    inheritAttrs: false,
    props: kanbanProps,
    emits: {
      'update:modelValue': (_cards: KanbanCard[]) => true,
      move: (_move: KanbanMove) => true,
    },
    setup(props, { attrs, slots, emit }) {
      const menuOpen = ref<string | null>(null)
      const { theme } = useMavisTheme(),
        announcement = ref(''),
        active = ref<string | null>(null),
        destination = ref<KanbanDrop | null>(null),
        settled = useSettled(),
        landed = ref<Record<string, number>>({}),
        refusals = ref<Record<string, number>>({})
      let refusing: string | undefined,
        known = new Map<string, KanbanCard>(),
        moved: { id: string; from: number; to: number } | undefined
      // A board update walks its cards once. Drag gaps, layout keys and every destination
      // menu reuse the same counts, including cards hidden by the search query.
      const board = computed(() => {
        validateKanban(props.columns, props.modelValue, !!(props.virtual && ui.window))
        const ids = new Map<string, KanbanCard>()
        const counts = new Map<string, number>()
        for (const card of props.modelValue) {
          ids.set(card.id, card)
          counts.set(card.column, (counts.get(card.column) ?? 0) + 1)
        }
        return { ids, counts }
      })
      const countIn = (id: string) => board.value.counts.get(id) ?? 0
      // Reuse normalized labels across keystrokes and share each lane's destination
      // choices. Limits include cards hidden by the current query.
      const searchIndex = computed(() =>
        props.modelValue.map((card) => ({
          card,
          label: (card.title + ' ' + (card.description ?? '')).toLowerCase(),
        })),
      )
      const visible = computed(
        (previous?: { cards: readonly KanbanCard[]; lanes: Map<string, KanbanCard[]> }) => {
          const query = props.query.trim().toLowerCase()
          const cards = query
            ? searchIndex.value
                .filter((item) => item.label.includes(query))
                .map((item) => item.card)
            : [...props.modelValue]
          const lanes = new Map<string, KanbanCard[]>()
          for (const card of cards) {
            const lane = lanes.get(card.column)
            if (lane) lane.push(card)
            else lanes.set(card.column, [card])
          }
          if (
            previous &&
            previous.lanes.size === lanes.size &&
            previous.cards.length === cards.length &&
            cards.every((card, i) => previous.cards[i] === card) &&
            [...lanes].every(([id, list]) => {
              const before = previous.lanes.get(id)
              return before?.length === list.length && list.every((card, i) => before[i] === card)
            })
          )
            return previous
          return { cards, lanes }
        },
      )
      const cardsIn = (id: string) => visible.value.lanes.get(id) ?? []
      const windows = computed(() => {
        const result = new Map<string, CollectionWindow>()
        const options = props.virtual
        if (options && ui.window)
          for (const column of props.columns)
            result.set(
              column.id,
              ui.window(
                { ...options, height: column.scrollHeight ?? options.height },
                [],
                [],
                resolveSpace(theme.value, 'sm'),
              ),
            )
        return result
      })
      const dispose = (views: Map<string, CollectionWindow>) => {
        for (const view of views.values()) view.dispose()
      }
      watch(windows, (_, old) => dispose(old), { flush: 'sync' })
      onScopeDispose(() => dispose(windows.value))
      const viewports = computed(() => {
        const views = windows.value
        for (const [id, view] of views) {
          const list = cardsIn(id)
          view.update(
            list.map((card) => card.id),
            list,
          )
        }
        // A new order can change the visible range while keeping the same viewport.
        return { views }
      })
      const viewport = (id: string) => viewports.value.views.get(id)
      function laneRows(id: string) {
        const list = cardsIn(id)
        const view = viewport(id)
        if (!view) return list.map((card, index) => ({ card, index, pad: 0 }))
        const result: { card?: KanbanCard; index: number; pad: number }[] = []
        let start = 0
        const pad = (end: number) => {
          if (start < end) result.push({ index: start, pad: view.space(start, end) })
        }
        for (const index of view.indices(
          active.value,
          menuOpen.value,
          destination.value?.column === id ? destination.value.before : null,
        )) {
          pad(index)
          result.push({ card: list[index]!, index, pad: 0 })
          start = index + 1
        }
        pad(list.length)
        return result
      }
      const destinations = computed(() => {
        const choices = props.columns.map((column) => ({
          value: column.id,
          label: column.title,
          disabled:
            props.disabled || (column.limit !== undefined && countIn(column.id) >= column.limit),
        }))
        return new Map(
          props.columns.map(({ id }) => [id, choices.filter((item) => item.value !== id)]),
        )
      })
      function choicesFor(card: KanbanCard) {
        const choices = destinations.value.get(card.column)!
        return card.disabled ? choices.map((item) => ({ ...item, disabled: true })) : choices
      }
      const revision = ref(0)
      let session:
        | {
            id: string
            transfers: Map<string, ReturnType<TransferFactory>>
            hovered?: string
            cancel: () => void
            cards: { id: string; column: string; rect: DashboardRect }[]
            drop: KanbanDrop | null
          }
        | undefined
      const transferEvent = (id: string, column: string): TransferEvent => ({
        id: 'destination',
        source: id,
        target: column,
        method: 'drag',
      })
      function startTransfers(id: string) {
        if (!session || !transferOptions) return
        const from = board.value.ids.get(id)?.column
        if (!from) return
        const sourceKeys = cardsIn(from).map((card) => card.id)
        for (const [column, port] of registry.scrollPorts) {
          if (column === from) continue
          const targetKeys = cardsIn(column).map((card) => card.id)
          const baseline = port.offset()
          const rows = session.cards.filter((card) => card.column === column)
          // Validate the real move once, on drop. A stationary pointer at the edge
          // can ask for many previews while a long destination scrolls beneath it.
          const limit = props.columns.find((c) => c.id === column)?.limit
          const allowed = (before: string | null) =>
            (limit === undefined || countIn(column) < limit) &&
            (before === null || board.value.ids.get(before)?.column === column)
          const transfer = transferOptions({
            key: id,
            target: column,
            sourceKeys: () => sourceKeys,
            targetKeys: () => targetKeys,
            centers: () => {
              const shift = baseline - port.offset()
              return rows.map(({ id: key, rect }) => ({
                key,
                center: rect.y + rect.height / 2 + shift,
              }))
            },
            edgeScroll: port,
            revision: () => registry.revision.value,
            accept: (move) => allowed(move.beforeKey),
            preview: (move) => {
              if (session?.id !== id || session.hovered !== column) return
              const next =
                move && allowed(move.beforeKey) ? { column, before: move.beforeKey } : null
              session.drop = next
              destination.value = next
            },
            commit: (move) => commit(id, { column, before: move.beforeKey }),
          })
          session.transfers.set(column, transfer)
          transfer.onStart?.()
        }
      }
      function place(target: string | undefined, bounds: DashboardRect) {
        const column = target === undefined ? undefined : props.columns[Number(target.slice(1))]?.id
        if (!session || column === undefined) return null
        const id = session.id,
          y = bounds.y + bounds.height / 2
        const before =
          session.cards
            .filter((c) => c.column === column && c.id !== id)
            .sort((a, b) => a.rect.y - b.rect.y)
            .find((c) => y < c.rect.y + c.rect.height / 2)?.id ?? null
        return moveKanban(props.columns, props.modelValue, id, column, before, !!viewport(column))
          ? { column, before }
          : null
      }
      function commit(id: string, drop: KanbanDrop) {
        if (props.disabled) return
        const result = moveKanban(
          props.columns,
          props.modelValue,
          id,
          drop.column,
          drop.before,
          !!viewport(drop.column),
        )
        if (!result) return
        const from = props.columns.findIndex((c) => c.id === board.value.ids.get(id)?.column)
        moved = { id, from, to: props.columns.findIndex((c) => c.id === drop.column) }
        landed.value = { ...landed.value, [id]: (landed.value[id] ?? 0) + 1 }
        emit('update:modelValue', result.cards)
        emit('move', result.move)
        void nextTick(() => {
          const card = board.value.ids.get(id),
            column = props.columns.find((c) => c.id === card?.column)
          if (card && column) announcement.value = `${card.title} · ${column.title}`
          const view = column && viewport(column.id)
          if (view) {
            view.reveal(id)
            void nextTick(() => registry.focus.get(id)?.())
          } else registry.focus.get(id)?.()
        })
      }
      function keyboard(id: string, direction: 'up' | 'down' | 'left' | 'right') {
        const card = board.value.ids.get(id)
        if (!card || props.disabled) return
        const list = cardsIn(card.column),
          index = list.findIndex((c) => c.id === id)
        if (direction === 'up' && index > 0)
          commit(id, { column: card.column, before: list[index - 1]!.id })
        if (direction === 'down' && index < list.length - 1)
          commit(id, { column: card.column, before: list[index + 2]?.id ?? null })
        if (direction === 'left' || direction === 'right') {
          const column =
            props.columns[
              props.columns.findIndex((c) => c.id === card.column) + (direction === 'left' ? -1 : 1)
            ]
          if (column) commit(id, { column: column.id, before: null })
        }
      }
      const registry: KanbanRegistry = {
        zones: new Map(),
        scrollPorts: new Map(),
        cards: new Map(),
        focus: new Map(),
        unclip: new Map(),
        revision,
        keyboard,
        targets: (id) =>
          props.columns.flatMap((column, index) => {
            const target = registry.zones.get(column.id)
            return target === undefined
              ? []
              : [
                  {
                    id: `c${index}`,
                    target,
                    padding: { bottom: kanbanDropAllowance },
                    accept: (_event, bounds) => {
                      if (session?.id !== id) return false
                      const transfer = session.transfers.get(column.id)
                      if (transfer && bounds)
                        return (
                          transfer.targets[0]?.accept?.(transferEvent(id, column.id), bounds) ??
                          false
                        )
                      return session.drop?.column === column.id
                    },
                  },
                ]
          }),
        begin(id, cancel) {
          if (props.disabled || !props.draggable || board.value.ids.get(id)?.disabled) return false
          session?.cancel()
          session = {
            id,
            cancel,
            transfers: new Map(),
            drop: null,
            cards: props.columns.flatMap(({ id }) => {
              const view = viewport(id)
              return cardsIn(id).flatMap((card, index) => {
                const rect = registry.cards.get(card.id)?.() ?? view?.rect(index)
                return rect ? [{ id: card.id, column: card.column, rect }] : []
              })
            }),
          }
          startTransfers(id)
          active.value = id
          destination.value = null
          return true
        },
        move(target, bounds) {
          if (!session) return
          const column =
            target === undefined ? undefined : props.columns[Number(target.slice(1))]?.id
          session.hovered = column
          const transfer = column === undefined ? undefined : session.transfers.get(column)
          if (transfer) {
            transfer.onMove?.({ id: 'destination', source: session.id, bounds, method: 'drag' })
            return
          }
          const next = place(target, bounds)
          session.drop = next
          const over = target === undefined ? undefined : props.columns[Number(target.slice(1))]
          const full =
            !next &&
            over?.limit !== undefined &&
            !props.modelValue.some((c) => c.id === session!.id && c.column === over.id) &&
            countIn(over.id) >= over.limit
          if (full && refusing !== over.id) {
            refusing = over.id
            refusals.value = { ...refusals.value, [over.id]: (refusals.value[over.id] ?? 0) + 1 }
          } else if (!full) refusing = undefined
          if (
            destination.value?.column !== next?.column ||
            destination.value?.before !== next?.before
          )
            destination.value = next
        },
        leave() {
          if (session?.hovered)
            session.transfers
              .get(session.hovered)
              ?.onLeave?.(transferEvent(session.id, session.hovered))
          destination.value = null
          refusing = undefined
        },
        drop(target) {
          const current = session
          if (!current) return
          const column =
            target === undefined ? undefined : props.columns[Number(target.slice(1))]?.id
          const transfer = column === undefined ? undefined : current.transfers.get(column)
          if (transfer && column !== undefined) {
            try {
              transfer.onDrop?.(transferEvent(current.id, column))
            } finally {
              registry.finish(current.id)
            }
            return
          }
          registry.finish(current.id)
          if (current.drop) commit(current.id, current.drop)
        },
        finish(id) {
          if (session?.id !== id) return
          const previous = session
          session = undefined
          for (const transfer of previous.transfers.values()) transfer.onCancel?.()
          refusing = undefined
          active.value = null
          destination.value = null
        },
      }
      provide(kanbanRegistryKey, registry)
      watch(
        () => [props.modelValue, props.columns, props.query, props.disabled, props.draggable],
        () => {
          menuOpen.value = null
          const current = session
          current?.cancel()
          if (current) registry.finish(current.id)
        },
        { deep: true, flush: 'sync' },
      )
      // One region per column. Every column is read before any of them renders, so a card that
      // leaves one column and lands in another moves both sets of neighbours from where they were.
      const regions = new Map<string, MotionRegion>()
      const regionOf = (id: string) => {
        let region = regions.get(id)
        if (!region) regions.set(id, (region = createComponentRegion()))
        return region
      }
      const laneKeys = (column: KanbanColumn) => {
        const list = cardsIn(column.id)
        const count = countIn(column.id)
        const gap = destination.value?.column === column.id ? destination.value.before : undefined
        return [
          ':header',
          ...(column.limit !== undefined && count >= column.limit ? [':full'] : []),
          ...laneRows(column.id).flatMap(({ card, index }) =>
            card ? [...(gap === card.id ? [':gap'] : []), 'card:' + card.id] : [':pad:' + index],
          ),
          ...(gap === null ? [':gap'] : []),
          ...(list.length ? [] : [':empty']),
        ]
      }
      let lastVisible = visible.value
      let lastDrop = destination.value
      const playing = new Map<string, MotionPlayback>()
      const lifted = new Map<string, { count: number; restore: () => void }>()
      function unclipWhile(column: string, playback: MotionPlayback) {
        const open = registry.unclip.get(column)
        if (!open) return
        let entry = lifted.get(column)
        if (!entry) {
          const restore = open()
          let restored = false
          entry = {
            count: 0,
            restore: () => {
              if (!restored) restore()
              restored = true
            },
          }
          lifted.set(column, entry)
        }
        const held = entry
        held.count++
        const done = () => {
          if (--held.count) return
          held.restore()
          if (lifted.get(column) === held) lifted.delete(column)
        }
        void playback.finished.then(done, done)
      }
      watch(
        layoutKeys(() => props.columns.map((column) => [column.id, laneKeys(column)])),
        (next, previous) => {
          const lanes = next as [string, string[]][],
            before = new Map(previous as [string, string[]][])
          for (const id of regions.keys())
            if (!lanes.some(([column]) => column === id)) regions.delete(id)
          // Scroll recycling and measurements are not inserts or removals.
          const recycling =
            props.virtual && lastVisible === visible.value && lastDrop === destination.value
          lastVisible = visible.value
          lastDrop = destination.value
          if (recycling) return
          const shown = new Set(lanes.flatMap(([, keys]) => keys))
          for (const [id, keys] of lanes) {
            const prior = before.get(id),
              region = regions.get(id)
            if (!prior || prior === keys || !region) continue
            const leaving = leavingKeys(keys, prior)
            handoffMotionFocus(region, leaving, prior.length)
            if (!props.animated || !region.available) continue
            // A card that moved to another column lands there; only one that left the board fades.
            const exit = leaving.some(
              (index) => prior[index]!.startsWith('card:') && !shown.has(prior[index]!),
            )
            const playback = playRemovalLayout(region, theme.value, { exit })
            playing.set(id, playback)
            unclipWhile(id, playback)
          }
        },
        { deep: true, flush: 'pre' },
      )
      onScopeDispose(() => {
        for (const playback of playing.values()) playback.stop()
        for (const { restore } of lifted.values()) restore()
        lifted.clear()
      })
      return () => {
        // Cards that join the board after mount arrive; a move lands where it was dropped.
        const previous = known,
          landing = moved
        known = board.value.ids
        moved = undefined
        const joining = (id: string) => settled.value && props.animated && !previous.has(id)
        const gap = (column: string, before: string | null) =>
          destination.value?.column === column && destination.value.before === before
            ? h(
                Cell,
                {
                  key: `drop:${before}`,
                  appear: props.animated,
                  moment: 'pop',
                  ...(platform === 'web' ? { 'data-kanban-gap': '' } : {}),
                },
                () =>
                  h(ui.Box, {
                    height: 40,
                    radius: 'md',
                    backgroundColor: theme.value.colors.primary,
                    ...(platform === 'web' ? { style: { opacity: 0.2 } } : { opacity: 0.2 }),
                    accessibilityHidden: true,
                  }),
              )
            : null
        return h(
          ui.Column,
          mergeProps(attrs, {
            id: props.id,
            gap: 'md',
            ...(platform === 'web'
              ? { class: 'm-kanban', role: 'region', 'aria-label': props.label }
              : { accessibilityLabel: props.label }),
          }),
          () => [
            h(ui.Text, { text: props.label, variant: 'heading' }),
            h(
              ui.Stack,
              {
                direction: 'column',
                gap: 'md',
                align: 'stretch',
                responsive: { at: 760, direction: 'row' },
              },
              () =>
                props.columns.map((column) => {
                  const view = viewport(column.id)
                  const list = cardsIn(column.id),
                    count = countIn(column.id),
                    full = column.limit !== undefined && count >= column.limit
                  return h(
                    ui.Zone,
                    {
                      key: column.id,
                      column: column.id,
                      ...view?.attrs,
                      scrollHeight: view?.height ?? column.scrollHeight,
                      raised:
                        active.value !== null &&
                        board.value.ids.get(active.value)?.column === column.id,
                      ...(platform === 'web'
                        ? { style: { flex: '1 1 0', minWidth: 0 } }
                        : { flexGrow: 1 }),
                    },
                    () =>
                      h(
                        ui.Column,
                        {
                          gap: 'sm',
                          padding: 'sm',
                          radius: 'lg',
                          backgroundColor: theme.value.colors.elevated,
                          minHeight: 180,
                          motionRegion: regionOf(column.id),
                          ...(view && { role: 'list', 'aria-label': column.title }),
                        },
                        () => [
                          h(ui.Row, { gap: 'sm', align: 'center' }, () => [
                            h(ui.Text, {
                              text: column.title,
                              variant: 'heading',
                              grow: 1,
                              shrink: 1,
                            }),
                            h(Count, {
                              text: `${count}${column.limit ? ` / ${column.limit}` : ''}`,
                              count: count,
                              refused: refusals.value[column.id] ?? 0,
                              animated: props.animated,
                            }),
                          ]),
                          full
                            ? h(
                                Cell,
                                {
                                  key: 'full',
                                  appear: settled.value && props.animated,
                                  moment: 'pop',
                                },
                                () =>
                                  h(ui.Text, {
                                    text: props.fullLabel,
                                    variant: 'caption',
                                    tone: 'muted',
                                  }),
                              )
                            : null,
                          ...laneRows(column.id).flatMap(({ card, index, pad }) =>
                            !card
                              ? [
                                  h('div', {
                                    key: index,
                                    'aria-hidden': 'true',
                                    style: { height: pad + 'px', flex: 'none' },
                                  }),
                                ]
                              : [
                                  gap(column.id, card.id),
                                  h(
                                    ui.Drag,
                                    {
                                      key: card.id,
                                      cardId: card.id,
                                      ...(view && {
                                        ...view.item(index),
                                        role: 'listitem',
                                        'aria-posinset': index + 1,
                                        'aria-setsize': list.length,
                                      }),
                                      label: `${props.moveLabel}: ${card.title}`,
                                      disabled: props.disabled || card.disabled || !props.draggable,
                                      animated: props.animated,
                                    },
                                    () =>
                                      h(
                                        Cell,
                                        {
                                          signal: landed.value[card.id] ?? 0,
                                          appear:
                                            joining(card.id) ||
                                            (props.animated &&
                                              landing?.id === card.id &&
                                              landing.from !== landing.to),
                                          from: 'above',
                                          moment: landing?.id === card.id ? 'bump' : undefined,
                                        },
                                        () =>
                                          h(
                                            ui.Column,
                                            {
                                              gap: 'sm',
                                              padding: 'md',
                                              radius: 'md',
                                              backgroundColor: theme.value.colors.surface,
                                            },
                                            () => [
                                              ...(slots.card?.({ card, column }) ?? [
                                                h(ui.Text, {
                                                  text: card.title,
                                                  variant: 'heading',
                                                }),
                                                card.description
                                                  ? h(ui.Text, {
                                                      text: card.description,
                                                      tone: 'muted',
                                                      variant: 'caption',
                                                    })
                                                  : null,
                                              ]),
                                              h(ui.Row, { gap: 'xs', wrap: true }, () => [
                                                h(ui.Menu, {
                                                  label: `${props.moveLabel}: ${card.title}`,
                                                  open: menuOpen.value === card.id,
                                                  'onUpdate:open': (open: boolean) => {
                                                    menuOpen.value = open ? card.id : null
                                                  },
                                                  triggerLabel: props.moveLabel,
                                                  disabled: props.disabled || card.disabled,
                                                  items: choicesFor(card),
                                                  onSelect: (to: string) =>
                                                    commit(card.id, { column: to, before: null }),
                                                }),
                                                h(ui.Button, {
                                                  icon: 'chevron-up',
                                                  variant: 'ghost',
                                                  size: 'sm',
                                                  accessibilityLabel: `${props.upLabel}: ${card.title}`,
                                                  disabled:
                                                    props.disabled || card.disabled || index === 0,
                                                  onClick: () => keyboard(card.id, 'up'),
                                                }),
                                                h(ui.Button, {
                                                  icon: 'chevron-down',
                                                  variant: 'ghost',
                                                  size: 'sm',
                                                  accessibilityLabel: `${props.downLabel}: ${card.title}`,
                                                  disabled:
                                                    props.disabled ||
                                                    card.disabled ||
                                                    index === list.length - 1,
                                                  onClick: () => keyboard(card.id, 'down'),
                                                }),
                                              ]),
                                            ],
                                          ),
                                      ),
                                  ),
                                ],
                          ),
                          gap(column.id, null),
                          !list.length
                            ? h(ui.Text, {
                                text: props.emptyLabel,
                                tone: 'muted',
                                variant: 'caption',
                              })
                            : null,
                        ],
                      ),
                  )
                }),
            ),
            h(ui.Text, {
              text: announcement.value,
              variant: 'caption',
              ...(platform === 'web'
                ? { class: 'm-sr-only', role: 'status', 'aria-live': 'polite' }
                : { accessibilityLiveRegion: 'polite' }),
            }),
          ],
        )
      }
    },
  })
}
