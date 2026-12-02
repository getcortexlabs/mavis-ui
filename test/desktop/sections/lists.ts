import { defineComponent, h, ref } from 'vue'
import {
  MAccordion,
  MDataTable,
  MIcon,
  MKanban,
  MListItem,
  MSortableList,
  MSwipeActions,
  MSwipeDeck,
  MText,
  MTimeline,
  MTreeView,
  type ChoiceValue,
  type DataSort,
  type KanbanCard,
  type NativeNode,
} from '../../../packages/desktop/src/index'
import type { AppKitContext, XamlContext } from './context'

/** The part of the gallery that shows the lists family. */
export const Section = defineComponent({
  name: 'ListsSection',
  setup() {
    const opened = ref(0)
    const answers = ref<ChoiceValue[]>([])
    const sort = ref<DataSort | null>(null)
    const selected = ref<ChoiceValue[]>([])
    const expanded = ref<ChoiceValue[]>([])
    const file = ref<ChoiceValue | null>(null)
    const cards = ref<KanbanCard[]>([
      { id: 'draft', column: 'todo', title: 'Draft notes' },
      { id: 'review', column: 'todo', title: 'Review copy' },
      { id: 'publish', column: 'done', title: 'Publish' },
    ])
    const reading = ref([
      { id: 1, title: 'Dune' },
      { id: 2, title: 'Emma' },
      { id: 3, title: 'Ulysses' },
    ])
    const side = ref<'start' | 'end' | null>(null)
    const destination = ref<ChoiceValue | null>('lisbon')
    return () =>
      h('view', { identifier: 'lists-section', direction: 'column', gap: 16 }, [
        h(
          MListItem,
          {
            id: 'lists-item',
            title: 'Library',
            description: 'Books and notes',
            interactive: true,
            onClick: () => opened.value++,
          },
          { leading: () => h(MIcon, { name: 'book-open', tone: 'primary' }) },
        ),
        h(MText, { id: 'lists-opened', text: `Opened ${opened.value}` }),
        h(
          MAccordion,
          {
            id: 'lists-accordion',
            label: 'Shipping questions',
            items: [
              { value: 'when', title: 'When does it ship' },
              { value: 'where', title: 'Where does it ship', description: 'Most countries' },
            ],
            modelValue: answers.value,
            'onUpdate:modelValue': (value: ChoiceValue[]) => (answers.value = value),
          },
          {
            default: ({ item }: { item: { value: ChoiceValue } }) =>
              h(MText, { text: item.value === 'when' ? 'Within two days' : 'Anywhere' }),
          },
        ),
        h(MTimeline, {
          id: 'lists-timeline',
          label: 'Order history',
          items: [
            { key: 'placed', title: 'Order placed', time: '9:02' },
            { key: 'packed', title: 'Packed', status: 'current' },
            { key: 'shipped', title: 'Shipped', status: 'upcoming' },
          ],
        }),
        h(MDataTable, {
          id: 'lists-table',
          label: 'Planets',
          items: [
            { id: 'mercury', planet: 'Mercury', moons: 0 },
            { id: 'earth', planet: 'Earth', moons: 1 },
            { id: 'mars', planet: 'Mars', moons: 2 },
          ],
          columns: [
            { key: 'planet', label: 'Planet', sortable: true },
            { key: 'moons', label: 'Moons', width: 90, align: 'end' },
          ],
          sort: sort.value,
          selected: selected.value,
          selectable: true,
          rowLabel: (item: unknown) => String((item as { planet: string }).planet),
          selectionLabel: (count: number) => `${count} chosen`,
          'onUpdate:sort': (value: DataSort | null) => (sort.value = value),
          'onUpdate:selected': (value: ChoiceValue[]) => (selected.value = value),
        }),
        h(MTreeView, {
          id: 'lists-tree',
          label: 'Project files',
          nodes: [
            { key: 'src', label: 'src', children: [{ key: 'main', label: 'main.ts' }] },
            { key: 'docs', label: 'docs', hasChildren: true },
          ],
          modelValue: file.value,
          expanded: expanded.value,
          'onUpdate:modelValue': (value: ChoiceValue) => (file.value = value),
          'onUpdate:expanded': (value: ChoiceValue[]) => (expanded.value = value),
        }),
        h(MKanban, {
          id: 'lists-board',
          label: 'Release board',
          columns: [
            { id: 'todo', title: 'Backlog' },
            { id: 'doing', title: 'In review', limit: 2 },
            { id: 'done', title: 'Shipped work' },
          ],
          modelValue: cards.value,
          'onUpdate:modelValue': (value: KanbanCard[]) => (cards.value = value),
        }),
        h(MSortableList, {
          id: 'lists-sortable',
          label: 'Reading order',
          height: 200,
          modelValue: reading.value,
          itemLabel: (item: unknown) => (item as { title: string }).title,
          'onUpdate:modelValue': (value: unknown[]) =>
            (reading.value = value as typeof reading.value),
        }),
        h(
          MSwipeActions,
          {
            id: 'lists-swipe',
            label: 'Invoice 42',
            modelValue: side.value,
            start: [{ value: 'paid', label: 'Mark paid', icon: 'check' }],
            end: [{ value: 'remove', label: 'Remove', destructive: true }],
            'onUpdate:modelValue': (value: typeof side.value) => (side.value = value),
          },
          () => h(MText, { text: 'Invoice 42 · due Friday' }),
        ),
        h(MSwipeDeck, {
          id: 'lists-deck',
          label: 'Destinations',
          height: 200,
          items: [
            { id: 'lisbon', title: 'Lisbon', description: 'Tiles and hills' },
            { id: 'kyoto', title: 'Kyoto', description: 'Temples' },
            { id: 'quito', title: 'Quito' },
          ],
          modelValue: destination.value,
          'onUpdate:modelValue': (value: ChoiceValue | null) => (destination.value = value),
        }),
      ])
  },
})

