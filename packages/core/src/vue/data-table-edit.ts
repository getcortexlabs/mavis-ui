import {
  computed,
  h,
  nextTick,
  onBeforeUpdate,
  onScopeDispose,
  onUpdated,
  shallowRef,
  watch,
  type Component,
  type PropType,
  type VNodeChild,
} from '@vue/runtime-core'
import { choiceKey, type ChoiceValue } from '../choice.js'
import {
  cellDraft,
  cellEditValue,
  cellEditor,
  readCellDraft,
  readCellResult,
  validateCellEditor,
  type DataCellAddress,
  type DataCellCommit,
  type DataCellDraft,
  type DataCellEditor,
  type DataCellResult,
  type DataCellValue,
} from '../data-edit.js'
import type { DataColumn } from '../discovery.js'
import { useComponentMoment } from './component-motion.js'

export const dataTableEditProps = {
  /** Stores one edited cell and answers with an explicit result. Editable columns require it. */
  commitCell: Function as PropType<DataCellCommit>,
  /** Describes an editable cell to assistive technology. */
  editLabel: { type: String, default: 'Edit' },
  saveLabel: { type: String, default: 'Save' },
  cancelLabel: { type: String, default: 'Cancel' },
  retryLabel: { type: String, default: 'Retry' },
  savingLabel: { type: String, default: 'Saving' },
  savedLabel: { type: String, default: 'Saved' },
  failedLabel: { type: String, default: 'Could not save' },
  /** Shown with the new value when the row changes while its edited cell holds a draft. */
  changedLabel: { type: String, default: 'Changed elsewhere' },
}

type Row = Record<string, unknown>
export interface EditableTableProps {
  items: readonly Row[]
  columns: readonly DataColumn[]
  commitCell?: DataCellCommit
  disabled: boolean
  loading: boolean
  savingLabel: string
  savedLabel: string
  failedLabel: string
}
export type CellEditStatus = 'editing' | 'saving' | 'invalid' | 'failed'
export interface CellEditSession extends DataCellAddress {
  id: number
  itemKey: ChoiceValue
  type: DataCellEditor['type']
  draft: DataCellDraft
  /** The draft the editor opened with; equal drafts are not the person's work. */
  initial: DataCellDraft
  previous: DataCellValue
  current: DataCellValue
  status: CellEditStatus
  message: string
  /** The row changed while this cell held a draft. */
  changed: boolean
  cancelling: boolean
  /** Where the keyboard goes once the save lands. */
  after: CellEditMove
  index: number
}
export type CellEditMove = 'cell' | 'next' | 'previous'
export interface CellEditFocus {
  /** Moves the keyboard to a cell (`part` of it) or, with null, to the table itself. */
  focus?(target: (DataCellAddress & { part: 'cell' | 'editor' }) | null): void
  /** Whether the keyboard is in this cell, or nowhere after a node holding it left. */
  holds?(target: DataCellAddress): boolean
  /** Keyed moves detach the focused editor; these put the keyboard back where it was. */
  keep?: { capture(target: DataCellAddress): unknown; restore(kept: unknown): void }
}

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  !!value && typeof (value as { then?: unknown }).then === 'function'

/**
 * One cell edit at a time, keyed by row key and column key. Drafts live here, not in the cell
 * views; the rows stay the application's and change only through `commitCell`.
 */
