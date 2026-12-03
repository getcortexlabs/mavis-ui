import { defineComponent, h, ref } from 'vue'
import {
  MBox,
  MButton,
  MCard,
  MCollapsibleHeader,
  MColumn,
  MInput,
  MListDetail,
  MMasonry,
  MPlatform,
  MRefreshControl,
  MResizablePanels,
  MRow,
  MSeparator,
  MStack,
  MText,
  MVirtualList,
  mavis,
  useMavisPlatform,
  useMavisTheme,
  type ListDetailKey,
  type NativeNode,
  type RefreshAction,
  type VirtualListHandle,
} from '../../../packages/desktop/src/index'
import type { ListDetailListScope } from '../../../packages/core/src/vue/list-detail'
import type { AppKitContext, XamlContext } from './context'

const tiles = [
  { id: 'north', estimatedHeight: 90 },
  { id: 'east', estimatedHeight: 60 },
  { id: 'south', estimatedHeight: 120 },
  { id: 'west', estimatedHeight: 70 },
  { id: 'centre', estimatedHeight: 50 },
]
const rows = Array.from({ length: 400 }, (_, index) => ({ id: index, name: `Row ${index}` }))
const entries = Array.from({ length: 16 }, (_, index) => `Entry ${index + 1}`)
/** Notes of one to several lines: measured rows take the height of their text. */
const memo = (id: number) => ({
  id,
  text: `Note ${id}: ` + 'more words '.repeat((Math.abs(id) % 5) * 9),
})
const notes = Array.from({ length: 10_000 }, (_, index) => memo(index))
const typed = 'Kept across layouts'
const letters = ['A', 'B', 'C', 'D', 'E', 'F']
let letterMounts = 0

/** The detail of the list-detail check; it counts its mounts so a remount would show. */
const Letter = defineComponent({
  name: 'StructureLetter',
  props: { letter: { type: String, required: true } },
  setup(props) {
    letterMounts++
    const reply = ref('')
    return () =>
      h(MColumn, { padding: 'md', gap: 'sm' }, () => [
        h(MText, { text: `Letter ${props.letter}`, variant: 'heading', as: 'h3' }),
        h(MInput, {
          id: 'structure-letter-reply',
          label: 'Reply',
          modelValue: reply.value,
          'onUpdate:modelValue': (value: string) => {
            reply.value = value
          },
        }),
        h(MText, { id: 'structure-letter-mounts', text: `Mounted ${letterMounts}` }),
      ])
  },
})

const Platform = defineComponent({
  name: 'StructurePlatform',
  setup() {
    const platform = useMavisPlatform()
    return () => h(MText, { id: 'structure-platform', text: `Desktop on ${platform.platform}` })
  },
})

