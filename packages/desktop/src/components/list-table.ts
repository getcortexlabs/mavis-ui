import { useDesktopRemoval } from './collection-motion.js'
import { computed, defineComponent, h, ref, type VNodeChild } from 'vue'
import {
  cellEditor,
  choiceKey,
  collectionKeys,
  nextDataSort,
  resolveRadius,
  selectPage,
  validateColumns,
  type ChoiceValue,
  type DataColumn,
  type DataSort,
} from '@getcortexlabs/mavis-core'
import {
  dataTableProps,
  useMavisTheme,
  validateEditableColumns,
  type DataTableComponent,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DragEvent, KeyEvent, NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { checkMark } from './list-menu.js'
import { desktopEditStatus, desktopEditableCell, useDesktopCellEditing } from './list-table-edit.js'
import { MIcon, MText } from './text.js'

const selectionWidth = 44

export const MDataTable = defineComponent({
  name: 'MDataTable',
  inheritAttrs: false,
  props: dataTableProps,
  emits: {
    'update:sort': (_sort: DataSort | null) => true,
    'update:selected': (_selected: ChoiceValue[]) => true,
  },
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const body = useNode()
    const widths = ref<Record<string, number>>({})
    const headers = new Map<string, NativeNode>()
    const rows = new Map<string, NativeNode>()
    const checks = new Map<string, NativeNode>()
    let resizing: { key: string; base: number } | undefined
    const keys = computed(() => collectionKeys(props.items, props.itemKey))
    useDesktopRemoval(() => keys.value, { focus: true }, body)
    const enabled = computed(() =>
      keys.value.filter((_, index) => !props.rowDisabled?.(props.items[index]!)),
    )
    const selectedIds = computed(() => new Set(props.selected.map(choiceKey)))
    const count = computed(
      () => enabled.value.filter((key) => selectedIds.value.has(choiceKey(key))).length,
    )
    const busy = () => props.disabled || props.loading
    const editing = useDesktopCellEditing(
      props,
      () => keys.value,
      () => body.value,
    )
    function select(page: readonly ChoiceValue[], checked: boolean) {
      if (!busy()) emit('update:selected', selectPage(props.selected, page, checked))
    }
    function resize(key: string, event: DragEvent) {
      if (event.phase === 'start')
        resizing = { key, base: widths.value[key] ?? headers.get(key)?.frame?.width ?? 120 }
      else if (event.phase === 'move' && resizing?.key === key)
        widths.value = {
          ...widths.value,
          [key]: Math.max(44, Math.round(resizing.base + event.dx)),
        }
      else resizing = undefined
    }
    /** Brings a row into the visible part of the rows. */
    function reveal(id: string) {
      const row = rows.get(id)?.frame
      const port = body.value
      if (!row || !port?.frame) return
      const { y } = host.backend.scrollOffset(port)
      const height = port.frame.height
      if (row.y < y) host.backend.scrollTo(port, 0, row.y)
      else if (row.y + row.height > y + height)
        host.backend.scrollTo(port, 0, row.y + row.height - height)
    }
    function navigate(key: ChoiceValue, event: KeyEvent) {
      if (event.mod || event.alt) return false
      if (event.key === ' ' || event.key === 'Enter') {
        select([key], !selectedIds.value.has(choiceKey(key)))
        return true
      }
      const order = enabled.value
      const at = order.findIndex((entry) => choiceKey(entry) === choiceKey(key))
      const next =
        event.key === 'ArrowDown'
          ? order[Math.min(order.length - 1, at + 1)]
          : event.key === 'ArrowUp'
            ? order[Math.max(0, at - 1)]
            : event.key === 'Home'
              ? order[0]
              : event.key === 'End'
                ? order.at(-1)
                : undefined
      if (next === undefined) return false
      const id = choiceKey(next)
      host.backend.focus(checks.get(id) ?? null)
      reveal(id)
      return true
    }
    const sizing = (column: DataColumn) => {
      const width = widths.value[column.key] ?? column.width
      return width === undefined ? { width: 0, grow: 1, shrink: 1 } : { width, shrink: 0 }
    }
    return () => {
      validateColumns(props.columns)
      validateEditableColumns(props.columns, props.commitCell)
      if (
        props.sort &&
        !props.columns.some((column) => column.key === props.sort!.key && column.sortable)
      )
        throw new RangeError('Sort must identify a sortable column.')
      const { colors } = theme.value
      const total = count.value
      const header = h(
        'view',
        {
          direction: 'row',
          align: 'stretch',
          minHeight: 44,
          paddingX: 8,
          backgroundColor: colors.elevated,
        },
        [
          props.selectable
            ? h('view', { direction: 'row', align: 'center', width: selectionWidth, shrink: 0 }, [
                h(
                  'press',
                  {
                    role: 'checkbox',
                    state:
                      total > 0 && total === enabled.value.length
                        ? 'checked'
                        : total > 0
                          ? 'mixed'
                          : 'unchecked',
                    label: props.selectAllLabel,
                    paddingX: 6,
                    paddingY: 6,
                    disabled: busy() || !enabled.value.length || undefined,
                    focusColor: colors.primary,
                    onPress: () => select(enabled.value, total < enabled.value.length),
                  },
                  [
                    checkMark(
                      colors,
                      total > 0 && total === enabled.value.length
                        ? true
                        : total > 0
                          ? 'mixed'
                          : false,
                    ),
                  ],
                ),
              ])
            : null,
          ...props.columns.map((column, index) => {
            const sorted = props.sort?.key === column.key ? props.sort.direction : undefined
            return h(
              'view',
              {
                key: column.key,
                ref: (node: unknown) => {
                  if (node) headers.set(column.key, node as NativeNode)
                  else headers.delete(column.key)
                },
                direction: 'row',
                align: 'center',
                ...sizing(column),
              },
              [
                column.sortable
                  ? h(
                      'press',
                      {
                        direction: 'row',
                        align: 'center',
                        justify: column.align === 'end' ? 'end' : 'start',
                        gap: 4,
                        grow: 1,
                        shrink: 1,
                        width: 0,
                        minHeight: 36,
                        paddingX: 4,
                        role: 'button',
                        label: sorted ? `${column.label}, ${sorted}` : column.label,
                        disabled: busy() || undefined,
                        focusColor: colors.primary,
                        onPress: () => {
                          if (!busy()) emit('update:sort', nextDataSort(props.sort, column.key))
                        },
                      },
                      [
                        h(MText, {
                          text: column.label,
                          variant: 'caption',
                          weight: '600',
                          shrink: 1,
                        }),
                        h(MIcon, {
                          name:
                            sorted === 'ascending'
                              ? 'arrow-up'
                              : sorted === 'descending'
                                ? 'arrow-down'
                                : 'arrow-up-down',
                          size: 14,
                          tone: sorted ? 'primary' : 'muted',
                        }),
                      ],
                    )
                  : h('view', { direction: 'column', width: 0, grow: 1, paddingX: 4 }, [
                      h(MText, {
                        text: column.label,
                        variant: 'caption',
                        weight: '600',
                        align: column.align === 'end' ? 'right' : 'left',
                      }),
                    ]),
                h(
                  'view',
                  {
                    width: 8,
                    alignSelf: 'stretch',
                    shrink: 0,
                    cursor: 'resize-x',
                    accessibilityHidden: true,
                    identifier: props.id ? `${props.id}-resize-${index}` : undefined,
                    onDrag: (event: DragEvent) => resize(column.key, event),
                  },
                  [
                    h('view', {
                      width: 1,
                      grow: 1,
                      backgroundColor: colors.border,
                      alignSelf: 'center',
                    }),
                  ],
                ),
              ],
            )
          }),
        ],
      )
      const lines = props.items.map((item, index) => {
        const key = keys.value[index]!
        const id = choiceKey(key)
        const selected = selectedIds.value.has(id)
        const disabled = props.rowDisabled?.(item)
        const cells: VNodeChild[] = props.columns.map((column) => {
          const raw = column.value ? column.value(item) : item[column.key]
          const value =
            raw == null || typeof raw === 'string' || typeof raw === 'number' ? raw : String(raw)
          const scope = { item, itemKey: key, column, value, index }
          const custom = slots[`cell:${column.key}`] ?? slots.cell
          const edits = !custom && !!props.commitCell && !!cellEditor(column, item)
          return h(
            'view',
            {
              key: column.key,
              direction: 'row',
              align: 'center',
              justify: column.align === 'end' ? 'end' : 'start',
              paddingX: 4,
              ...sizing(column),
              // The cell lines up with its header, whose handle takes the last 8 points.
              paddingRight: 12,
            },
            edits
              ? [
                  desktopEditableCell(editing, props, theme.value, {
                    item,
                    itemKey: key,
                    column,
                    value: value ?? null,
                    rowLabel: props.rowLabel?.(item),
                  }),
                ]
              : (custom?.(scope) ?? [
                  h('view', { direction: 'column', width: 0, grow: 1 }, [
                    h(MText, {
                      text: String(value ?? '—'),
                      align: column.align === 'end' ? 'right' : 'left',
                    }),
                  ]),
                ]),
          )
        })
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
            minHeight: 44,
            paddingX: 8,
            backgroundColor: selected ? colors.primarySoft : undefined,
            label: props.rowLabel?.(item),
          },
          [
            props.selectable
              ? h('view', { direction: 'row', align: 'center', width: selectionWidth, shrink: 0 }, [
                  h(
                    'press',
                    {
                      ref: (node: unknown) => {
                        if (node) checks.set(id, node as NativeNode)
                        else checks.delete(id)
                      },
                      role: 'checkbox',
                      state: selected ? 'checked' : 'unchecked',
                      label: `${props.selectLabel} ${props.rowLabel?.(item) ?? String(key)}`,
                      paddingX: 6,
                      paddingY: 6,
                      disabled: busy() || disabled || undefined,
                      opacity: disabled ? 0.45 : 1,
                      focusColor: colors.primary,
                      onKey: (event: KeyEvent) => navigate(key, event),
                      onPress: () => {
                        if (!disabled) select([key], !selected)
                      },
                    },
                    [checkMark(colors, selected)],
                  ),
                ])
              : null,
            ...cells,
          ],
        )
      })
      const status = props.loading ? props.loadingLabel : props.emptyLabel
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: 16,
          shrink: 1,
          ...hostAttrs('MDataTable', { id: props.id }, attrs),
        },
        [
          h(
            'view',
            { direction: 'row', justify: 'between', align: 'center', gap: 16, wrap: true },
            [
              h('view', { direction: 'row', align: 'center', gap: 8, shrink: 1 }, [
                h(MText, { as: 'h2', variant: 'heading', text: props.label }),
                props.selectable && props.selectionLabel
                  ? h(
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
                          text: props.selectionLabel(total),
                          variant: 'caption',
                          weight: '600',
                          tone: 'primary',
                        }),
                      ],
                    )
                  : null,
              ]),
              ...(slots.actions?.() ?? []),
            ],
          ),
          h(
            'view',
            {
              direction: 'column',
              align: 'stretch',
              shrink: 1,
              radius: resolveRadius(theme.value, 'lg'),
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              clip: true,
              role: 'list',
              label: props.label,
            },
            [
              props.loading
                ? h(
                    'view',
                    {
                      direction: 'row',
                      align: 'center',
                      gap: 8,
                      paddingX: 16,
                      paddingY: 8,
                      role: 'status',
                      label: props.loadingLabel,
                    },
                    [
                      h('spinner', { size: 16, color: colors.primary }),
                      h(MText, { text: props.loadingLabel, variant: 'caption', tone: 'muted' }),
                    ],
                  )
                : null,
              header,
              h(
                'scroll',
                { ref: body, scroll: 'y', direction: 'column', align: 'stretch', shrink: 1 },
                lines,
              ),
              lines.length
                ? null
                : (slots.empty?.() ??
                  h('view', { paddingX: 24, paddingY: 24, role: 'status', label: status }, [
                    h(MText, { text: status, tone: 'muted' }),
                  ])),
            ],
          ),
          editing.editing.enabled() ? desktopEditStatus(editing) : null,
          ...(slots.footer?.() ?? []),
        ],
      )
    }
  },
}) as unknown as DataTableComponent
