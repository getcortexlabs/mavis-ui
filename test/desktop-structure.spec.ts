import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import type { RefreshAction, RefreshState } from '@getcortexlabs/mavis-core'
import {
  MCollapsibleHeader,
  MColumn,
  MInput,
  MMasonry,
  MPlatform,
  MRefreshControl,
  MResizablePanels,
  MRow,
  MScreen,
  MSeparator,
  MStack,
  MText,
  MVirtualList,
  mavis,
  useMavisPlatform,
  type NativeNode,
} from '../packages/desktop/src/index'
import { harness } from './desktop-harness'

const shown = (node: NativeNode): NativeNode[] =>
  node.children.filter((child) => child.native && !child.props.hidden)
/** The last scroll a component asked for, with the node it moved named rather than compared. */
const last = (view: ReturnType<typeof harness>) => {
  const { node, x: _x, ...rest } = view.log.scrolls.at(-1)!
  return { node: node.props.identifier ?? node.kind, ...rest }
}
const items = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: `item-${index}`, name: `Item ${index}` }))

describe('desktop structure components', () => {
  it('changes the direction of a stack with its own content width and keeps its children', async () => {
    const view = harness({ width: 900, height: 600 })
    const name = ref('Ada')
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MStack,
          {
            id: 'stack',
            padding: 'md',
            gap: 'sm',
            responsive: [
              { at: 640, direction: 'row', gap: 'lg' },
              { at: 840, align: 'center' },
            ],
          },
          () => [
            h(MInput, {
              id: 'name',
              label: 'Name',
              modelValue: name.value,
              grow: 1,
              'onUpdate:modelValue': (value: string) => {
                name.value = value
              },
            }),
            h(MText, { id: 'side', text: 'Side' }),
          ],
        ),
      ),
    )
    await view.settle()
    const stack = view.find('stack')
    const field = view.find('name')
    // 900 wide less the padding is 868: both breakpoints apply.
    expect(stack.props).toMatchObject({
      direction: 'row',
      gap: mavis.space.lg,
      align: 'center',
      paddingX: mavis.space.md,
    })
    expect(view.find('side').frame!.x).toBeGreaterThan(field.frame!.x)
    field.props.onInput('Ada Lovelace')
    await view.resize(700, 600)
    await view.settle()
    expect(stack.props).toMatchObject({ direction: 'row', gap: mavis.space.lg, align: 'stretch' })
    await view.resize(500, 600)
    await view.settle()
    expect(stack.props).toMatchObject({ direction: 'column', gap: mavis.space.sm })
    expect(view.find('side').frame!.y).toBeGreaterThan(field.frame!.y)
    // The same native nodes, with what was typed into them.
    expect(view.find('stack')).toBe(stack)
    expect(view.find('name')).toBe(field)
    expect(field.props.value).toBe('Ada Lovelace')
  })

  it('keeps the base layout of a stack without breakpoints and refuses bad ones', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, () =>
        h(MStack, { id: 'stack', direction: 'row', justify: 'between', wrap: true }, () => [
          h(MText, { text: 'One' }),
          h(MText, { text: 'Two' }),
        ]),
      ),
    )
    expect(view.find('stack').props).toMatchObject({
      direction: 'row',
      justify: 'between',
      wrap: true,
      gap: 0,
    })
    await expect(
      harness().mount(() => h(MScreen, () => h(MStack, { responsive: [{ at: 0 }] }))),
    ).rejects.toThrow('Stack breakpoints must be distinct positive content widths.')
    await expect(
      harness().mount(() => h(MScreen, () => h(MStack, { tooltip: 'No' }))),
    ).rejects.toThrow('MStack does not take tooltip on desktop')
  })

  it('draws a separator across a column or down a row in the border colour', async () => {
    const view = harness({ width: 400, height: 600 })
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { id: 'column' }, () => [
          h(MSeparator, { id: 'across', spacing: 'md', inset: 'sm' }),
          h(MSeparator, { id: 'short', length: 120 }),
          h(MRow, { id: 'row', height: 60 }, () => [
            h(MText, { text: 'Left' }),
            h(MSeparator, { id: 'down', orientation: 'vertical', spacing: 'sm' }),
            h(MText, { text: 'Right' }),
          ]),
        ]),
      ),
    )
    const line = (id: string) => view.find(id).children[0]!
    expect(view.find('across').props).toMatchObject({
      paddingX: mavis.space.sm,
      paddingY: mavis.space.md,
      accessibilityHidden: true,
      passthrough: true,
    })
    expect(line('across').props.backgroundColor).toBe(mavis.colors.border)
    expect(line('across').frame).toMatchObject({
      x: mavis.space.sm,
      y: mavis.space.md,
      width: 400 - mavis.space.sm * 2,
      height: 1,
    })
    expect(view.find('across').frame!.height).toBe(1 + mavis.space.md * 2)
    expect(view.find('short').frame).toMatchObject({ x: 140, width: 120, height: 1 })
    expect(line('down').frame).toMatchObject({ x: mavis.space.sm, width: 1, height: 60 })
    expect(view.find('down').frame!.width).toBe(1 + mavis.space.sm * 2)
  })

  it.each(['macos', 'windows'] as const)(
    'names the platform and selects the desktop branch on %s',
    async (target) => {
      const view = harness(undefined, target)
      let platform: ReturnType<typeof useMavisPlatform> | undefined
      await view.mount(
        defineComponent(() => {
          platform = useMavisPlatform()
          return () =>
            h(MScreen, () => [
              h(MPlatform, { only: 'desktop' }, () => h(MText, { text: 'Desktop' })),
              h(MPlatform, { only: target }, () => h(MText, { text: 'This system' })),
              h(
                MPlatform,
                { only: target === 'macos' ? 'windows' : 'macos' },
                {
                  default: () => h(MText, { text: 'The other system' }),
                  fallback: () => h(MText, { text: 'Fallback' }),
                },
              ),
              h(MPlatform, { only: ['web', 'native'] }, () => h(MText, { text: 'Elsewhere' })),
            ])
        }),
      )
      expect(platform).toMatchObject({
        platform: target,
        isDesktop: true,
        isMacOS: target === 'macos',
        isWindows: target === 'windows',
        isWeb: false,
        isNative: false,
      })
      expect(view.texts()).toEqual(['Desktop', 'This system', 'Fallback'])
    },
  )

  it('lays tiles into the columns that fit and moves them when the width changes', async () => {
    const view = harness({ width: 760, height: 900 })
    const tiles = ref(
      ['a', 'b', 'c', 'd', 'e'].map((id, index) => ({ id, estimatedHeight: 60 + index * 10 })),
    )
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MMasonry,
          { id: 'wall', label: 'Pictures', items: tiles.value, minColumnWidth: 180, gap: 20 },
          {
            item: ({ item }: { item: { id: string } }) =>
              h(MColumn, { id: `tile-${item.id}`, height: item.id === 'a' ? 140 : 80 }, () =>
                h(MText, { text: item.id }),
              ),
          },
        ),
      ),
    )
    await view.settle()
    await view.settle()
    const wall = view.find('wall')
    expect(wall.props).toMatchObject({ role: 'group', label: 'Pictures' })
    const cell = (id: string) => view.find(`tile-${id}`).parent!.parent!
    // 760 fits three columns of at least 180 with gaps of 20.
    const width = (760 - 40) / 3
    expect(cell('a').frame).toMatchObject({ x: 0, y: 0, width: 240, height: 140 })
    expect(cell('b').frame).toMatchObject({ x: Math.round(width + 20), y: 0 })
    expect(cell('c').frame).toMatchObject({ x: Math.round(width * 2 + 40), y: 0 })
    // The fourth goes under the shortest column, measured rather than estimated.
    expect(cell('d').frame).toMatchObject({ x: Math.round(width + 20), y: 100 })
    expect(cell('e').frame).toMatchObject({ x: Math.round(width * 2 + 40), y: 100 })
    expect(
      view.log.animations.some((entry) => entry.property === 'opacity' && entry.to === 1),
    ).toBe(true)
    await view.resize(420, 900)
    await view.settle()
    await view.settle()
    expect(cell('b').frame).toMatchObject({ x: 220, y: 0, width: 200 })
    expect(cell('c').frame).toMatchObject({ x: 220, y: 100 })
    tiles.value = []
    await view.settle()
    expect(view.texts()).toEqual(['No items'])
  })

  it('moves the divider of two panels by drag and by keyboard within their bounds', async () => {
    const view = harness({ width: 800, height: 600 })
    const value = ref(40)
    const resized: number[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MResizablePanels,
          {
            id: 'split',
            label: 'Width of the list',
            modelValue: value.value,
            min: 20,
            max: 80,
            step: 2,
            height: 300,
            'onUpdate:modelValue': (next: number) => {
              value.value = next
            },
            onResize: (next: number) => resized.push(next),
          },
          {
            primary: () => h(MText, { id: 'first', text: 'List' }),
            secondary: () => h(MText, { id: 'second', text: 'Detail' }),
          },
        ),
      ),
    )
    const track = view.find('split').children[0]!
    const [primary, divider, secondary] = shown(track)
    expect(track.frame!.height).toBe(300)
    expect(divider!.kind).toBe('press')
    expect(divider!.props).toMatchObject({
      label: 'Width of the list: 40%',
      role: 'button',
      cursor: 'resize-x',
    })
    // 800 less the borders and the divider of 44 is shared 40 to 60.
    expect(primary!.frame!.width).toBe(Math.round((800 - 2 - 44) * 0.4))
    expect(secondary!.frame!.width).toBe(Math.round((800 - 2 - 44) * 0.6))
    expect(primary!.props).toMatchObject({ role: 'group', label: 'First panel', scroll: 'y' })

    const drag = (phase: 'start' | 'move' | 'end' | 'cancel', dx: number) =>
      divider!.props.onDrag({ phase, x: 0, y: 0, dx, dy: 0 })
    drag('start', 0)
    drag('move', 151)
    await view.settle()
    expect(value.value).toBe(60)
    expect(divider!.children[0]!.props.backgroundColor).toBe(mavis.colors.primary)
    drag('move', 500)
    await view.settle()
    expect(value.value).toBe(80)
    drag('move', 133)
    await view.settle()
    expect(value.value).toBe(58)
    drag('end', 133)
    await view.settle()
    // 58 is further than three points from every snap point, so it stays.
    expect(value.value).toBe(58)
    expect(resized).toEqual([58])
    drag('start', 0)
    drag('move', -200)
    await view.settle()
    expect(value.value).toBe(32)
    drag('cancel', -200)
    await view.settle()
    expect(value.value).toBe(58)

    const key = (name: string, shift = false) =>
      divider!.props.onKey({ key: name, shift, mod: false, alt: false })
    expect(key('ArrowRight')).toBe(true)
    await view.settle()
    expect(value.value).toBe(60)
    key('ArrowLeft', true)
    await view.settle()
    expect(value.value).toBe(50)
    key('Home')
    await view.settle()
    expect(value.value).toBe(20)
    key('End')
    await view.settle()
    expect(value.value).toBe(80)
    expect(key('Enter')).toBe(false)
    expect(key('ArrowUp')).toBe(false)
    expect(divider!.props.label).toBe('Width of the list: 80%')
  })

  it('snaps a released divider, collapses a panel and follows orientation and direction', async () => {
    const view = harness({ width: 600, height: 800 })
    const value = ref(48)
    const props = ref<Record<string, unknown>>({ orientation: 'vertical', collapsible: true })
    const resized: number[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MResizablePanels,
          {
            id: 'split',
            label: 'Split',
            modelValue: value.value,
            height: 400,
            ...props.value,
            'onUpdate:modelValue': (next: number) => {
              value.value = next
            },
            onResize: (next: number) => resized.push(next),
          },
          { primary: () => h(MText, { text: 'Top' }), secondary: () => h(MText, { text: 'Rest' }) },
        ),
      ),
    )
    const track = () => view.find('split').children[0]!
    const divider = () => shown(track()).find((node) => node.kind === 'press')!
    expect(track().props.direction).toBe('column')
    expect(divider().props.cursor).toBe('resize-y')
    divider().props.onDrag({ phase: 'start', x: 0, y: 0, dx: 0, dy: 0 })
    divider().props.onDrag({ phase: 'end', x: 0, y: 0, dx: 0, dy: 0 })
    await view.settle()
    expect(value.value).toBe(50)
    expect(resized).toEqual([50])
    divider().props.onKey({ key: 'ArrowDown', shift: false, mod: false, alt: false })
    await view.settle()
    expect(value.value).toBe(52)

    divider().props.onKey({ key: 'Enter', shift: false, mod: false, alt: false })
    await view.settle()
    expect(value.value).toBe(0)
    expect(track().children.find((node) => node.kind === 'scroll')!.props.hidden).toBe(true)
    const expand = [...view.host.nodes].find((node) => node.props.label === 'Expand panel')!
    expand.props.onPress()
    await view.settle()
    expect(value.value).toBe(52)
    // A release in the same turn as the last move snaps from where the drag left the divider,
    // even though the owner has not passed the new value back yet.
    const travel = 400 - 2 - 44
    divider().props.onDrag({ phase: 'start', x: 0, y: 0, dx: 0, dy: 0 })
    divider().props.onDrag({ phase: 'move', x: 0, y: 0, dx: 0, dy: travel * 0.2 })
    divider().props.onDrag({ phase: 'end', x: 0, y: 0, dx: 0, dy: travel * 0.215 })
    await view.settle()
    expect(value.value).toBe(75)
    expect(resized).toEqual([50, 75])

    props.value = { direction: 'rtl' }
    await view.settle()
    expect(track().props.direction).toBe('row')
    const order = shown(track()).map((node) =>
      node.kind === 'press' ? 'divider' : node.props.label,
    )
    expect(order).toEqual(['Second panel', 'divider', 'First panel'])
    divider().props.onKey({ key: 'ArrowRight', shift: false, mod: false, alt: false })
    await view.settle()
    expect(value.value).toBe(74)

    props.value = { disabled: true }
    await view.settle()
    expect(divider().props.disabled).toBe(true)
    expect(divider().props.cursor).toBeUndefined()
    expect(divider().props.onDrag).toBeUndefined()
    expect(divider().props.onKey({ key: 'ArrowRight', shift: false, mod: false, alt: false })).toBe(
      false,
    )
    expect(value.value).toBe(74)
  })

  it('keeps only the rows in view, by key, and follows the scroll offset', async () => {
    const view = harness()
    const list = ref<{ scrollToIndex(index: number): void }>()
    const data = ref(items(500))
    let setups = 0
    const Row = defineComponent({
      props: { name: { type: String, required: true } },
      setup(props) {
        setups++
        return () => h(MText, { text: props.name })
      },
    })
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MVirtualList,
          {
            ref: list,
            id: 'list',
            label: 'Items',
            items: data.value,
            rowHeight: 40,
            height: 200,
            overscan: 2,
            initialIndex: 10,
          },
          {
            default: ({ item }: { item: { name: string } }) => h(Row, { name: item.name }),
          },
        ),
      ),
    )
    await view.settle()
    const scroller = view.find('list')
    const rows = () => scroller.children[0]!.children.filter((node) => node.native)
    const names = () => rows().map((row) => row.children[0]!.props.text)
    expect(scroller.props).toMatchObject({ role: 'list', label: 'Items', height: 200 })
    expect(scroller.children[0]!.props.height).toBe(500 * 40)
    expect(last(view)).toEqual({ node: 'list', y: 400, animated: false })
    // Rows 10 to 14 are in view, with two more on each side.
    expect(names()).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 16].map((index) => `Item ${index}`))
    expect(rows()[2]!.frame).toMatchObject({ y: 400, height: 40, width: 800 })
    expect(rows()[2]!.props.role).toBe('listitem')
    const twelve = rows()[4]!
    const before = setups
    view.host.backend.scrollTo(scroller, 0, 440)
    await view.settle()
    expect(names()[0]).toBe('Item 9')
    expect(rows().find((row) => row.children[0]!.props.text === 'Item 12')).toBe(twelve)
    expect(setups - before).toBe(1)

    list.value!.scrollToIndex(499)
    await view.settle()
    expect(last(view).y).toBe(500 * 40 - 200)
    expect(names().at(-1)).toBe('Item 499')
    expect(() => list.value!.scrollToIndex(500)).toThrow('List index is out of range.')

    data.value = [...items(3).map((item) => ({ ...item, id: `new-${item.id}` })), ...data.value]
    await view.settle()
    expect(last(view).y).toBe(503 * 40 - 200)
    data.value = []
    await view.settle()
    expect(view.texts()).toEqual(['No items'])
  })

  it('keeps the row that has the keyboard while it scrolls out of view', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MVirtualList,
          {
            id: 'list',
            label: 'Items',
            items: items(100),
            rowHeight: 40,
            height: 120,
            overscan: 0,
          },
          {
            default: ({ item }: { item: { id: string; name: string } }) =>
              h(MInput, { id: `field-${item.id}`, label: item.name }),
          },
        ),
      ),
    )
    const scroller = view.find('list')
    view.host.backend.focus(view.find('field-item-1'))
    view.host.backend.scrollTo(scroller, 0, 2000)
    await view.settle()
    expect(view.host.find('field-item-1')).toBeTruthy()
    expect(view.host.find('field-item-2')).toBeUndefined()
    expect(view.host.find('field-item-50')).toBeTruthy()
    view.host.backend.focus(null)
    view.host.backend.scrollTo(scroller, 0, 2040)
    await view.settle()
    expect(view.host.find('field-item-1')).toBeUndefined()
    await expect(
      harness().mount(() =>
        h(MScreen, () => h(MVirtualList, { label: ' ', items: [], rowHeight: 40, height: 100 })),
      ),
    ).rejects.toThrow('Virtual lists require a label.')
  })
})

