import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref, type Component, type Slots } from 'vue'
import {
  MButton,
  MColumn,
  MCommandPalette,
  MDialog,
  MMenu,
  MPopover,
  MRow,
  MSheet,
  MSpeedDial,
  MText,
  MTour,
  MTourTarget,
  mavis,
  type NativeNode,
} from '../packages/desktop/src/index'
import { harness } from './desktop-harness'

const box = (node: NativeNode) => [
  node.frame!.x,
  node.frame!.y,
  node.frame!.width,
  node.frame!.height,
]
const labels = (nodes: NativeNode[]) => nodes.map((node) => node.props.label)
const layers = (view: ReturnType<typeof harness>) =>
  view.host.overlay.children.filter((child) => child.kind === 'view')
const scrim = (view: ReturnType<typeof harness>) =>
  view.host.overlay.children.find((child) => child.kind === 'press')!
const labelled = (view: ReturnType<typeof harness>, label: string) => {
  const node = view.all().find((entry) => entry.props.label === label)
  if (!node) throw new Error(`Nothing is labelled ${label}`)
  return node
}

describe('desktop sheet', () => {
  function scene(options: Record<string, unknown> = {}, size = { width: 800, height: 600 }) {
    const view = harness(size, (options.target as 'macos' | 'windows') ?? 'macos')
    const open = ref(false)
    const keep = ref(false)
    const events: string[] = []
    const lines = ref(1)
    const Root = defineComponent(
      () => () =>
        h(MColumn, { id: 'screen', padding: 'lg' }, () => [
          h(MButton, { id: 'opener', text: 'Edit', onClick: () => (open.value = true) }),
          h(
            MSheet,
            {
              id: 'sheet',
              title: 'Edit place',
              open: open.value,
              ...options,
              'onUpdate:open': (value: boolean) => {
                events.push(`open ${value}`)
                if (!keep.value) open.value = value
              },
              onClose: (reason: string) => events.push(`close ${reason}`),
              onOpened: () => events.push('opened'),
            },
            () =>
              Array.from({ length: lines.value }, (_, index) =>
                h(MButton, { key: index, id: `line-${index}`, text: `Line ${index}` }),
              ),
          ),
        ]),
    )
    return { ...view, open, keep, events, lines, Root }
  }

  it('opens in the middle of the window over a scrim, with its title and close button', async () => {
    const view = scene()
    await view.mount(view.Root)
    expect(view.host.find('sheet')).toBeUndefined()
    view.host.backend.focus(view.find('opener'))
    view.open.value = true
    await view.settle()
    await view.settle()
    const layer = view.find('sheet')
    expect(layer.parent).toBe(view.host.overlay)
    expect(layer.props).toMatchObject({ role: 'dialog', label: 'Edit place' })
    expect(scrim(view).props.backgroundColor).toBe('#00000059')
    const panel = layer.children[0]!
    expect(panel.frame!.width).toBe(560)
    expect(layer.frame!.x).toBe((800 - 560) / 2)
    expect(panel.props).toMatchObject({
      backgroundColor: mavis.colors.surface,
      borderColor: mavis.colors.border,
      radius: mavis.radius.lg,
    })
    const heading = view.all().find((node) => node.props.text === 'Edit place')!
    expect(heading.props.heading).toBe(2)
    expect(view.events).toEqual(['opened'])
    // The close button comes first: the keyboard starts there.
    expect(view.log.focused).toBe(labelled(view, 'Close'))
    expect(view.host.tabStops(layer).length).toBe(2)
    expect(view.log.animations.some((entry) => entry.node === panel)).toBe(true)
  })

  it('closes for each reason of the contract and gives the keyboard back', async () => {
    const view = scene()
    await view.mount(view.Root)
    view.host.backend.focus(view.find('opener'))
    view.open.value = true
    await view.settle()
    expect(view.key('Escape')).toBe(true)
    await view.settle()
    expect(view.host.find('sheet')).toBeUndefined()
    expect(view.log.focused).toBe(view.find('opener'))

    view.open.value = true
    await view.settle()
    scrim(view).props.onPress()
    await view.settle()
    view.open.value = true
    await view.settle()
    labelled(view, 'Close').props.onPress()
    await view.settle()
    view.open.value = true
    await view.settle()
    view.open.value = false
    await view.settle()
    expect(view.events.filter((event) => event.startsWith('close'))).toEqual([
      'close escape',
      'close backdrop',
      'close button',
      'close program',
    ])
  })

  it('hears a request again when its owner keeps it open, and ignores dismissal when asked', async () => {
    const view = scene()
    await view.mount(view.Root)
    view.keep.value = true
    view.open.value = true
    await view.settle()
    view.key('Escape')
    await view.settle()
    view.key('Escape')
    await view.settle()
    expect(view.events.filter((event) => event.startsWith('close'))).toEqual([
      'close escape',
      'close escape',
    ])

    const fixed = scene({ dismissible: false })
    await fixed.mount(fixed.Root)
    fixed.open.value = true
    await fixed.settle()
    expect(fixed.key('Escape')).toBe(true)
    scrim(fixed).props.onPress()
    await fixed.settle()
    expect(fixed.host.find('sheet')).toBeDefined()
    expect(fixed.all().some((node) => node.props.label === 'Close')).toBe(false)
  })

  it('scrolls content taller than the window, and fills the window when fullscreen', async () => {
    const view = scene({}, { width: 800, height: 400 })
    await view.mount(view.Root)
    view.lines.value = 30
    view.open.value = true
    for (let pass = 0; pass < 4; pass++) await view.settle()
    const layer = view.find('sheet')
    expect(layer.frame!.height).toBe(400 - 16)
    expect(layer.frame!.y).toBe(8)
    const body = view.all().find((node) => node.kind === 'scroll' && node.parent?.parent === layer)!
    expect(body.contentSize!.height).toBeGreaterThan(body.frame!.height)

    const full = scene({ fullscreen: true }, { width: 600, height: 500 })
    await full.mount(full.Root)
    full.open.value = true
    for (let pass = 0; pass < 3; pass++) await full.settle()
    expect(box(full.find('sheet'))).toEqual([8, 8, 584, 484])
  })

  it('needs a name and refuses a property outside its contract', async () => {
    const view = harness()
    await expect(view.mount(() => h(MSheet, { open: true }))).rejects.toThrow(
      'A sheet needs a nonempty title or accessibilityLabel',
    )
    const other = harness()
    await expect(
      other.mount(() => h(MSheet, { open: true, title: 'Sheet', unknownThing: 1 })),
    ).rejects.toThrow('MSheet does not take unknownThing on desktop.')
  })
})

