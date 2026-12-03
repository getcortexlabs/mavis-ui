import { isChoiceValue, validateChoices, type ChoiceOption, type ChoiceValue } from './choice.js'
import {
  formatNumber,
  parseNumberDraft,
  validateNumberConstraints,
  type NumberLocale,
} from './number-input.js'
import type { DataColumn } from './discovery.js'
import type { RefreshSignal } from './screen-components.js'

/** What an editable cell reads from and commits to its row. */
export type DataCellValue = string | number | null

interface DataCellEditorBase<T> {
  /** The value the editor opens with. By default the field of the item named by the column key. */
  value?: (item: T) => DataCellValue
  /** True keeps the cell of that row read-only. */
  readonly?: (item: T) => boolean
  /** A message refuses the draft before it is committed; the draft stays in the editor. */
  validate?: (value: DataCellValue, item: T) => string | null | undefined
}
export interface DataTextEditor<T = Record<string, unknown>> extends DataCellEditorBase<T> {
  type: 'text'
  /** Return inserts a line; Mod+Enter, Tab or the save button commit. */
  multiline?: boolean
  maxLength?: number
  placeholder?: string
}
export interface DataNumberEditor<T = Record<string, unknown>> extends DataCellEditorBase<T> {
  type: 'number'
  min?: number
  max?: number
  step?: number
  locale?: NumberLocale
}
export interface DataChoiceEditor<T = Record<string, unknown>> extends DataCellEditorBase<T> {
  type: 'choice'
  options: readonly ChoiceOption[]
}
export type DataCellEditor<T = Record<string, unknown>> =
  DataTextEditor<T> | DataNumberEditor<T> | DataChoiceEditor<T>

/** Text and numbers are edited as text; a choice keeps its value. */
export type DataCellDraft = string | ChoiceValue | null

export type DataCellSignal = RefreshSignal
/** One commit of one cell, keyed by the row key and the column key, never by position. */
export interface DataCellChange<T = Record<string, unknown>> {
  item: T
  itemKey: ChoiceValue
  column: DataColumn<T>
  value: DataCellValue
  /** The value the cell showed when editing began. */
  previous: DataCellValue
  /** The value the row holds now; it differs from previous when the row changed meanwhile. */
  current: DataCellValue
  /** Aborted when the person cancels, the row or column leaves, or the table unmounts. */
  signal: DataCellSignal
}
/**
 * `saved`: the application stored the value and updated its rows. `rejected`: the value is not
 * accepted and the draft stays for correction. `failed`: nothing was stored; retry or cancel.
 */
export type DataCellResult =
  | { status: 'saved' }
  | { status: 'rejected'; message: string }
  | { status: 'failed'; message?: string }
export type DataCellCommit<T = Record<string, unknown>> = (
  change: DataCellChange<T>,
) => DataCellResult | Promise<DataCellResult>

export function validateCellEditor(editor: DataCellEditor<never>) {
  if (editor.type === 'number') validateNumberConstraints({ ...editor, step: editor.step ?? 1 })
  else if (editor.type === 'choice') validateChoices(editor.options, null)
  else if (editor.type !== 'text') throw new TypeError('Cell editors are text, number or choice.')
}

/** The editor of a cell, or undefined when the cell is read-only for this row. */
export function cellEditor<T>(column: DataColumn<T>, item: T): DataCellEditor<T> | undefined {
  const editor = column.editor
  return editor && !editor.readonly?.(item) ? editor : undefined
}

export function cellEditValue<T>(column: DataColumn<T>, item: T): DataCellValue {
  const raw = column.editor?.value
    ? column.editor.value(item)
    : (item as Record<string, unknown>)[column.key]
  return raw == null ? null : typeof raw === 'string' || isChoiceValue(raw) ? raw : String(raw)
}

export function cellDraft(editor: DataCellEditor<never>, value: DataCellValue): DataCellDraft {
  if (editor.type === 'choice') return isChoiceValue(value) ? value : null
  if (editor.type === 'number')
    return typeof value === 'number' && Number.isFinite(value)
      ? formatNumber(value, editor.locale ?? 'en-US')
      : ''
  return value == null ? '' : String(value)
}

export function invalidNumberMessage(locale: NumberLocale = 'en-US') {
  return locale === 'pt-BR'
    ? 'Informe um número dentro dos limites.'
    : 'Enter a number within the allowed range.'
}

/** Reads a draft into a value, or the message that keeps it in the editor. */
export function readCellDraft<T>(
  editor: DataCellEditor<T>,
  draft: DataCellDraft,
  item: T,
): { ok: true; value: DataCellValue } | { ok: false; message: string } {
  let value: DataCellValue
  if (editor.type === 'number') {
    const parsed = parseNumberDraft(String(draft ?? ''), editor.locale ?? 'en-US', {
      ...editor,
      step: editor.step ?? 1,
    })
    if (parsed.status !== 'valid' && parsed.status !== 'empty')
      return { ok: false, message: invalidNumberMessage(editor.locale) }
    value = parsed.value
  } else if (editor.type === 'choice') {
    const option = editor.options.find((entry) => entry.value === draft)
    if (draft !== null && (!option || option.disabled))
      return { ok: false, message: 'Choose one of the options.' }
    value = draft
  } else value = String(draft ?? '')
  const message = editor.validate?.(value, item)
  return message ? { ok: false, message } : { ok: true, value }
}

/** A commit that resolves to anything but a result is a failed save, never a saved one. */
export function readCellResult(result: unknown): DataCellResult {
  if (result && typeof result === 'object') {
    const { status, message } = result as { status?: unknown; message?: unknown }
    if (status === 'saved') return { status }
    if (status === 'rejected' && typeof message === 'string' && message.trim())
      return { status, message }
    if (status === 'failed')
      return typeof message === 'string' && message.trim() ? { status, message } : { status }
  }
  return { status: 'failed' }
}

export interface DataCellAddress {
  row: string
  column: string
}
/** The editable cell after (or before) one, in reading order, or undefined at either end. */
export function adjacentCell(
  cells: readonly DataCellAddress[],
  from: DataCellAddress,
  direction: 1 | -1,
) {
  const at = cells.findIndex((cell) => cell.row === from.row && cell.column === from.column)
  return at < 0 ? undefined : cells[at + direction]
}