/** The view inside a component that follows the pointer and holds this text. */
function dragged(root: NativeNode, text: string): NativeNode {
  const walk = (node: NativeNode): NativeNode | undefined =>
    node.props.onDrag && node.children.some((child) => child.props.text === text)
      ? node
      : node.children.map(walk).find(Boolean)
  const found = walk(root)
  if (!found) throw new Error(`Nothing that follows a drag holds ${text}`)
  return found
}
/** A command of the menu a component shows above the screen. */
const command = (host: { overlay: NativeNode }, label: string) => {
  const walk = (node: NativeNode): NativeNode | undefined =>
    node.kind === 'press' && node.props.label === label
      ? node
      : node.children.map(walk).find(Boolean)
  return walk(host.overlay)
}
const arrow = (key: string) => ({ key, shift: false, mod: false, alt: false })

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const { api, host, find, labelled, textOf, settle, pass } = context
  const assert: AppKitContext['assert'] = context.assert
  const item = find('lists-item')
  assert.equal(String(item.native.accessibilityRole), 'AXButton')
  assert.equal(String(item.native.accessibilityLabel), 'Library. Books and notes')
  item.native.performClick(null)
  labelled('When does it ship, Collapsed').native.performClick(null)
  await settle()
  assert.equal(textOf(find('lists-opened')), 'Opened 1')
  assert.ok(labelled('When does it ship, Expanded'))
  pass('A list item and an accordion header are native buttons that act on a click')

  labelled('Planet').native.performClick(null)
  await settle()
  assert.ok(labelled('Planet, ascending'))
  const mercury = labelled('Select Mercury')
  assert.equal(String(mercury.native.accessibilityRole), 'AXCheckBox')
  host.backend.focus(mercury)
  assert.equal(mercury.native.keyPress(arrow('ArrowDown')), true)
  await settle()
  assert.equal(host.backend.focused(), labelled('Select Earth'))
  assert.equal(labelled('Select Earth').native.keyPress(arrow(' ')), true)
  await settle()
  assert.ok([...host.nodes].some((node) => node.props.text === '1 chosen'))
  const resize = find('lists-table-resize-0')
  assert.ok(resize.state.pan, 'A column edge listens for a drag')
  assert.equal(resize.native.pointer, api.NSCursor.resizeLeftRightCursor)
  pass(
    'A table sorts on a native header click, walks its rows with the arrows and resizes a column',
  )

  const branch = labelled('src: Collapsed')
  assert.equal(branch.native.refusesFirstResponder, true)
  branch.native.performClick(null)
  await settle()
  assert.ok(labelled('main.ts'))
  assert.ok(dragged(find('lists-board'), 'Review copy').state.pan, 'A card follows a drag')
  assert.ok(labelled('Reorder: Dune').state.pan, 'A handle follows a drag')
  const swipe = dragged(find('lists-swipe'), 'Invoice 42 · due Friday')
  assert.ok(swipe.state.pan, 'A swipe row follows a drag')
  swipe.native.context({ x: 4, y: 4 })
  await settle()
  const remove = command(host, 'Remove')!
  assert.ok(remove, 'A secondary click shows the actions of a swipe as a menu')
  remove.native.performClick(null)
  await settle()
  assert.equal(command(host, 'Remove'), undefined)
  assert.ok(find('lists-deck-card').native.context, 'A deck card takes a secondary click')
  pass('A tree opens a branch; cards, handles and swipes take a drag and swipes a secondary click')
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const { Xaml, find, labelled, click, check } = context
  const assert: XamlContext['assert'] = context.assert
  await check('A list item and a table header are buttons that act on a click', async () => {
    await click(find('lists-item'))
    assert.equal(String(find('lists-opened').native.Text), 'Opened 1')
    await click(labelled('Planet'))
    assert.ok(labelled('Planet, ascending'))
    assert.equal(labelled('src: Collapsed').native.IsTabStop, false)
  })
  await check('Column edges, cards, handles and swipes listen for a drag', () => {
    const modes = Xaml.Input.ManipulationModes
    const both = modes.TranslateX | modes.TranslateY
    assert.equal(Number(find('lists-table-resize-0').native.ManipulationMode), both)
    assert.equal(Number(dragged(find('lists-board'), 'Draft notes').native.ManipulationMode), both)
    assert.equal(Number(labelled('Reorder: Dune').native.ManipulationMode), both)
    const swipe = dragged(find('lists-swipe'), 'Invoice 42 · due Friday')
    assert.equal(Number(swipe.native.ManipulationMode), both)
  })
}
