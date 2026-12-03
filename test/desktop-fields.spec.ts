import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { h, ref, type Ref } from 'vue'
import { createFileSelection, type ChoiceOption } from '../packages/core/src/index'
import {
  MColorPicker,
  MCombobox,
  MComposer,
  MFilePicker,
  MMultiSelect,
  MSearchBar,
  MSelect,
  MTagInput,
  MTransferList,
  MTreeSelect,
  mavis,
  type NativeNode,
} from '../packages/desktop/src/index'
import { checkRefused } from '../packages/desktop/src/contract'
import { harness } from './desktop-harness'

const fruits: ChoiceOption[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana', disabled: true },
  { value: 'cherry', label: 'Cherry' },
  { value: 'date', label: 'Date', helperText: 'Dried' },
  { value: 'damson', label: 'Damson' },
]

type View = ReturnType<typeof harness>
const labelled = (view: View, label: string) => {
  const node = view.all().find((entry) => entry.props.label === label)
  if (!node) throw new Error(`Nothing is labelled ${label}`)
  return node
}
const labelOf = (node: NativeNode | null) => node?.props.label as string | undefined
/** Two layouts: a list is placed after the layout that measures it. */
const settle = async (view: View) => {
  await view.settle()
  await view.settle()
}
/** The model a component writes to, as a parent bound with v-model keeps it. */
function model<T>(initial: T): [Ref<T>, Record<string, unknown>] {
  const value = ref(initial) as Ref<T>
  return [value, { 'onUpdate:modelValue': (next: T) => (value.value = next) }]
}