describe('desktop dialog', () => {
  function scene(options: Record<string, unknown> = {}, target: 'macos' | 'windows' = 'macos') {
    const view = harness({ width: 800, height: 600 }, target)
    const open = ref(false)
    const loading = ref(false)
    const events: string[] = []
    const Root = defineComponent(
      () => () =>
        h(MColumn, { padding: 'lg' }, () => [
          h(MButton, { id: 'opener', text: 'Remove place', onClick: () => (open.value = true) }),
          h(MDialog, {
            id: 'dialog',
            title: 'Delete the place?',
            description: 'It leaves every list.',
            confirmLabel: 'Delete',
            open: open.value,
            loading: loading.value,
            ...options,
            'onUpdate:open': (value: boolean) => {
              events.push(`open ${value}`)
              open.value = value
            },
            onConfirm: () => events.push('confirm'),
            onClose: (reason: string) => events.push(`close ${reason}`),
          }),
        ]),
    )
    return { ...view, open, loading, events, Root }
  }

  it('starts on the confirm button and confirms with Enter', async () => {
    const view = scene()
    await view.mount(view.Root)
    view.host.backend.focus(view.find('opener'))
    view.open.value = true
    await view.settle()
    const layer = view.find('dialog')
    expect(layer.props).toMatchObject({ role: 'dialog', label: 'Delete the place?' })
    expect(layer.children[0]!.frame!.width).toBe(420)
    expect(view.texts()).toEqual(
      expect.arrayContaining(['Delete the place?', 'It leaves every list.', 'Cancel', 'Delete']),
    )
    expect(view.log.focused).toBe(labelled(view, 'Delete'))
    expect(labels(view.host.tabStops(layer))).toEqual(['Cancel', 'Delete'])
    expect(view.key('Enter')).toBe(true)
    expect(view.events).toEqual(['confirm'])
    // The owner decides: confirming does not close it.
    await view.settle()
    expect(view.host.find('dialog')).toBeDefined()

    view.key('Tab')
    expect(view.log.focused).toBe(labelled(view, 'Cancel'))
    view.key('Enter')
    await view.settle()
    expect(view.events).toEqual(['confirm', 'open false', 'close cancel'])
    expect(view.host.find('dialog')).toBeUndefined()
    expect(view.log.focused).toBe(view.find('opener'))
  })

  it('starts on Cancel when the tone is danger, and Escape and the scrim cancel', async () => {
    const view = scene({ tone: 'danger' })
    await view.mount(view.Root)
    view.open.value = true
    await view.settle()
    expect(view.log.focused).toBe(labelled(view, 'Cancel'))
    const confirm = labelled(view, 'Delete')
    expect(confirm.props.backgroundColor).toBe(mavis.colors.danger)
    view.key('Escape')
    await view.settle()
    view.open.value = true
    await view.settle()
    scrim(view).props.onPress()
    await view.settle()
    expect(view.events).toEqual(['open false', 'close escape', 'open false', 'close backdrop'])
  })

  it('holds still while loading and when it may not be dismissed', async () => {
    const view = scene({ dismissible: false, loadingLabel: 'Deleting' })
    await view.mount(view.Root)
    view.open.value = true
    view.loading.value = true
    await view.settle()
    const confirm = labelled(view, 'Deleting')
    expect(confirm.props).toMatchObject({ disabled: true, busy: true })
    expect(labelled(view, 'Cancel').props.disabled).toBe(true)
    view.key('Escape')
    scrim(view).props.onPress()
    view.key('Enter')
    await view.settle()
    expect(view.events).toEqual([])
    view.loading.value = false
    await view.settle()
    labelled(view, 'Cancel').props.onPress()
    await view.settle()
    expect(view.events).toEqual(['open false', 'close cancel'])
  })

  it('behaves the same on Windows', async () => {
    const view = scene({}, 'windows')
    await view.mount(view.Root)
    view.open.value = true
    await view.settle()
    expect(view.log.focused).toBe(labelled(view, 'Delete'))
    view.key('Enter')
    view.key('Escape')
    await view.settle()
    expect(view.events).toEqual(['confirm', 'open false', 'close escape'])
  })

  it('checks its labels', async () => {
    const view = harness()
    await expect(view.mount(() => h(MDialog, { open: true, title: ' ' }))).rejects.toThrow(
      'Dialog title must be a non-empty string',
    )
  })
})

