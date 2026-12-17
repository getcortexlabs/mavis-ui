// Real focus, IME and Jolt playback run in data-table-edit.browser.ts; this renderer has no DOM.
vi.mock('@rafaelaugusto/jolt/web/vue', () => ({
  useWebMotion: () => ({ transition: {}, use: () => () => {} }),
}))
vi.mock('../packages/web/src/sheet-motion.ts', () => ({
  sheetMotion: (
    _dialog: unknown,
    _panel: unknown,
    _handle: unknown,
    _dismissible: unknown,
    closed: () => void,
  ) => ({ show() {}, hide: closed, refresh() {}, dispose() {} }),
}))
vi.mock('../packages/web/src/motion.ts', async (original) => ({
  ...(await original<typeof import('../packages/web/src/motion.js')>()),
  usePressFeedback: () => ({}),
}))
import { describe, expect, it, vi } from 'vitest'
import { createRenderer, createSSRApp, h, nextTick, ref, shallowRef, type Component } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { node, type TestNode } from './renderer.js'
import {
  adjacentCell,
  cellDraft,
  cellEditValue,
  readCellDraft,
  readCellResult,
  type DataCellChange,
  type DataCellResult,
  type DataColumn,
} from '../packages/core/src/index.js'
import {
  useDataCellEditing,
  validateEditableColumns,
} from '../packages/core/src/vue/data-table-edit.js'
import { createMavis, MDataTable } from '../packages/web/src/index.js'

type Order = { id: string | number; customer: string; price: number; status: string }
// The generic table infers its row type from typed templates; these renders pass rows as values.
const Table = MDataTable as unknown as Component
const columns: DataColumn<Order>[] = [
  { key: 'customer', label: 'Customer', editor: { type: 'text' } },
  {
    key: 'price',
    label: 'Price',
    editor: {
      type: 'number',
      min: 0,
      validate: (value) => (value === 0 ? 'A price cannot be zero.' : undefined),
    },
  },
  {
    key: 'status',
    label: 'Status',
    editor: {
      type: 'choice',
      options: [
        { value: 'pending', label: 'Pending' },
        { value: 'paid', label: 'Paid' },
      ],
      readonly: (order) => order.status === 'paid',
    },
  },
]

// Editors take the keyboard through focus(); these nodes record it.
let focused: TestNode | null = null
const renderer = createRenderer<TestNode, TestNode>({
  createElement: (tag) =>
    Object.assign(node(tag), {
      focus(this: TestNode) {
        focused = this
      },
      blur() {},
    }),
  createText: (text) => node('#text', text),
  createComment: (text) => node('#comment', text),
  setText: (el, text) => {
    el.text = text
  },
  setElementText: (el, text) => {
    el.text = text
  },
  parentNode: (el) => el.parent,
  nextSibling: (el) => el.parent?.children[el.parent.children.indexOf(el) + 1] ?? null,
  patchProp: (el, key, _previous, next) => {
    el.props[key] = next
  },
  insert(el, parent, anchor) {
    if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1)
    const index = anchor ? parent.children.indexOf(anchor) : -1
    if (index < 0) parent.children.push(el)
    else parent.children.splice(index, 0, el)
    el.parent = parent
  },
  remove(el) {
    if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1)
    el.parent = null
  },
})

it('stops Tab and Shift+Tab at the first editable neighbour in a large table', async () => {
  const items = Array.from({ length: 10_000 }, (_, id) => ({ id, title: String(id) }))
  const keys = items.map((item) => item.id)
  const focus = vi.fn()
  const checked = new Set<unknown>()
  let editing!: ReturnType<typeof useDataCellEditing>
  const app = renderer.createApp({
    setup() {
      editing = useDataCellEditing(
        {
          items,
          columns: [
            {
              key: 'title',
              label: 'Title',
              editor: {
                type: 'text',
                readonly(item) {
                  checked.add(item.id)
                  return item.id === 5000
                },
              },
            },
          ],
          disabled: false,
          loading: false,
          savingLabel: '',
          savedLabel: '',
          failedLabel: '',
          commitCell: vi.fn(),
        },
        () => keys,
        { focus },
      )
      return () => null
    },
  })
  app.use(createMavis()).mount(node('root'))
  try {
    for (const [start, direction, end] of [
      [4999, 'next', 5001],
      [5001, 'previous', 4999],
    ] as const) {
      editing.start(start, 'title')
      await nextTick()
      checked.clear()
      editing.commit(direction)
      await nextTick()
      expect(focus).toHaveBeenLastCalledWith({ row: 'n:' + end, column: 'title', part: 'cell' })
      expect([...checked]).toEqual([start, 5000, end])
    }
  } finally {
    app.unmount()
  }
})

