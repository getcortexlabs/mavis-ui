import { defineComponent, h, ref } from 'vue'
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
  type NativeNode,
} from '../../../packages/desktop/src/index'
import type { AppKitContext, XamlContext } from './context'

const items = [
  { value: 'edit', label: 'Edit place', icon: 'pencil' as const },
  { value: 'share', label: 'Share place' },
  { value: 'star', label: 'Star place', disabled: true },
  { type: 'separator' as const, key: 'line' },
  { value: 'delete', label: 'Delete place', destructive: true },
]
const commands = [
  { value: 'new', label: 'New place', group: 'Places', shortcut: '⌘N' },
  { value: 'hours', label: 'Opening hours', group: 'Places' },
  { value: 'theme', label: 'Switch theme', group: 'View' },
]

/** The part of the gallery that shows the overlays family. */
export const Section = defineComponent({
  name: 'OverlaysSection',
  setup() {
    const sheet = ref(false)
    const dialog = ref(false)
    const popover = ref(false)
    const menu = ref(false)
    const palette = ref(false)
    const dial = ref(false)
    const step = ref<string | null>(null)
    const status = ref('none')
    return () =>
      h(MColumn, { id: 'overlays-section', gap: 'md' }, () => [
        h(MText, { text: 'Overlays', variant: 'heading', as: 'h2' }),
        h(MRow, { gap: 'sm', wrap: true, align: 'center' }, () => [
          h(MButton, {
            id: 'overlays-open-sheet',
            text: 'Place details',
            variant: 'secondary',
            onClick: () => (sheet.value = true),
          }),
          h(MButton, {
            id: 'overlays-open-dialog',
            text: 'Remove place',
            variant: 'secondary',
            onClick: () => (dialog.value = true),
          }),
          h(
            MPopover,
            {
              id: 'overlays-popover',
              label: 'Opening hours',
              triggerLabel: 'Hours',
              open: popover.value,
              'onUpdate:open': (open: boolean) => (popover.value = open),
              onClose: (reason: string) => (status.value = `popover ${reason}`),
            },
            {
              default: ({ close }: { close: () => void }) => [
                h(MText, { text: 'Open every day from eight to six.' }),
                h(MButton, { id: 'overlays-popover-done', text: 'Got it', onClick: close }),
              ],
            },
          ),
          h(MMenu, {
            id: 'overlays-menu',
            label: 'Place actions',
            triggerLabel: 'Place actions',
            items,
            open: menu.value,
            'onUpdate:open': (open: boolean) => (menu.value = open),
            onSelect: (value: unknown) => (status.value = `menu ${value}`),
            onClose: (reason: string) => {
              if (reason !== 'select') status.value = `menu ${reason}`
            },
          }),
          h(MButton, {
            id: 'overlays-open-palette',
            text: 'Commands',
            variant: 'secondary',
            onClick: () => (palette.value = true),
          }),
          h(MSpeedDial, {
            id: 'overlays-dial',
            label: 'Create',
            open: dial.value,
            direction: 'down',
            actions: [
              { value: 'note', label: 'New note', icon: 'file-text' },
              { value: 'photo', label: 'New photo', icon: 'image' },
            ],
            'onUpdate:open': (open: boolean) => (dial.value = open),
            onSelect: (value: unknown) => (status.value = `dial ${value}`),
          }),
        ]),
        h(
          MTour,
          {
            id: 'overlays-tour',
            label: 'Welcome',
            steps: [
              { id: 'begin', title: 'The tour', description: 'Each step sits by its target.' },
              { id: 'state', title: 'What happened', description: 'The last answer shows here.' },
            ],
            modelValue: step.value,
            animated: false,
            'onUpdate:modelValue': (value: string | null) => (step.value = value),
            onFinish: (reason: string) => (status.value = `tour ${reason}`),
          },
          () =>
            h(MRow, { gap: 'md', align: 'center' }, () => [
              h(MTourTarget, { name: 'begin' }, () =>
                h(MButton, {
                  id: 'overlays-tour-start',
                  text: 'Take the tour',
                  variant: 'secondary',
                  onClick: () => (step.value = 'begin'),
                }),
              ),
              h(MTourTarget, { name: 'state' }, () =>
                h(MText, { id: 'overlays-status', text: status.value }),
              ),
            ]),
        ),
        h(
          MSheet,
          {
            id: 'overlays-sheet',
            title: 'Community garden',
            closeLabel: 'Close details',
            open: sheet.value,
            'onUpdate:open': (open: boolean) => (sheet.value = open),
            onClose: (reason: string) => (status.value = `sheet ${reason}`),
          },
          () => [
            h(MText, { text: 'Shared beds, open to everyone on weekends.' }),
            h(MButton, { id: 'overlays-sheet-action', text: 'Plan a visit' }),
          ],
        ),
        h(MDialog, {
          id: 'overlays-dialog',
          title: 'Remove the garden?',
          description: 'It leaves every list it is in.',
          confirmLabel: 'Remove',
          cancelLabel: 'Keep it',
          tone: 'danger',
          open: dialog.value,
          'onUpdate:open': (open: boolean) => (dialog.value = open),
          onConfirm: () => {
            status.value = 'dialog confirm'
            dialog.value = false
          },
          onClose: (reason: string) => {
            if (reason !== 'program') status.value = `dialog ${reason}`
          },
        }),
        h(MCommandPalette, {
          id: 'overlays-palette',
          label: 'Gallery commands',
          searchLabel: 'Find a command',
          items: commands,
          shortcut: true,
          open: palette.value,
          'onUpdate:open': (open: boolean) => (palette.value = open),
          onSelect: (value: unknown) => (status.value = `palette ${value}`),
        }),
      ])
  },
})

