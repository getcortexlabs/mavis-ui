import { MotionRows } from './MotionRows.js'
import { h } from 'vue'
import {
  createDiscoveryControls,
  createCarousel,
  createTreeView,
  createDataTable,
} from '@getcortexlabs/mavis-core/vue'
import type { DataColumn } from '@getcortexlabs/mavis-core'
import { cellId, type CellEditFocus, type CellEditMove } from '@getcortexlabs/mavis-core/vue'
import { MRow, MColumn, MBox } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MIcon } from './MIcon.js'
import { MSlider } from './MSlider.js'
import { MCheckbox } from './MCheckbox.js'
import { MInput } from './MInput.js'
import { MSelect } from './MSelect.js'
import { MProgress } from './MProgress.js'
import { MReveal } from './MReveal.js'
import { DateCalendar } from './DateCalendar.js'
import { prefersReducedMotion } from '../reduced-reading.js'
import { installMotionFeatures } from '../motion-features.js'
import { drag } from '../features/input.js'

installMotionFeatures([drag])

const ui = {
  Row: MRow,
  Column: MColumn,
  Box: MBox,
  Text: MText,
  Button: MButton,
  Icon: MIcon,
  Slider: MSlider,
  Checkbox: MCheckbox,
  Progress: MProgress,
  Reveal: MReveal,
  Calendar: DateCalendar,
}
export const { MCalendar, MRating } = createDiscoveryControls(ui, 'web')
export const MTreeView = createTreeView(
  {
    ...ui,
    reduced: prefersReducedMotion,
    focus: (id) => document.getElementById(id)?.focus(),
    containsFocus: (id) => !!document.getElementById(id)?.contains(document.activeElement),
  },
  'web',
)
export const MCarousel = createCarousel(
  {
    ...ui,
    gestures: (move, direction) => ({
      tabindex: 0,
      onVnodeMounted: (node: { el: unknown }) => {
        if (node.el instanceof HTMLElement)
          direction.value = getComputedStyle(node.el).direction === 'rtl' ? -1 : 1
      },
      onPointerdownCapture: (event: PointerEvent) => {
        const host = event.currentTarget as HTMLElement
        direction.value = getComputedStyle(host).direction === 'rtl' ? -1 : 1
        if (event.defaultPrevented || !event.isPrimary || event.button !== 0) return
        for (const node of event.composedPath()) {
          if (node === host) break
          if (
            node instanceof Element &&
            node.matches(
              'button, a[href], input, select, textarea, [contenteditable], [role="button"]',
            )
          )
            return
        }
        // Default pointer focus may scroll a tall slide and cancel Jolt's active drag.
        // Keep keyboard navigation available without changing the viewport or consuming input.
        host.focus({ preventScroll: true })
      },
      onKeydown: (event: KeyboardEvent) => {
        if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey)
          return
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault()
          direction.value =
            getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl' ? -1 : 1
          move((event.key === 'ArrowRight' ? 1 : -1) * direction.value)
        }
      },
    }),
  },
  'web',
)

/** The keyboard inside one editable table: cells, editors and the table itself, by id. */
function cellFocus(base: () => string): CellEditFocus {
  const holder = (cell: string) =>
    typeof document === 'undefined'
      ? null
      : (document.querySelector(`[data-cell="${CSS.escape(cell)}"]`) as HTMLElement | null)
  return {
    focus(target) {
      if (typeof document === 'undefined') return
      if (!target) return void document.getElementById(`${base()}-region`)?.focus()
      const id = cellId(base(), target.row, target.column)
      document.getElementById(target.part === 'editor' ? `${id}-editor` : id)?.focus()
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
    ...ui,
    Input: MInput,
    Select: MSelect,
    cellFocus,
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
    table: (columns, header, rows, label, busy, id) => {
      const cell = (column: DataColumn) => ({
        padding: '12px 16px',
        minWidth: `${column.width ?? 144}px`,
        width: column.width ? `${column.width}px` : undefined,
        textAlign: column.align === 'end' ? ('end' as const) : ('start' as const),
        verticalAlign: 'middle',
      })
      return h(
        'div',
        {
          id,
          class: 'm-data-table-scroll',
          tabindex: 0,
          role: 'region',
          'aria-label': label,
          style: { overflowX: 'auto', borderRadius: 'inherit' },
        },
        [
          h(
            'table',
            {
              'aria-label': label,
              'aria-busy': busy,
              style: { width: '100%', borderCollapse: 'collapse' },
            },
            [
              h('thead', [
                h(
                  'tr',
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
                nodes: rows.map((row) =>
                  h(
                    'tr',
                    { key: row.key, 'data-selected': row.selected },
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
                ),
              }),
            ],
          ),
        ],
      )
    },
  },
  'web',
)