function walk(root: TestNode, test: (node: TestNode) => boolean): TestNode[] {
  return [...(test(root) ? [root] : []), ...root.children.flatMap((child) => walk(child, test))]
}
const hasClass = (el: TestNode, name: string) =>
  String(el.props.class ?? '')
    .split(/\s+/)
    .includes(name)
const textOf = (root: TestNode): string =>
  root.tag === '#comment' ? '' : root.text + root.children.map(textOf).join('')
const listeners = (el: TestNode, name: string) => {
  const value = el.props[name]
  return (Array.isArray(value) ? value : [value]).filter(
    (entry): entry is (event: unknown) => void => typeof entry === 'function',
  )
}
const fire = (el: TestNode, name: string, event: unknown = {}) => {
  for (const listener of listeners(el, name)) listener(event)
}
const key = (value: string, extra: Record<string, unknown> = {}) => ({
  key: value,
  preventDefault: vi.fn(),
  defaultPrevented: false,
  isComposing: false,
  keyCode: 0,
  shiftKey: false,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  target: { tagName: 'INPUT', closest: () => null },
  ...extra,
})
const flush = async () => {
  for (let index = 0; index < 4; index++) await nextTick()
}

function mount(
  commit: (change: DataCellChange<Order>) => DataCellResult | Promise<DataCellResult>,
  options: { items?: Order[]; columns?: DataColumn<Order>[]; disabled?: boolean } = {},
) {
  const items = shallowRef<Order[]>(
    options.items ?? [
      { id: 'a', customer: 'Ada', price: 12, status: 'pending' },
      { id: 'b', customer: 'Brook', price: 30, status: 'paid' },
      { id: 1, customer: 'Number one', price: 4, status: 'pending' },
    ],
  )
  const tableColumns = shallowRef(options.columns ?? columns)
  const disabled = ref(options.disabled ?? false)
  const shown = ref(true)
  const root = node('root')
  const app = renderer
    .createApp({
      render: () =>
        shown.value
          ? h(Table, {
              id: 'orders',
              label: 'Orders',
              items: items.value,
              columns: tableColumns.value,
              disabled: disabled.value,
              rowLabel: (order: Order) => `Order ${order.id}`,
              commitCell: commit,
            })
          : null,
    })
    .use(createMavis())
  app.mount(root)
  const triggers = () => walk(root, (n) => hasClass(n, 'm-data-table-cell-trigger'))
  const trigger = (row: string, column: string) => {
    const found = triggers().find((n) =>
      String(n.props.id).includes(encodeURIComponent(JSON.stringify([row, column]))),
    )
    if (!found) throw new Error(`No trigger for ${row} ${column}`)
    return found
  }
  const editor = () => walk(root, (n) => String(n.props.id ?? '').endsWith('-editor'))[0]
  const status = () => walk(root, (n) => hasClass(n, 'm-data-table-status'))[0]
  const button = (label: string) =>
    walk(root, (n) => n.tag === 'button' && n.props['aria-label'] === label)[0] ??
    walk(root, (n) => n.tag === 'button' && textOf(n).includes(label))[0]
  const type = (value: string) => fire(editor()!, 'onInput', { target: { value } })
  return {
    root,
    app,
    items,
    columns: tableColumns,
    disabled,
    shown,
    triggers,
    trigger,
    editor,
    status,
    button,
    type,
  }
}

