import type { CollectionWindow, CreateCollectionWindow } from './collection-window.js'
import type { DataTableComponent } from './discovery-components.js'
import {
  computed,
  defineComponent,
  h,
  mergeProps,
  watch,
  onScopeDispose,
  useId,
  type Component,
  type VNodeChild,
} from '@vue/runtime-core'
import { choiceKey, type ChoiceValue } from '../choice.js'
import {
  collectionKeys,
  nextDataSort,
  selectPage,
  validateColumns,
  type DataColumn,
  type DataSort,
} from '../discovery.js'
import { dataTableProps } from './discovery-props.js'
import { useMavisTheme } from './theme.js'
import { useComponentMoment, useRemovalLayout } from './component-motion.js'
import { createSortIcon } from './collection-motion.js'
import { pill } from './pill.js'
import {
  renderEditableCell,
  useDataCellEditing,
  validateEditableColumns,
  type CellEditFocus,
  type CellEditUi,
} from './data-table-edit.js'

export function createDataTable(
  ui: {
    Column: Component
    Row: Component
    Text: Component
    Button: Component
    Checkbox: Component
    Progress: Component
    Box: Component
    Icon: Component
    window?: CreateCollectionWindow
    table: (
      columns: readonly DataColumn[],
      header: VNodeChild[],
      rows: {
        index: number
        key: string
        cells: VNodeChild[]
        selected: boolean
        tint?: string
        /** The key of the column whose cell holds an editor in this row. */
        editing?: string
      }[],
      label: string,
      busy: boolean,
      id?: string,
      viewport?: CollectionWindow,
      order?: readonly ChoiceValue[],
    ) => VNodeChild
  } & Omit<CellEditUi, 'Row' | 'Column' | 'Text' | 'Button' | 'Icon'> & {
      /** Keyboard moves between the cells of one table, by the id the table gives them. */
      cellFocus?: (base: () => string, reveal: (key: string) => boolean) => CellEditFocus
    },
  platform: 'web' | 'native',
) {
  const SortIcon = createSortIcon(ui)
  return defineComponent({
    name: 'MDataTable',
    inheritAttrs: false,
    props: dataTableProps,
    emits: {
      'update:sort': (_sort: DataSort | null) => true,
      'update:selected': (_selected: ChoiceValue[]) => true,
    },
    setup(props, { attrs, slots, emit }) {
      const { theme } = useMavisTheme()
      const keys = computed(() => collectionKeys(props.items, props.itemKey))
      const generated = `m-data-table-${useId()}`
      const base = () => props.id ?? generated
      const window = computed(() => {
        const options = props.virtual
        return options && ui.window?.({ ...options }, [], [])
      })
      watch(window, (_, old) => old?.dispose(), { flush: 'sync' })
      onScopeDispose(() => window.value?.dispose())
      const viewport = computed(() => {
        const view = window.value
        if (view) view.update(keys.value.map(choiceKey), props.items)
        return view
      })
      const editing = useDataCellEditing(
        props,
        () => keys.value,
        ui.cellFocus?.(base, (key) => {
          viewport.value?.reveal(key)
          return !!viewport.value
        }) ?? {},
      )
      const selectable = computed(() =>
        keys.value.filter((_, index) => !props.rowDisabled?.(props.items[index]!)),
      )
      const selectedIds = computed(() => new Set(props.selected.map(choiceKey)))
      const count = computed(
        () => selectable.value.filter((key) => selectedIds.value.has(choiceKey(key))).length,
      )
      const tally = useComponentMoment(() => count.value, 'bump')
      // The progress bar and the empty or loading message fade in and out instead of swapping.
      const states = useRemovalLayout(
        () => [props.loading, props.items.length ? null : props.loading ? 'loading' : 'empty'],
        { enter: true },
      )
      function select(page: readonly ChoiceValue[], checked: boolean) {
        if (!props.disabled && !props.loading)
          emit('update:selected', selectPage(props.selected, page, checked))
      }
      /**
       * The outcome of an edit is text first; motion only decorates it. It sits below the rows so
       * a message of any length never moves the field that is being edited.
       */
      function editStatus() {
        if (!editing.enabled()) return null
        return [
          h(ui.Text, {
            text: editing.announcement.value,
            variant: 'caption',
            tone: 'muted',
            ...(platform === 'web'
              ? { role: 'status', class: 'm-data-table-status' }
              : { accessibilityLiveRegion: 'polite' }),
          }),
          platform === 'web'
            ? h(ui.Text, {
                id: `${base()}-edit-hint`,
                text: props.editLabel,
                class: 'm-sr-only',
                as: 'span',
              })
            : null,
        ]
      }
      return () => {
        validateColumns(props.columns)
        validateEditableColumns(props.columns, props.commitCell)
        if (
          props.sort &&
          !props.columns.some((column) => column.key === props.sort!.key && column.sortable)
        )
          throw new RangeError('Sort must identify a sortable column.')
        const total = count.value
        const headers = props.columns.map((column) =>
          column.sortable
            ? h(
                ui.Button,
                {
                  text: column.label,
                  variant: 'ghost',
                  disabled: props.disabled || props.loading,
                  accessibilityLabel: `${column.label}${platform === 'native' && props.sort?.key === column.key ? `, ${props.sort.direction}` : ''}`,
                  onClick: () => {
                    if (!props.disabled && !props.loading)
                      emit('update:sort', nextDataSort(props.sort, column.key))
                  },
                },
                {
                  leading: () =>
                    h(SortIcon, {
                      direction: props.sort?.key === column.key ? props.sort.direction : undefined,
                    }),
                },
              )
            : h(ui.Text, { text: column.label, weight: '600', variant: 'caption' }),
        )
        const columns = props.columns.map((column) => ({
          ...column,
          sort: props.sort?.key === column.key ? props.sort.direction : undefined,
        }))
        if (props.selectable) {
          let selectionKey = '__mavis_selection'
          while (columns.some((column) => column.key === selectionKey))
            selectionKey = '_' + selectionKey
          columns.unshift({
            key: selectionKey,
            // The checkbox carries the accessible label; this column has no visible caption.
            label: '',
            width: 64,
            sort: undefined,
          })
          headers.unshift(
            h(ui.Checkbox, {
              label: props.selectAllLabel,
              modelValue: total > 0 && total === selectable.value.length,
              indeterminate: total > 0 && total < selectable.value.length,
              disabled: props.disabled || props.loading || !selectable.value.length,
              'onUpdate:modelValue': (value: boolean) => select(selectable.value, value),
              ...(platform === 'web' ? { class: 'm-data-table-selection' } : {}),
            }),
          )
        }
        const open = editing.active.value
        const view = viewport.value
        const renderRow = (index: number) => {
          const item = props.items[index]!
          const key = keys.value[index]!
          const cells = props.columns.map((column) => {
            const raw = column.value ? column.value(item) : item[column.key]
            const value =
              raw == null || typeof raw === 'string' || typeof raw === 'number' ? raw : String(raw)
            const slot = { item, itemKey: key, column, value, index }
            const editable = editing.editable(item, column)
            const display =
              slots[`cell:${column.key}`]?.(slot) ??
              slots.cell?.(slot) ??
              h(ui.Text, {
                text: String(value ?? '—'),
                align: column.align === 'end' ? 'right' : 'left',
                ...(editable ? { as: 'span' } : {}),
              })
            return editable
              ? renderEditableCell(ui, platform, editing, props, base(), {
                  item,
                  itemKey: key,
                  column,
                  value,
                  rowLabel: props.rowLabel?.(item),
                  display,
                })
              : display
          })
          if (props.selectable)
            cells.unshift(
              h(ui.Checkbox, {
                label: `${props.selectLabel} ${props.rowLabel?.(item) ?? String(key)}`,
                modelValue: selectedIds.value.has(choiceKey(key)),
                disabled: props.disabled || props.loading || props.rowDisabled?.(item),
                'onUpdate:modelValue': (value: boolean) => {
                  if (!props.rowDisabled?.(item)) select([key], value)
                },
                ...(platform === 'web' ? { class: 'm-data-table-selection' } : {}),
              }),
            )
          const selected = selectedIds.value.has(choiceKey(key))
          return {
            index,
            key: choiceKey(key),
            cells,
            selected,
            tint: selected ? theme.value.colors.primarySoft : undefined,
            editing: open?.row === choiceKey(key) ? open.column : undefined,
          }
        }
        const rows = view
          ? view.indices(open?.row).map(renderRow)
          : props.items.map((_, index) => renderRow(index))
        return h(
          ui.Column,
          mergeProps(
            { id: props.id, gap: 'md' },
            attrs,
            platform === 'web'
              ? {
                  class: 'm-data-table',
                  style: {
                    '--m-color-border': theme.value.colors.border,
                    '--m-color-primarySoft': theme.value.colors.primarySoft,
                  },
                }
              : {},
          ),
          () => [
            h(ui.Row, { justify: 'between', gap: 'md', wrap: true }, () => [
              h(ui.Row, { gap: 'sm', wrap: true }, () => [
                h(ui.Text, { as: 'h2', variant: 'heading', text: props.label }),
                props.selectable && props.selectionLabel
                  ? pill(ui, platform === 'native', theme.value, {
                      text: props.selectionLabel(total),
                      surface: tally.surface,
                      class: 'm-data-table-tally',
                    })
                  : null,
              ]),
              slots.actions?.(),
            ]),
            h(
              ui.Column,
              {
                radius: 'lg',
                backgroundColor: theme.value.colors.surface,
                gap: 'none',
                motionRegion: states,
              },
              () => [
                props.loading
                  ? h(ui.Progress, { indeterminate: true, label: props.loadingLabel, size: 'sm' })
                  : null,
                ui.table(
                  columns,
                  headers,
                  rows,
                  props.label,
                  props.loading,
                  `${base()}-region`,
                  view,
                  keys.value,
                ),
                !rows.length
                  ? (slots.empty?.() ??
                    h(ui.Text, {
                      key: props.loading ? 'loading' : 'empty',
                      text: props.loading ? props.loadingLabel : props.emptyLabel,
                      tone: 'muted',
                      style: { padding: 24 },
                      ...(platform === 'web'
                        ? { role: 'status' }
                        : { accessibilityLiveRegion: 'polite' }),
                    }))
                  : null,
              ],
            ),
            editStatus(),
            slots.footer?.(),
          ],
        )
      }
    },
  }) as unknown as DataTableComponent
}