function inside(layer: NativeNode, label: string): NativeNode {
  const found = (node: NativeNode): NativeNode | undefined => {
    if (node.props.label === label) return node
    for (const child of node.children) {
      const match = found(child)
      if (match) return match
    }
  }
  const node = found(layer)
  if (!node) throw new Error(`Nothing in ${String(layer.props.identifier)} is labelled ${label}`)
  return node
}
function contains(ancestor: NativeNode, node: NativeNode | null) {
  for (let at = node; at; at = at.parent) if (at === ancestor) return true
  return false
}
const layerOf = (host: { overlay: NativeNode }) =>
  host.overlay.children.find((child) => child.kind === 'view')!

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const { api, host, find, frame, textOf, settle, pass } = context
  const assert: AppKitContext['assert'] = context.assert
  const key = (code: number, characters: string, flags = 0) =>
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
  const escape = () => key(53, String.fromCharCode(27))
  const enter = () => key(36, '\r')
  const tab = () => key(48, '\t')
  const down = () => key(125, String.fromCharCode(0xf701))
  const command = (letter: string, code: number) =>
    key(code, letter, api.NSEventModifierFlags.Command)
  const status = () => textOf(find('overlays-status'))
  const section = find('overlays-section')
  const opened = async () => {
    await settle()
    await settle()
  }
  // Brings the section into the window, so that what is anchored opens beside its trigger.
  let scroll = section.parent
  while (scroll && scroll.kind !== 'scroll') scroll = scroll.parent
  const top = host.frameInWindow(section).y + (scroll ? host.backend.scrollOffset(scroll).y : 0)
  if (scroll) host.backend.scrollTo(scroll, 0, Math.max(0, top - 120))
  await settle()

  const sheetOpener = find('overlays-open-sheet')
  host.backend.focus(sheetOpener)
  sheetOpener.native.performClick(null)
  await opened()
  const sheet = find('overlays-sheet')
  assert.equal(sheet.parent, host.overlay)
  assert.equal(String(sheet.native.accessibilityLabel), 'Community garden')
  assert.ok(sheet.children[0]!.native.layer.backgroundColor, 'The sheet draws its surface')
  assert.ok(Math.abs(frame(sheet).x - (900 - 560) / 2) <= 1, 'The sheet is centred')
  assert.equal(host.backend.focused(), inside(sheet, 'Close details'))
  tab()
  assert.equal(host.backend.focused(), find('overlays-sheet-action'))
  tab()
  assert.equal(host.backend.focused(), inside(sheet, 'Close details'), 'Tab stays in the sheet')
  escape()
  await settle()
  assert.equal(host.find('overlays-sheet'), undefined)
  assert.equal(host.backend.focused(), sheetOpener)
  assert.equal(status(), 'sheet escape')
  pass('A sheet opens over the window, keeps Tab, closes on Escape and gives the keyboard back')

  const dialogOpener = find('overlays-open-dialog')
  host.backend.focus(dialogOpener)
  dialogOpener.native.performClick(null)
  await opened()
  const dialog = find('overlays-dialog')
  assert.equal(String(dialog.native.accessibilityLabel), 'Remove the garden?')
  assert.equal(
    host.backend.focused(),
    inside(dialog, 'Keep it'),
    'A danger dialog starts on Cancel',
  )
  tab()
  assert.equal(host.backend.focused(), inside(dialog, 'Remove'))
  enter()
  await settle()
  assert.equal(status(), 'dialog confirm')
  assert.equal(host.find('overlays-dialog'), undefined)
  assert.equal(host.backend.focused(), dialogOpener)
  dialogOpener.native.performClick(null)
  await opened()
  escape()
  await settle()
  assert.equal(status(), 'dialog escape')
  pass('A dialog takes Enter on its focused button and cancels on Escape')

  const hours = inside(section, 'Hours')
  host.backend.focus(hours)
  hours.native.performClick(null)
  await opened()
  const popover = find('overlays-popover')
  const trigger = host.frameInWindow(hours)
  const placed = frame(popover)
  assert.ok(Math.abs(placed.x - trigger.x) <= 1, 'The popover starts at the left of its trigger')
  assert.ok(
    Math.abs(placed.y - (trigger.y + trigger.height + 8)) <= 1 ||
      Math.abs(placed.y + placed.height - (trigger.y - 8)) <= 1,
    'The popover sits beside its trigger',
  )
  assert.equal(host.backend.focused(), find('overlays-popover-done'))
  escape()
  await settle()
  assert.equal(status(), 'popover escape')
  assert.equal(host.backend.focused(), hours)
  pass('A popover opens beside its trigger and gives the keyboard back to it')

  const actions = inside(section, 'Place actions')
  host.backend.focus(actions)
  actions.native.performClick(null)
  await opened()
  const menu = find('overlays-menu')
  assert.equal(String(menu.native.accessibilityRole), 'AXList')
  const focusedLabel = () => host.backend.focused()?.props.label
  assert.equal(focusedLabel(), 'Edit place')
  down()
  assert.equal(focusedLabel(), 'Share place')
  down()
  assert.equal(focusedLabel(), 'Delete place', 'A disabled item is passed over')
  key(115, String.fromCharCode(0xf729))
  assert.equal(focusedLabel(), 'Edit place')
  key(2, 'd')
  assert.equal(focusedLabel(), 'Delete place', 'A typed letter finds its item')
  enter()
  await settle()
  assert.equal(status(), 'menu delete')
  assert.equal(host.backend.focused(), actions)
  const corner = host.frameInWindow(actions)
  actions.props.onContext({ x: 12, y: 6 })
  await opened()
  const pointed = frame(find('overlays-menu'))
  assert.ok(Math.abs(pointed.x - (corner.x + 12)) <= 1, 'A secondary click opens at the pointer')
  tab()
  await settle()
  assert.equal(status(), 'menu outside')
  pass(
    'A menu moves with the arrows, Home and letters, opens at a secondary click and leaves on Tab',
  )

  const paletteOpener = find('overlays-open-palette')
  host.backend.focus(paletteOpener)
  command('k', 40)
  await opened()
  const palette = find('overlays-palette')
  const field = [...host.nodes].find(
    (node) => node.kind === 'input' && node.props.label === 'Find a command',
  )!
  assert.ok(contains(palette, field))
  assert.equal(host.backend.focused(), field, 'The palette starts in its field')
  field.state.editor.stringValue = 'hours'
  field.state.delegate.controlTextDidChange(null)
  await settle()
  assert.equal(inside(palette, 'Opening hours').props.state, 'highlighted')
  down()
  assert.equal(host.backend.focused(), field, 'The arrows leave the keyboard in the field')
  enter()
  await settle()
  assert.equal(status(), 'palette hours')
  assert.equal(host.find('overlays-palette'), undefined)
  assert.equal(host.backend.focused(), paletteOpener)
  command('k', 40)
  await opened()
  assert.ok(host.find('overlays-palette'))
  command('k', 40)
  await settle()
  assert.equal(host.find('overlays-palette'), undefined, 'Command-K closes it again')
  pass('A command palette opens on Command-K, filters in its field and runs a command with Enter')

  const create = inside(section, 'Create')
  assert.ok(create.native.layer.backgroundColor, 'The speed dial is a filled button')
  create.native.performClick(null)
  await opened()
  assert.ok(find('overlays-dial'))
  assert.equal(host.backend.focused()?.props.label, 'New note')
  down()
  enter()
  await settle()
  assert.equal(status(), 'dial photo')
  assert.equal(host.find('overlays-dial'), undefined)
  pass('A speed dial opens a menu of its actions')

  const start = find('overlays-tour-start')
  host.backend.focus(start)
  start.native.performClick(null)
  await opened()
  assert.equal(String(layerOf(host).native.accessibilityLabel), 'The tour')
  assert.equal(host.backend.focused()?.props.label, 'Next')
  host.backend.focused()!.native.performClick(null)
  await opened()
  assert.equal(String(layerOf(host).native.accessibilityLabel), 'What happened')
  escape()
  await opened()
  assert.equal(status(), 'tour escape')
  assert.equal(host.backend.focused(), start, 'The keyboard returns to where the tour began')
  assert.equal(host.overlay.children.length, 0, 'Nothing is left over the window')
  pass('A tour shows each step beside its target and gives the keyboard back at the end')

  if (scroll) host.backend.scrollTo(scroll, 0, 0)
  await settle()
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const { host, find, click, settle, check } = context
  const assert: XamlContext['assert'] = context.assert
  const status = () => String(find('overlays-status').native.Text)
  const section = () => find('overlays-section')
  const opened = async () => {
    await settle()
    await settle()
  }

  await check('A sheet opens over the window and gives the keyboard back', async () => {
    const opener = find('overlays-open-sheet')
    host.backend.focus(opener)
    await click(opener)
    await opened()
    const sheet = find('overlays-sheet')
    assert.equal(sheet.parent, host.overlay)
    assert.ok(contains(sheet, host.backend.focused()), 'The keyboard is in the sheet')
    await click(inside(sheet, 'Close details'))
    await settle()
    assert.equal(host.find('overlays-sheet'), undefined)
    assert.equal(status(), 'sheet button')
    assert.equal(host.backend.focused(), opener)
  })
  await check('A dialog starts on Cancel when its tone is danger', async () => {
    const opener = find('overlays-open-dialog')
    host.backend.focus(opener)
    await click(opener)
    await opened()
    const dialog = find('overlays-dialog')
    assert.equal(host.backend.focused(), inside(dialog, 'Keep it'))
    await click(inside(dialog, 'Remove'))
    await settle()
    assert.equal(status(), 'dialog confirm')
    assert.equal(host.backend.focused(), opener)
  })
  await check('A popover and a menu open beside their trigger', async () => {
    const hours = inside(section(), 'Hours')
    await click(hours)
    await opened()
    assert.equal(host.backend.focused(), find('overlays-popover-done'))
    await click(find('overlays-popover-done'))
    await settle()
    assert.equal(status(), 'popover program')
    assert.equal(host.backend.focused(), hours)
    const actions = inside(section(), 'Place actions')
    await click(actions)
    await opened()
    const menu = find('overlays-menu')
    assert.equal(host.backend.focused()?.props.label, 'Edit place')
    assert.equal(Boolean(inside(menu, 'Star place').native.IsEnabled), false)
    await click(inside(menu, 'Share place'))
    await settle()
    assert.equal(status(), 'menu share')
    assert.equal(host.backend.focused(), actions)
  })
  await check('A command palette starts in its field and filters as it is typed', async () => {
    const opener = find('overlays-open-palette')
    host.backend.focus(opener)
    await click(opener)
    await opened()
    const palette = find('overlays-palette')
    const field = [...host.nodes].find(
      (node) => node.kind === 'input' && node.props.label === 'Find a command',
    )!
    assert.equal(host.backend.focused(), field)
    field.state.editor.Text = 'theme'
    await settle()
    assert.equal(inside(palette, 'Switch theme').props.state, 'highlighted')
    await click(inside(palette, 'Switch theme'))
    await settle()
    assert.equal(status(), 'palette theme')
    assert.equal(host.backend.focused(), opener)
  })
  await check('A speed dial and a tour open in the window and close again', async () => {
    await click(inside(section(), 'Create'))
    await opened()
    await click(inside(find('overlays-dial'), 'New note'))
    await settle()
    assert.equal(status(), 'dial note')
    const start = find('overlays-tour-start')
    host.backend.focus(start)
    await click(start)
    await opened()
    assert.equal(host.backend.focused()?.props.label, 'Next')
    await click(host.backend.focused()!)
    await opened()
    await click(inside(layerOf(host), 'Finish'))
    await opened()
    assert.equal(status(), 'tour complete')
    assert.equal(host.backend.focused(), start)
    assert.equal(host.overlay.children.length, 0, 'Nothing is left over the window')
  })
}
