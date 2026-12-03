import { describe, expect, it } from 'vitest'
import { KeepAlive, defineComponent, h, nextTick, onActivated, onDeactivated, ref } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { useSharedNavigation } from '@getcortexlabs/mavis-core/vue'
import {
  MAppBar,
  MBreadcrumb,
  MButton,
  MColumn,
  MInput,
  MNavigationRail,
  MPagination,
  MScreen,
  MSteps,
  MTabBar,
  MTabs,
  MText,
  addDesktopCommands,
  createDesktopApp,
  createDesktopNavigation,
  createMavis,
  iconGlyph,
  mavis,
  useDesktopCommands,
  useDesktopHost,
  useWindowTitle,
  type MavisNavigation,
  type NativeNode,
} from '../packages/desktop/src/index'
import { harness } from './desktop-harness'

type View = ReturnType<typeof harness>
const byLabel = (view: View, label: string) => {
  const node = view.all().find((entry) => entry.props.label === label && entry.kind === 'press')
  if (!node) throw new Error(`No control is named ${label}`)
  return node
}
const key = (name: string, modifiers: { shift?: boolean; mod?: boolean; alt?: boolean } = {}) => ({
  key: name,
  shift: false,
  mod: false,
  alt: false,
  ...modifiers,
})
const navigation = (pushed: string[], backs: string[] = []): MavisNavigation => ({
  resolve: (href) => href,
  push: async (href) => {
    if (href === '/guarded') throw new Error('guarded')
    pushed.push(href)
  },
  replace: async () => {},
  back: () => {
    backs.push('back')
  },
})

const tabs = [
  { value: 'profile', label: 'Profile' },
  { value: 'billing', label: 'Billing', disabled: true },
  { value: 2, label: 'Security' },
  { value: 'alerts', label: 'Alerts' },
]

