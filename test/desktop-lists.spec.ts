import { describe, expect, it } from 'vitest'
import { h, ref } from 'vue'
import {
  MAccordion,
  MDataTable,
  MKanban,
  MListItem,
  MScreen,
  MSortableList,
  MSwipeActions,
  MSwipeDeck,
  MText,
  MTimeline,
  MTreeView,
  type ChoiceValue,
  type NativeNode,
  type SwipeAction,
  type SwipeCard,
  type TreeNode,
} from '../packages/desktop/src/index'
import { harness } from './desktop-harness'

type View = ReturnType<typeof harness>
type Person = { id: string; name: string; age: number }
const labelled = (view: View, label: string) => {
  const node = view.all().find((entry) => entry.props.label === label)
  if (!node) throw new Error(`Nothing is labelled ${label}`)
  return node
}
const key = (node: NativeNode, name: string) =>
  node.props.onKey({ key: name, shift: false, mod: false, alt: false })
const drag = async (
  view: View,
  node: NativeNode,
  moves: [number, number][],
  phase: 'end' | 'cancel' = 'end',
) => {
  node.props.onDrag({ phase: 'start', x: 4, y: 4, dx: 0, dy: 0 })
  await view.settle()
  for (const [dx, dy] of moves) {
    node.props.onDrag({ phase: 'move', x: 4 + dx, y: 4 + dy, dx, dy })
    await view.settle()
  }
  const [dx, dy] = moves.at(-1) ?? [0, 0]
  node.props.onDrag({ phase, x: 4 + dx, y: 4 + dy, dx, dy })
  await view.settle()
}