/** The part of the gallery that shows the structure family. */
export const Section = defineComponent({
  name: 'StructureSection',
  setup() {
    const { theme } = useMavisTheme()
    const narrow = ref(false)
    const note = ref('Shared file')
    const split = ref(40)
    const opened = ref<ListDetailKey | null>(null)
    const compact = ref(false)
    const feed = ref(entries.slice(0, 6))
    const measured = ref(notes)
    const measuredList = ref<VirtualListHandle>()
    let added = 0
    let fetched = 0
    const refresh: RefreshAction = async (context) => {
      await new Promise((resolve) => setTimeout(resolve, 400))
      await context.commit(() => {
        feed.value = [`Fresh ${++fetched}`, ...feed.value]
      })
    }
    const row = ({ itemKey }: { itemKey: string }) =>
      h(MRow, { paddingX: 'md', paddingY: 'sm' }, () => h(MText, { text: itemKey }))
    return () =>
      h(MColumn, { id: 'structure-section', gap: 'md' }, () => [
        h(MText, { text: 'Layout and structure', variant: 'heading', as: 'h2' }),
        h(
          MStack,
          {
            id: 'structure-stack',
            gap: 'sm',
            width: narrow.value ? 320 : undefined,
            responsive: [{ at: 480, direction: 'row', align: 'center' }],
          },
          () => [
            h(MInput, {
              id: 'structure-note',
              label: 'Note',
              modelValue: note.value,
              grow: 1,
              'onUpdate:modelValue': (value: string) => {
                note.value = value
              },
            }),
            h(MButton, {
              id: 'structure-narrow',
              text: narrow.value ? 'Widen' : 'Narrow',
              variant: 'secondary',
              onClick: () => {
                narrow.value = !narrow.value
              },
            }),
          ],
        ),
        h(MSeparator, { id: 'structure-rule', spacing: 'xs' }),
        h(MRow, { id: 'structure-pair', gap: 'sm', height: 32, align: 'center' }, () => [
          h(MText, { text: 'Before' }),
          h(MSeparator, { id: 'structure-divider', orientation: 'vertical', length: 20 }),
          h(MText, { text: 'After' }),
        ]),
        h(
          MPlatform,
          { only: 'desktop' },
          {
            default: () => h(Platform),
            fallback: () => h(MText, { id: 'structure-platform', text: 'Not on the desktop' }),
          },
        ),
        h(
          MMasonry,
          {
            id: 'structure-masonry',
            label: 'Places',
            items: tiles,
            minColumnWidth: 160,
            gap: 'sm',
          },
          {
            item: ({ item }: { item: (typeof tiles)[number] }) =>
              h(
                MCard,
                { id: `structure-tile-${item.id}`, height: item.estimatedHeight, padding: 'sm' },
                () => h(MText, { text: item.id }),
              ),
          },
        ),
        h(
          MResizablePanels,
          {
            id: 'structure-panels',
            label: 'List width',
            modelValue: split.value,
            height: 160,
            'onUpdate:modelValue': (value: number) => {
              split.value = value
            },
          },
          {
            primary: () => h(MText, { id: 'structure-primary', text: 'Folders' }),
            secondary: () => h(MText, { id: 'structure-secondary', text: 'Messages' }),
          },
        ),
        h(MButton, {
          id: 'structure-list-detail-compact',
          text: compact.value ? 'Wide mail' : 'Compact mail',
          variant: 'secondary',
          onClick: () => {
            compact.value = !compact.value
          },
        }),
        h(MColumn, { width: compact.value ? 360 : 640 }, () =>
          h(
            MListDetail,
            {
              id: 'structure-list-detail',
              label: 'Mail',
              listLabel: 'Letters',
              detailLabel: 'Letter',
              height: 240,
              breakpoint: 520,
              listWidth: 220,
              selected: opened.value,
              'onUpdate:selected': (key: ListDetailKey | null) => {
                opened.value = key
              },
            },
            {
              list: ({ row, select }: ListDetailListScope) =>
                letters.map((letter) =>
                  h(MButton, {
                    key: letter,
                    id: `structure-letter-${letter}`,
                    text: `Letter ${letter}`,
                    variant: 'ghost',
                    ...row(letter),
                    onClick: () => select(letter),
                  }),
                ),
              detail: ({ selected }: { selected: ListDetailKey }) =>
                h(Letter, { letter: String(selected) }),
              empty: () => h(MText, { id: 'structure-letter-empty', text: 'Pick a letter' }),
            },
          ),
        ),
        h(
          MVirtualList,
          { id: 'structure-list', label: 'Rows', items: rows, rowHeight: 32, height: 160 },
          {
            default: ({ item }: { item: (typeof rows)[number] }) =>
              h(MRow, { paddingX: 'md', height: 32, align: 'center' }, () =>
                h(MText, { text: item.name }),
              ),
          },
        ),
        h(MRow, { gap: 'sm' }, () => [
          h(MButton, {
            id: 'structure-notes-prepend',
            text: 'Add above',
            variant: 'secondary',
            onClick: () => {
              measured.value = [memo(-++added), ...measured.value]
            },
          }),
          h(MButton, {
            id: 'structure-notes-find',
            text: 'Note 5000',
            variant: 'secondary',
            onClick: () => measuredList.value?.scrollToKey(5000, { align: 'end' }),
          }),
        ]),
        h(
          MVirtualList,
          {
            ref: measuredList,
            id: 'structure-notes',
            label: 'Notes',
            items: measured.value,
            rowHeight: 'auto',
            estimatedRowHeight: 48,
            height: 200,
          },
          {
            default: ({ item }: { item: ReturnType<typeof memo> }) =>
              h(MColumn, { paddingX: 'md', paddingY: 'sm' }, () => h(MText, { text: item.text })),
          },
        ),
        h(
          MCollapsibleHeader,
          {
            id: 'structure-header',
            title: 'Library',
            subtitle: 'Sixteen entries',
            itemKeys: entries,
            height: 300,
            expandedHeight: 160,
            collapsedHeight: 56,
            back: true,
          },
          {
            artwork: () => h(MBox, { backgroundColor: theme.value.colors.primarySoft }),
            item: row,
          },
        ),
        h(
          MRefreshControl,
          { id: 'structure-refresh', label: 'Inbox', refresh, itemKeys: feed.value, height: 260 },
          { item: row },
        ),
      ])
  },
})

