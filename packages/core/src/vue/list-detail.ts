import {
  computed,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  shallowRef,
  watch,
  type PropType,
} from '@vue/runtime-core'
import {
  checkListDetailKey,
  checkListWidth,
  isListDetailKey,
  listDetailLayout,
  listDetailPanes,
  type ListDetailKey,
  type ListDetailLayout,
  type ListDetailPane,
  type ListDetailPolicy,
  type ListDetailReason,
} from '../list-detail.js'

export const listDetailProps = {
  id: String,
  label: { type: String, required: true as const },
  /** The record the detail shows; `null` shows the list alone in a stack, the empty slot beside it. */
  selected: { type: [String, Number] as PropType<ListDetailKey | null>, default: null },
  layout: { type: String as PropType<ListDetailPolicy>, default: 'auto' },
  initialLayout: { type: String as PropType<ListDetailLayout>, default: 'stack' },
  breakpoint: { type: Number, default: 720 },
  listWidth: { type: Number, default: 320 },
  /** Without a height the composition grows with its parent when `grow` is set. */
  height: Number,
  grow: { type: Number, default: 0 },
  direction: String as PropType<'ltr' | 'rtl'>,
  animated: { type: Boolean, default: true },
  listLabel: { type: String, default: 'List' },
  detailLabel: { type: String, default: 'Detail' },
  backLabel: { type: String, default: 'Back' },
}

export const listDetailEmits = {
  'update:selected': (_key: ListDetailKey | null, _reason: ListDetailReason) => true,
  layout: (_layout: ListDetailLayout) => true,
}

/** Spread on a row: focus comes back to it by key, wherever it moved in the list. */
export interface ListDetailRow {
  ref: (value: unknown) => void
  'data-mavis-focus-key': string
}
export interface ListDetailListScope {
  selected: ListDetailKey | null
  layout: ListDetailLayout
  select(key: ListDetailKey): void
  row(key: ListDetailKey): ListDetailRow
}
export interface ListDetailDetailScope {
  selected: ListDetailKey
  layout: ListDetailLayout
  back(): void
}
export interface ListDetailEmptyScope {
  layout: ListDetailLayout
}

/** What a renderer does for the composition; the composition decides when. */
export interface ListDetailHost {
  /** The pane holding the keyboard or assistive focus, when it is inside the composition. */
  focused(): ListDetailPane | null
  /** Where the list is scrolled to, by row key, while the list can be measured. */
  anchor(): unknown
  /** Scrolls the list back to an anchor once the list has its new geometry. */
  restore(anchor: unknown): void
  /** Focuses the detail, or the row of a key in the list (the list itself without that row). */
  focus(pane: ListDetailPane, key?: ListDetailKey | null): void
  /** Plays the arrival of the pane a stack turned to. Reduced motion belongs to the adapter. */
  enter(pane: ListDetailPane): { stop(): void } | undefined
  release(): void
}

type Props = Readonly<{
  selected: ListDetailKey | null
  layout: ListDetailPolicy
  initialLayout: ListDetailLayout
  breakpoint: number
  listWidth: number
  animated: boolean
}>
type Emit = {
  (event: 'update:selected', key: ListDetailKey | null, reason: ListDetailReason): void
  (event: 'layout', layout: ListDetailLayout): void
}
interface Snapshot {
  focused: ListDetailPane | null
  layout: ListDetailLayout
  selected: ListDetailKey | null
}

/**
 * The state every renderer shares. The detail is one subtree whose presentation changes; a
 * renderer keeps it mounted across layouts, so drafts and requests have a single owner.
 */
export function useListDetail(props: Props, emit: Emit) {
  const width = shallowRef<number>()
  const layout = computed(() => listDetailLayout(props, width.value))
  const panes = computed(() => listDetailPanes(layout.value, props.selected))
  const rows = new Map<ListDetailKey, unknown>()
  const refs = new Map<ListDetailKey, (value: unknown) => void>()
  let host: ListDetailHost | undefined
  let playback: { stop(): void } | undefined
  let anchor: unknown
  let before: Snapshot | undefined
  let last: ListDetailKey | null = null
  let asked = false
  let active = true

  watch(layout, (value) => emit('layout', value))
  watch(
    () => props.selected,
    (_, previous) => {
      if (previous !== null) last = previous
    },
  )

  const stop = () => {
    const current = playback
    playback = undefined
    current?.stop()
  }
  // Read before the panes change: what had the focus, and where the list was scrolled to.
  watch(
    [layout, () => props.selected],
    (_, [previousLayout, previousSelected]) => {
      if (!host || !active || before) return
      const current = host.anchor()
      if (current !== undefined) anchor = current
      before = { focused: host.focused(), layout: previousLayout, selected: previousSelected }
    },
    { flush: 'pre' },
  )
  watch(
    [layout, () => props.selected],
    ([next, selected]) => {
      const previous = before
      before = undefined
      if (!host || !active || !previous) return
      const shown = listDetailPanes(previous.layout, previous.selected)
      const visible = listDetailPanes(next, selected)
      const reshaped = previous.layout !== next
      stop()
      if (!reshaped && next === 'stack' && props.animated) {
        const pane: ListDetailPane = visible.detail ? 'detail' : 'list'
        if (!shown[pane]) playback = host.enter(pane)
      }
      if (visible.list && (reshaped || !shown.list) && anchor !== undefined) host.restore(anchor)
      const was = previous.focused
      if (was === 'detail' && selected === null && previous.selected !== null)
        host.focus('list', previous.selected)
      else if (was && !visible[was])
        host.focus(was === 'list' ? 'detail' : 'list', previous.selected ?? last)
      else if (was === 'detail' && selected !== previous.selected) host.focus('detail')
    },
    { flush: 'post' },
  )

  onDeactivated(() => {
    active = false
    before = undefined
    stop()
  })
  onActivated(() => {
    active = true
  })
  onBeforeUnmount(() => {
    active = false
    stop()
    host?.release()
    host = undefined
    rows.clear()
    refs.clear()
  })

  function select(key: ListDetailKey) {
    if (!isListDetailKey(key))
      throw new TypeError('A list-detail key is a non-empty string or a finite number.')
    if (key !== props.selected) emit('update:selected', key, 'select')
  }
  /** One request per press: Android reports a system back to every claimant it has. */
  function back() {
    if (props.selected === null || asked) return
    asked = true
    void Promise.resolve().then(() => {
      asked = false
    })
    emit('update:selected', null, 'back')
  }
  function row(key: ListDetailKey): ListDetailRow {
    if (!isListDetailKey(key))
      throw new TypeError('A list-detail key is a non-empty string or a finite number.')
    let set = refs.get(key)
    if (!set) {
      set = (value: unknown) => {
        if (value) rows.set(key, value)
        else rows.delete(key)
      }
      refs.set(key, set)
    }
    return { ref: set, 'data-mavis-focus-key': String(key) }
  }

  return {
    /** Renderers call this first in render: a setup that throws during SSR leaves Vue unsure it is SSR. */
    check() {
      checkListDetailKey(props.selected)
      checkListWidth(props.listWidth)
    },
    layout,
    panes,
    select,
    back,
    row,
    /** The rendered row of a key, when it is mounted. */
    rowOf: (key: ListDetailKey) => rows.get(key),
    /** Every mounted row, by key, in no particular order. */
    rowEntries: () => [...rows],
    measure(value: number) {
      if (Number.isFinite(value) && value > 0 && value !== width.value) width.value = value
    },
    attach(next: ListDetailHost) {
      stop()
      host?.release()
      host = next
    },
  }
}