describe('desktop lists', () => {
  it('makes a list item one pressable row with its slots, or a plain row', async () => {
    const view = harness()
    const clicks: string[] = []
    await view.mount(() =>
      h(MScreen, () => [
        h(
          MListItem,
          {
            id: 'open',
            title: 'Account',
            description: 'Name and email',
            interactive: true,
            onClick: () => clicks.push('open'),
          },
          { leading: () => h(MText, { text: 'A' }) },
        ),
        h(
          MListItem,
          { id: 'still', title: 'Version', disabled: true },
          {
            trailing: () => h(MText, { text: '1.0' }),
          },
        ),
        h(MListItem, { id: 'off', title: 'Off', interactive: true, disabled: true }),
      ]),
    )
    const open = view.find('open')
    expect(open.kind).toBe('press')
    expect(open.props).toMatchObject({ role: 'button', label: 'Account. Name and email' })
    expect(open.children.at(-1)!.props.icon).toBe(true)
    open.props.onPress()
    view.find('off').props.onPress()
    expect(clicks).toEqual(['open'])
    expect(view.find('off').props.disabled).toBe(true)
    expect(view.find('still').kind).toBe('view')
    expect(view.texts()).toContain('1.0')
    await expect(
      harness().mount(() => h(MListItem, { title: 'Bad', onSwipe: () => {} })),
    ).rejects.toThrow('MListItem does not take onSwipe on desktop.')
  })

  it('opens accordion panels through the model and walks the headers with the arrows', async () => {
    const view = harness()
    const open = ref<(string | number)[]>(['one'])
    await view.mount(() =>
      h(
        MAccordion,
        {
          id: 'faq',
          label: 'Questions',
          items: [
            { value: 'one', title: 'One' },
            { value: 'two', title: 'Two', disabled: true },
            { value: 'three', title: 'Three' },
          ],
          modelValue: open.value,
          'onUpdate:modelValue': (value: (string | number)[]) => (open.value = value),
        },
        {
          default: ({ item }: { item: { title: string } }) =>
            h(MText, { text: `${item.title} body` }),
        },
      ),
    )
    await view.settle()
    expect(view.texts()).toContain('One body')
    const one = labelled(view, 'One, Expanded')
    expect(key(one, 'ArrowDown')).toBe(true)
    expect(view.log.focused).toBe(labelled(view, 'Three, Collapsed'))
    labelled(view, 'Three, Collapsed').props.onPress()
    await view.settle()
    expect(open.value).toEqual(['three'])
    expect(labelled(view, 'Two, Collapsed').props.disabled).toBe(true)
  })

  it('draws a timeline entry by status, with its slot, and says when it is empty', async () => {
    const view = harness()
    const items = ref([
      { key: 1, title: 'Ordered', time: '9:00' },
      { key: 2, title: 'Packed', status: 'current' as const },
      { key: 3, title: 'Lost', status: 'error' as const, description: 'Call us' },
    ])
    await view.mount(() =>
      h(
        MTimeline,
        { id: 'track', label: 'Delivery', items: items.value },
        { default: ({ index }: { index: number }) => h(MText, { text: `extra ${index}` }) },
      ),
    )
    const track = view.find('track')
    expect(track.props).toMatchObject({ role: 'list', label: 'Delivery' })
    expect(track.children).toHaveLength(3)
    expect(view.texts()).toEqual(
      expect.arrayContaining([
        '9:00',
        'Complete',
        'In progress',
        'Needs attention',
        'Call us',
        'extra 2',
      ]),
    )
    items.value = []
    await view.settle()
    expect(view.texts()).toContain('No activity yet')
  })

  it('sorts, selects a page, moves between rows from the keyboard and resizes a column', async () => {
    const view = harness({ width: 800, height: 600 }, 'windows')
    const sort = ref<{ key: string; direction: 'ascending' | 'descending' } | null>(null)
    const selected = ref<(string | number)[]>([])
    const loading = ref(false)
    const rows = ref([
      { id: 'a', name: 'Ada', age: 36 },
      { id: 'b', name: 'Grace', age: 85 },
      { id: 'c', name: 'Alan', age: 41 },
    ])
    await view.mount(() =>
      h(MDataTable, {
        id: 'people',
        label: 'People',
        items: rows.value,
        columns: [
          { key: 'name', label: 'Name', sortable: true },
          { key: 'age', label: 'Age', width: 80, align: 'end' },
        ],
        sort: sort.value,
        selected: selected.value,
        selectable: true,
        loading: loading.value,
        rowLabel: (item: unknown) => String((item as Person).name),
        rowDisabled: (item: unknown) => (item as Person).id === 'b',
        selectionLabel: (count: number) => `${count} selected`,
        'onUpdate:sort': (value: typeof sort.value) => (sort.value = value),
        'onUpdate:selected': (value: (string | number)[]) => (selected.value = value),
      }),
    )
    labelled(view, 'Name').props.onPress()
    await view.settle()
    expect(sort.value).toEqual({ key: 'name', direction: 'ascending' })
    expect(labelled(view, 'Name, ascending').kind).toBe('press')

    labelled(view, 'Select this page').props.onPress()
    await view.settle()
    expect(selected.value).toEqual(['a', 'c'])
    expect(view.texts()).toContain('2 selected')
    expect(labelled(view, 'Select Grace').props.disabled).toBe(true)

    const ada = labelled(view, 'Select Ada')
    expect(key(ada, 'ArrowDown')).toBe(true)
    // The disabled row is skipped.
    expect(view.log.focused).toBe(labelled(view, 'Select Alan'))
    expect(key(labelled(view, 'Select Alan'), ' ')).toBe(true)
    await view.settle()
    expect(selected.value).toEqual(['a'])
    expect(key(ada, 'End')).toBe(true)
    expect(view.log.focused).toBe(labelled(view, 'Select Alan'))

    const handle = view.find('people-resize-0')
    expect(handle.props.cursor).toBe('resize-x')
    const before = handle.parent!.frame!.width
    await drag(view, handle, [[-60, 0]])
    expect(handle.parent!.frame!.width).toBe(before - 60)

    loading.value = true
    rows.value = []
    await view.settle()
    expect(labelled(view, 'Name, ascending').props.disabled).toBe(true)
    expect(view.texts().filter((text) => text === 'Loading results')).toHaveLength(2)
  })

  it('edits a cell with native fields: keys start, save, refuse, retry, cancel and move', async () => {
    for (const target of ['macos', 'windows'] as const) {
      const view = harness({ width: 900, height: 600 }, target)
      const rows = ref([
        { id: 'a', name: 'Ada', age: 36, role: 'admin' },
        { id: 'b', name: 'Grace', age: 85, role: 'staff' },
      ])
      const saves: unknown[] = []
      let answer: (result: unknown) => void = () => {}
      let mode: 'now' | 'later' | 'fail' = 'now'
      const commitCell = (change: {
        itemKey: string | number
        column: { key: string }
        value: unknown
        signal: AbortSignal
      }) => {
        saves.push([change.itemKey, change.column.key, change.value])
        if (mode === 'fail') return { status: 'failed' as const, message: 'Offline' }
        if (typeof change.value === 'number' && change.value > 150)
          return { status: 'rejected' as const, message: 'Too old' }
        const store = () => {
          rows.value = rows.value.map((row) =>
            row.id === change.itemKey ? { ...row, [change.column.key]: change.value } : row,
          )
          return { status: 'saved' as const }
        }
        if (mode === 'now') return store()
        return new Promise((resolve) => {
          answer = (result) => resolve(result ?? store())
        })
      }
      const app = await view.mount(() =>
        h(MDataTable, {
          id: 'staff',
          label: 'Staff',
          items: rows.value,
          rowLabel: (item: unknown) => (item as Person).name,
          columns: [
            { key: 'name', label: 'Name', editor: { type: 'text' } },
            { key: 'age', label: 'Age', editor: { type: 'number' } },
            {
              key: 'role',
              label: 'Role',
              editor: {
                type: 'choice',
                options: [
                  { value: 'admin', label: 'Admin' },
                  { value: 'staff', label: 'Staff' },
                ],
              },
            },
          ],
          commitCell: commitCell as never,
        }),
      )
      const cell = (label: string) => {
        const node = view
          .all()
          .find((entry) => entry.kind === 'press' && entry.props.label === label)
        if (!node) throw new Error(`No cell button is labelled ${label}`)
        return node
      }
      const field = (label: string) =>
        view.all().find((node) => node.kind === 'input' && node.props.label === label)
      const ada = cell('Ada')
      expect(ada.props.tooltip).toBe('Edit')
      expect(key(ada, 'F2')).toBe(true)
      await view.settle()
      const name = field('Name, Ada')!
      expect(name.kind).toBe('input')
      expect(view.log.focused).toBe(name)
      name.props.onInput('Ada L')
      await view.settle()
      // Tab reaches the window first: the edit lands, then the next editable cell has the keyboard.
      expect(view.key('Tab')).toBe(true)
      await view.settle()
      expect(saves).toEqual([['a', 'name', 'Ada L']])
      expect(view.log.focused).toBe(cell('36'))
      expect(view.texts()).toContain('Saved')

      expect(key(cell('36'), 'Enter')).toBe(true)
      await view.settle()
      field('Age, Ada L')!.props.onInput('200')
      field('Age, Ada L')!.props.onSubmit('200')
      await view.settle()
      expect(field('Age, Ada L')!.props).toMatchObject({
        value: '200',
        invalid: true,
        help: 'Too old',
      })
      expect(view.log.focused).toBe(field('Age, Ada L'))
      expect(view.key('Escape')).toBe(true)
      await view.settle()
      expect(field('Age, Ada L')).toBeUndefined()
      expect(view.log.focused).toBe(cell('36'))

      mode = 'fail'
      cell('Grace').props.onPress()
      await view.settle()
      field('Name, Grace')!.props.onInput('Grace H')
      field('Name, Grace')!.props.onSubmit('Grace H')
      await view.settle()
      expect(view.texts()).toContain('Offline')
      mode = 'later'
      view
        .all()
        .find((node) => node.props.label === 'Retry')!
        .props.onPress()
      await view.settle()
      expect(field('Name, Grace')!.props.readonly).toBe(true)
      expect(view.texts()).toContain('Saving')
      field('Name, Grace')!.props.onSubmit('Grace H')
      expect(view.key('Tab')).toBe(true)
      answer(undefined)
      await view.settle()
      await view.settle()
      expect(saves.filter((entry) => (entry as string[])[2] === 'Grace H')).toHaveLength(2)
      expect(rows.value[1]!.name).toBe('Grace H')

      mode = 'now'
      cell('admin').props.onPress()
      await view.settle()
      const role = view
        .all()
        .find((node) => node.kind === 'press' && node.props.label === 'Role, Ada L: Admin')!
      expect(view.log.focused).toBe(role)
      role.props.onPress()
      await view.settle()
      view
        .all()
        .find((node) => node.props.role === 'radio' && node.props.label === 'Staff')!
        .props.onPress()
      await view.settle()
      expect(saves.at(-1)).toEqual(['a', 'role', 'staff'])
      expect(view.log.focused).toBe(cell('staff'))

      // A pending save on a table that leaves is aborted, and its answer is ignored.
      mode = 'later'
      cell('Ada L').props.onPress()
      await view.settle()
      field('Name, Ada L')!.props.onInput('Gone')
      field('Name, Ada L')!.props.onSubmit('Gone')
      await view.settle()
      app.unmount()
      answer({ status: 'saved' })
      await view.settle()
      expect(rows.value[0]!.name).toBe('Ada L')
    }
  })

  it('opens, loads, enters, leaves and selects tree nodes from the keyboard', async () => {
    const view = harness()
    const expanded = ref<(string | number)[]>([])
    const selected = ref<string | number | null>(null)
    const loads: string[] = []
    await view.mount(() =>
      h(MTreeView, {
        id: 'files',
        label: 'Files',
        nodes: [
          { key: 'src', label: 'src', children: [{ key: 'main', label: 'main.ts' }] },
          { key: 'docs', label: 'docs', hasChildren: true },
        ],
        modelValue: selected.value,
        expanded: expanded.value,
        'onUpdate:modelValue': (value: ChoiceValue) => (selected.value = value),
        'onUpdate:expanded': (value: ChoiceValue[]) => (expanded.value = value),
        onLoad: (node: TreeNode) => loads.push(String(node.key)),
      }),
    )
    const src = labelled(view, 'src')
    expect(key(src, 'ArrowRight')).toBe(true)
    await view.settle()
    expect(expanded.value).toEqual(['src'])
    expect(key(labelled(view, 'src'), 'ArrowRight')).toBe(true)
    await view.settle()
    expect(view.log.focused).toBe(labelled(view, 'main.ts'))
    expect(key(labelled(view, 'main.ts'), 'ArrowLeft')).toBe(true)
    await view.settle()
    expect(view.log.focused).toBe(labelled(view, 'src'))
    expect(key(labelled(view, 'src'), 'Enter')).toBe(true)
    expect(selected.value).toBe('src')
    labelled(view, 'docs: Collapsed').props.onPress()
    await view.settle()
    expect(loads).toEqual(['docs'])
    expect(expanded.value).toEqual(['src', 'docs'])
  })

  it('moves kanban cards by drag, by the arrows of the move button and by its menu', async () => {
    const view = harness({ width: 900, height: 900 })
    const cards = ref([
      { id: 'a', column: 'todo', title: 'Write' },
      { id: 'b', column: 'todo', title: 'Read' },
      { id: 'c', column: 'done', title: 'Ship' },
    ])
    const moves: unknown[] = []
    await view.mount(() =>
      h(MKanban, {
        id: 'board',
        label: 'Board',
        columns: [
          { id: 'todo', title: 'To do' },
          { id: 'doing', title: 'Doing', limit: 1 },
          { id: 'done', title: 'Done' },
        ],
        modelValue: cards.value,
        'onUpdate:modelValue': (value: typeof cards.value) => (cards.value = value),
        onMove: (move: unknown) => moves.push(move),
      }),
    )
    const column = (title: string) => labelled(view, title)
    const card = (title: string) =>
      view
        .all()
        .find(
          (node) => node.props.onDrag && node.children.some((entry) => entry.props.text === title),
        )!

    const before = view.host.frameInWindow(card('Write'))
    expect(key(labelled(view, 'Move card: Read'), 'ArrowUp')).toBe(true)
    await view.settle()
    expect(cards.value.map((entry) => entry.id)).toEqual(['b', 'a', 'c'])
    const sibling = card('Write')
    const delta = before.y - view.host.frameInWindow(sibling).y
    expect(delta).toBeLessThan(0)
    expect(
      view.log.playbacks.some(
        (playback) =>
          playback.node === sibling &&
          Array.isArray(playback.values.y) &&
          playback.values.y[0] === delta,
      ),
    ).toBe(true)
    expect(key(labelled(view, 'Move card: Read'), 'ArrowRight')).toBe(true)
    await view.settle()
    expect(cards.value.find((entry) => entry.id === 'b')!.column).toBe('doing')
    expect(view.log.announcements.at(-1)).toBe('Read · Doing')

    // Doing is full: dragging Write over it shows no place and drops nothing.
    const write = card('Write')
    const doing = view.host.frameInWindow(column('Doing'))
    const from = view.host.frameInWindow(write)
    await drag(view, write, [[doing.x + 20 - from.x, 0]])
    expect(cards.value.find((entry) => entry.id === 'a')!.column).toBe('todo')
    const done = view.host.frameInWindow(column('Done'))
    await drag(view, card('Write'), [[done.x + 20 - from.x, 0]])
    expect(cards.value.find((entry) => entry.id === 'a')!.column).toBe('done')
    // Dropped level with the top of Done, it goes before the card already there.
    expect(moves.at(-1)).toEqual({ id: 'a', from: 'todo', to: 'done', before: 'c' })

    labelled(view, 'Move card: Ship').props.onPress()
    await view.settle()
    const choices = view
      .all(view.host.overlay)
      .filter((node) => node.kind === 'press' && node.props.label)
    // The menu offers the other columns; Doing is full.
    expect(choices.map((node) => [node.props.label, Boolean(node.props.disabled)])).toEqual([
      ['To do', false],
      ['Doing', true],
    ])
    choices[0]!.props.onPress()
    await view.settle()
    expect(cards.value.find((entry) => entry.id === 'c')!.column).toBe('todo')
    expect(view.all(view.host.overlay).some((node) => node.props.label === 'Doing')).toBe(false)
  })

  it('reorders a sortable list from its handle, by drag and by the move buttons', async () => {
    const view = harness()
    const items = ref([
      { id: 1, name: 'First' },
      { id: 2, name: 'Second' },
      { id: 3, name: 'Third' },
    ])
    const moves: unknown[] = []
    await view.mount(() =>
      h(MSortableList, {
        id: 'order',
        label: 'Order',
        height: 400,
        modelValue: items.value,
        itemLabel: (item: unknown) => (item as { name: string }).name,
        'onUpdate:modelValue': (value: unknown[]) => (items.value = value as typeof items.value),
        onReorder: (move: unknown) => moves.push(move),
      }),
    )
    const names = () => items.value.map((item) => item.name)
    expect(key(labelled(view, 'Reorder: First'), 'ArrowDown')).toBe(true)
    await view.settle()
    expect(names()).toEqual(['Second', 'First', 'Third'])
    expect(moves.at(-1)).toEqual({ key: 1, beforeKey: 3, fromIndex: 0, toIndex: 1 })
    expect(view.log.focused).toBe(labelled(view, 'Reorder: First'))

    const third = labelled(view, 'Reorder: Third')
    const row = (label: string) => view.host.frameInWindow(labelled(view, label).parent!)
    // Dropped short of the middle between two items, it goes back where it was.
    const gap = row('Reorder: Third').y - row('Reorder: First').y
    await drag(view, third, [[0, -gap / 3]])
    expect(names()).toEqual(['Second', 'First', 'Third'])
    await drag(view, third, [[0, row('Reorder: Second').y - row('Reorder: Third').y + 6]])
    expect(names()).toEqual(['Third', 'Second', 'First'])

    labelled(view, 'Move up: First').props.onPress()
    await view.settle()
    expect(names()).toEqual(['Third', 'First', 'Second'])
    expect(labelled(view, 'Move up: Third').props.disabled).toBe(true)
  })

  it('opens swipe actions by a drag past half their width, and runs them from a secondary click', async () => {
    const view = harness()
    const side = ref<'start' | 'end' | null>(null)
    const ran: string[] = []
    await view.mount(() =>
      h(
        MSwipeActions,
        {
          id: 'mail',
          label: 'Message',
          modelValue: side.value,
          start: [{ value: 'read', label: 'Read' }],
          end: [
            { value: 'archive', label: 'Archive' },
            { value: 'delete', label: 'Delete', destructive: true },
          ],
          'onUpdate:modelValue': (value: typeof side.value) => (side.value = value),
          onAction: (action: SwipeAction) => ran.push(String(action.value)),
        },
        () => h(MText, { text: 'Hello' }),
      ),
    )
    const row = view.all().find((node) => node.props.onDrag)!
    await drag(view, row, [[-80, 0]])
    expect(side.value).toBe(null)
    await drag(view, row, [[-100, 0]])
    expect(side.value).toBe('end')
    expect(row.props.offsetX).toBe(-192)
    await drag(view, row, [[150, 0]])
    expect(side.value).toBe(null)

    row.props.onContext({ x: 10, y: 10 })
    await view.settle()
    const archive = view
      .all(view.host.overlay)
      .find((node) => node.kind === 'press' && node.props.label === 'Archive')!
    archive.props.onPress()
    await view.settle()
    expect(ran).toEqual(['archive'])
    expect(view.find('mail').props).toMatchObject({ role: 'group', label: 'Message' })
  })

  it('decides a swipe deck card by a drag past the threshold, the buttons or a secondary click', async () => {
    const view = harness()
    const current = ref<string | number | null>('one')
    const decisions: string[] = []
    let undone = 0
    await view.mount(() =>
      h(MSwipeDeck, {
        id: 'deck',
        label: 'Picks',
        items: [
          { id: 'one', title: 'One' },
          { id: 'two', title: 'Two', description: 'Second' },
          { id: 'three', title: 'Three' },
        ],
        modelValue: current.value,
        canUndo: true,
        'onUpdate:modelValue': (value: string | number | null) => (current.value = value),
        onDecide: (event: { item: SwipeCard; decision: string }) =>
          decisions.push(`${event.item.id}:${event.decision}`),
        onUndo: () => undone++,
      }),
    )
    const card = view.find('deck-card')
    await drag(view, card, [[40, 0]])
    expect(decisions).toEqual([])
    await drag(view, card, [[120, 0]])
    await view.settle()
    expect(decisions).toEqual(['one:accept'])
    expect(current.value).toBe('two')
    expect(view.log.animations.some((entry) => entry.property === 'x' && entry.to === 340)).toBe(
      true,
    )

    view.find('deck-card').props.onContext({ x: 5, y: 5 })
    await view.settle()
    const pass = view
      .all(view.host.overlay)
      .find((node) => node.kind === 'press' && node.props.label === 'Pass')!
    pass.props.onPress()
    await view.settle()
    await view.settle()
    expect(decisions).toEqual(['one:accept', 'two:reject'])
    expect(view.texts()).toContain('3 / 3 · Three')
    // The menu closed after its choice: the one Undo left is the button under the deck.
    const undo = view.all().filter((node) => node.kind === 'press' && node.props.label === 'Undo')
    expect(undo).toHaveLength(1)
    undo[0]!.props.onPress()
    expect(undone).toBe(1)
    await expect(
      harness().mount(() => h(MSwipeDeck, { label: 'Small', items: [], height: 100 })),
    ).rejects.toThrow('Swipe deck height must be at least 180.')
  })
})
