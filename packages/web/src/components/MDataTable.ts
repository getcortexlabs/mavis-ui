import { MotionRows } from './MotionRows.js'
import { createCollectionWindow } from '../collection-window.js'
import { defineAsyncComponent, h, nextTick, type VNode } from 'vue'
import { createDataTable } from '@getcortexlabs/mavis-core/vue'
import type { DataColumn } from '@getcortexlabs/mavis-core'
import { cellId, type CellEditFocus, type CellEditMove } from '@getcortexlabs/mavis-core/vue'
import { MRow, MColumn, MBox } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MIcon } from './MIcon.js'
import { MCheckbox } from './MCheckbox.js'
import { MInput } from './MInput.js'
import { MSelect } from './MSelect.js'

const MProgress = /* @__PURE__ */ defineAsyncComponent(() =>
  import('./MProgress.js').then((m) => m.MProgress),
)

/** The keyboard inside one editable table: cells, editors and the table itself, by id. */
function cellFocus(base: () => string, reveal: (key: string) => boolean): CellEditFocus {
  const holder = (cell: string) =>
    typeof document === 'undefined'
      ? null
      : (document.querySelector(`[data-cell="${CSS.escape(cell)}"]`) as HTMLElement | null)
  return {
    focus(target) {
      if (typeof document === 'undefined') return
      if (!target) return void document.getElementById(`${base()}-region`)?.focus()
      const id = cellId(base(), target.row, target.column)
      const focus = () =>
        document.getElementById(target.part === 'editor' ? `${id}-editor` : id)?.focus()
      if (reveal(target.row)) void nextTick(focus)
      else focus()
    },
    holds(target) {
      if (typeof document === 'undefined') return false
      const active = document.activeElement
      if (!active || active === document.body) return true
      return !!holder(cellId(base(), target.row, target.column))?.contains(active)
    },
    keep: {
      // Vue moves a keyed row by removing and inserting it, which takes focus from its editor.
      capture(target) {
        if (typeof document === 'undefined') return undefined
        const active = document.activeElement as HTMLInputElement | null
        const cell = holder(cellId(base(), target.row, target.column))
        if (!active || !cell?.contains(active)) return undefined
        const text = active.tagName === 'INPUT' || active.tagName === 'TEXTAREA'
        return {
          element: active,
          start: text ? active.selectionStart : null,
          end: text ? active.selectionEnd : null,
          direction: text ? active.selectionDirection : null,
        }
      },
      restore(kept) {
        const { element, start, end, direction } = kept as {
          element: HTMLInputElement
          start: number | null
          end: number | null
          direction: 'forward' | 'backward' | 'none' | null
        }
        if (!element.isConnected || document.activeElement === element) return
        element.focus({ preventScroll: true })
        if (start !== null && end !== null)
          element.setSelectionRange(start, end, direction ?? undefined)
      },
    },
  }
}

// Theme access must happen in setup, not in the render callback supplied to the factory.
export const MDataTable = createDataTable(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    Checkbox: MCheckbox,
    Progress: MProgress,
    Icon: MIcon,
    Input: MInput,
    Select: MSelect,
    cellFocus,
    window: createCollectionWindow,
    trigger: ({ id, label, empty, hintId, onActivate }, content) =>
      h(
        'button',
        {
          id,
          type: 'button',
          class: 'm-data-table-cell-trigger',
          'data-cell': id,
          'aria-label': empty ? label : undefined,
          'aria-describedby': hintId,
          onClick: onActivate,
          onKeydown: (event: KeyboardEvent) => {
            if (event.key !== 'F2' || event.altKey || event.ctrlKey || event.metaKey) return
            event.preventDefault()
            onActivate()
          },
        },
        content,
      ),
    editorKeys: ({ multiline, commit, cancel }) => ({
      onKeydown: (event: KeyboardEvent) => {
        if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
        const target = event.target as HTMLElement
        // The list of a choice editor handles its own keys.
        if (target.closest('dialog')) return
        let move: CellEditMove | undefined
        if (event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey)
          move = event.shiftKey ? 'previous' : 'next'
        else if (event.key === 'Enter' && multiline && (event.ctrlKey || event.metaKey))
          move = 'cell'
        else if (event.key === 'Escape' && target.tagName === 'BUTTON') {
          event.preventDefault()
          cancel()
          return
        }
        if (!move) return
        event.preventDefault()
        commit(move)
      },
    }),
    table: (columns, header, rows, label, busy, id, viewport, order) => {
      const cell = (column: DataColumn) => ({
        padding: '12px 16px',
        minWidth: `${column.width ?? 144}px`,
        width: column.width ? `${column.width}px` : undefined,
        textAlign: column.align === 'end' ? ('end' as const) : ('start' as const),
        verticalAlign: 'middle',
      })
      const nodes: VNode[] = []
      let start = 0
      const pad = (end: number) => {
        if (!viewport || start >= end) return
        nodes.push(
          h(
            'tr',
            {
              key: 'pad:' + start,
              'aria-hidden': 'true',
              role: 'presentation',
            },
            [
              h('td', {
                colspan: columns.length,
                style: { padding: 0, border: 'none', height: viewport.space(start, end) + 'px' },
              }),
            ],
          ),
        )
      }
      for (const row of rows) {
        pad(row.index)
        nodes.push(
          h(
            'tr',
            {
              ...viewport?.item(row.index),
              key: row.key,
              'aria-rowindex': viewport && row.index + 2,
              'data-selected': row.selected,
            },
            row.cells.map((content, index) =>
              h(
                'td',
                {
                  key: columns[index]!.key,
                  style: cell(columns[index]!),
                  'data-editing': row.editing === columns[index]!.key ? '' : undefined,
                },
                [content],
              ),
            ),
          ),
        )
        start = row.index + 1
      }
      if (viewport) pad(viewport.count)
      return h(
        'div',
        {
          id,
          ...viewport?.attrs,
          class: 'm-data-table-scroll',
          tabindex: 0,
          role: 'region',
          'aria-label': label,
          style: {
            overflowX: 'auto',
            borderRadius: 'inherit',
            ...(viewport && {
              height: viewport.height + 'px',
              overflowY: 'auto',
              overflowAnchor: 'none',
            }),
          },
        },
        [
          h(
            'table',
            {
              'aria-label': label,
              'aria-busy': busy,
              'aria-rowcount': viewport && viewport.count + 1,
              style: { width: '100%', borderCollapse: 'collapse' },
            },
            [
              h('thead', [
                h(
                  'tr',
                  { 'aria-rowindex': viewport && 1 },
                  columns.map((column, index) =>
                    h(
                      'th',
                      {
                        key: column.key,
                        scope: 'col',
                        'aria-sort': (column as DataColumn & { sort?: string }).sort,
                        style: cell(column),
                      },
                      [header[index]],
                    ),
                  ),
                ),
              ]),
              h(MotionRows, {
                order: viewport ? order : undefined,
                nodes,
              }),
            ],
          ),
        ],
      )
    },
  },
  'web',
)