describe('desktop navigation components', () => {
  it.each(['macos', 'windows'] as const)(
    'moves between tabs with the arrow keys from one tab stop, on %s',
    async (target) => {
      const view = harness({ width: 800, height: 600 }, target)
      const value = ref<string | number>('profile')
      await view.mount(() =>
        h(MScreen, () =>
          h(
            MTabs,
            {
              id: 'account',
              label: 'Account',
              tabs,
              modelValue: value.value,
              'onUpdate:modelValue': (next: string | number) => {
                value.value = next
              },
            },
            {
              default: ({ value }: { value: string | number }) =>
                h(MText, { text: `Panel ${value}` }),
            },
          ),
        ),
      )
      const tab = (label: string) => byLabel(view, label)
      expect(view.find('account').kind).toBe('view')
      const list = tab('Profile').parent!
      expect(list.props).toMatchObject({ role: 'tablist', label: 'Account', scroll: 'x' })
      expect(
        ['Profile', 'Billing', 'Security', 'Alerts'].map((label) => tab(label).props.role),
      ).toEqual(['tab', 'tab', 'tab', 'tab'])
      expect(tab('Profile').props.focusable).toBeUndefined()
      expect(tab('Security').props.focusable).toBe(false)
      expect(tab('Billing').props).toMatchObject({ disabled: true, opacity: 0.45 })
      expect(view.host.tabStops(view.host.root)).toEqual([tab('Profile')])
      expect(tab('Profile').children[0]!.props).toMatchObject({
        color: mavis.colors.primary,
        fontWeight: '600',
      })
      expect(tab('Profile').children[1]!.props.backgroundColor).toBe(mavis.colors.primary)
      expect(tab('Security').children[1]!.props.backgroundColor).toBeUndefined()
      expect(view.texts()).toContain('Panel profile')

      // Arrows move the keyboard, skipping a disabled tab, and choose nothing.
      expect(tab('Profile').props.onKey(key('ArrowRight'))).toBe(true)
      await view.settle()
      expect(view.log.focused).toBe(tab('Security'))
      expect(tab('Security').props.focusable).toBeUndefined()
      expect(tab('Profile').props.focusable).toBe(false)
      expect(value.value).toBe('profile')
      tab('Security').props.onKey(key('End'))
      await view.settle()
      expect(view.log.focused).toBe(tab('Alerts'))
      tab('Alerts').props.onKey(key('ArrowRight'))
      await view.settle()
      expect(view.log.focused).toBe(tab('Profile'))
      tab('Profile').props.onKey(key('ArrowLeft'))
      await view.settle()
      expect(view.log.focused).toBe(tab('Alerts'))
      expect(tab('Alerts').props.onKey(key('ArrowRight', { mod: true }))).toBe(false)
      expect(tab('Alerts').props.onKey(key('a'))).toBe(false)

      // The system's activation chooses the tab; a disabled one or the current one asks nothing.
      tab('Security').props.onPress()
      await view.settle()
      expect(value.value).toBe(2)
      expect(view.texts()).toContain('Panel 2')
      expect(view.texts()).not.toContain('Panel profile')
      tab('Billing').props.onPress()
      tab('Security').props.onPress()
      expect(value.value).toBe(2)
      expect(tab('Security').props.focusable).toBeUndefined()
    },
  )

  it('keeps visited panels through KeepAlive, with their activation hooks, until their tab leaves', async () => {
    const view = harness()
    const value = ref('one')
    const keep = ref(true)
    const list = ref([
      { value: 'one', label: 'One' },
      { value: 'two', label: 'Two' },
      { value: 'three', label: 'Three' },
    ])
    const drafts = new Map<string, ReturnType<typeof ref<string>>>()
    const hooks: string[] = []
    const Panel = defineComponent({
      props: { name: { type: String, required: true } },
      setup(props) {
        const draft = ref('')
        drafts.set(props.name, draft)
        onActivated(() => hooks.push(`activated ${props.name}`))
        onDeactivated(() => hooks.push(`deactivated ${props.name}`))
        return () =>
          h(MInput, {
            id: `field-${props.name}`,
            label: props.name,
            modelValue: draft.value,
            'onUpdate:modelValue': (next: string) => {
              draft.value = next
            },
          })
      },
    })
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MTabs,
          {
            label: 'Forms',
            tabs: list.value,
            modelValue: value.value,
            keepAlive: keep.value,
            'onUpdate:modelValue': (next: string | number) => {
              value.value = String(next)
            },
          },
          { default: ({ value }: { value: string | number }) => h(Panel, { name: String(value) }) },
        ),
      ),
    )
    expect(hooks).toEqual(['activated one'])
    const field = view.find('field-one')
    field.props.onInput('Draft')
    await view.settle()
    value.value = 'two'
    await view.settle()
    expect(hooks).toEqual(['activated one', 'deactivated one', 'activated two'])
    // The panel leaves the window but keeps its views and its state.
    expect(view.host.find('field-one')).toBeUndefined()
    expect(view.host.nodes.has(field)).toBe(true)
    expect(drafts.get('one')!.value).toBe('Draft')
    expect(view.host.tabStops(view.host.root)).not.toContain(field)
    expect(view.host.find('field-three')).toBeUndefined()
    value.value = 'one'
    await view.settle()
    expect(view.find('field-one')).toBe(field)
    expect(field.props.value).toBe('Draft')
    expect(hooks.slice(3).sort()).toEqual(['activated one', 'deactivated two'])

    // A tab that leaves takes its panel; one that comes back starts afresh.
    const first = drafts.get('one')
    list.value = list.value.filter((tab) => tab.value !== 'one')
    value.value = 'two'
    await view.settle()
    expect(view.host.find('field-one')).toBeUndefined()
    expect(view.host.nodes.has(field)).toBe(false)
    list.value = [{ value: 'one', label: 'One' }, ...list.value]
    value.value = 'one'
    await view.settle()
    expect(drafts.get('one')).not.toBe(first)
    expect(view.find('field-one').props.value).toBe('')

    // Without keepAlive, only the current panel is mounted.
    keep.value = false
    await view.settle()
    expect(view.host.find('field-two')).toBeUndefined()
    expect(view.find('field-one').props.value).toBe('')
  })

  it('mounts a shared screen with KeepAlive and keeps the state of a deactivated child', async () => {
    const view = harness()
    const shown = ref<'a' | 'b'>('a')
    const counts: Record<string, ReturnType<typeof ref<number>>> = {}
    const Counter = (name: string) =>
      defineComponent({
        name: `Counter${name}`,
        setup() {
          const count = ref(0)
          counts[name] = count
          return () =>
            h(MButton, {
              id: `count-${name}`,
              text: `${name} ${count.value}`,
              onClick: () => count.value++,
            })
        },
      })
    const A = Counter('a')
    const B = Counter('b')
    await view.mount(() =>
      h(MScreen, () => h(KeepAlive, null, () => h(shown.value === 'a' ? A : B))),
    )
    view.find('count-a').props.onPress()
    await view.settle()
    expect(counts.a!.value).toBe(1)
    shown.value = 'b'
    await view.settle()
    expect(view.host.find('count-a')).toBeUndefined()
    shown.value = 'a'
    await view.settle()
    expect(counts.a!.value).toBe(1)
    expect(view.find('count-a')).toBeTruthy()
    await expect(harness().mount(() => h(MScreen, () => h('div')))).rejects.toThrow(
      '<div> is not a desktop element',
    )
  })

  it('brings a tab the keyboard reaches into view, and hands the keyboard on when one leaves', async () => {
    const view = harness({ width: 260, height: 400 })
    const list = ref(
      Array.from({ length: 8 }, (_, index) => ({ value: index, label: `Section ${index}` })),
    )
    await view.mount(() =>
      h(MScreen, () => h(MTabs, { label: 'Sections', tabs: list.value, modelValue: 0 })),
    )
    const scroll = byLabel(view, 'Section 0').parent!
    expect(scroll.contentSize!.width).toBeGreaterThan(260)
    byLabel(view, 'Section 0').props.onKey(key('End'))
    await view.settle()
    const last = byLabel(view, 'Section 7')
    expect(view.log.focused).toBe(last)
    const offset = view.log.scrolls.at(-1)!
    expect(offset.node).toBe(scroll)
    expect(offset.x).toBe(last.frame!.x + last.frame!.width - scroll.frame!.width)
    list.value = list.value.slice(0, 7)
    await view.settle()
    expect(view.log.focused).toBe(byLabel(view, 'Section 0'))
  })

  it('draws a tab bar of destinations that navigate, with counts and the current one named', async () => {
    const view = harness()
    const pushed: string[] = []
    const errors: unknown[] = []
    const own: string[] = []
    await view.mount(
      () =>
        h(MScreen, () =>
          h(MTabBar, {
            id: 'bar',
            label: 'Main',
            modelValue: 'home',
            currentLabel: 'Current page',
            items: [
              { value: 'home', label: 'Home', href: '/', icon: 'house' },
              { value: 'inbox', label: 'Inbox', href: '/inbox', icon: 'inbox', badge: 3 },
              {
                value: 'own',
                label: 'Own',
                href: '/own',
                navigate: (href: string) => {
                  own.push(href)
                },
              },
              { value: 'off', label: 'Off', href: '/off', disabled: true },
              { value: 'guarded', label: 'Guarded', href: '/guarded' },
            ],
            onError: (error: unknown) => errors.push(error),
          }),
        ),
      { navigation: navigation(pushed) },
    )
    const bar = view.find('bar')
    expect(bar.props).toMatchObject({ role: 'group', label: 'Main' })
    const home = byLabel(view, 'Home. Current page')
    const inbox = byLabel(view, 'Inbox 3')
    expect(home.props.role).toBe('link')
    expect(Math.abs(home.frame!.width - inbox.frame!.width)).toBeLessThanOrEqual(1)
    expect(view.all().some((node) => node.props.text === iconGlyph('inbox'))).toBe(true)
    expect(view.texts()).toContain('3')
    expect(inbox.props.focusable).toBe(false)
    await inbox.props.onPress()
    await byLabel(view, 'Own').props.onPress()
    await byLabel(view, 'Off').props.onPress()
    await byLabel(view, 'Guarded').props.onPress()
    await view.settle()
    expect(pushed).toEqual(['/inbox'])
    expect(own).toEqual(['/own'])
    expect(errors).toHaveLength(1)
    home.props.onKey(key('ArrowRight'))
    await view.settle()
    expect(view.log.focused).toBe(inbox)
    await expect(
      harness().mount(() =>
        h(MScreen, () => h(MTabBar, { label: 'Main', items: [], safeArea: true, tooltip: 'x' })),
      ),
    ).rejects.toThrow('MTabBar does not take tooltip on desktop')
  })

  it('draws a rail that collapses, with groups, counts, a tooltip when compact and arrow keys', async () => {
    const view = harness({ width: 800, height: 900 })
    const collapsed = ref(false)
    const pushed: string[] = []
    const scopes: boolean[] = []
    await view.mount(
      () =>
        h(MScreen, () =>
          h(MColumn, { align: 'start' }, () =>
            h(
              MNavigationRail,
              {
                id: 'rail',
                label: 'Workspace',
                modelValue: 'inbox',
                collapsed: collapsed.value,
                'onUpdate:collapsed': (next: boolean) => {
                  collapsed.value = next
                },
                groups: [
                  {
                    key: 'work',
                    label: 'Work',
                    items: [
                      { value: 'inbox', label: 'Inbox', href: '/inbox', icon: 'inbox', badge: 4 },
                      { value: 'drafts', label: 'Drafts', href: '/drafts' },
                    ],
                  },
                  {
                    key: 'team',
                    label: 'Team',
                    items: [{ value: 'people', label: 'People', href: '/people', icon: 'users' }],
                  },
                ],
              },
              {
                header: ({ collapsed }: { collapsed: boolean }) => {
                  scopes.push(collapsed)
                  return h(MText, { text: collapsed ? 'W' : 'Workspace' })
                },
                footer: () => h(MText, { text: 'Footer' }),
              },
            ),
          ),
        ),
      { navigation: navigation(pushed) },
    )
    const rail = view.find('rail')
    expect(rail.frame!.width).toBe(256)
    expect(rail.props).toMatchObject({ role: 'group', label: 'Workspace', borderWidth: 1 })
    const inbox = byLabel(view, 'Inbox 4. Current page')
    expect(inbox.props.backgroundColor).toBe(mavis.colors.primarySoft)
    expect(view.texts()).toEqual(
      expect.arrayContaining([
        'Workspace',
        'Work',
        'Inbox',
        '4',
        'Drafts',
        'Team',
        'People',
        'Footer',
      ]),
    )
    inbox.props.onKey(key('ArrowDown'))
    await view.settle()
    expect(view.log.focused).toBe(byLabel(view, 'Drafts'))
    byLabel(view, 'Drafts').props.onKey(key('ArrowDown'))
    await view.settle()
    expect(view.log.focused).toBe(byLabel(view, 'People'))
    expect(byLabel(view, 'People').props.onKey(key('ArrowRight'))).toBe(false)
    await byLabel(view, 'People').props.onPress()
    expect(pushed).toEqual(['/people'])

    byLabel(view, 'Collapse navigation').props.onPress()
    await view.settle()
    expect(collapsed.value).toBe(true)
    expect(rail.frame!.width).toBe(80)
    expect(scopes.at(-1)).toBe(true)
    expect(byLabel(view, 'Inbox 4. Current page').props.tooltip).toBe('Inbox 4')
    expect(view.texts()).not.toContain('Work')
    expect(byLabel(view, 'Expand navigation').frame!.width).toBeLessThanOrEqual(64)
  })

  it('collapses the middle of a long path and opens it onto the first hidden link', async () => {
    const view = harness()
    const pushed: string[] = []
    const path = ref([
      { key: 'home', label: 'Home', href: '/' },
      { key: 'docs', label: 'Docs', href: '/docs' },
      { key: 'guide', label: 'Guide', href: '/docs/guide' },
      { key: 'desktop', label: 'Desktop', href: '/docs/guide/desktop' },
      { key: 'menus', label: 'Menus' },
    ])
    await view.mount(
      () =>
        h(MScreen, () =>
          h(MBreadcrumb, { id: 'trail', items: path.value, maxItems: 3, expandLabel: 'Show path' }),
        ),
      { navigation: navigation(pushed) },
    )
    expect(view.find('trail').props).toMatchObject({
      role: 'group',
      label: 'Breadcrumb',
      wrap: true,
    })
    expect(view.texts()).toEqual(['Home', 'Desktop', 'Menus'])
    expect(byLabel(view, 'Home').props.role).toBe('link')
    expect(
      view.all().filter((node) => node.props.text === iconGlyph('chevron-right')),
    ).toHaveLength(3)
    await byLabel(view, 'Home').props.onPress()
    expect(pushed).toEqual(['/'])
    await byLabel(view, 'Show path').props.onPress()
    await view.settle()
    expect(view.texts()).toEqual(['Home', 'Docs', 'Guide', 'Desktop', 'Menus'])
    expect(view.log.focused).toBe(byLabel(view, 'Docs'))
    path.value = path.value.slice(1)
    await view.settle()
    expect(view.texts()).toEqual(['Docs', 'Desktop', 'Menus'])
    await expect(
      harness().mount(() =>
        h(MScreen, () =>
          h(MBreadcrumb, {
            items: [
              { key: 'a', label: 'A' },
              { key: 'b', label: 'B' },
            ],
          }),
        ),
      ),
    ).rejects.toThrow('Breadcrumb ancestors require destinations.')
  })

  it('pages through results, announces the status and keeps the keyboard on the current page', async () => {
    const view = harness()
    const page = ref(1)
    const loading = ref(false)
    const total = ref(200)
    const status = ref('')
    await view.mount(() =>
      h(MScreen, () =>
        h(MPagination, {
          id: 'pager',
          total: total.value,
          pageSize: 20,
          modelValue: page.value,
          loading: loading.value,
          statusText: status.value,
          'onUpdate:modelValue': (next: number) => {
            page.value = next
          },
        }),
      ),
    )
    expect(view.find('pager').props).toMatchObject({ role: 'group', label: 'Result pages' })
    const pages = () =>
      view
        .all()
        .filter((node) => String(node.props.identifier ?? '').startsWith('pager-page-'))
        .map((node) => node.props.label)
    expect(pages()).toEqual(['Page 1. Current', 'Page 2', 'Page 10'])
    expect(view.texts()).toContain('…')
    expect(byLabel(view, 'Previous').props.disabled).toBe(true)
    expect(view.find('pager-page-1').props.backgroundColor).toBe(mavis.colors.primary)
    view.find('pager-page-1').props.onPress()
    expect(page.value).toBe(1)
    await byLabel(view, 'Next').props.onPress()
    await view.settle()
    expect(page.value).toBe(2)
    expect(pages()).toEqual(['Page 1', 'Page 2. Current', 'Page 3', 'Page 10'])

    // The page that had the keyboard leaves the window of pages: the current page takes it.
    view.host.backend.focus(view.find('pager-page-3'))
    loading.value = true
    status.value = 'Loading page 4'
    await view.settle()
    expect(view.find('pager-page-3').props.disabled).toBe(true)
    expect(view.log.announcements).toEqual(['Loading page 4'])
    await byLabel(view, 'Next').props.onPress()
    expect(page.value).toBe(2)
    page.value = 6
    loading.value = false
    await view.settle()
    await view.settle()
    expect(view.host.find('pager-page-3')).toBeUndefined()
    expect(view.log.focused).toBe(view.find('pager-page-6'))

    total.value = 30
    await view.settle()
    expect(view.texts()).toContain('This page is no longer available.')
    total.value = 0
    page.value = 1
    await view.settle()
    expect(view.texts()).toContain('No results')
    expect(pages()).toEqual([])
  })

  it('draws steps with their state and asks for an enabled, different step', async () => {
    const view = harness()
    const value = ref<string | number>('details')
    const loading = ref(false)
    await view.mount(() =>
      h(MScreen, () =>
        h(MSteps, {
          id: 'steps',
          label: 'Registration',
          modelValue: value.value,
          loading: loading.value,
          steps: [
            { value: 'account', label: 'Account', status: 'complete' },
            { value: 'details', label: 'Details' },
            { value: 'payment', label: 'Payment', status: 'error' },
            { value: 'done', label: 'Done', disabled: true },
          ],
          'onUpdate:modelValue': (next: string | number) => {
            value.value = next
          },
        }),
      ),
    )
    expect(view.find('steps').props).toMatchObject({ role: 'group', label: 'Registration' })
    const account = byLabel(view, '1. Account. Complete')
    const details = byLabel(view, '2. Details. Current')
    const payment = byLabel(view, '3. Payment. Needs attention')
    const done = byLabel(view, '4. Done')
    expect(details.props.backgroundColor).toBe(mavis.colors.primary)
    expect(account.props.backgroundColor).toBe(mavis.colors.primarySoft)
    expect(payment.props.borderColor).toBe(mavis.colors.danger)
    expect(done.props.disabled).toBe(true)
    // The mark is the live copy of a glyph that turns into the next one.
    const mark = (step: NativeNode) =>
      step.children[0]!.children.at(-1)!.children.map((node) => node.props.text)
    expect(mark(account)).toEqual([iconGlyph('check')])
    expect(mark(payment)).toEqual([iconGlyph('circle-alert')])
    const connectors = view
      .all()
      .filter((node) => node.props.height === 3 && node.kind === 'view')
      .map((node) => node.props.backgroundColor)
    expect(connectors).toEqual([mavis.colors.primary, mavis.colors.border, mavis.colors.border])
    details.props.onPress()
    done.props.onPress()
    expect(value.value).toBe('details')
    payment.props.onPress()
    expect(value.value).toBe('payment')
    loading.value = true
    await nextTick()
    // The failed mark turns into the loading one: both glyphs are there while they cross.
    const busy = byLabel(view, '3. Payment. Current · Needs attention')
    expect(busy.children[0]!.children.map((copy) => copy.children[0]!.props.text)).toEqual([
      iconGlyph('circle-alert'),
      iconGlyph('ellipsis'),
    ])
    expect(
      view.log.animations
        .filter((entry) => entry.node === busy.children[0]!.children[1])
        .map((entry) => entry.property),
    ).toEqual(expect.arrayContaining(['opacity', 'rotate', 'scaleX']))
    await view.settle()
    expect(mark(busy)).toEqual([iconGlyph('ellipsis')])
    expect(byLabel(view, '1. Account. Complete').props.disabled).toBe(true)
    expect(busy.props.busy).toBe(true)
    byLabel(view, '1. Account. Complete').props.onPress()
    expect(value.value).toBe('payment')
  })
})