describe('desktop select', () => {
  it('opens a list under the field, moves with the keyboard and gives the keyboard back', async () => {
    const view = harness({ width: 600, height: 500 })
    const [value, update] = model<string | number | null>('cherry')
    await view.mount(() =>
      h(MSelect, {
        id: 'fruit',
        label: 'Fruit',
        options: fruits,
        modelValue: value.value,
        helperText: 'Pick one',
        ...update,
      }),
    )
    const field = view.find('fruit')
    expect(field.kind).toBe('press')
    expect(field.props.label).toBe('Fruit: Cherry')
    expect(view.texts()).toEqual(['Fruit', 'Cherry', 'Pick one'])

    expect(field.props.onKey({ key: 'ArrowDown', shift: false, mod: false, alt: false })).toBe(true)
    await settle(view)
    const list = view.find('fruit-list')
    expect(list.parent).toBe(view.host.overlay)
    expect(list.frame!.width).toBeGreaterThanOrEqual(field.frame!.width)
    expect(list.props.opacity).toBeUndefined()
    // The keyboard is on the chosen option.
    expect(labelOf(view.log.focused)).toBe('Cherry')
    view.key('ArrowDown')
    expect(labelOf(view.log.focused)).toBe('Date')
    view.key('End')
    expect(labelOf(view.log.focused)).toBe('Damson')
    view.key('ArrowDown')
    expect(labelOf(view.log.focused)).toBe('Apple')
    // The disabled option is skipped.
    view.key('ArrowDown')
    expect(labelOf(view.log.focused)).toBe('Cherry')
    view.key('Home')
    expect(labelOf(view.log.focused)).toBe('Apple')
    // Letters typed quickly name an option; the same letter again goes to the next one.
    view.key('d')
    expect(labelOf(view.log.focused)).toBe('Date')
    view.key('d')
    expect(labelOf(view.log.focused)).toBe('Damson')
    view.key('Enter')
    await settle(view)
    expect(value.value).toBe('damson')
    expect(view.host.find('fruit-list')).toBeUndefined()
    expect(view.log.focused).toBe(field)
    expect(field.props.label).toBe('Fruit: Damson')

    field.props.onPress()
    await settle(view)
    expect(labelOf(view.log.focused)).toBe('Damson')
    expect(view.key('Escape')).toBe(true)
    await settle(view)
    expect(view.host.find('fruit-list')).toBeUndefined()
    expect(view.log.focused).toBe(field)
    expect(value.value).toBe('damson')
  })

  it('scrolls a long list inside the window and shows the option the keyboard is on', async () => {
    const view = harness({ width: 400, height: 300 })
    const many = Array.from({ length: 40 }, (_, index) => ({
      value: index,
      label: `Option ${index}`,
    }))
    await view.mount(() => h(MSelect, { id: 'many', label: 'Many', options: many, modelValue: 30 }))
    view.find('many').props.onPress()
    await settle(view)
    await settle(view)
    const scroller = view.all().find((node) => node.kind === 'scroll')!
    const list = view.find('many-list')
    expect(list.frame!.y + list.frame!.height).toBeLessThanOrEqual(300)
    expect(scroller.frame!.height).toBeLessThan(scroller.contentSize!.height)
    const offset = () => view.host.backend.scrollOffset(scroller).y
    const visible = (label: string) => {
      const row = labelled(view, label).frame!
      return row.y >= offset() && row.y + row.height <= offset() + scroller.frame!.height
    }
    expect(labelOf(view.log.focused)).toBe('Option 30')
    expect(visible('Option 30')).toBe(true)
    view.key('Home')
    expect(visible('Option 0')).toBe(true)
    view.key('End')
    expect(visible('Option 39')).toBe(true)
  })

  it('keeps the value its parent keeps and reads a choice by click', async () => {
    const view = harness()
    const chosen: unknown[] = []
    await view.mount(() =>
      h(MSelect, {
        id: 'fruit',
        label: 'Fruit',
        options: fruits,
        modelValue: null,
        placeholder: 'Choose',
        'onUpdate:modelValue': (next: unknown) => chosen.push(next),
      }),
    )
    expect(view.texts()).toContain('Choose')
    view.find('fruit').props.onPress()
    await settle(view)
    expect(labelled(view, 'Banana').props.disabled).toBe(true)
    labelled(view, 'Cherry').props.onPress()
    await settle(view)
    expect(chosen).toEqual(['cherry'])
    // The parent refused the value: the field still reads the placeholder.
    expect(view.find('fruit').props.label).toBe('Fruit: Choose')
  })

  it('says when there is nothing to choose and closes when disabled', async () => {
    const view = harness()
    const disabled = ref(false)
    await view.mount(() =>
      h(MSelect, {
        id: 'empty',
        label: 'Empty',
        options: [],
        modelValue: null,
        emptyText: 'Nothing here',
        disabled: disabled.value,
      }),
    )
    view.find('empty').props.onPress()
    await settle(view)
    expect(view.texts()).toContain('Nothing here')
    disabled.value = true
    await settle(view)
    expect(view.host.find('empty-list')).toBeUndefined()
    expect(view.find('empty').props.disabled).toBe(true)
  })

  it('shows the placeholder for a value missing from its options and refuses repeated values', async () => {
    const view = harness()
    await view.mount(() =>
      h(MSelect, { id: 'fruit', label: 'Fruit', options: fruits, modelValue: 'kiwi' }),
    )
    expect(view.find('fruit').props.label).toBe('Fruit: Select an option')
    const twice = [...fruits, { value: 'apple', label: 'Again' }]
    await expect(
      harness().mount(() => h(MSelect, { label: 'Fruit', options: twice, modelValue: null })),
    ).rejects.toThrow('Duplicate choice value: apple')
  })
})

