import { defineComponent, h, ref } from 'vue'
import {
  MAppBar,
  MBreadcrumb,
  MButton,
  MColumn,
  MNavigationRail,
  MPagination,
  MRow,
  MSteps,
  MTabBar,
  MTabs,
  MText,
  useDesktopCommands,
  type NativeNode,
} from '../../../packages/desktop/src/index'
import type { AppKitContext, XamlContext } from './context'

const tabs = [
  { value: 'overview', label: 'Overview' },
  { value: 'activity', label: 'Activity' },
  { value: 'settings', label: 'Settings', disabled: true },
  { value: 'members', label: 'Members' },
]
const steps = [
  { value: 'account', label: 'Account', status: 'complete' as const },
  { value: 'details', label: 'Details' },
  { value: 'review', label: 'Review' },
]

/** The part of the gallery that shows the navigation family. */
export const Section = defineComponent({
  name: 'NavigationSection',
  setup() {
    const visited = ref('none')
    const tab = ref('overview')
    const page = ref(1)
    const step = ref<string | number>('details')
    const collapsed = ref(false)
    const go = (href: string) => {
      visited.value = href
    }
    const destination = (value: string, label: string, extra: object = {}) => ({
      value,
      label,
      href: `/${value}`,
      navigate: go,
      ...extra,
    })
    useDesktopCommands('Pages', () => [
      {
        label: 'Previous page',
        shortcut: 'mod+alt+p',
        disabled: page.value === 1,
        action: () => page.value--,
      },
      { label: 'Next page', shortcut: 'mod+alt+n', action: () => page.value++ },
    ])
    return () =>
      h(MColumn, { id: 'navigation-section', gap: 'md' }, () => [
        h(
          MAppBar,
          {
            id: 'nav-bar',
            title: 'Field notes',
            subtitle: 'Twelve entries',
            back: true,
            backLabel: 'All notes',
            navigateBack: () => go('back'),
          },
          {
            actions: () =>
              h(MButton, { id: 'nav-share', icon: 'share', accessibilityLabel: 'Share notes' }),
          },
        ),
        h(
          MTabs,
          {
            id: 'nav-tabs',
            label: 'Project',
            tabs,
            keepAlive: true,
            modelValue: tab.value,
            'onUpdate:modelValue': (next: string | number) => {
              tab.value = String(next)
            },
          },
          {
            default: ({ value }: { value: string | number }) =>
              h(MText, { id: `nav-panel-${value}`, text: `The ${value} panel` }),
          },
        ),
        h(MRow, { gap: 'md', align: 'start' }, () => [
          h(MNavigationRail, {
            id: 'nav-rail',
            label: 'Workspace',
            modelValue: 'inbox',
            collapsed: collapsed.value,
            collapseLabel: 'Collapse menu',
            expandLabel: 'Expand menu',
            'onUpdate:collapsed': (next: boolean) => {
              collapsed.value = next
            },
            groups: [
              {
                key: 'work',
                label: 'Work',
                items: [
                  destination('inbox', 'Inbox', { icon: 'inbox', badge: 3 }),
                  destination('drafts', 'Drafts', { icon: 'pencil' }),
                ],
              },
              {
                key: 'team',
                label: 'Team',
                items: [destination('people', 'People', { icon: 'users' })],
              },
            ],
          }),
          h(MColumn, { gap: 'md', width: 0, grow: 1 }, () => [
            h(MBreadcrumb, {
              id: 'nav-trail',
              label: 'Location',
              maxItems: 3,
              expandLabel: 'Show full path',
              items: [
                { key: 'home', label: 'Home', href: '/', navigate: go },
                { key: 'docs', label: 'Docs', href: '/docs', navigate: go },
                { key: 'guide', label: 'Guide', href: '/docs/guide', navigate: go },
                { key: 'desktop', label: 'Desktop', href: '/docs/guide/desktop', navigate: go },
                { key: 'menus', label: 'Menus' },
              ],
            }),
            h(MPagination, {
              id: 'nav-pager',
              label: 'Entry pages',
              total: 120,
              pageSize: 10,
              modelValue: page.value,
              'onUpdate:modelValue': (next: number) => {
                page.value = next
              },
            }),
            h(MSteps, {
              id: 'nav-steps',
              label: 'Sign up',
              steps,
              modelValue: step.value,
              'onUpdate:modelValue': (next: string | number) => {
                step.value = next
              },
            }),
            h(MText, { id: 'nav-status', text: `visited ${visited.value}` }),
          ]),
        ]),
        h(MTabBar, {
          id: 'nav-tabbar',
          label: 'Sections',
          modelValue: 'home',
          items: [
            destination('home', 'Home', { icon: 'house' }),
            destination('search', 'Search', { icon: 'search' }),
            destination('saved', 'Saved', { icon: 'bookmark', badge: 2 }),
            destination('account', 'Account', { icon: 'user' }),
          ],
        }),
      ])
  },
})

