import { h, onBeforeUnmount, type VNodeChild } from 'vue'
import {
  choiceKey,
  type ChoiceValue,
  type DataCellAddress,
  type DataCellValue,
  type DataColumn,
  type MavisTheme,
} from '@getcortexlabs/mavis-core'
import { useDataCellEditing, type EditableTableProps } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { useMotionSurface } from '../motion.js'
import type { NativeNode } from '../node.js'
import { MButton } from './actions.js'
import { MSelect } from './select.js'
import { MIcon, MText } from './text.js'

export interface DesktopEditableProps extends EditableTableProps {
  editLabel: string
  saveLabel: string
  cancelLabel: string
  retryLabel: string
  changedLabel: string
}

const address = (row: string, column: string) => `${row}\u0000${column}`
function within(node: NativeNode | null | undefined, box: NativeNode | undefined) {
  for (let entry = node; entry && box; entry = entry.parent) if (entry === box) return true
  return false
}

/**
 * Cell editing on desktop: the shared session (`useDataCellEditing`) with the keyboard of a
 * desktop app. The window reports Tab, Escape and Mod+Return before the field does, so they are
 * taken here; Return in a one-line field arrives as its submit. Keys an input method is composing
 * with never reach the window.
 */
export function useDesktopCellEditing(
  props: DesktopEditableProps,
  keys: () => readonly ChoiceValue[],
  body: () => NativeNode | undefined,
) {
  const host = useDesktopHost()
  const triggers = new Map<string, NativeNode>()
  const boxes = new Map<string, NativeNode>()
  const mark = useNode()
  const alert = useNode()
  const editorOf = (key: string) => {
    const box = boxes.get(key)
    return box ? host.tabStops(box)[0] : undefined
  }
  const editing = useDataCellEditing(props, keys, {
    focus(target) {
      host.afterLayout(() => {
        const key = target && address(target.row, target.column)
        const node = !key
          ? body() && host.tabStops(body()!)[0]
          : target.part === 'editor'
            ? editorOf(key)
            : triggers.get(key)
        if (node?.native) host.backend.focus(node)
      })
    },
    holds(target) {
      const focused = host.backend.focused()
      const key = address(target.row, target.column)
      return !focused || focused === triggers.get(key) || within(focused, boxes.get(key))
    },
    keep: {
      capture(target) {
        const focused = host.backend.focused()
        return within(focused, boxes.get(address(target.row, target.column))) ? focused : undefined
      },
      restore(kept) {
        const node = kept as NativeNode
        if (node.native && host.backend.focused() !== node) host.backend.focus(node)
      },
    },
  })
  useMotionSurface(() => editing.confirmation.surface, mark)
  useMotionSurface(() => editing.refusal.surface, alert)
  onBeforeUnmount(
    host.onKey((event) => {
      const open = editing.active.value
      if (!open || event.alt) return false
      const key = address(open.row, open.column)
      const focused = host.backend.focused()
      if (!within(focused, boxes.get(key))) return false
      if (event.key === 'Escape' && !event.mod) {
        editing.cancel()
        return true
      }
      if (focused !== editorOf(key)) return false
      if (event.key === 'Tab' && !event.mod) {
        editing.commit(event.shift ? 'previous' : 'next')
        return true
      }
      if (event.key === 'Enter' && event.mod) {
        editing.commit('cell')
        return true
      }
      return false
    }),
  )
  return { editing, triggers, boxes, mark, alert, editorOf, host }
}
export type DesktopCellEditing = ReturnType<typeof useDesktopCellEditing>