describe('desktop multi-select', () => {
  it('toggles options from the list, searches them and removes chips', async () => {
    const view = harness({ width: 600, height: 500 })
    const [value, update] = model<(string | number)[]>(['apple'])
    await view.mount(() =>
      h(MMultiSelect, {
        id: 'basket',
        label: 'Basket',
        options: fruits,
        modelValue: value.value,
        maxSelected: 2,
        removeLabel: 'Remove',
        ...update,
      }),
    )
    const field = view.find('basket')
    expect(view.texts()).toContain('Basket · 1')
    expect(field.props.label).toBe('Basket: Apple')
    field.props.onPress()
    await settle(view)
    const search = view.log.focused!
    expect(search.kind).toBe('input')
    expect(search.props.label).toBe('Search options')
    // The arrows and Enter of the search field act on the list, from its first option.
    expect(labelled(view, 'Apple').props.backgroundColor).toBe(mavis.colors.primarySoft)
    expect(search.props.onKey({ key: 'ArrowDown', shift: false, mod: false, alt: false })).toBe(
      true,
    )
    expect(search.props.onKey({ key: 'ArrowLeft', shift: false, mod: false, alt: false })).toBe(
      false,
    )
    search.props.onKey({ key: 'Enter', shift: false, mod: false, alt: false })
    await settle(view)
    expect(value.value).toEqual(['apple', 'cherry'])
    // Full: the options not chosen cannot be added.
    expect(labelled(view, 'Date').props.disabled).toBe(true)
    expect(labelled(view, 'Apple').props.disabled).toBeUndefined()
    labelled(view, 'Apple').props.onPress()
    await settle(view)
    expect(value.value).toEqual(['cherry'])
    search.props.onInput('da')
    await settle(view)
    expect(
      view
        .all()
        .filter((node) => node.props.role === 'checkbox')
        .map(labelOf),
    ).toEqual(['Date', 'Damson'])
    // A focused row takes Space.
    view.log.focused = labelled(view, 'Damson')
    expect(view.key(' ')).toBe(true)
    await settle(view)
    expect(value.value).toEqual(['cherry', 'damson'])
    labelled(view, 'Done').props.onPress()
    await settle(view)
    expect(view.host.find('basket-list')).toBeUndefined()
    expect(view.log.focused).toBe(field)
    labelled(view, 'Remove: Cherry').props.onPress()
    await settle(view)
    expect(value.value).toEqual(['damson'])
  })

  it('does not open while read only', async () => {
    const view = harness()
    await view.mount(() =>
      h(MMultiSelect, {
        id: 'ro',
        label: 'Basket',
        options: fruits,
        modelValue: [],
        readonly: true,
      }),
    )
    view.find('ro').props.onPress()
    await settle(view)
    expect(view.host.find('ro-list')).toBeUndefined()
  })
})

describe('desktop combobox', () => {
  const cities: ChoiceOption[] = [
    { value: 'lis', label: 'Lisbon' },
    { value: 'lon', label: 'London' },
    { value: 'lim', label: 'Lima', disabled: true },
    { value: 'lyo', label: 'Lyon' },
  ]
  function scene(
    search = (query: string) =>
      Promise.resolve(
        cities.filter((city) => city.label.toLowerCase().startsWith(query.toLowerCase())),
      ),
  ) {
    const view = harness({ width: 600, height: 500 })
    const [value, update] = model<string | number | null>(null)
    const query = ref('')
    const events: string[] = []
    const Root = () =>
      h(MCombobox, {
        id: 'city',
        label: 'City',
        modelValue: value.value,
        query: query.value,
        search,
        debounce: 0,
        ...update,
        'onUpdate:query': (next: string) => (query.value = next),
        onSelect: (option: ChoiceOption | null) => events.push(`select:${option?.label ?? ''}`),
        onFocus: () => events.push('focus'),
        onBlur: () => events.push('blur'),
      })
    return { view, value, query, events, Root }
  }
  const press = (editor: NativeNode, key: string) =>
    editor.props.onKey({ key, shift: false, mod: false, alt: false })

  it('searches as it is typed in and keeps the keyboard in the field', async () => {
    const { view, value, query, events, Root } = scene()
    await view.mount(Root)
    const editor = view.find('city')
    expect(editor.kind).toBe('input')
    editor.props.onFocus()
    editor.props.onInput('l')
    await settle(view)
    await settle(view)
    expect(query.value).toBe('l')
    const list = view.find('city-results')
    expect(list.parent).toBe(view.host.overlay)
    // The rows never take the keyboard: the field keeps it.
    const rows = view.all().filter((node) => node.props.role === 'radio')
    expect(rows.map(labelOf)).toEqual(['Lisbon', 'London', 'Lima', 'Lyon'])
    expect(rows.every((row) => row.props.focusable === false)).toBe(true)
    expect(press(editor, 'ArrowDown')).toBe(true)
    expect(press(editor, 'ArrowDown')).toBe(true)
    await settle(view)
    expect(labelled(view, 'London').props.backgroundColor).toBe(mavis.colors.primarySoft)
    press(editor, 'Enter')
    await settle(view)
    expect(value.value).toBe('lon')
    expect(query.value).toBe('London')
    expect(view.host.find('city-results')).toBeUndefined()
    expect(events).toEqual(['focus', 'select:London'])
    // Escape puts back the label of the value.
    editor.props.onInput('Ly')
    await settle(view)
    await settle(view)
    expect(view.key('Escape')).toBe(true)
    await settle(view)
    expect(query.value).toBe('London')
    expect(view.host.find('city-results')).toBeUndefined()
    labelled(view, 'Clear selection').props.onPress()
    await settle(view)
    expect([value.value, query.value]).toEqual([null, ''])
    expect(view.log.focused).toBe(editor)
  })

  it('offers a retry when the search fails and closes when the field loses the keyboard', async () => {
    let fail = true
    const { view, Root } = scene(() =>
      fail ? Promise.reject(new Error('offline')) : Promise.resolve([{ value: 1, label: 'One' }]),
    )
    await view.mount(Root)
    const editor = view.find('city')
    editor.props.onFocus()
    editor.props.onInput('o')
    await settle(view)
    await settle(view)
    expect(view.texts()).toContain('Could not load results.')
    fail = false
    press(editor, 'Enter')
    await settle(view)
    await settle(view)
    expect(view.texts()).toContain('One')
    view.log.focused = null
    editor.props.onBlur()
    await settle(view)
    expect(view.host.find('city-results')).toBeUndefined()
  })
})