/** The control of this section with this name; other sections may use the same words. */
const pressed = (root: NativeNode, label: string) => {
  const search = (node: NativeNode): NativeNode | undefined =>
    node.kind === 'press' && node.props.label === label
      ? node
      : node.children.reduce<NativeNode | undefined>(
          (found, child) => found ?? search(child),
          undefined,
        )
  const node = search(root)
  if (!node) throw new Error(`Missing the control ${label}`)
  return node
}
const panelOf = (node: NativeNode) => {
  for (let current: NativeNode | null = node; current; current = current.parent)
    if (current.props.role === 'group') return current
  throw new Error('The panel has no group')
}
const arrowRight = { key: 'ArrowRight', shift: false, mod: false, alt: false }

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const { api, host, find, frame, textOf, fontOf, settle, pass } = context
  const assert: AppKitContext['assert'] = context.assert
  const control = (label: string) => pressed(find('navigation-section'), label)
  const status = () => textOf(find('nav-status'))
  const keyDown = (node: NativeNode, code: number, character: number) => {
    const text = String.fromCharCode(character)
    node.native.keyDown(
      api.NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
        api.NSEventType.KeyDown,
        { x: 0, y: 0 },
        0,
        0,
        host.window.windowNumber,
        null,
        text,
        text,
        false,
        code,
      ),
    )
  }

  const bar = find('nav-bar')
  assert.equal(String(host.window.title), 'Field notes')
  assert.equal(String(bar.native.accessibilityRole), 'AXGroup')
  const heading = [...host.nodes].find((node) => node.props.text === 'Field notes')!
  assert.equal(String(heading.native.accessibilityRole), 'AXHeading')
  assert.equal(fontOf(heading).pointSize, 20)
  const share = find('nav-share')
  assert.ok(
    Math.abs(frame(share).x + frame(share).width - (frame(share.parent!).width - 16)) <= 1,
    'The actions sit at the far edge of the bar',
  )
  control('All notes').native.performClick(null)
  await settle()
  assert.equal(status(), 'visited back')
  pass('An app bar names the window, is a group with a heading and goes back')

  const overview = control('Overview')
  const activity = control('Activity')
  const settings = control('Settings')
  const members = control('Members')
  assert.equal(String(overview.parent!.native.accessibilityRole), 'AXTabGroup')
  assert.equal(String(overview.native.accessibilityRole), 'AXRadioButton')
  assert.equal(overview.native.refusesFirstResponder, false)
  assert.equal(activity.native.refusesFirstResponder, true)
  assert.equal(settings.native.enabled, false)
  host.backend.focus(overview)
  keyDown(overview, 124, 0xf703)
  await settle()
  assert.equal(host.backend.focused(), activity, 'The right arrow moves to the next tab')
  assert.equal(activity.native.refusesFirstResponder, false)
  assert.equal(overview.native.refusesFirstResponder, true)
  keyDown(activity, 124, 0xf703)
  await settle()
  assert.equal(host.backend.focused(), members, 'A disabled tab is passed over')
  keyDown(members, 115, 0xf729)
  await settle()
  assert.equal(host.backend.focused(), overview, 'Home moves to the first tab')
  const kept = panelOf(find('nav-panel-overview'))
  assert.equal(Number(overview.native.accessibilityValue), 1, 'The selected tab reports it')
  activity.native.performClick(null)
  await settle()
  assert.ok(find('nav-panel-activity'))
  assert.deepEqual(
    [overview, activity].map((tab) => Number(tab.native.accessibilityValue)),
    [0, 1],
  )
  // KeepAlive takes the visited panel out of the window and keeps its views (#481).
  assert.equal(host.find('nav-panel-overview'), undefined)
  assert.ok(host.nodes.has(kept))
  assert.ok(!kept.native.superview)
  assert.ok(panelOf(find('nav-panel-activity')).native.window)
  pass('Tabs are one tab stop that the arrow keys move, and a visited panel is kept out of view')

  const rail = find('nav-rail')
  assert.equal(frame(rail).width, 256)
  const inbox = control('Inbox 3. Current page')
  assert.equal(String(inbox.native.accessibilityRole), 'AXLink')
  keyDown(inbox, 125, 0xf701)
  await settle()
  assert.equal(host.backend.focused(), control('Drafts'))
  control('People').native.performClick(null)
  await settle()
  assert.equal(status(), 'visited /people')
  control('Collapse menu').native.performClick(null)
  await settle()
  assert.equal(frame(rail).width, 80)
  assert.equal(String(control('Inbox 3. Current page').native.toolTip), 'Inbox 3')
  control('Expand menu').native.performClick(null)
  await settle()
  assert.equal(frame(rail).width, 256)
  pass('A navigation rail moves by arrow keys, follows a link and collapses to its icons')

  const trail = find('nav-trail')
  const words = (node: NativeNode): string[] =>
    node.kind === 'text' ? [String(node.props.text)] : node.children.flatMap(words)
  const crumbs = () => trail.children.flatMap(words).filter((text) => /^[A-Z]/.test(text))
  assert.deepEqual(crumbs(), ['Home', 'Desktop', 'Menus'])
  control('Show full path').native.performClick(null)
  await settle()
  assert.deepEqual(crumbs(), ['Home', 'Docs', 'Guide', 'Desktop', 'Menus'])
  assert.equal(host.backend.focused(), control('Docs'))
  control('Guide').native.performClick(null)
  await settle()
  assert.equal(status(), 'visited /docs/guide')
  pass('A breadcrumb opens its hidden middle onto the first link it showed')

  assert.equal(String(find('nav-pager-page-1').native.accessibilityLabel), 'Page 1. Current')
  find('nav-pager-page-2').native.performClick(null)
  await settle()
  assert.equal(String(find('nav-pager-page-2').native.accessibilityLabel), 'Page 2. Current')
  const menus = host.menuBar
  const pages = () => {
    for (let index = 0; index < Number(menus.numberOfItems); index++) {
      const submenu = menus.itemAtIndex(index).submenu
      if (submenu && String(submenu.title) === 'Pages') return submenu
    }
    throw new Error('The Pages menu is missing')
  }
  assert.equal(String(pages().itemAtIndex(1).keyEquivalent), 'n')
  const flags = api.NSEventModifierFlags
  assert.equal(
    Number(pages().itemAtIndex(1).keyEquivalentModifierMask) & (flags.Command | flags.Option),
    flags.Command | flags.Option,
  )
  pages().performActionForItemAtIndex(1)
  await settle()
  assert.equal(String(find('nav-pager-page-3').native.accessibilityLabel), 'Page 3. Current')
  assert.equal(pages().itemAtIndex(0).enabled, true)
  pass('Pagination moves by its pages, and an application command reaches it from the menu bar')

  assert.equal(String(control('2. Details. Current').native.accessibilityRole), 'AXButton')
  control('3. Review').native.performClick(null)
  await settle()
  assert.ok(control('3. Review. Current'))
  control('1. Account. Complete').native.performClick(null)
  await settle()
  assert.ok(control('1. Account. Current · Complete'))
  pass('Steps are buttons that name their state and ask for another step')

  const tabBar = find('nav-tabbar')
  const home = control('Home. Current page')
  const saved = control('Saved 2')
  assert.equal(String(home.native.accessibilityRole), 'AXLink')
  assert.ok(Math.abs(frame(home).width - frame(saved).width) <= 1)
  assert.ok(frame(tabBar).width > frame(home).width * 4)
  saved.native.performClick(null)
  await settle()
  assert.equal(status(), 'visited /saved')
  pass('A tab bar shares its width among destinations that navigate')
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const { Xaml, host, find, click, settle, check } = context
  const assert: XamlContext['assert'] = context.assert
  const control = (label: string) => pressed(find('navigation-section'), label)
  const status = () => String(find('nav-status').native.Text)

  await check('An app bar goes back', async () => {
    await click(control('All notes'))
    assert.equal(status(), 'visited back')
  })
  await check('Tabs are one tab stop that the arrow keys move', async () => {
    const overview = control('Overview')
    const activity = control('Activity')
    assert.equal(overview.native.IsTabStop, true)
    assert.equal(activity.native.IsTabStop, false)
    assert.equal(Boolean(control('Settings').native.IsEnabled), false)
    host.backend.focus(overview)
    await settle()
    overview.props.onKey(arrowRight)
    await settle()
    assert.equal(host.backend.focused(), activity)
    assert.equal(activity.native.IsTabStop, true)
    assert.equal(overview.native.IsTabStop, false)
    const kept = panelOf(find('nav-panel-overview'))
    await click(activity)
    assert.ok(find('nav-panel-activity'))
    assert.equal(host.find('nav-panel-overview'), undefined)
    assert.ok(host.nodes.has(kept))
  })
  await check('A navigation rail follows a link and collapses', async () => {
    const rail = find('nav-rail')
    assert.equal(rail.applied!.width, 256)
    await click(control('People'))
    assert.equal(status(), 'visited /people')
    await click(control('Collapse menu'))
    assert.equal(rail.applied!.width, 80)
    assert.equal(
      String(Xaml.Controls.ToolTipService.GetToolTip(control('Inbox 3. Current page').native)),
      'Inbox 3',
    )
    await click(control('Expand menu'))
    assert.equal(rail.applied!.width, 256)
  })
  await check('A breadcrumb opens its hidden middle onto the first link', async () => {
    await click(control('Show full path'))
    assert.equal(host.backend.focused(), control('Docs'))
    await click(control('Desktop'))
    assert.equal(status(), 'visited /docs/guide/desktop')
  })
  await check('Pagination and steps ask for another page and step', async () => {
    await click(find('nav-pager-page-2'))
    assert.ok(control('Page 2. Current'))
    await click(control('3. Review'))
    assert.ok(control('3. Review. Current'))
  })
  await check('A tab bar navigates', async () => {
    const home = control('Home. Current page')
    const saved = control('Saved 2')
    assert.ok(Math.abs(home.applied!.width - saved.applied!.width) <= 1)
    await click(saved)
    assert.equal(status(), 'visited /saved')
  })
}