describe('desktop popover and menu', () => {
  const items = [
    { type: 'group' as const, key: 'place', label: 'Place' },
    { value: 'edit', label: 'Edit', icon: 'pencil' as const },
    { value: 'share', label: 'Share' },
    { value: 'star', label: 'Star', disabled: true },
    { value: 'shelve', label: 'Shelve' },
    { type: 'separator' as const, key: 'line' },
    { value: 'delete', label: 'Delete', destructive: true },
  ]
  function scene(kind: 'popover' | 'menu', settings: Record<string, unknown> = {}) {
    const { slots, target, ...options } = settings as { slots?: Slots } & Record<string, unknown>
    const view = harness({ width: 600, height: 400 }, (target as 'macos' | 'windows') ?? 'macos')
    const open = ref(false)
    const disabled = ref(false)
    const events: string[] = []
    const Root = defineComponent(
      () => () =>
        h(MColumn, { padding: 'lg', gap: 'md' }, () => [
          h(MButton, { id: 'before', text: 'Before' }),
          h(
            (kind === 'menu' ? MMenu : MPopover) as Component,
            {
              id: 'panel',
              label: 'Place actions',
              triggerLabel: 'Actions',
              open: open.value,
              disabled: disabled.value,
              ...(kind === 'menu' ? { items } : {}),
              ...options,
              'onUpdate:open': (value: boolean) => {
                events.push(`open ${value}`)
                open.value = value
              },
              onClose: (reason: string) => events.push(`close ${reason}`),
              onOpened: () => events.push('opened'),
              ...(kind === 'menu'
                ? { onSelect: (value: unknown) => events.push(`select ${value}`) }
                : {}),
            },
            kind === 'popover'
              ? (slots ?? {
                  default: ({ close }: { close: () => void }) => [
                    h(MText, { text: 'Opens until eight' }),
                    h(MButton, { id: 'inside', text: 'Done', onClick: close }),
                  ],
                })
              : undefined,
          ),
        ]),
    )
    return { ...view, open, disabled, events, Root }
  }
  const trigger = (view: ReturnType<typeof harness>) => labelled(view, 'Actions')

  it('opens under its trigger, keeps the keyboard and gives it back to the trigger', async () => {
    const view = scene('popover')
    await view.mount(view.Root)
    trigger(view).props.onPress()
    await view.settle()
    await view.settle()
    const layer = view.find('panel')
    const button = view.host.frameInWindow(trigger(view))
    expect(layer.props).toMatchObject({ role: 'dialog', label: 'Place actions' })
    expect(layer.frame!.x).toBe(button.x)
    expect(layer.frame!.y).toBe(button.y + button.height + 8)
    expect(layer.frame!.width).toBe(280)
    expect(layer.props.opacity).toBeUndefined()
    expect(view.log.focused).toBe(view.find('inside'))
    expect(view.events).toEqual(['open true', 'opened'])
    view.key('Escape')
    await view.settle()
    expect(view.log.focused).toBe(trigger(view))
    expect(view.events.slice(2)).toEqual(['open false', 'close escape'])

    view.key('ArrowDown')
    expect(view.open.value).toBe(false)
    expect(
      trigger(view).props.onKey({ key: 'ArrowDown', shift: false, mod: false, alt: false }),
    ).toBe(true)
    await view.settle()
    expect(view.open.value).toBe(true)
    view.find('inside').props.onPress()
    await view.settle()
    view.open.value = true
    await view.settle()
    scrim(view).props.onPress()
    await view.settle()
    view.open.value = true
    await view.settle()
    view.disabled.value = true
    await view.settle()
    expect(view.host.find('panel')).toBeUndefined()
    expect(view.events.filter((event) => event.startsWith('close'))).toEqual([
      'close escape',
      'close program',
      'close outside',
      'close program',
    ])
  })

  it('places itself beside the content of its anchor slot', async () => {
    const view = scene('popover', {
      slots: {
        anchor: () => h(MText, { id: 'anchor', text: 'Community garden' }),
        default: () => h(MText, { text: 'Inside' }),
      },
    })
    view.open.value = true
    await view.mount(view.Root)
    await view.settle()
    expect(view.all().some((node) => node.props.label === 'Actions')).toBe(false)
    const anchor = view.host.frameInWindow(view.find('anchor').parent!)
    expect(view.find('panel').frame!.y).toBe(anchor.y + anchor.height + 8)
  })

  it('moves through a menu with the arrows, Home, End and type-ahead, and chooses with Enter', async () => {
    const view = scene('menu')
    await view.mount(view.Root)
    trigger(view).props.onPress()
    await view.settle()
    const layer = view.find('panel')
    expect(layer.props.role).toBe('list')
    expect(labels(view.host.tabStops(layer))).toEqual(['Edit', 'Share', 'Shelve', 'Delete'])
    expect(view.texts()).toEqual(expect.arrayContaining(['Place', 'Edit', 'Star']))
    const focused = () => view.log.focused?.props.label
    expect(focused()).toBe('Edit')
    view.key('ArrowDown')
    expect(focused()).toBe('Share')
    view.key('ArrowDown')
    expect(focused()).toBe('Shelve')
    view.key('End')
    expect(focused()).toBe('Delete')
    view.key('ArrowDown')
    expect(focused()).toBe('Edit')
    view.key('ArrowUp')
    expect(focused()).toBe('Delete')
    view.key('Home')
    expect(focused()).toBe('Edit')
    let now = 1000
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => now)
    view.key('s')
    expect(focused()).toBe('Share')
    view.key('h')
    expect(focused()).toBe('Share')
    view.key('e')
    expect(focused()).toBe('Shelve')
    now += 1000
    view.key('s')
    expect(focused()).toBe('Share')
    now += 1000
    view.key('S')
    expect(focused()).toBe('Shelve')
    view.key('x')
    expect(focused()).toBe('Shelve')
    clock.mockRestore()
    view.key('ArrowUp')
    const destructive = labelled(view, 'Delete').children.find((child) => child.kind === 'text')!
    expect(destructive.props.color).toBe(mavis.colors.danger)
    view.key('Enter')
    await view.settle()
    expect(view.events).toEqual([
      'open true',
      'opened',
      'select share',
      'open false',
      'close select',
    ])
    expect(view.log.focused).toBe(trigger(view))
  })

  it('opens at the pointer on a secondary click, and Tab leaves the menu', async () => {
    const view = scene('menu')
    await view.mount(view.Root)
    const corner = view.host.frameInWindow(trigger(view))
    trigger(view).props.onContext({ x: 30, y: 12 })
    await view.settle()
    await view.settle()
    const layer = view.find('panel')
    expect([layer.frame!.x, layer.frame!.y]).toEqual([corner.x + 30, corner.y + 12])
    expect(view.log.focused?.props.label).toBe('Edit')
    expect(view.key('Tab')).toBe(true)
    await view.settle()
    expect(view.events).toEqual(['open true', 'opened', 'open false', 'close outside'])
    expect(view.log.focused).toBe(trigger(view))
    trigger(view).props.onPress()
    await view.settle()
    await view.settle()
    expect(view.find('panel').frame!.y).toBe(corner.y + corner.height + 8)
  })

  it('keeps the same keyboard on Windows', async () => {
    const view = scene('menu', { target: 'windows' })
    await view.mount(view.Root)
    trigger(view).props.onPress()
    await view.settle()
    expect(view.log.focused?.props.label).toBe('Edit')
    view.key('End')
    expect(view.log.focused?.props.label).toBe('Delete')
    view.key('Enter')
    await view.settle()
    expect(view.events).toEqual([
      'open true',
      'opened',
      'select delete',
      'open false',
      'close select',
    ])
    expect(view.log.focused).toBe(trigger(view))
  })

  it('validates its items', async () => {
    const view = harness()
    await expect(
      view.mount(() =>
        h(MMenu, {
          label: 'Menu',
          triggerLabel: 'Open',
          items: [
            { value: 'a', label: 'A' },
            { value: 'a', label: 'Again' },
          ],
        }),
      ),
    ).rejects.toThrow('Menu items require unique keys.')
  })
})