export function useDataCellEditing(
  props: EditableTableProps,
  keys: () => readonly ChoiceValue[],
  focus: CellEditFocus,
) {
  const active = shallowRef<CellEditSession | null>(null)
  const recent = shallowRef<DataCellAddress | null>(null)
  const announcement = shallowRef('')
  const confirmation = useComponentMoment()
  const refusal = useComponentMoment()
  let editorHandle: { focus?: unknown } | null = null
  let alive = true,
    sessions = 0,
    attempts = 0,
    request: AbortController | undefined
  // Built lazily on the first edit. A draft can change many times before the row order does.
  const rowPositions = computed(() => {
    const result = new Map<string, number>()
    keys().forEach((key, index) => result.set(choiceKey(key), index))
    return result
  })
  const rowIndex = (row: string) => rowPositions.value.get(row) ?? -1
  const columnOf = (key: string) => props.columns.find((column) => column.key === key)
  const enabled = () => !!props.commitCell && props.columns.some((column) => column.editor)

  function editable(item: Row, column: DataColumn) {
    return !!props.commitCell && !!cellEditor(column, item)
  }
  // Tab usually moves one cell. Use the current keyed order, including after an
  // asynchronous save, and stop at the first editable neighbour.
  function neighbour(from: DataCellAddress, direction: 1 | -1) {
    const { columns, items } = props
    let row = rowIndex(from.row)
    let column = columns.findIndex((c) => c.key === from.column)
    if (row < 0 || column < 0 || !cellEditor(columns[column]!, items[row]!)) return
    column += direction
    for (; row >= 0 && row < items.length; row += direction) {
      for (; column >= 0 && column < columns.length; column += direction) {
        const next = columns[column]!
        if (cellEditor(next, items[row]!)) return { row: choiceKey(keys()[row]!), column: next.key }
      }
      column = direction === 1 ? 0 : columns.length - 1
    }
  }
  function after(fn: () => void) {
    void nextTick(() => {
      if (alive) fn()
    })
  }
  function focusEditor() {
    after(() => {
      const open = active.value
      if (!open) return
      if (typeof editorHandle?.focus === 'function') editorHandle.focus()
      else focus.focus?.({ row: open.row, column: open.column, part: 'editor' })
    })
  }
  /** The mounted editor; its own focus() reaches native fields that have no document. */
  function bindEditor(handle: unknown) {
    editorHandle = handle && typeof handle === 'object' ? (handle as { focus?: unknown }) : null
  }
  function move(from: CellEditSession, to: CellEditMove) {
    if (focus.holds && !focus.holds(from)) return
    const target = to === 'cell' ? from : (neighbour(from, to === 'next' ? 1 : -1) ?? from)
    after(() => focus.focus?.({ row: target.row, column: target.column, part: 'cell' }))
  }
  function close(to: CellEditMove) {
    const open = active.value
    if (!open) return
    active.value = null
    announcement.value = ''
    move(open, to)
  }
  /** The row or column left: the draft goes, a pending save is abandoned, never undone. */
  function drop(open: CellEditSession) {
    const held = focus.holds?.(open) ?? false
    request?.abort()
    request = undefined
    active.value = null
    announcement.value = ''
    if (!held) return
    after(() => {
      const order = keys()
      const index = Math.min(open.index, order.length - 1)
      const item = props.items[index]
      const row = index < 0 ? undefined : choiceKey(order[index]!)
      const column =
        item &&
        (props.columns.find((entry) => entry.key === open.column && editable(item, entry)) ??
          props.columns.find((entry) => editable(item, entry)))
      focus.focus?.(row && column ? { row, column: column.key, part: 'cell' } : null)
    })
  }
  function refuse(open: CellEditSession, status: 'invalid' | 'failed', message: string) {
    const held = focus.holds?.(open) ?? true
    active.value = { ...open, status, message, cancelling: false }
    announcement.value = message
    after(() => refusal.play('shake'))
    if (held) focusEditor()
  }

  function start(itemKey: ChoiceValue, columnKey: string) {
    if (props.disabled || props.loading) return
    const row = choiceKey(itemKey)
    const index = rowIndex(row)
    const item = props.items[index]
    const column = columnOf(columnKey)
    const editor = item && column && props.commitCell ? cellEditor(column, item) : undefined
    if (!item || !column || !editor) return
    const open = active.value
    if (open) {
      const same = open.row === row && open.column === columnKey
      // A save in flight or someone's typing is never thrown away by opening another cell.
      if (same || open.status !== 'editing' || open.draft !== open.initial) {
        focusEditor()
        return
      }
    }
    const value = cellEditValue(column, item)
    const draft = cellDraft(editor, value)
    active.value = {
      id: ++sessions,
      row,
      column: columnKey,
      itemKey,
      type: editor.type,
      draft,
      initial: draft,
      previous: value,
      current: value,
      status: 'editing',
      message: '',
      changed: false,
      cancelling: false,
      after: 'cell',
      index,
    }
    recent.value = null
    announcement.value = ''
    focusEditor()
  }
  function setDraft(draft: DataCellDraft) {
    const open = active.value
    if (!open || open.status === 'saving' || props.disabled || props.loading) return
    active.value = { ...open, draft, status: 'editing', message: '' }
  }
  function commit(to: CellEditMove = 'cell') {
    const open = active.value
    const commitCell = props.commitCell
    if (!open || open.status === 'saving' || props.disabled || props.loading || !commitCell) return
    const item = props.items[rowIndex(open.row)]
    const column = columnOf(open.column)
    const editor = item && column ? cellEditor(column, item) : undefined
    if (!item || !column || !editor) return drop(open)
    const read = readCellDraft(editor, open.draft, item)
    if (!read.ok) return refuse(open, 'invalid', read.message)
    if (Object.is(read.value, open.current)) return close(to)
    const id = open.id
    const attempt = ++attempts
    const abort = new AbortController()
    request = abort
    active.value = { ...open, status: 'saving', message: '', cancelling: false, after: to }
    announcement.value = props.savingLabel
    const settle = (outcome: unknown) => {
      const now = active.value
      // A newer edit, a removed row or an unmounted table owns the state now.
      if (!alive || !now || now.id !== id || attempt !== attempts) return
      request = undefined
      const result: DataCellResult = readCellResult(outcome)
      if (result.status === 'saved') {
        active.value = null
        recent.value = { row: now.row, column: now.column }
        announcement.value = props.savedLabel
        after(() => confirmation.play('pop'))
        move(now, now.after)
      } else if (now.cancelling) close('cell')
      else if (result.status === 'rejected') refuse(now, 'invalid', result.message)
      else refuse(now, 'failed', result.message ?? props.failedLabel)
    }
    let outcome: DataCellResult | Promise<DataCellResult>
    try {
      outcome = commitCell({
        item,
        itemKey: open.itemKey,
        column,
        value: read.value,
        previous: open.previous,
        current: open.current,
        signal: abort.signal,
      })
    } catch {
      return settle(undefined)
    }
    if (isThenable(outcome)) outcome.then(settle, () => settle(undefined))
    else settle(outcome)
  }
  /** While saving, cancel asks the application to abort; a write that landed stays saved. */
  function cancel() {
    const open = active.value
    if (!open) return
    if (open.status !== 'saving') return close('cell')
    active.value = { ...open, cancelling: true }
    request?.abort()
  }

  watch(
    () => {
      const open = active.value
      if (!open) return null
      const index = rowIndex(open.row)
      const item = props.items[index]
      const column = columnOf(open.column)
      const editor = item && column ? cellEditor(column, item) : undefined
      return {
        open,
        index,
        editor,
        value: item && column && editor ? cellEditValue(column, item) : undefined,
        commit: props.commitCell,
      }
    },
    (state) => {
      if (!state) return
      const { open, index, editor, value } = state
      if (!editor || editor.type !== open.type || !state.commit) return drop(open)
      if (Object.is(value, open.current)) {
        if (index !== open.index) active.value = { ...open, index }
        return
      }
      const next = value ?? null
      if (open.status === 'editing' && open.draft === open.initial) {
        const draft = cellDraft(editor, next)
        active.value = {
          ...open,
          index,
          draft,
          initial: draft,
          previous: next,
          current: next,
          changed: false,
        }
      } else
        active.value = {
          ...open,
          index,
          current: next,
          changed: open.changed || open.status !== 'saving',
        }
    },
    { flush: 'pre' },
  )
  if (focus.keep) {
    const keep = focus.keep
    let kept: unknown
    onBeforeUpdate(() => {
      const open = active.value
      kept = open ? keep.capture(open) : undefined
    })
    onUpdated(() => {
      if (kept !== undefined) keep.restore(kept)
      kept = undefined
    })
  }
  onScopeDispose(() => {
    alive = false
    request?.abort()
    request = undefined
  })
  return {
    active,
    recent,
    announcement,
    confirmation,
    refusal,
    enabled,
    editable,
    bindEditor,
    start,
    setDraft,
    commit,
    cancel,
  }
}
export type DataCellEditing = ReturnType<typeof useDataCellEditing>