describe('desktop tree select', () => {
  const nodes = [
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

  it('expands branches, chooses one leaf and closes', async () => {
    const view = harness({ width: 600, height: 500 })
    const [value, update] = model<string[]>([])
    const expanded = ref<string[]>([])
    await view.mount(() =>
      h(MTreeSelect, {
        id: 'food',
        label: 'Food',
        nodes,
        modelValue: value.value,
        expanded: expanded.value,
        ...update,
        'onUpdate:expanded': (next: string[]) => (expanded.value = next),
      }),
    )
    view.find('food').props.onPress()
    await settle(view)
    view.log.focused = labelled(view, 'Fruit')
    expect(view.key('ArrowRight')).toBe(true)
    await settle(view)
    expect(expanded.value).toEqual(['fruit'])
    expect(labelled(view, 'Collapse: Fruit').props.focusable).toBe(false)
    view.key('ArrowRight')
    expect(labelOf(view.log.focused)).toBe('Apple')
    view.key('ArrowDown')
    expect(labelOf(view.log.focused)).toBe('Pear')
    view.key('ArrowLeft')
    expect(labelOf(view.log.focused)).toBe('Fruit')
    labelled(view, 'Pear').props.onPress()
    await settle(view)
    expect(value.value).toEqual(['pear'])
    expect(view.host.find('food-list')).toBeUndefined()
    expect(view.find('food').props.label).toBe('Food: Pear')
  })

  it('keeps several leaves open to choose and clears them', async () => {
    const view = harness({ width: 600, height: 500 })
    const [value, update] = model<string[]>(['bread'])
    await view.mount(() =>
      h(MTreeSelect, {
        id: 'food',
        label: 'Food',
        nodes,
        multiple: true,
        modelValue: value.value,
        expanded: ['fruit'],
        ...update,
      }),
    )
    view.find('food').props.onPress()
    await settle(view)
    labelled(view, 'Apple').props.onPress()
    await settle(view)
    expect(value.value.sort()).toEqual(['apple', 'bread'])
    expect(view.find('food-list')).toBeDefined()
    labelled(view, 'Clear selection').props.onPress()
    await settle(view)
    expect(value.value).toEqual([])
  })
})

describe('desktop tag input', () => {
  it('adds what is typed before a comma, takes the last tag back with Backspace', async () => {
    const view = harness()
    const [value, update] = model<string[]>(['red'])
    await view.mount(() =>
      h(MTagInput, {
        id: 'tags',
        label: 'Tags',
        modelValue: value.value,
        maxTags: 3,
        removeLabel: 'Remove',
        ...update,
      }),
    )
    const editor = view.find('tags')
    editor.props.onInput('blue, Red,')
    await settle(view)
    expect(value.value).toEqual(['red', 'blue'])
    expect(view.find('tags').props.value).toBe('')
    editor.props.onInput('green')
    await settle(view)
    expect(labelled(view, 'Add tag').props.role).toBe('button')
    editor.props.onSubmit('green')
    await settle(view)
    expect(value.value).toEqual(['red', 'blue', 'green'])
    // Full: what is typed waits in the field.
    editor.props.onSubmit('violet')
    await settle(view)
    expect(value.value).toHaveLength(3)
    expect(view.find('tags').props.value).toBe('violet')
    editor.props.onInput('')
    await settle(view)
    expect(editor.props.onKey({ key: 'Backspace', shift: false, mod: false, alt: false })).toBe(
      true,
    )
    await settle(view)
    expect(value.value).toEqual(['red', 'blue'])
    labelled(view, 'Remove red').props.onPress()
    await settle(view)
    expect(value.value).toEqual(['blue'])
  })
})

describe('desktop search bar', () => {
  it('reports what is typed, submits, clears and cancels', async () => {
    const view = harness()
    const [value, update] = model('')
    const events: string[] = []
    const searching = ref(false)
    await view.mount(() =>
      h(MSearchBar, {
        id: 'search',
        label: 'Search',
        modelValue: value.value,
        showCancel: true,
        searching: searching.value,
        ...update,
        onSubmit: (text: string) => events.push(`submit:${text}`),
        onClear: () => events.push('clear'),
        onCancel: () => events.push('cancel'),
      }),
    )
    const editor = view.find('search')
    editor.props.onInput('owl')
    await settle(view)
    expect(value.value).toBe('owl')
    editor.props.onSubmit('owl')
    searching.value = true
    await settle(view)
    expect(view.all().some((node) => node.kind === 'spinner')).toBe(true)
    expect(editor.props.onKey({ key: 'Escape', shift: false, mod: false, alt: false })).toBe(true)
    await settle(view)
    expect(value.value).toBe('')
    expect(view.log.focused).toBe(editor)
    // Empty, Escape is left to the window.
    expect(editor.props.onKey({ key: 'Escape', shift: false, mod: false, alt: false })).toBe(false)
    editor.props.onInput('fox')
    await settle(view)
    labelled(view, 'Clear search').props.onPress()
    labelled(view, 'Cancel').props.onPress()
    expect(events).toEqual(['submit:owl', 'clear', 'clear', 'cancel'])
  })
})

describe('desktop colour picker', () => {
  it('takes a hex value, channels by the keyboard and swatches', async () => {
    const view = harness({ width: 700, height: 900 })
    const [value, update] = model('#336699')
    await view.mount(() =>
      h(MColorPicker, {
        id: 'paint',
        label: 'Paint',
        modelValue: value.value,
        palette: ['#9C5270', '#FFFFFF'],
        ...update,
      }),
    )
    expect(view.find('paint').props.role).toBe('group')
    const field = view.all().find((node) => node.kind === 'input')!
    field.props.onInput('#C0FFEE')
    await settle(view)
    expect(value.value).toBe('#C0FFEE')
    field.props.onInput('#C0FFE')
    await settle(view)
    expect(value.value).toBe('#C0FFEE')
    expect(view.texts()).toContain('Enter a valid HEX or RGB color.')
    const hue = view.all().find((node) => String(node.props.label).startsWith('Hue'))!
    const before = hue.props.label
    expect(hue.props.onKey({ key: 'PageUp', shift: false, mod: false, alt: false })).toBe(true)
    await settle(view)
    expect(value.value).not.toBe('#C0FFEE')
    expect(
      view.all().find((node) => String(node.props.label).startsWith('Hue'))!.props.label,
    ).not.toBe(before)
    const brightness = view.all().find((node) => String(node.props.label).startsWith('Brightness'))!
    brightness.props.onKey({ key: 'Home', shift: false, mod: false, alt: false })
    await settle(view)
    expect(value.value).toBe('#000000')
    // A drag reads where the pointer is along the track.
    const saturation = view.all().find((node) => String(node.props.label).startsWith('Saturation'))!
    brightness.props.onKey({ key: 'End', shift: false, mod: false, alt: false })
    await settle(view)
    saturation.props.onDrag({ phase: 'change', x: 0, y: 0, dx: 0, dy: 0 })
    await settle(view)
    expect(value.value).toBe('#FFFFFF')
    labelled(view, '#9C5270').props.onPress()
    await settle(view)
    expect(value.value).toBe('#9C5270')
    expect(labelled(view, '#9C5270').props.backgroundColor).toBe(mavis.colors.primarySoft)
  })
})

describe('desktop file picker', () => {
  it('reads files from the dialog of the system and from a drop, and uploads them', async () => {
    const view = harness()
    const folder = mkdtempSync(join(tmpdir(), 'mavis-fields-'))
    const photo = join(folder, 'photo.png')
    const notes = join(folder, 'notes.txt')
    writeFileSync(photo, 'png')
    writeFileSync(notes, 'notes')
    let finish = () => {}
    const selection = createFileSelection({
      multiple: true,
      upload: ({ progress }) =>
        new Promise<void>((resolve) => {
          progress(1, 4)
          finish = resolve
        }),
    })
    const picker = ref<{ focus(): void }>()
    await view.mount(() =>
      h(MFilePicker, { ref: picker, selection, label: 'Attachments', hint: 'Up to 5 MB' }),
    )
    expect(labelled(view, 'Attachments').props.role).toBe('group')
    expect(view.texts()).toContain('No files selected')
    picker.value!.focus()
    expect(view.log.focused).toBe(labelled(view, 'Choose files'))
    view.log.files = [photo]
    labelled(view, 'Choose files').props.onPress()
    await settle(view)
    await settle(view)
    expect(view.log.requests).toEqual([{ multiple: true, accept: [] }])
    expect(view.texts()).toContain('photo.png')
    const zone = view.all().find((node) => node.props.onDrop)!
    zone.props.onDropHover(true)
    await settle(view)
    expect(view.texts()).toContain('Release to add')
    zone.props.onDrop([notes])
    await settle(view)
    await settle(view)
    expect(view.texts()).toContain('notes.txt')
    expect(view.texts()).toContain('or drop them here')
    labelled(view, 'Upload: photo.png').props.onPress()
    await settle(view)
    expect(labelled(view, 'Upload: photo.png 25%').props.role).toBe('status')
    finish()
    await settle(view)
    await settle(view)
    expect(
      view.all().some((node) => String(node.props.label).startsWith('Upload: photo.png')),
    ).toBe(false)
    labelled(view, 'Remove: notes.txt').props.onPress()
    await settle(view)
    expect(view.texts()).not.toContain('notes.txt')
    selection.dispose()
    rmSync(folder, { recursive: true })
  })
})

describe('desktop composer', () => {
  it('sends with the shortcut while it has the keyboard, keeps attachments and counts', async () => {
    const view = harness()
    const [value, update] = model('Hello')
    const attachments = ref([{ id: 'a', name: 'plan.pdf' }])
    const sent: unknown[] = []
    await view.mount(() =>
      h(MComposer, {
        id: 'message',
        label: 'Message',
        modelValue: value.value,
        attachments: attachments.value,
        attachable: true,
        counter: true,
        maxLength: 10,
        ...update,
        'onUpdate:attachments': (next: unknown[]) =>
          (attachments.value = next as typeof attachments.value),
        onSubmit: (message: unknown) => sent.push(message),
      }),
    )
    const editor = view.find('message')
    expect(editor.props.multiline).toBe(true)
    expect(view.texts()).toContain('5')
    editor.props.onInput('Hello there')
    await settle(view)
    expect(value.value).toBe('Hello there')
    // Not in the composer: the shortcut is the window's.
    expect(view.key('Enter', { mod: true })).toBe(false)
    view.log.focused = editor
    expect(view.key('Enter', { mod: true })).toBe(true)
    expect(sent).toEqual([{ text: 'Hello there', attachments: [{ id: 'a', name: 'plan.pdf' }] }])
    labelled(view, 'Remove attachment: plan.pdf').props.onPress()
    await settle(view)
    expect(attachments.value).toEqual([])
    labelled(view, 'Send message').props.onPress()
    expect(sent).toHaveLength(2)
  })

  it('reads only while it sends', async () => {
    const view = harness()
    const [value, update] = model('Draft')
    await view.mount(() =>
      h(MComposer, {
        id: 'message',
        label: 'Message',
        modelValue: value.value,
        loading: true,
        ...update,
      }),
    )
    expect(view.find('message').props.readonly).toBe(true)
    view.find('message').props.onInput('Changed')
    await settle(view)
    expect(value.value).toBe('Draft')
    expect(view.texts()).toContain('Sending')
  })
})

describe('desktop transfer list', () => {
  it('moves the checked options from one list to the other', async () => {
    const view = harness({ width: 700, height: 600 })
    const [value, update] = model<(string | number)[]>(['cherry'])
    await view.mount(() =>
      h(MTransferList, {
        id: 'move',
        label: 'Move',
        options: fruits,
        modelValue: value.value,
        ...update,
      }),
    )
    expect(labelled(view, 'Add selected').props.disabled).toBe(true)
    labelled(view, 'Apple').props.onPress()
    labelled(view, 'Date').props.onPress()
    await settle(view)
    expect(labelled(view, 'Add selected').props.disabled).toBeUndefined()
    const from = view.host.frameInWindow(labelled(view, 'Apple'))
    labelled(view, 'Add selected').props.onPress()
    await settle(view)
    expect(value.value).toEqual(['cherry', 'apple', 'date'])
    const arrived = labelled(view, 'Apple')
    const to = view.host.frameInWindow(arrived)
    expect(from.x).not.toBe(to.x)
    expect(view.log.playbacks).toContainEqual(
      expect.objectContaining({
        node: arrived,
        values: { x: [from.x - to.x, 0], y: [from.y - to.y, 0] },
      }),
    )
    const filter = view.all().find((node) => node.props.label === 'Filter: Selected')!
    filter.props.onInput('ch')
    await settle(view)
    expect(
      view
        .all()
        .filter((node) => node.props.role === 'checkbox')
        .map(labelOf),
    ).toEqual(['Banana', 'Damson', 'Cherry'])
    labelled(view, 'Cherry').props.onPress()
    await settle(view)
    labelled(view, 'Remove selected').props.onPress()
    await settle(view)
    expect(value.value).toEqual(['apple', 'date'])
  })
})

describe('desktop fields on Windows', () => {
  it('render on the Windows host with the same tree', async () => {
    const view = harness({ width: 900, height: 1400 }, 'windows')
    const selection = createFileSelection()
    await view.mount(() =>
      h('view', { direction: 'column', gap: 12 }, [
        h(MSelect, { id: 'one', label: 'One', options: fruits, modelValue: 'apple' }),
        h(MMultiSelect, { id: 'many', label: 'Many', options: fruits, modelValue: ['apple'] }),
        h(MCombobox, { id: 'find', label: 'Find', query: '', search: async () => [] }),
        h(MTreeSelect, { id: 'tree', label: 'Tree', nodes: [{ id: 'a', label: 'A' }] }),
        h(MTagInput, { id: 'tags', label: 'Tags', modelValue: ['x'] }),
        h(MSearchBar, { id: 'search', label: 'Search', modelValue: '' }),
        h(MColorPicker, { id: 'paint', label: 'Paint' }),
        h(MFilePicker, { selection, label: 'Files' }),
        h(MComposer, { id: 'note', label: 'Note', modelValue: '' }),
        h(MTransferList, { id: 'move', label: 'Move', options: fruits }),
      ]),
    )
    for (const id of ['one', 'many', 'find', 'tree', 'tags', 'search', 'paint', 'note', 'move'])
      expect(view.find(id).frame!.width).toBeGreaterThan(0)
    view.find('one').props.onPress()
    await settle(view)
    expect(view.find('one-list').parent).toBe(view.host.overlay)
    selection.dispose()
  })

  it('leaves an empty window when the app goes with a list open', async () => {
    const view = harness()
    const app = await view.mount(() =>
      h(MSelect, { id: 'one', label: 'One', options: fruits, modelValue: 'apple' }),
    )
    view.find('one').props.onPress()
    await settle(view)
    const overlay = view.host.overlay
    app.unmount()
    expect(view.host.root.children).toEqual([])
    expect(view.host.nodes.has(overlay)).toBe(false)
    // The next layer brings an overlay of its own.
    expect(view.host.overlay).not.toBe(overlay)
    expect(view.host.root.children).toEqual([view.host.overlay])
  })

  it('has nothing refused in the family', () => {
    for (const name of ['MSelect', 'MCombobox', 'MComposer'])
      expect(() => checkRefused(name, { closeLabel: 'x', followKeyboard: true })).not.toThrow()
  })
})