describe('desktop speed dial', () => {
  it('opens a menu of its actions from a primary button', async () => {
    const view = harness({ width: 600, height: 400 })
    const open = ref(false)
    const events: string[] = []
    await view.mount(() =>
      h(MRow, { padding: 'lg', justify: 'end' }, () =>
        h(MSpeedDial, {
          id: 'dial',
          label: 'Create',
          open: open.value,
          direction: 'down',
          actions: [
            { value: 'note', label: 'Note', icon: 'file-text' },
            { value: 'photo', label: 'Photo', disabled: true },
          ],
          'onUpdate:open': (value: boolean) => {
            events.push(`open ${value}`)
            open.value = value
          },
          onSelect: (value: unknown) => events.push(`select ${value}`),
          onClose: (reason: string) => events.push(`close ${reason}`),
        }),
      ),
    )
    const button = labelled(view, 'Create')
    expect(button.props.backgroundColor).toBe(mavis.colors.primary)
    button.props.onPress()
    await view.settle()
    await view.settle()
    const layer = view.find('dial')
    const corner = view.host.frameInWindow(button)
    expect(layer.frame!.x + layer.frame!.width).toBe(corner.x + corner.width)
    expect(labels(view.host.tabStops(layer))).toEqual(['Note', 'Close actions'])
    expect(view.log.focused?.props.label).toBe('Note')
    view.key('Enter')
    await view.settle()
    button.props.onPress()
    await view.settle()
    view.key('End')
    view.key('Enter')
    await view.settle()
    expect(events).toEqual([
      'open true',
      'select note',
      'open false',
      'open true',
      'open false',
      'close action',
    ])
  })
})