/** A cell whose column has an editor: a button with the value, or the open editor. */
export function desktopEditableCell(
  state: DesktopCellEditing,
  props: DesktopEditableProps,
  theme: MavisTheme,
  cell: {
    item: Record<string, unknown>
    itemKey: ChoiceValue
    column: DataColumn
    value: DataCellValue
    rowLabel?: string
  },
): VNodeChild {
  const { editing, triggers, boxes, host } = state
  const { colors } = theme
  const { column, itemKey } = cell
  const row = choiceKey(itemKey)
  const key = address(row, column.key)
  const open = editing.active.value
  const blocked = props.disabled || props.loading
  const end = column.align === 'end'
  const shown = cell.value == null || cell.value === '' ? '' : String(cell.value)
  if (!open || open.row !== row || open.column !== column.key) {
    const recent = editing.recent.value
    const saved = recent?.row === row && recent.column === column.key
    const text = h('view', { direction: 'column', width: 0, grow: 1 }, [
      h(MText, { text: shown || '—', align: end ? 'right' : 'left' }),
    ])
    if (blocked) return text
    return h(
      'press',
      {
        ref: (node: unknown) => {
          if (node) triggers.set(key, node as NativeNode)
          else if (triggers.get(key)) triggers.delete(key)
        },
        direction: 'row',
        align: 'center',
        gap: 6,
        grow: 1,
        shrink: 1,
        width: 0,
        minHeight: 32,
        paddingX: 4,
        radius: 6,
        role: 'button',
        label: shown || column.label,
        tooltip: props.editLabel,
        focusColor: colors.primary,
        onPress: () => editing.start(itemKey, column.key),
        onKey: (event: { key: string; mod: boolean; alt: boolean }) => {
          if (event.mod || event.alt) return false
          if (event.key !== 'Enter' && event.key !== 'F2' && event.key !== ' ') return false
          editing.start(itemKey, column.key)
          return true
        },
      },
      [
        text,
        h('view', saved ? { ref: state.mark } : {}, [
          h(MIcon, {
            name: saved ? 'check' : 'pencil',
            size: 14,
            tone: saved ? 'success' : 'muted',
          }),
        ]),
      ],
    )
  }
  const saving = open.status === 'saving'
  const failed = open.status === 'failed'
  const label = cell.rowLabel ? `${column.label}, ${cell.rowLabel}` : column.label
  const error = open.status === 'invalid' ? open.message : undefined
  const note = saving
    ? props.savingLabel
    : open.changed
      ? `${props.changedLabel}: ${open.current ?? '—'}`
      : undefined
  const control =
    open.type === 'choice'
      ? h(MSelect, {
          label,
          options: column.editor?.type === 'choice' ? column.editor.options : [],
          modelValue: open.draft,
          disabled: saving || blocked,
          error,
          helperText: note,
          'onUpdate:modelValue': (value: ChoiceValue | null) => {
            // The choice is made in the list; the keyboard returns to the field before the save.
            const field = state.editorOf(key)
            if (field) host.backend.focus(field)
            editing.setDraft(value)
            editing.commit('cell')
          },
        })
      : h(
          'view',
          {
            direction: 'row',
            align: 'start',
            paddingX: 8,
            paddingY: 6,
            backgroundColor: saving ? colors.elevated : colors.surface,
            borderWidth: error ? 2 : 1,
            borderColor: error ? colors.danger : colors.primary,
            radius: 6,
          },
          [
            h('input', {
              label,
              value: open.draft === null ? '' : String(open.draft),
              multiline: (column.editor?.type === 'text' && column.editor.multiline) || undefined,
              rows: column.editor?.type === 'text' && column.editor.multiline ? 3 : undefined,
              maxLength: column.editor?.type === 'text' ? column.editor.maxLength : undefined,
              placeholder: column.editor?.type === 'text' ? column.editor.placeholder : undefined,
              readonly: saving || blocked || undefined,
              invalid: Boolean(error) || undefined,
              help: error ?? note,
              autocorrect: open.type === 'number' ? false : undefined,
              fontSize: theme.typography.body.fontSize,
              color: colors.text,
              placeholderColor: colors.muted,
              width: 0,
              grow: 1,
              onInput: (value: string) => editing.setDraft(value),
              onSubmit: () => editing.commit('cell'),
            }),
          ],
        )
  const message = error ?? (failed ? open.message : note)
  return h(
    'view',
    {
      ref: (node: unknown) => {
        if (node) boxes.set(key, node as NativeNode)
        else if (boxes.get(key)) boxes.delete(key)
      },
      direction: 'column',
      align: 'stretch',
      gap: 4,
      grow: 1,
      shrink: 1,
      width: 0,
      paddingY: 4,
    },
    [
      control,
      open.type !== 'choice' && message
        ? h(MText, {
            text: message,
            variant: 'caption',
            tone: error || failed ? 'danger' : 'muted',
          })
        : open.type === 'choice' && failed
          ? h(MText, { text: open.message, variant: 'caption', tone: 'danger' })
          : null,
      h('view', { direction: 'row', align: 'center', gap: 4 }, [
        failed
          ? h(MButton, {
              size: 'sm',
              variant: 'secondary',
              icon: 'rotate-ccw',
              text: props.retryLabel,
              onClick: () => editing.commit(open.after),
            })
          : h(MButton, {
              size: 'sm',
              variant: 'ghost',
              icon: 'check',
              accessibilityLabel: props.saveLabel,
              loading: saving,
              loadingText: props.savingLabel,
              onClick: () => editing.commit('cell'),
            }),
        h(MButton, {
          size: 'sm',
          variant: 'ghost',
          icon: 'x',
          accessibilityLabel: props.cancelLabel,
          onClick: () => editing.cancel(),
        }),
        error || failed
          ? h('view', { ref: state.alert }, [
              h(MIcon, { name: 'circle-alert', size: 16, tone: 'danger' }),
            ])
          : null,
      ]),
    ],
  )
}

/** The text outcome of the last edit, beside the rows. */
export function desktopEditStatus(state: DesktopCellEditing) {
  const text = state.editing.announcement.value
  return h('view', { role: 'status', label: text || undefined }, [
    h(MText, { text, variant: 'caption', tone: 'muted' }),
  ])
}

export type { DataCellAddress }