describe('cell edit contract', () => {
  it('reads drafts by editor type and keeps rejected drafts as messages', () => {
    const price = columns[1]!.editor!
    expect(readCellDraft(price, '12.5', columns[0] as never)).toEqual({ ok: true, value: 12.5 })
    expect(readCellDraft(price, '', {} as Order)).toEqual({ ok: true, value: null })
    expect(readCellDraft(price, '0', {} as Order)).toEqual({
      ok: false,
      message: 'A price cannot be zero.',
    })
    expect(readCellDraft(price, '-1', {} as Order).ok).toBe(false)
    expect(readCellDraft({ type: 'number', locale: 'pt-BR' }, '1,5', {})).toEqual({
      ok: true,
      value: 1.5,
    })
    expect(readCellDraft(columns[2]!.editor!, 'refunded', {} as Order).ok).toBe(false)
    expect(readCellDraft(columns[2]!.editor!, 'paid', {} as Order)).toEqual({
      ok: true,
      value: 'paid',
    })
    expect(cellDraft({ type: 'number', locale: 'pt-BR' }, 2.5)).toBe('2,5')
    expect(cellEditValue(columns[1]!, { id: 1, customer: '', price: 9, status: '' })).toBe(9)
  })
  it('treats anything but an explicit result as a failed save', () => {
    expect(readCellResult({ status: 'saved' })).toEqual({ status: 'saved' })
    expect(readCellResult({ status: 'rejected', message: 'No' })).toEqual({
      status: 'rejected',
      message: 'No',
    })
    expect(readCellResult({ status: 'rejected' })).toEqual({ status: 'failed' })
    expect(readCellResult(true)).toEqual({ status: 'failed' })
    expect(readCellResult(undefined)).toEqual({ status: 'failed' })
    const cells = [
      { row: 'a', column: 'x' },
      { row: 'b', column: 'x' },
    ]
    expect(adjacentCell(cells, cells[0]!, 1)).toBe(cells[1])
    expect(adjacentCell(cells, cells[0]!, -1)).toBeUndefined()
    expect(() => validateEditableColumns(columns as never, undefined)).toThrow(/commitCell/)
    expect(() =>
      validateEditableColumns(
        [{ key: 'n', label: 'N', editor: { type: 'number', min: 3, max: 1 } }],
        vi.fn(),
      ),
    ).toThrow(/min/)
  })
})