describe('desktop command palette', () => {
  const commands = [
    { value: 'new', label: 'New place', group: 'Places', shortcut: '⌘N', icon: 'plus' as const },
    { value: 'import', label: 'Import places', group: 'Places', description: 'From a file' },
    { value: 'archive', label: 'Archive', group: 'Places', disabled: true },
    { value: 'theme', label: 'Switch theme', group: 'View', keywords: ['dark', 'light'] },
    ...Array.from({ length: 20 }, (_, index) => ({
      value: `go-${index}`,
      label: `Go to list ${index}`,
      group: 'Lists',
    })),
  ]
  function scene(options: Record<string, unknown> = {}, target: 'macos' | 'windows' = 'macos') {
    const view = harness({ width: 800, height: 500 }, target)
    const open = ref(false)
    const loading = ref(false)
    const events: string[] = []
    const Root = defineComponent(
      () => () =>
        h(MColumn, { padding: 'lg', gap: 'md' }, () => [
          h(MButton, { id: 'opener', text: 'Commands', onClick: () => (open.value = true) }),
          h(MCommandPalette, {
            id: 'palette',
            label: 'Commands',
            items: commands,
            open: open.value,
            loading: loading.value,
            shortcut: true,
            ...options,
            'onUpdate:open': (value: boolean) => {
              events.push(`open ${value}`)
              open.value = value
            },
            'onUpdate:query': (value: string) => events.push(`query ${value}`),
            onSelect: (value: unknown) => events.push(`select ${value}`),
          }),
        ]),
    )
    return { ...view, open, loading, events, Root }
  }
  const editor = (view: ReturnType<typeof harness>) =>
    view.all().find((node) => node.kind === 'input' && node.props.label === 'Search commands')!
  const lit = (view: ReturnType<typeof harness>) =>
    view
      .all()
      .filter((node) => node.props.state === 'highlighted')
      .map((node) => node.props.label)

  it('opens on its shortcut with the keyboard in the search field', async () => {
    const view = scene()
    await view.mount(view.Root)
    view.host.backend.focus(view.find('opener'))
    expect(view.key('k', { mod: true })).toBe(true)
    await view.settle()
    await view.settle()
    const layer = view.find('palette')
    expect(layer.props).toMatchObject({ role: 'dialog', label: 'Commands' })
    expect(view.log.focused).toBe(editor(view))
    expect(view.texts()).toEqual(expect.arrayContaining(['Places', 'View', 'Lists', '⌘N']))
    expect(labelled(view, 'New place ⌘N').props.focusable).toBe(false)
    // Long lists scroll inside the window.
    expect(layer.frame!.height).toBe(500 - 16)
    expect(lit(view)).toEqual([])
    expect(view.key('k', { mod: true })).toBe(true)
    await view.settle()
    expect(view.host.find('palette')).toBeUndefined()
    expect(view.log.focused).toBe(view.find('opener'))
    expect(view.events).toEqual(['open true', 'open false'])
  })

  it('filters as it is typed, moves with the arrows and runs the highlighted command', async () => {
    const view = scene()
    await view.mount(view.Root)
    view.open.value = true
    await view.settle()
    editor(view).props.onInput('place')
    await view.settle()
    expect(view.events).toEqual(['query place'])
    expect(lit(view)).toEqual(['New place ⌘N'])
    expect(view.key('ArrowDown')).toBe(true)
    await view.settle()
    expect(lit(view)).toEqual(['Import places'])
    // A disabled command is passed over.
    view.key('ArrowDown')
    await view.settle()
    expect(lit(view)).toEqual(['Import places'])
    view.key('ArrowUp')
    await view.settle()
    expect(lit(view)).toEqual(['New place ⌘N'])
    // The field keeps Home and End for its own cursor.
    expect(view.key('Home')).toBe(false)
    view.key('Enter')
    await view.settle()
    expect(view.events).toEqual(['query place', 'select new', 'open false'])
    // An uncontrolled query is emptied for the next time.
    view.open.value = true
    await view.settle()
    expect(editor(view).props.value).toBe('')
  })

  it('scrolls the highlighted command into view and answers an empty search', async () => {
    const view = scene()
    await view.mount(view.Root)
    view.open.value = true
    await view.settle()
    await view.settle()
    view.key('PageDown')
    await view.settle()
    await view.settle()
    expect(lit(view)).toEqual(['Go to list 19'])
    const list = view.all().find((node) => node.kind === 'scroll' && node.props.role === 'list')!
    const scrolled = view.log.scrolls.filter((entry) => entry.node === list)
    expect(scrolled.length).toBeGreaterThan(0)
    expect(scrolled.at(-1)!.y + list.frame!.height).toBe(
      labelled(view, 'Go to list 19').frame!.y + labelled(view, 'Go to list 19').frame!.height,
    )
    editor(view).props.onInput('zzz')
    await view.settle()
    expect(view.texts()).toContain('No matching commands')
    expect(view.key('Enter')).toBe(true)
    expect(view.events.filter((event) => event.startsWith('select'))).toEqual([])
  })

  it('waits while loading, leaves the shortcut to a field of the screen and closes when disabled', async () => {
    const view = scene()
    const field = ref('')
    await view.mount(() =>
      h(MColumn, () => [
        h('input', {
          identifier: 'screen-field',
          value: field.value,
          label: 'Elsewhere',
        }),
        h(view.Root),
      ]),
    )
    view.host.backend.focus(view.find('screen-field'))
    expect(view.key('k', { mod: true })).toBe(false)
    view.open.value = true
    view.loading.value = true
    await view.settle()
    expect(view.texts()).toContain('Loading commands')
    expect(view.key('ArrowDown')).toBe(false)
    view.loading.value = false
    await view.settle()
    expect(view.key('Escape')).toBe(true)
    await view.settle()
    expect(view.open.value).toBe(false)

    const off = scene({ disabled: true })
    await off.mount(off.Root)
    expect(off.key('k', { mod: true })).toBe(false)
    off.open.value = true
    await off.settle()
    expect(off.host.find('palette')).toBeUndefined()
  })

  it('takes Control-K on Windows', async () => {
    const view = scene({}, 'windows')
    await view.mount(view.Root)
    expect(view.key('k', { mod: true })).toBe(true)
    await view.settle()
    expect(view.log.focused).toBe(editor(view))
  })
})