export interface CellEditUi {
  Row: Component
  Column: Component
  Text: Component
  Button: Component
  Icon: Component
  Input: Component
  Select: Component
  /** The pressable that holds the value of an editable cell; it starts the edit. */
  trigger(
    options: {
      id: string
      label: string
      hint: string
      /** The element that says the cell can be edited; Web describes the trigger with it. */
      hintId: string
      /** The cell shows no value, so the label (the column) names the trigger. */
      empty: boolean
      onActivate: () => void
    },
    content: VNodeChild[],
  ): VNodeChild
  /** Keys an editor reports to the table: Tab and Shift-Tab, and Mod+Enter in a text area. */
  editorKeys?(options: {
    multiline: boolean
    commit(to: CellEditMove): void
    cancel(): void
  }): Record<string, unknown>
}

export function cellId(base: string, row: string, column: string) {
  return `${base}-cell-${encodeURIComponent(JSON.stringify([row, column]))}`
}

export function validateEditableColumns(columns: readonly DataColumn[], commit: unknown) {
  for (const column of columns)
    if (column.editor) {
      validateCellEditor(column.editor)
      if (typeof commit !== 'function')
        throw new TypeError('Editable columns require commitCell on the table.')
    }
}

interface EditableCellProps extends EditableTableProps {
  editLabel: string
  saveLabel: string
  cancelLabel: string
  retryLabel: string
  changedLabel: string
}
/** The content of one cell: its display, the trigger around it, or the editor of the draft. */
export function renderEditableCell(
  ui: CellEditUi,
  platform: 'web' | 'native',
  editing: DataCellEditing,
  props: EditableCellProps,
  base: string,
  cell: {
    item: Row
    itemKey: ChoiceValue
    column: DataColumn
    /** Resolved while building the display so a row predicate runs only once. */
    editor?: DataCellEditor
    value: string | number | null | undefined
    rowLabel?: string
    display: VNodeChild
  },
): VNodeChild {
  const { item, itemKey, column } = cell
  const row = choiceKey(itemKey)
  const editor = cell.editor ?? (props.commitCell && cellEditor(column, item))
  if (!editor) return cell.display
  const id = cellId(base, row, column.key)
  const open = editing.active.value
  const blocked = props.disabled || props.loading
  if (!open || open.row !== row || open.column !== column.key) {
    const recent = editing.recent.value
    const saved = recent?.row === row && recent.column === column.key
    if (blocked) return cell.display
    return ui.trigger(
      {
        id,
        label: cell.value == null || cell.value === '' ? column.label : String(cell.value),
        empty: cell.value == null || cell.value === '',
        hint: props.editLabel,
        hintId: `${base}-edit-hint`,
        onActivate: () => editing.start(itemKey, column.key),
      },
      [
        cell.display,
        h(ui.Icon, {
          name: saved ? 'check' : 'pencil',
          size: 14,
          tone: saved ? 'success' : 'muted',
          motionSurface: saved ? editing.confirmation.surface : undefined,
        }),
      ],
    )
  }
  const saving = open.status === 'saving'
  const label = cell.rowLabel ? `${column.label}, ${cell.rowLabel}` : column.label
  const helperText = saving
    ? props.savingLabel
    : open.changed
      ? `${props.changedLabel}: ${String(open.current ?? '—')}`
      : ''
  const error = open.status === 'invalid' ? open.message : ''
  const keys =
    ui.editorKeys?.({
      multiline: editor.type === 'text' && !!editor.multiline,
      commit: editing.commit,
      cancel: editing.cancel,
    }) ?? {}
  const control =
    editor.type === 'choice'
      ? h(ui.Select, {
          id: `${id}-editor`,
          label,
          options: editor.options,
          modelValue: open.draft,
          disabled: saving || blocked,
          error,
          helperText,
          ...keys,
          ref: editing.bindEditor,
          'onUpdate:modelValue': (value: ChoiceValue) => {
            editing.setDraft(value)
            editing.commit('cell')
          },
        })
      : h(ui.Input, {
          id: `${id}-editor`,
          label,
          modelValue: String(open.draft ?? ''),
          readonly: saving || blocked,
          error,
          helperText,
          returnKey: 'done',
          ...(editor.type === 'number'
            ? { inputmode: 'decimal', autocapitalize: 'none', autocorrect: false }
            : {
                multiline: !!editor.multiline,
                rows: editor.multiline ? 3 : undefined,
                maxLength: editor.maxLength,
                placeholder: editor.placeholder,
              }),
          ...keys,
          ref: editing.bindEditor,
          'onUpdate:modelValue': (value: string) => editing.setDraft(value),
          onSubmit: () => editing.commit('cell'),
          onEscape: () => editing.cancel(),
        })
  const failed = open.status === 'failed'
  return h(
    ui.Column,
    {
      gap: 'xs',
      ...(platform === 'web'
        ? {
            class: 'm-data-table-editing',
            'data-cell': id,
            'aria-busy': saving ? 'true' : undefined,
          }
        : {}),
    },
    () => [
      control,
      failed ? h(ui.Text, { text: open.message, variant: 'caption', tone: 'danger' }) : null,
      h(ui.Row, { gap: 'xs', align: 'center', wrap: true }, () => [
        failed
          ? h(ui.Button, {
              text: props.retryLabel,
              accessibilityLabel: props.retryLabel,
              icon: 'rotate-ccw',
              size: 'sm',
              variant: 'secondary',
              disabled: blocked,
              onClick: () => editing.commit(open.after),
            })
          : h(ui.Button, {
              icon: 'check',
              accessibilityLabel: props.saveLabel,
              size: 'sm',
              variant: 'ghost',
              loading: saving,
              loadingText: props.savingLabel,
              disabled: blocked,
              onClick: () => editing.commit('cell'),
            }),
        h(ui.Button, {
          icon: 'x',
          accessibilityLabel: props.cancelLabel,
          size: 'sm',
          variant: 'ghost',
          onClick: () => editing.cancel(),
        }),
        open.status === 'invalid' || failed
          ? h(ui.Icon, {
              name: 'circle-alert',
              size: 16,
              tone: 'danger',
              motionSurface: editing.refusal.surface,
            })
          : null,
      ]),
    ],
  )
}