describe('MDataTable cell editing', () => {
  it('leaves a read-only table as it was', () => {
    const root = node('root')
    const app = renderer
      .createApp({
        render: () =>
          h(Table, {
            label: 'People',
            items: [{ id: 1, name: 'Ada' }],
            columns: [{ key: 'name', label: 'Name' }],
          }),
      })
      .use(createMavis())
    app.mount(root)
    expect(walk(root, (n) => hasClass(n, 'm-data-table-cell-trigger'))).toHaveLength(0)
    expect(walk(root, (n) => hasClass(n, 'm-data-table-status'))).toHaveLength(0)
    app.unmount()
  })
  it('opens on the trigger, saves once per draft and closes on the result', async () => {
    let finish!: (result: DataCellResult) => void
    const commit = vi.fn(
      (_change: DataCellChange<Order>) =>
        new Promise<DataCellResult>((resolve) => (finish = resolve)),
    )
    const table = mount(commit)
    // A paid order keeps its status read-only; its other cells stay editable.
    expect(() => table.trigger('s:b', 'status')).toThrow()
    expect(table.trigger('s:b', 'price').props['aria-describedby']).toBe('orders-edit-hint')
    fire(table.trigger('s:a', 'customer'), 'onClick')
    await flush()
    expect(table.editor()!.props.value).toBe('Ada')
    expect(focused?.props.id).toBe(table.editor()!.props.id)
    table.type('Ada Lovelace')
    await flush()
    fire(table.editor()!, 'onKeydown', key('Enter'))
    fire(table.editor()!, 'onKeydown', key('Enter'))
    await flush()
    expect(commit).toHaveBeenCalledOnce()
    expect(commit.mock.calls[0]![0]).toMatchObject({
      itemKey: 'a',
      column: { key: 'customer' },
      value: 'Ada Lovelace',
      previous: 'Ada',
      current: 'Ada',
    })
    expect(table.editor()!.props.readonly).toBe(true)
    expect(textOf(table.status()!)).toBe('Saving')
    table.items.value = table.items.value.map((order) =>
      order.id === 'a' ? { ...order, customer: 'Ada Lovelace' } : order,
    )
    finish({ status: 'saved' })
    await flush()
    expect(table.editor()).toBeUndefined()
    expect(textOf(table.status()!)).toBe('Saved')
    expect(textOf(table.trigger('s:a', 'customer'))).toContain('Ada Lovelace')
    table.app.unmount()
  })
  it('keeps the draft on validation, rejection and failure, and retries the same draft', async () => {
    const results: DataCellResult[] = [
      { status: 'rejected', message: 'Above the approval limit.' },
      { status: 'failed' },
      { status: 'saved' },
    ]
    const commit = vi.fn(async (_change: DataCellChange<Order>) => results.shift()!)
    const table = mount(commit)
    fire(table.trigger('s:a', 'price'), 'onClick')
    await flush()
    table.type('0')
    fire(table.editor()!, 'onKeydown', key('Enter'))
    await flush()
    expect(commit).not.toHaveBeenCalled()
    expect(table.editor()!.props.value).toBe('0')
    expect(table.editor()!.props['aria-invalid']).toBe('true')
    table.type('9000')
    fire(table.editor()!, 'onKeydown', key('Enter'))
    await flush()
    expect(table.editor()!.props.value).toBe('9000')
    expect(textOf(table.status()!)).toBe('Above the approval limit.')
    table.type('90')
    fire(table.editor()!, 'onKeydown', key('Enter'))
    await flush()
    expect(table.editor()!.props.value).toBe('90')
    expect(textOf(table.status()!)).toBe('Could not save')
    fire(table.button('Retry')!, 'onClick')
    await flush()
    expect(commit).toHaveBeenCalledTimes(3)
    expect(commit.mock.calls.map(([change]) => change.value)).toEqual([9000, 90, 90])
    expect(table.editor()).toBeUndefined()
    table.app.unmount()
  })
  it('ignores Enter and Tab while an input method composes', async () => {
    const commit = vi.fn(() => ({ status: 'saved' as const }))
    const table = mount(commit)
    fire(table.trigger('s:a', 'customer'), 'onClick')
    await flush()
    table.type('日本')
    fire(table.editor()!, 'onKeydown', key('Enter', { isComposing: true }))
    fire(table.editor()!, 'onKeydown', key('Tab', { keyCode: 229 }))
    await flush()
    expect(commit).not.toHaveBeenCalled()
    const tab = key('Tab')
    fire(table.editor()!, 'onKeydown', tab)
    await flush()
    expect(tab.preventDefault).toHaveBeenCalled()
    expect(commit).toHaveBeenCalledOnce()
    table.app.unmount()
  })
  it('lets a saved write stand when cancel comes during the save', async () => {
    const pending: ((result: DataCellResult) => void)[] = []
    const signals: AbortSignal[] = []
    const commit = vi.fn((change: DataCellChange<Order>) => {
      signals.push(change.signal as AbortSignal)
      return new Promise<DataCellResult>((resolve) => pending.push(resolve))
    })
    const table = mount(commit)
    fire(table.trigger('s:a', 'customer'), 'onClick')
    await flush()
    table.type('Ada L')
    fire(table.editor()!, 'onKeydown', key('Enter'))
    await flush()
    fire(table.button('Cancel')!, 'onClick')
    expect(signals[0]!.aborted).toBe(true)
    await flush()
    expect(table.editor()).toBeDefined()
    pending[0]!({ status: 'saved' })
    await flush()
    expect(table.editor()).toBeUndefined()
    expect(textOf(table.status()!)).toBe('Saved')

    fire(table.trigger('s:a', 'customer'), 'onClick')
    await flush()
    table.type('Someone else')
    fire(table.editor()!, 'onKeydown', key('Enter'))
    await flush()
    fire(table.button('Cancel')!, 'onClick')
    pending[1]!({ status: 'failed' })
    await flush()
    expect(table.editor()).toBeUndefined()
    expect(textOf(table.status()!)).toBe('')
    table.app.unmount()
  })
  it('drops a removed row and ignores its late completion', async () => {
    const pending: ((result: DataCellResult) => void)[] = []
    const signals: AbortSignal[] = []
    const commit = vi.fn((change: DataCellChange<Order>) => {
      signals.push(change.signal as AbortSignal)
      return new Promise<DataCellResult>((resolve) => pending.push(resolve))
    })
    const table = mount(commit)
    fire(table.trigger('s:a', 'customer'), 'onClick')
    await flush()
    table.type('Gone')
    fire(table.editor()!, 'onKeydown', key('Enter'))
    await flush()
    table.items.value = table.items.value.filter((order) => order.id !== 'a')
    await flush()
    expect(signals[0]!.aborted).toBe(true)
    expect(table.editor()).toBeUndefined()
    fire(table.trigger('n:1', 'customer'), 'onClick')
    await flush()
    table.type('Fresh')
    pending[0]!({ status: 'failed', message: 'stale' })
    await flush()
    expect(table.editor()!.props.value).toBe('Fresh')
    expect(textOf(table.status()!)).toBe('')
    table.app.unmount()
  })
  it('follows external updates while pristine and keeps a draft that has work in it', async () => {
    const commit = vi.fn((_change: DataCellChange<Order>) => ({ status: 'saved' as const }))
    const table = mount(commit)
    fire(table.trigger('s:a', 'price'), 'onClick')
    await flush()
    table.items.value = table.items.value.map((order) =>
      order.id === 'a' ? { ...order, price: 15 } : order,
    )
    await flush()
    expect(table.editor()!.props.value).toBe('15')
    table.type('20')
    table.items.value = table.items.value.map((order) =>
      order.id === 'a' ? { ...order, price: 18 } : order,
    )
    await flush()
    expect(table.editor()!.props.value).toBe('20')
    expect(textOf(table.root)).toContain('Changed elsewhere: 18')
    fire(table.editor()!, 'onKeydown', key('Enter'))
    await flush()
    expect(commit.mock.calls[0]![0]).toMatchObject({ value: 20, previous: 15, current: 18 })
    table.app.unmount()
  })
  it('keeps the draft with its row through a sort and tells 1 from "1"', async () => {
    const table = mount(
      vi.fn(() => ({ status: 'saved' as const })),
      {
        items: [
          { id: '1', customer: 'Text key', price: 1, status: 'pending' },
          { id: 1, customer: 'Number key', price: 2, status: 'pending' },
        ],
      },
    )
    fire(table.trigger('n:1', 'customer'), 'onClick')
    await flush()
    table.type('Number key, edited')
    table.items.value = [...table.items.value].reverse()
    await flush()
    expect(table.editor()!.props.value).toBe('Number key, edited')
    expect(textOf(table.trigger('s:1', 'customer'))).toContain('Text key')
    // Opening another cell does not throw the typing away.
    fire(table.trigger('s:1', 'customer'), 'onClick')
    await flush()
    expect(table.editor()!.props.value).toBe('Number key, edited')
    fire(table.editor()!, 'onKeydown', key('Escape'))
    fire(table.editor()!, 'onKeydown', key('Escape'))
    await flush()
    expect(table.editor()).toBeUndefined()
    table.app.unmount()
  })
  it('commits a choice when it is chosen and keeps a refused choice for correction', async () => {
    const commit = vi.fn((change: DataCellChange<Order>) =>
      change.value === 'paid'
        ? { status: 'rejected' as const, message: 'Unpaid invoices cannot close.' }
        : { status: 'saved' as const },
    )
    const table = mount(commit)
    fire(table.trigger('s:a', 'status'), 'onClick')
    await flush()
    const select = walk(
      table.root,
      (n) => n.tag === 'button' && String(n.props.id).endsWith('-editor'),
    )[0]!
    expect(select.props['aria-haspopup']).toBe('dialog')
    fire(select, 'onClick')
    await flush()
    const option = walk(
      table.root,
      (n) => n.props.role === 'option' && n.props['aria-label'] === 'Paid',
    )[0]!
    fire(option, 'onClick')
    await flush()
    expect(commit).toHaveBeenCalledOnce()
    expect(textOf(table.status()!)).toBe('Unpaid invoices cannot close.')
    expect(textOf(select)).toContain('Paid')
    table.app.unmount()
  })
  it('blocks editing while disabled and aborts a pending save on unmount', async () => {
    const signals: AbortSignal[] = []
    let finish!: (result: DataCellResult) => void
    const table = mount(
      (change) => {
        signals.push(change.signal as AbortSignal)
        return new Promise((resolve) => (finish = resolve))
      },
      { disabled: true },
    )
    expect(table.triggers()).toHaveLength(0)
    table.disabled.value = false
    await flush()
    fire(table.trigger('s:a', 'customer'), 'onClick')
    await flush()
    table.type('Later')
    fire(table.editor()!, 'onKeydown', key('Enter'))
    await flush()
    table.shown.value = false
    await flush()
    expect(signals[0]!.aborted).toBe(true)
    finish({ status: 'saved' })
    await flush()
    table.app.unmount()
  })
})

describe('MDataTable cell editing SSR', () => {
  it('renders triggers, not editors, and matches across requests', async () => {
    const render = () => {
      const app = createSSRApp({
        render: () =>
          h(Table, {
            label: 'Orders',
            items: [{ id: 'a', customer: 'Ada', price: 12, status: 'pending' }],
            columns,
            commitCell: () => ({ status: 'saved' }),
          }),
      })
      app.use(createMavis())
      return renderToString(app)
    }
    const [a, b] = await Promise.all([render(), render()])
    expect(a).toEqual(b)
    expect(a.match(/class="m-data-table-cell-trigger"/g)).toHaveLength(3)
    expect(a).toContain('role="status"')
    expect(a).not.toContain('-editor')
    const plain = await renderToString(
      createSSRApp({
        render: () =>
          h(Table, {
            label: 'Orders',
            items: [{ id: 'a', customer: 'Ada' }],
            columns: [{ key: 'customer', label: 'Customer' }],
          }),
      }).use(createMavis()),
    )
    expect(plain).not.toContain('m-data-table-cell-trigger')
    expect(plain).not.toContain('m-data-table-status')
  })
})
