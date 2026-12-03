import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineComponent, h, onBeforeUnmount, ref } from 'vue'
import {
  MColorPicker,
  MColumn,
  MCombobox,
  MComposer,
  MFilePicker,
  MMultiSelect,
  MRow,
  MSearchBar,
  MSelect,
  MTagInput,
  MText,
  MTransferList,
  MTreeSelect,
  createFileSelection,
  type ChoiceOption,
  type ChoiceValue,
  type NativeNode,
} from '../../../packages/desktop/src/index'
import type { AppKitContext, XamlContext } from './context'

const fruits: ChoiceOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana', disabled: true },
  { value: 'cherry', label: 'Cherry' },
  { value: 'date', label: 'Date' },
]
const cities: ChoiceOption[] = [
  { value: 'lis', label: 'Lisbon' },
  { value: 'lon', label: 'London' },
  { value: 'lyo', label: 'Lyon' },
]
const food = [
  {
    id: 'fruit',
    label: 'Fruit',
    children: [
      { id: 'apple', label: 'Apple' },
      { id: 'pear', label: 'Pear' },
    ],
  },
  { id: 'bread', label: 'Bread' },
]

/** The part of the gallery that shows the fields family. */
export const Section = defineComponent({
  name: 'FieldsSection',
  setup() {
    const fruit = ref<ChoiceValue | null>('cherry')
    const basket = ref<ChoiceValue[]>(['apple'])
    const city = ref<ChoiceValue | null>(null)
    const query = ref('')
    const tree = ref<string[]>([])
    const expanded = ref<string[]>([])
    const tags = ref(['red'])
    const search = ref('')
    const paint = ref('#336699')
    const message = ref('')
    const sent = ref(0)
    const moved = ref<ChoiceValue[]>(['cherry'])
    const selection = createFileSelection({ multiple: true })
    onBeforeUnmount(() => selection.dispose())
    const update =
      <T>(target: { value: T }) =>
      (value: T) => {
        target.value = value
      }
    return () =>
      h(
        'view',
        { identifier: 'fields-section', direction: 'column', gap: 16 },
        h(MColumn, { gap: 'md' }, () => [
          h(MText, { text: 'Fields', variant: 'heading', as: 'h2' }),
          h(MRow, { gap: 'md', wrap: true, align: 'start' }, () => [
            h(MSelect, {
              id: 'fields-select',
              label: 'Fruit',
              options: fruits,
              modelValue: fruit.value,
              width: 240,
              'onUpdate:modelValue': update(fruit),
            }),
            h(MMultiSelect, {
              id: 'fields-multi',
              label: 'Basket',
              options: fruits,
              modelValue: basket.value,
              width: 240,
              'onUpdate:modelValue': update(basket),
            }),
            h(MCombobox, {
              id: 'fields-combobox',
              label: 'City',
              modelValue: city.value,
              query: query.value,
              debounce: 0,
              width: 240,
              search: (text: string) =>
                Promise.resolve(
                  cities.filter((entry) =>
                    entry.label.toLowerCase().startsWith(text.toLowerCase()),
                  ),
                ),
              'onUpdate:modelValue': update(city),
              'onUpdate:query': update(query),
            }),
            h(MTreeSelect, {
              id: 'fields-tree',
              label: 'Food',
              nodes: food,
              modelValue: tree.value,
              expanded: expanded.value,
              'onUpdate:modelValue': update(tree),
              'onUpdate:expanded': update(expanded),
            }),
          ]),
          h(MTagInput, {
            id: 'fields-tags',
            label: 'Tags',
            modelValue: tags.value,
            'onUpdate:modelValue': update(tags),
          }),
          h(MSearchBar, {
            id: 'fields-search',
            label: 'Search',
            modelValue: search.value,
            'onUpdate:modelValue': update(search),
          }),
          h(MColorPicker, {
            id: 'fields-color',
            label: 'Paint',
            modelValue: paint.value,
            palette: ['#9C5270', '#51847B'],
            'onUpdate:modelValue': update(paint),
          }),
          h(MFilePicker, { selection, label: 'Attachments', hint: 'Any file' }),
          h(MComposer, {
            id: 'fields-composer',
            label: 'Message',
            modelValue: message.value,
            'onUpdate:modelValue': update(message),
            onSubmit: () => sent.value++,
          }),
          h(MTransferList, {
            id: 'fields-transfer',
            label: 'Crates',
            options: fruits,
            modelValue: moved.value,
            'onUpdate:modelValue': update(moved),
          }),
          h(MText, {
            id: 'fields-state',
            text: [
              `select ${fruit.value}`,
              `city ${city.value}`,
              `tags ${tags.value.join(',')}`,
              `sent ${sent.value}`,
            ].join(' | '),
          }),
        ]),
      )
  },
})

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const { api, host, find, settle, pass } = context
  const assert: AppKitContext['assert'] = context.assert
  const state = () => context.textOf(find('fields-state'))
  const waitFor = async (part: string) => {
    for (let attempt = 0; attempt < 40 && !state().includes(part); attempt++)
      await context.delay(50)
    assert.ok(state().includes(part), `"${state()}" has ${part}`)
  }
  const type = (code: number, characters: string, flags = 0) =>
    host.window.sendEvent(
      api.NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
        api.NSEventType.KeyDown,
        { x: 0, y: 0 },
        flags,
        0,
        host.window.windowNumber,
        null,
        characters,
        characters,
        false,
        code,
      ),
    )
  const edit = async (node: NativeNode, text: string) => {
    node.state.editor.stringValue = text
    node.state.delegate.controlTextDidChange(null)
    await settle()
  }
  const command = (node: NativeNode, selector: string) =>
    node.state.delegate.controlTextViewDoCommandBySelector(null, null, selector)

  const select = find('fields-select')
  select.native.performClick(null)
  await settle()
  const list = find('fields-select-list')
  assert.equal(list.parent, host.overlay)
  assert.ok(context.frame(list).width >= context.frame(select).width)
  assert.equal(host.backend.focused()?.props.label, 'Cherry')
  type(125, String.fromCharCode(0xf701))
  assert.equal(host.backend.focused()?.props.label, 'Date')
  type(36, '\r')
  await waitFor('select date')
  assert.equal(host.find('fields-select-list'), undefined)
  assert.equal(host.backend.focused(), select)
  pass('A select opens its list beside the field, takes the arrow keys and gives the keyboard back')

  const combobox = find('fields-combobox')
  await edit(combobox, 'Ly')
  await settle()
  assert.equal(find('fields-combobox-results').parent, host.overlay)
  assert.equal(command(combobox, 'moveDown:'), true)
  assert.equal(command(combobox, 'insertNewline:'), true)
  await waitFor('city lyo')
  const tags = find('fields-tags')
  await edit(tags, '')
  assert.equal(command(tags, 'deleteBackward:'), true)
  await waitFor('tags  |')
  pass('Field editors take the arrows, Return and Backspace through their delegate')

  const composer = find('fields-composer')
  await edit(composer, 'Hello')
  await settle()
  // The shortcut is the composer's while anything in it has the keyboard.
  host.backend.focus(context.labelled('Send message'))
  type(36, '\r', api.NSEventModifierFlags.Command)
  await waitFor('sent 1')
  pass('A composer sends with Command-Return')

  const picker = context.labelled('Attachments')
  const zone = picker.children.find((node) => node.props.onDrop)!
  const folder = mkdtempSync(join(tmpdir(), 'mavis-fields-'))
  writeFileSync(join(folder, 'notes.txt'), 'mavis')
  const board = api.NSPasteboard.pasteboardWithUniqueName()
  board.clearContents()
  board.writeObjects([api.NSURL.fileURLWithPath(join(folder, 'notes.txt'))])
  assert.equal(Number(zone.native.draggingEntered()), 1)
  assert.equal(zone.native.performDragOperation({ draggingPasteboard: board }), true)
  board.releaseGlobally()
  const listed = () => [...host.nodes].some((node) => node.props.label === 'Remove: notes.txt')
  for (let attempt = 0; attempt < 40 && !listed(); attempt++) await context.delay(50)
  assert.ok(listed(), 'The dropped file is listed')
  pass('A file picker lists a file dropped on it')
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const { host, find, click, settle, check } = context
  const assert: XamlContext['assert'] = context.assert
  const state = () => String(find('fields-state').native.Text)
  const waitFor = async (part: string) => {
    for (let attempt = 0; attempt < 40 && !state().includes(part); attempt++)
      await context.delay(25)
    assert.ok(state().includes(part), `"${state()}" has ${part}`)
  }

  await check('A select opens its list beside the field and takes the arrow keys', async () => {
    const select = find('fields-select')
    await click(select)
    await settle()
    assert.equal(find('fields-select-list').parent, host.overlay)
    // Temporary: what XAML says about the option that should have the keyboard (#480).
    const option = [...host.nodes].find((node) => node.props.label === 'Cherry')
    if (option) {
      const native = option.native
      const read = (name: string) => {
        try {
          return String(native[name])
        } catch (error) {
          return `throws ${String(error)}`
        }
      }
      console.log(
        `select option kind=${option.kind} loaded=${read('IsLoaded')} tabStop=${read('IsTabStop')} enabled=${read('IsEnabled')} visibility=${read('Visibility')} focused=${host.backend.focused()?.props.label}`,
      )
      await settle()
      console.log(`select option after a settle: focused=${host.backend.focused()?.props.label}`)
    }
    assert.equal(host.backend.focused()?.props.label, 'Cherry')
    const down = { Key: 40, Handled: false }
    host.root.native.PreviewKeyDown(null, down)
    assert.equal(down.Handled, true)
    host.root.native.PreviewKeyDown(null, { Key: 13, Handled: false })
    await waitFor('select date')
    assert.equal(host.find('fields-select-list'), undefined)
    assert.equal(host.backend.focused(), select)
  })
  await check('A combobox editor takes the arrows and Enter', async () => {
    const combobox = find('fields-combobox')
    combobox.state.editor.Text = 'Ly'
    await settle()
    await settle()
    assert.equal(find('fields-combobox-results').parent, host.overlay)
    for (const Key of [40, 13]) {
      const event = { Key, Handled: false }
      combobox.state.editor.PreviewKeyDown(null, event)
      assert.equal(event.Handled, true)
    }
    await waitFor('city lyo')
  })
}