describe('desktop tour', () => {
  function scene() {
    const view = harness({ width: 800, height: 600 })
    const step = ref<string | null>(null)
    const showSecond = ref(true)
    const spotlight = ref(false)
    const events: string[] = []
    const steps = [
      { id: 'search', title: 'Search', description: 'Find any place.' },
      { id: 'missing', title: 'Missing', description: 'Not on this screen.' },
      { id: 'save', title: 'Save', description: 'Keep it for later.' },
    ]
    const Root = defineComponent(
      () => () =>
        h(
          MTour,
          {
            id: 'tour',
            label: 'Welcome',
            steps,
            modelValue: step.value,
            animated: false,
            spotlight: spotlight.value,
            'onUpdate:modelValue': (value: string | null) => {
              events.push(`step ${value}`)
              step.value = value
            },
            onFinish: (reason: string) => events.push(`finish ${reason}`),
            onMissing: (id: string) => events.push(`missing ${id}`),
          },
          () =>
            h(MColumn, { padding: 'lg', gap: 'lg' }, () => [
              h(MButton, {
                id: 'start',
                text: 'Start the tour',
                onClick: () => (step.value = 'search'),
              }),
              h(MTourTarget, { name: 'search' }, () => h(MButton, { id: 'search', text: 'Find' })),
              showSecond.value
                ? h(MTourTarget, { name: 'save' }, () => h(MButton, { id: 'save', text: 'Keep' }))
                : null,
            ]),
        ),
    )
    return { ...view, step, showSecond, spotlight, events, Root }
  }

  it('shows each step beside its target, skips a missing one and gives the keyboard back', async () => {
    const view = scene()
    await view.mount(view.Root)
    expect(view.find('tour').kind).toBe('view')
    view.host.backend.focus(view.find('start'))
    view.step.value = 'search'
    await view.settle()
    await view.settle()
    const layer = layers(view)[0]!
    expect(layer.props).toMatchObject({ role: 'dialog', label: 'Search' })
    const target = view.host.frameInWindow(view.find('search'))
    expect(layer.frame!.y).toBeGreaterThan(target.y + target.height)
    expect(view.texts()).toEqual(expect.arrayContaining(['Welcome · 1 / 3', 'Find any place.']))
    expect(view.log.focused?.props.label).toBe('Next')
    view.log.focused!.props.onPress()
    for (let pass = 0; pass < 3; pass++) await view.settle()
    expect(view.events).toEqual(['missing missing', 'step save'])
    expect(layers(view)[0]!.props.label).toBe('Save')
    expect(view.texts()).toContain('Finish')
    labelled(view, 'Finish').props.onPress()
    for (let pass = 0; pass < 3; pass++) await view.settle()
    expect(view.events.slice(2)).toEqual(['step null', 'finish complete'])
    expect(layers(view)).toEqual([])
    expect(view.log.focused).toBe(view.find('start'))
  })

  it('ends on Escape and when a step loses its target', async () => {
    const view = scene()
    await view.mount(view.Root)
    view.step.value = 'save'
    await view.settle()
    await view.settle()
    expect(view.key('Escape')).toBe(true)
    await view.settle()
    expect(view.events).toEqual(['step null', 'finish escape'])
    view.showSecond.value = false
    view.step.value = 'save'
    for (let pass = 0; pass < 3; pass++) await view.settle()
    expect(view.events.slice(2)).toEqual(['missing save', 'step null', 'finish complete'])
  })

  it('dims the other targets with a spotlight and scrolls its target into view', async () => {
    const view = harness({ width: 600, height: 300 })
    const step = ref<string | null>(null)
    await view.mount(() =>
      h(
        MTour,
        {
          label: 'Tour',
          steps: [{ id: 'far', title: 'Far away', description: 'Below the fold.' }],
          modelValue: step.value,
          animated: false,
          spotlight: true,
          'onUpdate:modelValue': (value: string | null) => (step.value = value),
        },
        () =>
          h('scroll', { identifier: 'page', scroll: 'y', direction: 'column', height: 300 }, [
            h('view', { height: 900 }),
            h(MTourTarget, { name: 'far' }, () => h(MButton, { id: 'far', text: 'Far' })),
            h('view', { height: 200 }),
          ]),
      ),
    )
    step.value = 'far'
    for (let pass = 0; pass < 3; pass++) await view.settle()
    const page = view.find('page')
    const scrolls = view.log.scrolls.filter((entry) => entry.node === page)
    expect(scrolls.length).toBe(1)
    const target = view.host.frameInWindow(view.find('far'))
    expect(target.y).toBeGreaterThanOrEqual(0)
    expect(target.y + target.height).toBeLessThanOrEqual(300)
    const layer = layers(view)[0]!
    expect(layer.props.opacity).toBeUndefined()
    expect(layer.frame!.y + layer.frame!.height).toBeLessThanOrEqual(300 - 8)
  })

  it('animates its ring and shade through the motion of the host', async () => {
    const view = harness()
    const step = ref<string | null>('one')
    await view.mount(() =>
      h(
        MTour,
        {
          label: 'Tour',
          steps: [{ id: 'one', title: 'One', description: 'First.' }],
          modelValue: step.value,
          spotlight: true,
          'onUpdate:modelValue': (value: string | null) => (step.value = value),
        },
        () =>
          h(MColumn, () => [
            h(MTourTarget, { name: 'one' }, () => h(MButton, { id: 'one', text: 'One' })),
            h(MTourTarget, { name: 'two' }, () => h(MButton, { id: 'two', text: 'Two' })),
          ]),
      ),
    )
    for (let pass = 0; pass < 3; pass++) await view.settle()
    expect(layers(view)[0]!.props.label).toBe('One')
    const ring = view
      .all()
      .find((node) => node.props.borderColor === mavis.colors.primary && node.props.passthrough)
    expect(ring).toBeDefined()
    expect(view.log.animations.some((entry) => entry.node === ring)).toBe(true)
    // The other target is dimmed.
    const shaded = view.log.animations.filter(
      (entry) => entry.property === 'opacity' && entry.to === 0.4,
    )
    expect(shaded.length).toBe(1)
  })

  it('needs its targets inside a tour', async () => {
    const view = harness()
    // Vue reports the missing tour before the target does; the test harness throws on warnings.
    await expect(view.mount(() => h(MTourTarget, { name: 'alone' }))).rejects.toThrow(
      /mavis-tour|MTourTarget must be inside MTour/,
    )
  })
})
