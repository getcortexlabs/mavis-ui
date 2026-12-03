import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref, type Ref } from 'vue'
import {
  MBadge,
  MButton,
  MChip,
  MColumn,
  MNotificationCenter,
  MProgress,
  MScreen,
  MSkeleton,
  MText,
  MToast,
  MTooltip,
  mavis,
  progressLoop,
  progressMotion,
  progressSizes,
  useToast,
  type MavisNotification,
  type NativeNode,
  type ToastController,
} from '../packages/desktop/src/index'
import { harness } from './desktop-harness'

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))
const textsUnder = (node: NativeNode): string[] => [
  ...(node.kind === 'text' && !node.props.icon ? [String(node.props.text)] : []),
  ...node.children.flatMap(textsUnder),
]
const pressLabelled = (view: ReturnType<typeof harness>, label: string) => {
  const node = view.all().find((entry) => entry.kind === 'press' && entry.props.label === label)
  if (!node) throw new Error(`No control is labelled ${label}`)
  return node
}

describe('desktop feedback components', () => {
  it('draws a badge from its tone and size, names it, and fades it out when hidden', async () => {
    const view = harness()
    const visible = ref(true)
    const amount = ref(3)
    await view.mount(() =>
      h(MScreen, () => [
        h(MBadge, {
          id: 'count',
          text: amount.value,
          tone: 'danger',
          size: 'sm',
          visible: visible.value,
        }),
        h(MBadge, { id: 'named', text: '99+', tone: 'primary', accessibilityLabel: '120 unread' }),
        h(MBadge, { id: 'pulsing', text: 'Live', pulse: true, appear: true }),
      ]),
    )
    const count = view.find('count')
    const pill = count.children.at(-1)!
    expect(pill.props).toMatchObject({
      radius: 999,
      minWidth: 22,
      paddingX: 8,
      backgroundColor: mavis.colors.elevated,
    })
    // The count sits in a layer of its own, where a changed count rolls into the next one.
    expect(pill.children[0]!.children[0]!.props).toMatchObject({
      text: '3',
      fontSize: 11,
      color: mavis.colors.danger,
    })
    expect(count.props.alignSelf).toBe('start')
    expect(count.frame!.width).toBeLessThan(800)

    const named = view.find('named')
    expect(named.props).toMatchObject({ role: 'img', label: '120 unread' })
    expect(named.children.at(-1)!.children[0]!.children[0]!.props.accessibilityHidden).toBe(true)
    expect(named.children.at(-1)!.props.backgroundColor).toBe(mavis.colors.primarySoft)

    const pulsing = view.find('pulsing')
    const halo = pulsing.children[0]!
    expect(halo.props).toMatchObject({ borderWidth: 2, passthrough: true })
    const moved = (node: NativeNode) =>
      view.log.animations.filter((entry) => entry.node === node).map((entry) => entry.property)
    // The ring grows and fades around its centre, as on the other renderers.
    expect(moved(halo)).toEqual(expect.arrayContaining(['opacity', 'scaleX', 'scaleY']))
    expect(moved(pulsing)).toContain('opacity')

    amount.value = 4
    // The harness drivers finish at once: read the copies on the frame the count changes.
    await nextTick()
    const counts = pill.children[0]!.children
    expect(counts.map((node) => [node.props.text, node.props.absolute])).toEqual([
      ['3', true],
      ['4', undefined],
    ])
    // The outgoing count fades while the next one rises into place.
    expect(moved(counts[0]!)).toContain('opacity')
    expect(moved(counts[1]!)).toEqual(expect.arrayContaining(['opacity', 'y']))

    visible.value = false
    await view.settle()
    await view.settle()
    expect(view.host.find('count')).toBeUndefined()
    visible.value = true
    await view.settle()
    expect(view.find('count')).toBeDefined()
  })

  it('toggles a selectable chip, removes it with its own control and refuses a missing name', async () => {
    const view = harness()
    const selected = ref(false)
    const removed: string[] = []
    const disabled = ref(false)
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { gap: 'sm' }, () => [
          h(MChip, {
            id: 'chip',
            label: 'Design',
            selectable: true,
            removable: true,
            removeLabel: 'Remove Design',
            tone: 'accent',
            disabled: disabled.value,
            modelValue: selected.value,
            'onUpdate:modelValue': (value: boolean) => {
              selected.value = value
            },
            onRemove: () => removed.push('Design'),
          }),
          h(MChip, { id: 'plain', label: 'Static', icon: 'tag' }),
        ]),
      ),
    )
    const chip = view.find('chip')
    expect(chip.props).toMatchObject({
      radius: 999,
      borderWidth: 1,
      borderColor: mavis.colors.border,
      backgroundColor: mavis.colors.surface,
      alignSelf: 'start',
    })
    const face = pressLabelled(view, 'Design')
    expect(face.props).toMatchObject({ role: 'button', minHeight: mavis.control.sm.height })
    // The mark keeps its room while it is empty, so the label does not move when it is selected.
    const mark = face.children[0]!
    expect(mark.props).toMatchObject({ width: 16, height: 16 })
    expect(mark.children.filter((child) => child.native)).toEqual([])

    face.props.onPress()
    await view.settle()
    expect(selected.value).toBe(true)
    expect(view.find('chip').props).toMatchObject({
      borderColor: mavis.colors.accent,
      backgroundColor: mavis.colors.accentSoft,
    })
    expect(mark.children.some((child) => child.props.icon)).toBe(true)

    pressLabelled(view, 'Remove Design').props.onPress()
    await view.settle()
    expect(removed).toEqual(['Design'])

    disabled.value = true
    await view.settle()
    expect(view.find('chip').props.opacity).toBe(0.45)
    expect(pressLabelled(view, 'Design').props.disabled).toBe(true)
    pressLabelled(view, 'Design').props.onPress()
    await view.settle()
    expect(selected.value).toBe(true)

    // A chip that is not selectable is not a control.
    const plain = view.find('plain')
    expect(view.all(plain).some((node) => node.kind === 'press')).toBe(false)
    expect(textsUnder(plain)).toEqual(['Static'])

    const broken = harness()
    await expect(
      broken.mount(() => h(MScreen, () => h(MChip, { label: 'Tag', removable: true }))),
    ).rejects.toThrow('A removable Chip needs a contextual removeLabel.')
  })

  it('fills a progress track for a value and sends a segment across it while indeterminate', async () => {
    const view = harness()
    const value = ref(40)
    const indeterminate = ref(false)
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { padding: 'md' }, () => [
          h(MProgress, {
            id: 'upload',
            label: 'Upload',
            value: value.value,
            indeterminate: indeterminate.value,
            tone: 'success',
            size: 'lg',
          }),
        ]),
      ),
    )
    const track = view.find('upload')
    expect(track.props).toMatchObject({
      height: progressSizes.lg,
      backgroundColor: mavis.colors.border,
      radius: 999,
      clip: true,
      label: 'Upload, 40%',
    })
    expect(track.frame!.width).toBe(800 - mavis.space.md * 2)
    const fill = track.children[0]!
    expect(fill.props.backgroundColor).toBe(mavis.colors.success)
    const scales = (node: NativeNode) =>
      view.log.animations.filter((entry) => entry.node === node && entry.property === 'scaleX')
    expect(scales(fill).at(-1)!.to).toBeCloseTo(0.4)
    // The fill grows from its leading edge, not from the centre the drivers pivot on by default.
    expect(view.log.origins).toContainEqual({ node: fill, origin: { x: 0, y: 0.5 } })

    value.value = 250
    await view.settle()
    expect(view.find('upload').props.label).toBe('Upload, 100%')
    expect(scales(fill).at(-1)!.to).toBe(1)

    indeterminate.value = true
    await view.settle()
    await view.settle()
    const segment = view.find('upload').children[0]!
    expect(segment.props).toMatchObject({ width: '32%', justifySelf: 'start' })
    expect(view.find('upload').props.label).toBe('Upload, Loading')
    // The segment runs the loop every renderer shares, scaled from its leading edge.
    const width = 800 - mavis.space.md * 2
    const loop = progressLoop(width)
    const cycle = view.log.playbacks.filter(
      (entry) => entry.node === segment && !entry.transition?.reducedMotion,
    )
    expect(cycle).toHaveLength(1)
    expect(cycle[0]!.values).toEqual(loop.frames)
    expect(cycle[0]!.transition).toMatchObject({
      type: 'tween',
      duration: progressMotion.duration,
      ease: ['easeIn', 'easeOut', 'easeIn', 'easeOut'],
      repeat: Infinity,
    })
    expect(view.log.origins).toContainEqual({ node: segment, origin: { x: 0, y: 0.5 } })

    // A hidden window holds the loop where it is; showing it again goes on with the same one.
    await view.visible(false)
    expect(cycle[0]!.paused).toBe(true)
    await view.visible(true)
    expect([cycle[0]!.paused, cycle[0]!.cancelled]).toEqual([false, false])

    // Reduced motion keeps the segment still in the middle of the track.
    view.host.setReducedMotion(true)
    await view.settle()
    expect(cycle[0]!.cancelled).toBe(true)
    const rest = view.log.playbacks.at(-1)!
    expect(rest.node === segment).toBe(true)
    expect(rest.values).toEqual(loop.rest)
    expect(rest.transition?.reducedMotion).toBe(true)

    const broken = harness()
    await expect(
      broken.mount(() => h(MScreen, () => h(MProgress, { label: 'Upload', max: 0 }))),
    ).rejects.toThrow('Progress max must be positive and finite')
  })

  it('pulses a skeleton until reduced motion, hands over to its content and sweeps a shimmer on the Mac', async () => {
    const view = harness()
    const loading = ref(true)
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { gap: 'sm' }, () => [
          h(MSkeleton, { id: 'line', loading: loading.value }, () =>
            h(MText, { id: 'content', text: 'Loaded' }),
          ),
          h(MSkeleton, { id: 'avatar', width: 48, height: 48, radius: 'full' }),
          h(MSkeleton, { id: 'shine', effect: 'shimmer', width: 200 }),
        ]),
      ),
    )
    await view.settle()
    const line = view.find('line')
    expect(line.props).toMatchObject({
      height: 16,
      radius: mavis.radius.sm,
      backgroundColor: mavis.colors.border,
      accessibilityHidden: true,
      passthrough: true,
      alignSelf: 'stretch',
    })
    expect(line.frame!.width).toBe(800)
    expect(view.find('avatar').frame).toMatchObject({ width: 48, height: 48 })
    expect(view.find('avatar').props.alignSelf).toBe('start')
    expect(
      view.log.animations.some((entry) => entry.node === line && entry.property === 'opacity'),
    ).toBe(true)

    const band = view.find('shine').children[0]!
    expect(band.props.gradient.colors).toEqual([
      mavis.colors.border,
      mavis.colors.surface,
      mavis.colors.border,
    ])
    expect(view.log.animations.some((entry) => entry.node === band && entry.property === 'x')).toBe(
      true,
    )

    loading.value = false
    await view.settle()
    expect(view.host.find('line')).toBeUndefined()
    expect(view.find('content').props.text).toBe('Loaded')

    const windows = harness(undefined, 'windows')
    await windows.mount(() =>
      h(MScreen, () => h(MSkeleton, { id: 'shine', effect: 'shimmer', width: 200 })),
    )
    await windows.settle()
    const shine = windows.find('shine')
    expect(shine.children.filter((child) => child.native)).toHaveLength(0)
    expect(
      windows.log.animations.some((entry) => entry.node === shine && entry.property === 'opacity'),
    ).toBe(true)

    const still = harness()
    still.host.setReducedMotion(true)
    await still.mount(() => h(MScreen, () => h(MSkeleton, { id: 'line' })))
    await still.settle()
    const resting = still.log.animations.filter((entry) => entry.node === still.find('line'))
    expect(resting.every((entry) => entry.to === 1)).toBe(true)
  })

  it('presents toasts above the screen in order, announces them and closes them from the keyboard', async () => {
    const view = harness()
    let toast!: ToastController
    await view.mount(
      defineComponent(() => {
        toast = useToast()
        return () =>
          h(MScreen, () => [
            h(MButton, { id: 'open', text: 'Save' }),
            h(MToast, { controller: toast, closeLabel: 'Close notice', countdown: true }),
          ])
      }),
    )
    expect(view.host.overlay.children.filter((child) => child.native)).toEqual([])
    const first = toast.show({ title: 'Saved', message: 'Your note is safe.', tone: 'success' })!
    toast.show({ message: 'Second', duration: 0 })
    await view.settle()
    await view.settle()
    const card = view.find(`toast-${first}`)
    expect(card.parent!.parent).toBe(view.host.overlay)
    expect(card.parent!.props).toMatchObject({ hollow: true, alignSelf: 'start' })
    expect(card.props).toMatchObject({
      role: 'status',
      label: 'Saved. Your note is safe.',
      maxWidth: 440,
      backgroundColor: mavis.colors.surface,
    })
    expect(card.frame).toMatchObject({ x: (800 - 440) / 2, y: 16, width: 440 })
    expect(textsUnder(card)).toEqual(['Saved', 'Your note is safe.'])
    expect(view.log.announcements).toEqual(['Saved. Your note is safe.'])
    // The countdown drains with the clock of the queue.
    const countdown = view.all(card).find((node) => node.props.height === 3)!
    const drain = view.log.animations.filter(
      (entry) => entry.node === countdown.children[0] && entry.property === 'scaleX',
    )
    expect(drain.at(-1)!.to).toBeLessThan(0.01)

    // Escape closes the notification only when the keyboard is in it.
    expect(view.key('Escape')).toBe(false)
    view.host.backend.focus(pressLabelled(view, 'Close notice'))
    expect(view.key('Escape')).toBe(true)
    await view.settle()
    await view.settle()
    expect(view.host.find(`toast-${first}`)).toBeUndefined()
    const second = view.all(view.host.overlay).find((node) => node.props.role === 'status')!
    expect(second.props.label).toBe('Second')
    expect(view.log.focused).toBeNull()

    pressLabelled(view, 'Close notice').props.onPress()
    await view.settle()
    await view.settle()
    expect(view.all(view.host.overlay).some((node) => node.props.role === 'status')).toBe(false)
  })

  it('swipes a toast away past its threshold and springs it back before', async () => {
    const view = harness(undefined, 'windows')
    let toast!: ToastController
    await view.mount(
      defineComponent(() => {
        toast = useToast()
        return () => h(MScreen, () => h(MToast, { controller: toast }))
      }),
    )
    const id = toast.show({ message: 'Moved' })!
    // The card arrives after the queue and the layout pass; a busy machine takes longer.
    for (const end = Date.now() + 3000; Date.now() < end && !view.host.find(`toast-${id}`);)
      await wait(10)
    const card = view.find(`toast-${id}`)
    card.props.onDrag({ phase: 'start', x: 10, y: 10, dx: 0, dy: 0 })
    // Velocity comes from the time between events: back to back, a millisecond turning over
    // makes 30 points a flick fast enough to dismiss.
    await wait(100)
    card.props.onDrag({ phase: 'move', x: 40, y: 10, dx: 30, dy: 0 })
    card.props.onDrag({ phase: 'end', x: 40, y: 10, dx: 30, dy: 0 })
    await view.settle()
    expect(view.find(`toast-${id}`)).toBe(card)
    const moves = () =>
      view.log.animations.filter((entry) => entry.node === card && entry.property === 'x')
    expect(moves().at(-1)!.to).toBe(0)
    await wait(30)
    card.props.onDrag({ phase: 'start', x: 10, y: 10, dx: 0, dy: 0 })
    card.props.onDrag({ phase: 'move', x: 110, y: 10, dx: 100, dy: 0 })
    card.props.onDrag({ phase: 'end', x: 110, y: 10, dx: 100, dy: 0 })
    expect(moves().at(-1)!.to).toBeGreaterThan(440)
    for (const end = Date.now() + 3000; Date.now() < end && view.host.find(`toast-${id}`);)
      await wait(10)
    expect(view.host.find(`toast-${id}`)).toBeUndefined()
  })

  it('shows the notifications of the application from the active screen', async () => {
    const view = harness()
    let toast!: ToastController
    await view.mount(
      defineComponent(() => {
        toast = useToast({ scope: 'app' })
        return () => h(MScreen, () => h(MText, { text: 'Home' }))
      }),
      { toast: { closeLabel: 'Hide' } },
    )
    toast.show({ message: 'Synced' })
    await view.settle()
    await view.settle()
    const card = view.all(view.host.overlay).find((node) => node.props.role === 'status')!
    expect(card.props.label).toBe('Synced')
    expect(pressLabelled(view, 'Hide')).toBeDefined()
  })

  it('opens a tooltip after its delay, on keyboard focus and on a click, and closes it on Escape', async () => {
    const view = harness()
    const disabled = ref(false)
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { padding: 'xl' }, () => [
          h(MTooltip, {
            id: 'help',
            text: 'Active members in the last seven days.',
            triggerLabel: 'About this metric',
            delay: 20,
            placement: 'bottom-start',
            disabled: disabled.value,
          }),
          h(MButton, { id: 'next', text: 'Next' }),
        ]),
      ),
    )
    const trigger = pressLabelled(view, 'About this metric')
    expect(trigger.props).toMatchObject({ role: 'button' })
    const layer = () => view.host.find('help')

    trigger.props.onHover(true)
    await view.settle()
    expect(layer()).toBeUndefined()
    await wait(30)
    await view.settle()
    await view.settle()
    const shown = layer()!
    expect(shown.parent).toBe(view.host.overlay)
    expect(shown.props.label).toBe('Active members in the last seven days.')
    const panel = shown.children[0]!
    expect(panel.props).toMatchObject({
      backgroundColor: mavis.colors.text,
      maxWidth: 300,
    })
    expect(textsUnder(panel)).toEqual(['Active members in the last seven days.'])
    // Below the trigger, beside its leading edge, and without taking the keyboard.
    const beside = view.host.frameInWindow(trigger)
    expect(shown.frame).toMatchObject({ x: beside.x, y: beside.y + beside.height + 8 })
    expect(view.log.focused).toBeNull()
    expect(view.host.overlay.children.some((child) => child.kind === 'press')).toBe(false)

    trigger.props.onHover(false)
    await wait(150)
    await view.settle()
    expect(layer()).toBeUndefined()

    view.host.backend.focus(trigger)
    view.key('Tab')
    await wait(5)
    await view.settle()
    expect(layer()).toBeDefined()
    expect(view.key('Escape')).toBe(true)
    await view.settle()
    expect(layer()).toBeUndefined()
    view.host.backend.focus(view.find('next'))
    view.key('Tab')
    await wait(5)
    await view.settle()
    expect(layer()).toBeUndefined()

    trigger.props.onPress()
    await view.settle()
    await view.settle()
    expect(layer()).toBeDefined()
    trigger.props.onPress()
    await view.settle()
    expect(layer()).toBeUndefined()

    disabled.value = true
    await view.settle()
    pressLabelled(view, 'About this metric').props.onHover(true)
    await wait(30)
    await view.settle()
    expect(layer()).toBeUndefined()

    const broken = harness()
    await expect(
      broken.mount(() => h(MScreen, () => h(MTooltip, { text: ' ', triggerLabel: 'Help' }))),
    ).rejects.toThrow('Tooltip requires text and a trigger label.')
  })

  it('lists notifications by group and edits the model through the application', async () => {
    const view = harness()
    const items: Ref<MavisNotification[]> = ref([
      {
        id: 'a',
        title: 'Build passed',
        description: 'main is green',
        group: 'Today',
        time: '09:12',
        actionLabel: 'Open',
      },
      { id: 'b', title: 'Invoice paid', group: 'Today', read: true },
      { id: 'c', title: 'Welcome', dismissible: false },
    ])
    const filter = ref<'all' | 'unread'>('all')
    const actions: string[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MNotificationCenter, {
          id: 'inbox',
          label: 'Inbox',
          modelValue: items.value,
          filter: filter.value,
          'onUpdate:modelValue': (value: MavisNotification[]) => {
            items.value = value
          },
          'onUpdate:filter': (value: 'all' | 'unread') => {
            filter.value = value
          },
          onAction: (id: string) => actions.push(id),
        }),
      ),
    )
    const inbox = view.find('inbox')
    expect(inbox.props).toMatchObject({ role: 'group', label: 'Inbox' })
    const texts = textsUnder(inbox)
    expect(texts.indexOf('Today')).toBeLessThan(texts.indexOf('Build passed'))
    expect(texts.indexOf('Invoice paid')).toBeLessThan(texts.indexOf('Notifications'))
    expect(texts).toContain('09:12')
    expect(view.all(inbox).find((node) => node.props.label === 'Unread: 2')?.props.role).toBe('img')

    pressLabelled(view, 'Open').props.onPress()
    pressLabelled(view, 'Mark as read: Build passed').props.onPress()
    await view.settle()
    expect(actions).toEqual(['a'])
    expect(items.value.find((item) => item.id === 'a')!.read).toBe(true)
    expect(view.all(inbox).some((node) => node.props.label === 'Unread: 1')).toBe(true)

    expect(view.all(inbox).some((node) => node.props.label === 'Dismiss: Welcome')).toBe(false)
    pressLabelled(view, 'Dismiss: Invoice paid').props.onPress()
    await view.settle()
    await view.settle()
    expect(items.value.map((item) => item.id)).toEqual(['a', 'c'])
    // The control that was pressed is gone: the keyboard goes to the filter.
    expect(view.log.focused?.props.label).toBe('Unread')

    pressLabelled(view, 'Unread').props.onPress()
    await view.settle()
    expect(filter.value).toBe('unread')
    expect(textsUnder(view.find('inbox'))).toContain('Welcome')
    expect(textsUnder(view.find('inbox'))).not.toContain('Build passed')
    pressLabelled(view, 'Mark all as read').props.onPress()
    await view.settle()
    expect(items.value.every((item) => item.read)).toBe(true)
    expect(textsUnder(view.find('inbox'))).toContain('You are all caught up')
    expect(pressLabelled(view, 'Mark all as read').props.disabled).toBe(true)

    const broken = harness()
    await expect(
      broken.mount(() =>
        h(MScreen, () =>
          h(MNotificationCenter, {
            label: 'Inbox',
            modelValue: [
              { id: 'a', title: 'One' },
              { id: 'a', title: 'Two' },
            ],
          }),
        ),
      ),
    ).rejects.toThrow('NotificationCenter requires unique nonempty IDs.')
  })

  it('refuses an attribute outside the contract and runs the same on Windows', async () => {
    const view = harness()
    await expect(
      view.mount(() => h(MScreen, () => h(MBadge, { text: 1, onTap: () => {} }))),
    ).rejects.toThrow('MBadge does not take onTap on desktop.')
    const windows = harness({ width: 600, height: 400 }, 'windows')
    await windows.mount(() =>
      h(MScreen, () =>
        h(MColumn, { gap: 'sm' }, () => [
          h(MBadge, { id: 'badge', text: 2 }),
          h(MChip, { id: 'chip', label: 'Tag' }),
          h(MProgress, { id: 'progress', label: 'Sync', value: 10 }),
          h(MSkeleton, { id: 'skeleton' }),
          h(MTooltip, { id: 'tip', text: 'Help', triggerLabel: 'More' }),
          h(MNotificationCenter, { id: 'center', label: 'Inbox', modelValue: [] }),
        ]),
      ),
    )
    for (const id of ['badge', 'chip', 'progress', 'skeleton', 'center'])
      expect(windows.find(id).frame!.width).toBeGreaterThan(0)
  })
})