describe('desktop app bar and window', () => {
  it('names the window after the bar, goes back and condenses', async () => {
    const view = harness()
    const backs: string[] = []
    const events: string[] = []
    const condensed = ref(false)
    const second = ref(false)
    await view.mount(
      () =>
        h(MScreen, () => [
          h(
            MAppBar,
            {
              id: 'bar',
              title: 'Places',
              subtitle: 'Near you',
              back: true,
              backLabel: 'All places',
              condensed: condensed.value,
              onBack: () => events.push('back'),
            },
            {
              leading: () => h(MText, { id: 'brand', text: 'M' }),
              actions: () =>
                h(MButton, { id: 'share', icon: 'share', accessibilityLabel: 'Share' }),
            },
          ),
          second.value ? h(MAppBar, { title: 'Library' }) : null,
        ]),
      { navigation: navigation([], backs) },
    )
    expect(view.log.title).toBe('Places')
    const bar = view.find('bar')
    expect(bar.props).toMatchObject({
      role: 'group',
      label: 'Places',
      backgroundColor: mavis.colors.surface,
    })
    const title = view.all().find((node) => node.props.text === 'Places')!
    expect(title.props).toMatchObject({ heading: 1, fontSize: mavis.typography.heading.fontSize })
    expect(view.texts()).toEqual(['M', 'Places', 'Near you'])
    expect(view.find('share').frame!.x + view.find('share').frame!.width).toBe(800 - mavis.space.md)
    await byLabel(view, 'All places').props.onPress()
    expect(backs).toEqual(['back'])
    expect(events).toEqual(['back'])

    condensed.value = true
    await view.settle()
    expect(view.texts()).toEqual(['M', 'Places'])
    expect(title.props).toMatchObject({
      fontSize: mavis.typography.body.fontSize,
      fontWeight: '600',
      label: 'Places. Near you',
    })
    expect(bar.props.shadow).toContain(String(mavis.elevation.md.blur))

    second.value = true
    await view.settle()
    expect(view.log.title).toBe('Library')
    second.value = false
    await view.settle()
    expect(view.log.title).toBe('Places')
  })

  it('reports a failed back and refuses an empty title', async () => {
    const view = harness()
    const errors: unknown[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MAppBar, { title: 'Alone', back: true, onError: (error: unknown) => errors.push(error) }),
      ),
    )
    await byLabel(view, 'Back').props.onPress()
    expect(String(errors[0])).toContain('MAppBar back requires navigation or navigateBack.')
    await expect(
      harness().mount(() => h(MScreen, () => h(MAppBar, { title: ' ' }))),
    ).rejects.toThrow('App bars require a title.')
  })

  it('follows the route with the window title and walks the history from the menu bar', async () => {
    const view = harness()
    const Home = defineComponent(() => () => h(MScreen, () => h(MText, { text: 'Home' })))
    const Place = defineComponent(
      () => () => h(MScreen, () => h(MAppBar, { title: 'Community garden' })),
    )
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: Home, meta: { title: 'All places' } },
        { path: '/about', component: Home },
        { path: '/places/:id', component: Place },
      ],
    })
    await router.push('/')
    await router.isReady()
    const app = createDesktopApp(view.host, { render: () => h(RouterView) })
    app
      .use(router)
      .use(
        createMavis({
          host: view.host,
          navigation: createDesktopNavigation(view.host, router, { name: 'Directory' }),
        }),
      )
      .mount(view.host.root)
    await view.settle()
    expect(view.log.title).toBe('All places')
    await router.push('/about')
    await view.settle()
    expect(view.log.title).toBe('Directory')
    await router.push('/places/1')
    await view.settle()
    expect(view.log.title).toBe('Community garden')
    expect(view.log.menus.map((menu) => menu.name)).toEqual(['Navigate'])
    const [back, forward] = view.log.menus[0]!.commands
    expect([back!.label, back!.shortcut, forward!.label, forward!.shortcut]).toEqual([
      'Back',
      'mod+[',
      'Forward',
      'mod+]',
    ])
    back!.action()
    await view.settle()
    await view.settle()
    expect(router.currentRoute.value.fullPath).toBe('/about')
    expect(view.log.title).toBe('Directory')
    forward!.action()
    await view.settle()
    await view.settle()
    expect(router.currentRoute.value.fullPath).toBe('/places/1')
    app.unmount()
    expect(view.log.menus).toEqual([])
  })

  it('walks the history with Alt and the arrows on Windows', async () => {
    const view = harness({ width: 800, height: 600 }, 'windows')
    const Screen = defineComponent(() => () => h(MScreen, () => h(MText, { text: 'Screen' })))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: Screen },
        { path: '/next', component: Screen, meta: { title: 'Next' } },
      ],
    })
    await router.push('/')
    await router.push('/next')
    const app = await view.mount(() => h(MScreen, () => h(MText, { text: 'Outside' })), {
      navigation: createDesktopNavigation(view.host, router, {
        history: { menu: 'Navegar', back: 'Voltar', forward: 'Avançar' },
      }),
    })
    expect(view.log.title).toBe('Next')
    expect(view.log.menus).toEqual([])
    expect(view.key('ArrowLeft', { alt: true })).toBe(true)
    await view.settle()
    await view.settle()
    expect(router.currentRoute.value.fullPath).toBe('/')
    expect(view.key('ArrowLeft')).toBe(false)
    expect(view.key('ArrowRight', { alt: true })).toBe(true)
    await view.settle()
    await view.settle()
    expect(router.currentRoute.value.fullPath).toBe('/next')
    app.unmount()
    expect(view.key('ArrowLeft', { alt: true })).toBe(false)
  })
})