describe('desktop scroll frames', () => {
  const rowKeys = Array.from({ length: 30 }, (_, index) => `row-${index}`)
  const rowSlot = ({ itemKey }: { itemKey: string }) =>
    h(MColumn, { height: 50 }, () => h(MText, { text: itemKey }))

  it('collapses a header into its toolbar as the content scrolls under it', async () => {
    const view = harness({ width: 600, height: 700 })
    const header = ref<{ scrollToTop(animated?: boolean): void }>()
    let backs = 0
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MCollapsibleHeader,
          {
            ref: header,
            id: 'header',
            title: 'Library',
            subtitle: 'Every book in the house',
            itemKeys: rowKeys,
            height: 600,
            expandedHeight: 240,
            collapsedHeight: 64,
            sectionHeight: 40,
            parallax: 0.5,
            back: true,
            onBack: () => backs++,
          },
          {
            item: rowSlot,
            section: () => h(MText, { id: 'filters', text: 'Filters' }),
          },
        ),
      ),
    )
    const frame = view.find('header')
    expect(frame.props).toMatchObject({ role: 'group', label: 'Library', height: 600 })
    const [content, top, toolbar, section] = shown(frame)
    expect(content!.kind).toBe('scroll')
    expect(content!.children[0]!.props.height).toBe(240 + 40)
    expect(top!.frame).toMatchObject({ y: 0, height: 240 })
    expect(toolbar!.frame).toMatchObject({ y: 0, height: 64 })
    expect(section!.frame).toMatchObject({ y: 240, height: 40 })
    const titles = view
      .all()
      .filter((node) => node.kind === 'text' && node.props.text === 'Library')
    const seen = () =>
      titles.map((title) => [title.props.opacity, Boolean(title.props.accessibilityHidden)])
    expect(seen()).toEqual([
      [1, false],
      [0, true],
    ])

    view.host.backend.scrollTo(content!, 0, 88)
    await view.settle()
    expect(top!.frame).toMatchObject({ height: 240 - 88 })
    expect(section!.frame!.y).toBe(240 - 88)
    const artwork = top!.children[0]!.children[0]!
    expect(artwork.props.offsetY).toBe(88 * 0.5 - 88)

    view.host.backend.scrollTo(content!, 0, 400)
    await view.settle()
    expect(top!.frame!.height).toBe(64)
    expect(section!.frame!.y).toBe(64)
    expect(seen()).toEqual([
      [0, true],
      [1, false],
    ])
    const button = (label: string) =>
      view.all().find((node) => node.kind === 'press' && node.props.label === label)!
    button('Go back').props.onPress()
    expect(backs).toBe(1)
    button('Back to top').props.onPress()
    await view.settle()
    expect(last(view)).toEqual({ node: 'scroll', y: 0, animated: true })
    header.value!.scrollToTop(false)
    expect(last(view)).toMatchObject({ y: 0, animated: false })
    expect(view.find('filters')).toBeTruthy()

    await expect(
      harness().mount(() =>
        h(MScreen, () =>
          h(MCollapsibleHeader, { title: 'Bad', expandedHeight: 40, collapsedHeight: 64 }),
        ),
      ),
    ).rejects.toThrow('expandedHeight > collapsedHeight > 0')
    await expect(
      harness().mount(() =>
        h(MScreen, () => h(MCollapsibleHeader, { title: 'Twice', itemKeys: ['a', 'a'] })),
      ),
    ).rejects.toThrow('Scroll rows require up to 1000 unique nonempty string keys.')
  })

  it('refreshes from its button and from mod+R, reports each state and can be cancelled', async () => {
    const view = harness({ width: 600, height: 700 })
    const states: RefreshState[] = []
    const errors: unknown[] = []
    const keys = ref(rowKeys.slice(0, 10))
    let release!: () => void
    let fail = false
    let signal: AbortSignal | undefined
    const refresh: RefreshAction = async (context) => {
      signal = context.signal
      await new Promise<void>((resolve) => (release = resolve))
      if (fail) throw new Error('Offline')
      await context.commit(() => {
        keys.value = ['fresh', ...keys.value]
      })
    }
    const control = ref<{ refresh(): Promise<boolean>; cancel(): void }>()
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MRefreshControl,
          {
            ref: control,
            id: 'feed',
            label: 'Messages',
            refresh,
            itemKeys: keys.value,
            height: 500,
            onStateChange: (state: RefreshState) => states.push(state),
            onError: (error: unknown) => errors.push(error),
          },
          { item: rowSlot },
        ),
      ),
    )
    const button = () =>
      view
        .all()
        .find(
          (node) =>
            node.kind === 'press' &&
            ['Refresh', 'Cancel refresh', 'Try again'].includes(node.props.label),
        )!
    expect(button().props).toMatchObject({ label: 'Refresh', shortcut: 'mod+r' })
    const status = () => view.all().find((node) => node.props.role === 'status')!
    expect(status().props.text).toBe('Refresh')

    button().props.onPress()
    await view.settle()
    expect(states).toEqual(['refreshing'])
    expect(button().props.label).toBe('Cancel refresh')
    expect(button().props.shortcut).toBeUndefined()
    expect(status().props.text).toBe('Refreshing')
    expect(view.all().some((node) => node.kind === 'spinner')).toBe(true)
    // Asking again while it runs joins the refresh that is running.
    const joined = control.value!.refresh()
    release()
    expect(await joined).toBe(true)
    await view.settle()
    expect(states).toEqual(['refreshing', 'success'])
    expect(keys.value[0]).toBe('fresh')
    expect(view.log.announcements).toEqual(['Refreshing', 'Up to date'])

    fail = true
    const failed = control.value!.refresh()
    await view.settle()
    release()
    expect(await failed).toBe(false)
    await view.settle()
    expect(states.at(-1)).toBe('error')
    expect(errors).toHaveLength(1)
    expect(button().props.label).toBe('Try again')
    expect(status().props.text).toBe('Could not refresh')

    const cancelled = control.value!.refresh()
    await view.settle()
    button().props.onPress()
    await view.settle()
    expect(signal!.aborted).toBe(true)
    expect(states.at(-1)).toBe('idle')
    release()
    expect(await cancelled).toBe(false)
    expect(states.at(-1)).toBe('idle')
  })

  it('keeps the row at the pinned edge in place when a refresh adds rows above it', async () => {
    const view = harness({ width: 600, height: 700 })
    const keys = ref(rowKeys)
    const control = ref<{ preserveAnchor(change: () => void): Promise<void> }>()
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MRefreshControl,
          {
            ref: control,
            id: 'feed',
            label: 'Messages',
            refresh: () => {},
            itemKeys: keys.value,
            height: 500,
          },
          { item: rowSlot },
        ),
      ),
    )
    const content = shown(view.find('feed'))[0]!
    view.host.backend.scrollTo(content, 0, 300)
    await view.settle()
    await control.value!.preserveAnchor(() => {
      keys.value = ['a', 'b', ...rowKeys]
    })
    await view.settle()
    expect(last(view)).toEqual({ node: 'scroll', y: 400, animated: false })
  })

  it('does not refresh while disabled and starts over for another source', async () => {
    const view = harness()
    const disabled = ref(true)
    const source = ref('inbox')
    let calls = 0
    const states: RefreshState[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MRefreshControl, {
          id: 'feed',
          label: 'Messages',
          disabled: disabled.value,
          sourceKey: source.value,
          threshold: 120,
          refresh: () => new Promise<void>(() => calls++),
          onStateChange: (state: RefreshState) => states.push(state),
        }),
      ),
    )
    const button = view.all().find((node) => node.props.label === 'Refresh')!
    expect(button.props.disabled).toBe(true)
    button.props.onPress()
    expect(calls).toBe(0)
    disabled.value = false
    await view.settle()
    button.props.onPress()
    await view.settle()
    expect(states).toEqual(['refreshing'])
    source.value = 'archive'
    await view.settle()
    await nextTick()
    expect(states).toEqual(['refreshing', 'idle'])
  })

  it('renders the same frame on the Windows host', async () => {
    const view = harness({ width: 600, height: 700 }, 'windows')
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MRefreshControl,
          { id: 'feed', label: 'Messages', refresh: () => {}, itemKeys: rowKeys.slice(0, 3) },
          { item: rowSlot },
        ),
      ),
    )
    expect(view.all().find((node) => node.props.label === 'Refresh')!.props.shortcut).toBe('mod+r')
    expect(view.texts()).toContain('row-2')
  })
})