/** Every node under one, depth first. */
const under = (node: NativeNode): NativeNode[] => [
  node,
  ...node.children.flatMap((child) => under(child)),
]
const within = (node: NativeNode, test: (node: NativeNode) => boolean) => {
  const found = under(node).find((child) => child.native && test(child))
  if (!found) throw new Error(`Nothing under ${node.props.identifier ?? node.kind} matches`)
  return found
}
const shown = (node: NativeNode) =>
  node.children.filter((child) => child.native && !child.props.hidden)
const textIn = (node: NativeNode) => within(node, (child) => child.kind === 'text').props.text
const rgb = (hex: string) =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16))
/** How far the divider can travel: the track less its border and the divider itself. */
const travelOf = (panels: NativeNode) => panels.children[0]!.frame!.width - 2 - 44

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const { api, host, find, frame, textOf, settle, delay, pass } = context
  const assert: AppKitContext['assert'] = context.assert
  const keyEvent = (code: number, characters: string) =>
    api.NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
      api.NSEventType.KeyDown,
      { x: 0, y: 0 },
      0,
      0,
      host.window.windowNumber,
      null,
      characters,
      characters,
      false,
      code,
    )
  const colour = (layer: any) => {
    const fill = api.NSColor.colorWithCGColor(layer.backgroundColor)
    return [fill.redComponent, fill.greenComponent, fill.blueComponent].map((part: number) =>
      Math.round(part * 255),
    )
  }

  const stack = find('structure-stack')
  const note = find('structure-note')
  const toggle = find('structure-narrow')
  assert.equal(stack.props.direction, 'row')
  assert.ok(host.frameInWindow(toggle).x > host.frameInWindow(note).x)
  const editor = note.state.editor
  editor.stringValue = typed
  note.state.delegate.controlTextDidChange(null)
  await settle()
  toggle.native.performClick(null)
  await settle()
  assert.equal(stack.props.direction, 'column')
  assert.equal(frame(stack).width, 320)
  assert.ok(host.frameInWindow(toggle).y > host.frameInWindow(note).y)
  assert.equal(find('structure-note'), note, 'The field is the same node after the change')
  assert.equal(note.state.editor, editor)
  assert.equal(String(editor.stringValue), typed)
  toggle.native.performClick(null)
  await settle()
  assert.equal(stack.props.direction, 'row')
  pass('A stack turns into a column below its breakpoint and keeps the field it holds')

  const rule = find('structure-rule').children[0]!
  assert.equal(frame(rule).height, 1)
  assert.equal(frame(rule).width, frame(find('structure-rule')).width)
  assert.deepEqual(colour(rule.native.layer), rgb(mavis.colors.border))
  const divider = find('structure-divider').children[0]!
  assert.deepEqual([frame(divider).width, frame(divider).height], [1, 20])
  assert.equal(textOf(find('structure-platform')), 'Desktop on macos')
  pass('Separators are one point in the border colour, and the platform branch is the desktop')

  const cell = (id: string) => frame(find(`structure-tile-${id}`).parent!.parent!)
  const [north, east, south, west, centre] = ['north', 'east', 'south', 'west', 'centre'].map(cell)
  assert.equal(north!.x, 0)
  assert.ok(east!.x > north!.x && south!.x > east!.x && west!.x > south!.x)
  assert.equal(centre!.x, east!.x, 'The fifth tile goes under the shortest column')
  assert.equal(centre!.y, east!.height + mavis.space.sm)
  assert.equal(east!.width, north!.width)
  pass('Masonry lays tiles into columns from their measured heights')

  const panels = find('structure-panels')
  const track = panels.children[0]!
  const handle = within(track, (node) => node.kind === 'press')
  const [first] = shown(track)
  assert.ok(handle.native.isKindOfClass(api.NSButton.class()))
  assert.ok(handle.native.pointer, 'The divider has a resize cursor')
  assert.equal(handle.native.gestureRecognizers.count, 1)
  assert.equal(String(handle.native.accessibilityLabel), 'List width: 40%')
  const before = frame(first!).width
  handle.native.keyDown(keyEvent(124, String.fromCharCode(0xf703)))
  await settle()
  assert.equal(String(handle.native.accessibilityLabel), 'List width: 42%')
  assert.ok(frame(first!).width > before)
  const drag = (state: number, x: number) =>
    handle.state.pan.target.activate({
      state,
      locationInView: () => ({ x: 22, y: 10 }),
      translationInView: () => ({ x, y: 0 }),
    })
  const travel = travelOf(panels)
  drag(1, 0)
  drag(2, (travel * 7.4) / 100)
  await settle()
  assert.equal(String(handle.native.accessibilityLabel), 'List width: 50%')
  drag(2, (travel * 9.4) / 100)
  drag(3, (travel * 9.4) / 100)
  await settle()
  assert.equal(String(handle.native.accessibilityLabel), 'List width: 50%')
  pass('The divider moves with the arrow keys and a drag, and snaps when it is let go')

  const mail = find('structure-list-detail')
  const compactMail = find('structure-list-detail-compact')
  const [lettersPane, , letterPane] = mail.children.filter((node) => node.native)
  const letterB = find('structure-letter-B')
  assert.equal(lettersPane!.props.hidden, undefined)
  assert.equal(letterPane!.props.hidden, undefined)
  assert.equal(frame(lettersPane!).width, 220)
  assert.ok(lettersPane!.native.isKindOfClass(api.NSScrollView.class()))
  assert.equal(textOf(find('structure-letter-empty')), 'Pick a letter')
  letterB.native.performClick(null)
  await settle()
  const replyField = find('structure-letter-reply')
  const replyEditor = replyField.state.editor
  replyEditor.stringValue = typed
  replyField.state.delegate.controlTextDidChange(null)
  host.backend.focus(letterB)
  await settle()
  assert.equal(host.backend.focused(), letterB)
  compactMail.native.performClick(null)
  await settle()
  assert.equal(lettersPane!.props.hidden, true)
  assert.equal(letterPane!.props.hidden, undefined)
  const backButton = within(
    letterPane!,
    (node) => node.kind === 'press' && node.props.label === 'Back',
  )
  assert.equal(host.backend.focused(), backButton, 'The keyboard leaves the hidden list for Back')
  assert.equal(find('structure-letter-reply'), replyField)
  assert.equal(String(replyEditor.stringValue), typed)
  assert.equal(textOf(find('structure-letter-mounts')), 'Mounted 1')
  backButton.native.performClick(null)
  await settle()
  assert.equal(lettersPane!.props.hidden, undefined)
  assert.equal(letterPane!.props.hidden, true)
  assert.equal(host.backend.focused(), letterB, 'Back returns the keyboard to the row it came from')
  compactMail.native.performClick(null)
  await settle()
  assert.equal(letterPane!.props.hidden, undefined)
  assert.equal(textOf(find('structure-letter-empty')), 'Pick a letter')
  pass(
    'A list-detail goes from side by side to one pane with Back, keeping its detail and moving the keyboard',
  )

  const list = find('structure-list')
  const realized = () => list.children[0]!.children.filter((node) => node.native)
  assert.ok(list.native.isKindOfClass(api.NSScrollView.class()))
  assert.ok(realized().length <= 12, `${realized().length} rows exist for 160 points`)
  host.backend.scrollTo(list, 0, 3200)
  await settle()
  assert.equal(host.backend.scrollOffset(list).y, 3200)
  const hundred = realized().find((node) => textIn(node) === 'Row 100')
  assert.ok(hundred, 'Row 100 exists once it is in view')
  assert.equal(frame(hundred).y, 3200)
  assert.ok(!realized().some((node) => textIn(node) === 'Row 0'))
  host.backend.scrollTo(list, 0, 0)
  await settle()
  pass('A virtual list keeps only the rows in view and follows its native scroll')

  const notesList = find('structure-notes')
  const noteRows = () => notesList.children[0]!.children.filter((node) => node.native && node.frame)
  const stacked = () => [...noteRows()].sort((a, b) => frame(a).y - frame(b).y)
  const reading = () => {
    const top = host.backend.scrollOffset(notesList).y
    const row = stacked().find((node) => frame(node).y + frame(node).height > top)!
    return { text: textIn(row).split(':')[0], at: frame(row).y - top }
  }
  assert.ok(noteRows().length <= 10, `${noteRows().length} rows exist for 200 points`)
  const sizes = stacked().map((node) => frame(node).height)
  assert.ok(new Set(sizes).size > 1, 'Rows take the height of their text')
  stacked().forEach((node, index, all) => {
    if (index) assert.equal(frame(node).y, frame(all[index - 1]!).y + frame(all[index - 1]!).height)
  })
  host.backend.scrollTo(notesList, 0, 30_000)
  await settle()
  await delay(200)
  await settle()
  const read = reading()
  find('structure-notes-prepend').native.performClick(null)
  await settle()
  assert.deepEqual(reading(), read, 'A note added above keeps the one being read in place')
  assert.ok(noteRows().length <= 10)
  find('structure-notes-find').native.performClick(null)
  await settle()
  const target = stacked().find((node) => textIn(node).startsWith('Note 5000:'))
  assert.ok(target, 'Note 5000 is realized')
  assert.equal(
    frame(target).y + frame(target).height - host.backend.scrollOffset(notesList).y,
    200,
    'Note 5000 ends at the bottom of the list',
  )
  host.backend.scrollTo(notesList, 0, 0)
  await settle()
  pass('A measured virtual list stacks rows by their height and keeps the row being read')

  const header = find('structure-header')
  const [content, top] = shown(header)
  assert.ok(content!.native.isKindOfClass(api.NSScrollView.class()))
  assert.equal(frame(top!).height, 160)
  const titles = under(header).filter(
    (node) => node.kind === 'text' && node.props.text === 'Library',
  )
  host.backend.scrollTo(content!, 0, 52)
  await settle()
  assert.equal(frame(top!).height, 108)
  host.backend.scrollTo(content!, 0, 400)
  await settle()
  assert.equal(frame(top!).height, 56)
  assert.deepEqual(
    titles.map((title) => Number(title.native.alphaValue)),
    [0, 1],
  )
  host.backend.scrollTo(content!, 0, 0)
  await settle()
  pass('A collapsible header follows the scroll offset into its toolbar')

  const feed = find('structure-refresh')
  const status = () => textOf(within(feed, (node) => node.props.role === 'status'))
  const button = within(feed, (node) => node.kind === 'press' && node.props.label === 'Refresh')
  assert.equal(String(button.native.keyEquivalent), 'r')
  assert.ok(button.native.keyEquivalentModifierMask & api.NSEventModifierFlags.Command)
  assert.equal(status(), 'Refresh')
  button.native.performClick(null)
  await settle()
  assert.equal(status(), 'Refreshing')
  for (let attempt = 0; attempt < 40 && status() !== 'Up to date'; attempt++) await delay(50)
  assert.equal(status(), 'Up to date')
  assert.ok(under(feed).some((node) => node.kind === 'text' && node.props.text === 'Fresh 1'))
  pass('A refresh runs from its button, which carries Command-R, and reports its state')
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const { Xaml, host, find, click, settle, delay, check } = context
  const assert: XamlContext['assert'] = context.assert
  await check('A stack turns into a column below its breakpoint', async () => {
    const stack = find('structure-stack')
    const note = find('structure-note')
    assert.equal(stack.props.direction, 'row')
    await click(find('structure-narrow'))
    assert.equal(stack.props.direction, 'column')
    assert.equal(Number(stack.native.Width), 320)
    assert.equal(find('structure-note'), note)
    await click(find('structure-narrow'))
    assert.equal(stack.props.direction, 'row')
  })
  await check('Separators are one point in the border colour', () => {
    const rule = find('structure-rule').children[0]!
    assert.equal(Number(rule.native.Height), 1)
    const fill = rule.state.decoration.Background.Color
    assert.deepEqual([fill.R, fill.G, fill.B].map(Number), rgb(mavis.colors.border))
    const divider = find('structure-divider').children[0]!
    assert.deepEqual([Number(divider.native.Width), Number(divider.native.Height)], [1, 20])
  })
  await check('The platform branch is the desktop, on Windows', () => {
    assert.equal(String(find('structure-platform').native.Text), 'Desktop on windows')
  })
  await check('Masonry lays tiles into columns', () => {
    const cell = (id: string) => find(`structure-tile-${id}`).parent!.parent!.applied!
    assert.equal(cell('centre').x, cell('east').x)
    assert.ok(cell('east').x > cell('north').x)
  })
  await check('The divider moves with the arrow keys and a drag', async () => {
    const panels = find('structure-panels')
    const handle = within(panels, (node) => node.kind === 'press')
    const modes = Xaml.Input.ManipulationModes
    assert.equal(Number(handle.native.ManipulationMode), modes.TranslateX | modes.TranslateY)
    assert.equal(handle.props.label, 'List width: 40%')
    handle.native.KeyDown(null, { Key: 37, Handled: false })
    await settle()
    assert.equal(handle.props.label, 'List width: 38%')
    const travel = travelOf(panels)
    const event = (x: number) => ({
      Position: { X: 22, Y: 10 },
      Cumulative: { Translation: { X: x, Y: 0 } },
    })
    handle.native.ManipulationStarted(null, event(0))
    handle.native.ManipulationDelta(null, event((travel * 36.4) / 100))
    handle.native.ManipulationCompleted(null, event((travel * 36.4) / 100))
    await settle()
    assert.equal(handle.props.label, 'List width: 75%')
  })
  await check('A list-detail keeps its detail and moves the keyboard between layouts', async () => {
    const mail = find('structure-list-detail')
    const [lettersPane, , letterPane] = mail.children.filter((node) => node.native)
    const letterB = find('structure-letter-B')
    assert.equal(Number(lettersPane!.native.Width), 220)
    await click(letterB)
    const replyField = find('structure-letter-reply')
    replyField.props.onInput(typed)
    host.backend.focus(letterB)
    await settle()
    await click(find('structure-list-detail-compact'))
    assert.equal(lettersPane!.props.hidden, true)
    const backButton = within(
      letterPane!,
      (node) => node.kind === 'press' && node.props.label === 'Back',
    )
    assert.equal(host.backend.focused(), backButton)
    assert.equal(find('structure-letter-reply'), replyField)
    assert.equal(String(find('structure-letter-mounts').native.Text), 'Mounted 1')
    await click(backButton)
    assert.equal(lettersPane!.props.hidden, undefined)
    assert.equal(host.backend.focused(), letterB)
    await click(find('structure-list-detail-compact'))
    assert.equal(letterPane!.props.hidden, undefined)
  })
  await check('A virtual list keeps only the rows in view', async () => {
    const list = find('structure-list')
    const names = () =>
      list.children[0]!.children.filter((node) => node.native).map((node) => textIn(node))
    host.backend.scrollTo(list, 0, 3200)
    await settle()
    assert.ok(names().includes('Row 100') && !names().includes('Row 0'), names().join(', '))
    assert.ok(names().length <= 12)
    host.backend.scrollTo(list, 0, 0)
    await settle()
  })
  await check('A measured virtual list keeps the row being read', async () => {
    const list = find('structure-notes')
    const placed = () =>
      list.children[0]!.children.filter((node) => node.native && node.applied).sort(
        (a, b) => a.applied!.y - b.applied!.y,
      )
    const reading = () => {
      const top = host.backend.scrollOffset(list).y
      const row = placed().find((node) => node.applied!.y + node.applied!.height > top)!
      return { text: textIn(row).split(':')[0], at: row.applied!.y - top }
    }
    assert.ok(placed().length <= 10)
    assert.ok(new Set(placed().map((node) => node.applied!.height)).size > 1)
    host.backend.scrollTo(list, 0, 30_000)
    await settle()
    await delay(200)
    await settle()
    const before = reading()
    await click(find('structure-notes-prepend'))
    assert.deepEqual(reading(), before)
    await click(find('structure-notes-find'))
    const target = placed().find((node) => textIn(node).startsWith('Note 5000:'))
    assert.ok(target, 'Note 5000 is realized')
    assert.equal(
      target.applied!.y + target.applied!.height - host.backend.scrollOffset(list).y,
      200,
    )
    host.backend.scrollTo(list, 0, 0)
    await settle()
  })
  await check('A collapsible header follows the scroll offset', async () => {
    const [content, top] = shown(find('structure-header'))
    host.backend.scrollTo(content!, 0, 52)
    await settle()
    assert.equal(Number(top!.native.Height), 108)
    host.backend.scrollTo(content!, 0, 0)
    await settle()
    assert.equal(Number(top!.native.Height), 160)
  })
  await check('A refresh runs from its button and reports its state', async () => {
    const feed = find('structure-refresh')
    const status = () => String(within(feed, (node) => node.props.role === 'status').native.Text)
    await click(within(feed, (node) => node.kind === 'press' && node.props.label === 'Refresh'))
    assert.equal(status(), 'Refreshing')
    for (let attempt = 0; attempt < 40 && status() !== 'Up to date'; attempt++) await delay(50)
    assert.equal(status(), 'Up to date')
  })
}