describe('desktop commands', () => {
  it('puts the commands of a menu name in one menu and follows them while mounted', async () => {
    const view = harness()
    const ran: string[] = []
    const shown = ref(true)
    const saved = ref(false)
    const Editor = defineComponent(() => {
      useDesktopCommands('File', () => [
        { label: 'Save', shortcut: 'mod+s', disabled: saved.value, action: () => ran.push('save') },
      ])
      return () => h(MText, { text: 'Editor' })
    })
    const global = addDesktopCommands(view.host, 'File', [
      { label: 'New', shortcut: 'shift+mod+n', action: () => ran.push('new') },
    ])
    await view.mount(() => h(MScreen, () => (shown.value ? h(Editor) : null)))
    const menu = () => view.log.menus.filter((entry) => entry.name === 'File')
    expect(menu()).toHaveLength(1)
    expect(
      menu()[0]!.commands.map((command) => [command.label, command.shortcut, command.disabled]),
    ).toEqual([
      ['New', 'shift+mod+n', undefined],
      ['Save', 'mod+s', false],
    ])
    menu()[0]!.commands[1]!.action()
    saved.value = true
    await view.settle()
    expect(menu()).toHaveLength(1)
    expect(menu()[0]!.commands[1]!.disabled).toBe(true)
    shown.value = false
    await view.settle()
    expect(menu()[0]!.commands.map((command) => command.label)).toEqual(['New'])
    global.update([{ label: 'New window', shortcut: 'mod+n', action: () => ran.push('window') }])
    menu()[0]!.commands[0]!.action()
    global.remove()
    expect(menu()).toEqual([])
    expect(ran).toEqual(['save', 'window'])
  })

  it('refuses a shortcut one host would not read, and two commands on one shortcut', () => {
    const view = harness()
    const action = () => {}
    expect(() =>
      addDesktopCommands(view.host, 'View', [{ label: 'Zoom', shortcut: 'mod+=', action }]),
    ).toThrow('is not a shortcut both desktop hosts read')
    expect(() =>
      addDesktopCommands(view.host, 'View', [{ label: 'Up', shortcut: 'ctrl+up', action }]),
    ).toThrow('is not a shortcut both desktop hosts read')
    expect(() => addDesktopCommands(view.host, 'View', [{ label: '', action }])).toThrow(
      'needs a label',
    )
    addDesktopCommands(view.host, 'View', [{ label: 'Reload', shortcut: 'mod+r', action }])
    expect(() =>
      addDesktopCommands(view.host, 'Go', [{ label: 'Recent', shortcut: 'MOD+R', action }]),
    ).toThrow('"Recent" and "Reload" both use mod+r')
    expect(() =>
      addDesktopCommands(view.host, 'Go', [
        { label: 'Find', shortcut: 'alt+shift+mod+f12', action },
      ]),
    ).not.toThrow()
  })

  it('lets a screen name the window without an app bar', async () => {
    const view = harness()
    const name = ref('Draft')
    const Screen = defineComponent(() => {
      useWindowTitle(name)
      return () => h(MText, { text: useDesktopHost().backend.name })
    })
    await view.mount(() => h(MScreen, () => h(Screen)))
    expect(view.log.title).toBe('Draft')
    name.value = 'Saved'
    await nextTick()
    expect(view.log.title).toBe('Saved')
  })
})

describe('desktop shared navigation', () => {
  it('runs the route and reports that the desktop cannot fly, as the Web does without support', async () => {
    const view = harness()
    let shared!: ReturnType<typeof useSharedNavigation>
    const app = await view.mount(
      defineComponent(() => {
        shared = useSharedNavigation()
        return () => h(MScreen, () => h(MText, { text: 'Home' }))
      }),
    )
    expect(shared.supported).toBe(false)
    let routes = 0
    const flight = shared.navigate({
      tag: 'place-1',
      navigate: () => {
        routes++
      },
    })
    await expect(flight.finished).resolves.toEqual({
      status: 'unavailable',
      reason: 'unsupported',
      navigated: true,
      committed: true,
    })
    expect(routes).toBe(1)
    app.unmount()
    await expect(
      shared.navigate({ tag: 'place-1', navigate: () => {} }).finished,
    ).resolves.toMatchObject({ status: 'unavailable', reason: 'disposed', navigated: false })
  })
})
