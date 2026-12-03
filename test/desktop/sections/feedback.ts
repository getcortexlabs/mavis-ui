import assert from 'node:assert/strict'
import { defineComponent, h, ref, type Ref } from 'vue'
import {
  MBadge,
  MButton,
  MChip,
  MColumn,
  MNotificationCenter,
  MProgress,
  MRow,
  MSkeleton,
  MText,
  MToast,
  MTooltip,
  mavis,
  useToast,
  type MavisNotification,
  type NativeNode,
} from '../../../packages/desktop/src/index'
import type { AppKitContext, XamlContext } from './context'

const notice = { title: 'Saved', message: 'Your note is safe on this computer.' }
const help = 'Notifications stay until you close them.'

/** The part of the gallery that shows the feedback family. */
export const Section = defineComponent({
  name: 'FeedbackSection',
  setup() {
    const toast = useToast()
    const chosen = ref(false)
    const status = ref('idle')
    const inbox: Ref<MavisNotification[]> = ref([
      { id: 'build', title: 'Build passed', group: 'Today', time: '09:12', actionLabel: 'Open' },
      { id: 'invoice', title: 'Invoice paid', group: 'Today', read: true },
      { id: 'welcome', title: 'Welcome', description: 'Start with a first note.' },
    ])
    return () =>
      h(MColumn, { id: 'feedback-section', gap: 'md' }, () => [
        h(MRow, { gap: 'sm', align: 'center', wrap: true }, () => [
          h(MBadge, { id: 'feedback-badge', text: 3, tone: 'primary' }),
          h(MBadge, { id: 'feedback-badge-small', text: 'New', size: 'sm', tone: 'success' }),
          h(MBadge, {
            id: 'feedback-badge-live',
            text: 'Live',
            tone: 'danger',
            pulse: true,
            accessibilityLabel: 'Live now',
          }),
        ]),
        h(MRow, { gap: 'sm', wrap: true }, () => [
          h(MChip, {
            id: 'feedback-chip',
            label: 'Design',
            selectable: true,
            removable: true,
            removeLabel: 'Remove Design',
            modelValue: chosen.value,
            'onUpdate:modelValue': (value: boolean) => {
              chosen.value = value
              status.value = value ? 'chip on' : 'chip off'
            },
            onRemove: () => {
              status.value = 'chip removed'
            },
          }),
          h(MChip, { id: 'feedback-chip-plain', label: 'Research', icon: 'tag', tone: 'accent' }),
        ]),
        h(MProgress, { id: 'feedback-progress', label: 'Upload', value: 40 }),
        h(MProgress, {
          id: 'feedback-progress-busy',
          label: 'Sync',
          indeterminate: true,
          tone: 'accent',
          size: 'sm',
        }),
        h(MRow, { gap: 'sm', align: 'center' }, () => [
          h(MSkeleton, { id: 'feedback-skeleton-avatar', width: 40, height: 40, radius: 'full' }),
          h(MColumn, { gap: 'xs', grow: 1, width: 0 }, () => [
            h(MSkeleton, { id: 'feedback-skeleton' }),
            h(MSkeleton, { id: 'feedback-skeleton-shimmer', effect: 'shimmer', width: '60%' }),
          ]),
        ]),
        h(MRow, { id: 'feedback-actions', gap: 'sm', align: 'center' }, () => [
          h(MButton, {
            id: 'feedback-notify',
            text: 'Notify',
            size: 'sm',
            variant: 'secondary',
            onClick: () => toast.show({ ...notice, tone: 'success', duration: 20000 }),
          }),
          h(MTooltip, {
            id: 'feedback-tooltip',
            text: help,
            triggerLabel: 'About notifications',
            delay: 60,
          }),
        ]),
        h(MToast, { controller: toast, closeLabel: 'Close notification', countdown: true }),
        h(MNotificationCenter, {
          id: 'feedback-inbox',
          label: 'Inbox',
          modelValue: inbox.value,
          'onUpdate:modelValue': (value: MavisNotification[]) => {
            inbox.value = value
          },
          onAction: (id: string) => {
            status.value = `opened ${id}`
          },
        }),
        h(MText, { id: 'feedback-status', text: status.value }),
      ])
  },
})

const own = (node: NativeNode) => node.children.filter((child) => child.native)
const notices = (node: NativeNode): NativeNode[] =>
  node.children.flatMap((child) => [
    ...(child.native && child.props.role === 'status' ? [child] : []),
    ...notices(child),
  ])

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const { api, host, find, labelled, frame, textOf, fontOf, settle, delay, pass } = context
  const hex = (color: any) => {
    const tint = api.NSColor.colorWithCGColor(color).colorUsingColorSpace(
      api.NSColorSpace.sRGBColorSpace,
    )
    return `#${[tint.redComponent, tint.greenComponent, tint.blueComponent]
      .map((part: number) =>
        Math.round(part * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
      .toUpperCase()}`
  }
  const status = () => textOf(find('feedback-status'))
  const waitFor = async (expected: string) => {
    for (let attempt = 0; attempt < 40 && status() !== expected; attempt++) await delay(50)
    assert.equal(status(), expected)
  }

  const badge = find('feedback-badge')
  const pill = own(badge).at(-1)!
  assert.equal(hex(pill.native.layer.backgroundColor), mavis.colors.primarySoft)
  // The count is a copy in a layer of its own, where a changed count rolls into the next.
  const count = own(own(pill)[0]!)[0]!
  assert.equal(textOf(count), '3')
  assert.equal(fontOf(count).pointSize, 13)
  assert.ok(frame(badge).width < 60, 'A badge is as wide as its text, not its row')
  assert.equal(fontOf(own(own(own(find('feedback-badge-small')).at(-1)!)[0]!)[0]!).pointSize, 11)
  const live = find('feedback-badge-live')
  assert.equal(String(live.native.accessibilityLabel), 'Live now')
  assert.equal(Number(own(live)[0]!.native.layer.borderWidth), 2)
  pass('Badges take their colours from the tone, stay as wide as their text and can be named')

  const face = labelled('Design')
  assert.equal(String(face.native.accessibilityRole), 'AXCheckBox')
  assert.equal(String(face.native.accessibilitySubrole), 'AXToggle')
  assert.equal(Number(face.native.accessibilityValue), 0)
  assert.equal(hex(find('feedback-chip').native.layer.borderColor), mavis.colors.border)
  assert.ok(frame(face).height >= mavis.control.sm.height)
  face.native.performClick(null)
  await waitFor('chip on')
  assert.equal(Number(face.native.accessibilityValue), 1, 'A selected chip reads as pressed')
  assert.equal(hex(find('feedback-chip').native.layer.borderColor), mavis.colors.primary)
  labelled('Remove Design').native.performClick(null)
  await waitFor('chip removed')
  pass('A selectable chip toggles through a native click, and its remove button acts on its own')

  const track = find('feedback-progress')
  assert.equal(Boolean(track.native.layer.masksToBounds), true)
  assert.equal(String(track.native.accessibilityLabel), 'Upload, 40%')
  const fill = own(track)[0]!
  assert.equal(hex(fill.native.layer.backgroundColor), mavis.colors.primary)
  const scale = Number(fill.native.layer.valueForKeyPath('transform.scale.x'))
  assert.ok(Math.abs(scale - 0.4) < 0.01, `The fill is scaled to the value: ${scale}`)
  const busy = find('feedback-progress-busy')
  const segment = own(busy)[0]!
  assert.ok(Math.abs(frame(segment).width - frame(busy).width * 0.32) <= 1)
  pass('A progress bar scales its fill to the value and moves a segment along a busy track')

  // The loops every renderer shares. Jolt's desktop drivers play finite tracks, so an endless
  // repeat is owned by one native keyframe animation.
  const moving = !api.NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion
  const keyed = (node: NativeNode, key: string) => node.native.layer.animationForKey(`jolt.${key}`)
  const values = (animation: any) =>
    Array.from({ length: Number(animation.values.count) }, (_, index) =>
      Number(animation.values.objectAtIndex(index)),
    )
  if (moving) {
    const travel = keyed(segment, 'transform.translation.x')
    assert.ok(travel, 'The busy segment travels')
    const far = Math.max(...values(travel))
    assert.ok(Math.abs(far - frame(busy).width * 0.84) <= 1, `to the far wall: ${far}`)
    assert.equal(Number(travel.duration), 1.6)
    assert.ok(Number(travel.repeatCount) > 1e9, 'The native track repeats without a JS timer')
    const stretch = values(keyed(segment, 'transform.scale.x'))
    assert.ok(Math.min(...stretch) <= 0.51 && Math.max(...stretch) >= 1.49, `${stretch}`)
    assert.equal(Number(segment.native.layer.anchorPoint.x), 0, 'from its leading edge')
    const pulse = keyed(find('feedback-skeleton'), 'opacity')
    assert.ok(pulse, 'A skeleton pulses')
    assert.ok(Math.abs(Math.min(...values(pulse)) - 0.45) < 0.01)
    const ring = own(find('feedback-badge-live'))[0]!
    const swell = keyed(ring, 'transform.scale.y')
    assert.ok(swell && Math.max(...values(swell)) >= 1.69, 'A live badge sends out a ring')
    const begun = Number(travel.beginTime)
    await delay(1800)
    const next = keyed(segment, 'transform.translation.x')
    assert.ok(next && Number(next.repeatCount) > 1e9, 'The native loop survives its first pass')
    assert.equal(Number(next.beginTime), begun, 'The same Core Animation track repeats')
  } else {
    assert.equal(keyed(segment, 'transform.translation.x'), null)
    assert.equal(Number(find('feedback-skeleton').native.layer.opacity), 1)
  }
  pass('A busy segment, a skeleton pulse and a badge ring loop, one native cycle after another')

  const skeleton = find('feedback-skeleton')
  assert.equal(Boolean(skeleton.native.accessibilityHidden), true)
  assert.equal(hex(skeleton.native.layer.backgroundColor), mavis.colors.border)
  assert.equal(frame(skeleton).height, 16)
  assert.equal(frame(find('feedback-skeleton-avatar')).width, 40)
  const shimmer = find('feedback-skeleton-shimmer')
  assert.equal(Boolean(shimmer.native.layer.masksToBounds), true)
  assert.ok(own(shimmer)[0]!.state?.gradient, 'The shimmer is a gradient band inside the shape')
  pass('Skeletons are hidden from assistive technology and a shimmer sweeps a clipped gradient')

  find('feedback-notify').native.performClick(null)
  await settle()
  await delay(400)
  const card = notices(host.overlay)[0]!
  assert.ok(card, 'The notification is above the screen')
  assert.equal(String(card.native.accessibilityLabel), `${notice.title}. ${notice.message}`)
  const placed = host.frameInWindow(card)
  assert.equal(placed.width, 440)
  assert.ok(Math.abs(placed.x - (900 - 440) / 2) <= 1, 'It is centred in the window')
  const row = placed.y + placed.height / 2
  assert.equal(host.overlay.native.hitTest({ x: 10, y: row }), null, 'Beside it is the screen')
  assert.ok(host.overlay.native.hitTest({ x: placed.x + 40, y: row }), 'It takes the pointer')
  labelled('Close notification').native.performClick(null)
  await settle()
  await delay(400)
  assert.equal(notices(host.overlay).length, 0)
  pass('A notification enters above the screen, takes the pointer only where it is and closes')

  const trigger = labelled('About notifications')
  trigger.native.mouseEntered(null)
  await delay(250)
  await settle()
  const layer = find('feedback-tooltip')
  assert.equal(layer.parent, host.overlay)
  assert.equal(String(layer.native.accessibilityLabel), help)
  const above = host.frameInWindow(layer)
  assert.ok(above.y + above.height <= host.frameInWindow(trigger).y, 'It opens above its button')
  trigger.native.mouseExited(null)
  await delay(300)
  await settle()
  assert.equal(host.find('feedback-tooltip'), undefined)
  const key = (code: number, characters: string) =>
    host.sendEvent(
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
      ),
    )
  const release = host.focusScope(find('feedback-actions'))
  await settle()
  assert.equal(host.backend.focused(), find('feedback-notify'))
  key(48, '\t')
  await delay(100)
  await settle()
  assert.equal(host.backend.focused(), trigger)
  assert.ok(host.find('feedback-tooltip'), 'The keyboard opens it at once')
  key(53, String.fromCharCode(27))
  await settle()
  assert.equal(host.find('feedback-tooltip'), undefined)
  assert.equal(host.backend.focused(), trigger, 'Escape leaves the keyboard on the button')
  release()
  await settle()
  pass('A tooltip opens above its button after the delay and on keyboard focus; Escape closes it')

  assert.ok(labelled('Unread: 2'))
  assert.equal(Number(labelled('All').native.accessibilityValue), 1, 'The chosen filter is pressed')
  assert.equal(Number(labelled('Unread').native.accessibilityValue), 0)
  labelled('Mark as read: Build passed').native.performClick(null)
  await settle()
  assert.ok(labelled('Unread: 1'))
  labelled('Open').native.performClick(null)
  await waitFor('opened build')
  labelled('Dismiss: Invoice paid').native.performClick(null)
  await settle()
  await delay(100)
  assert.equal(host.backend.focused(), labelled('Unread'))
  assert.equal(
    [...host.nodes].some((node) => node.props.label === 'Dismiss: Invoice paid'),
    false,
  )
  pass('The notification center edits its model through native buttons and keeps the keyboard')
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const { host, find, labelled, click, settle, delay, check } = context
  const channels = (value: string) =>
    [1, 3, 5].map((index) => Number.parseInt(value.slice(index, index + 2), 16))
  const colour = (brush: any) => [
    Number(brush.Color.R),
    Number(brush.Color.G),
    Number(brush.Color.B),
  ]
  const status = () => String(find('feedback-status').native.Text)
  const waitFor = async (expected: string) => {
    for (let attempt = 0; attempt < 40 && status() !== expected; attempt++) await delay(50)
    assert.equal(status(), expected)
  }

  await check('Badges take their colours from the tone and stay as wide as their text', () => {
    const badge = find('feedback-badge')
    const pill = own(badge).at(-1)!
    assert.deepEqual(colour(pill.state.decoration.Background), channels(mavis.colors.primarySoft))
    assert.equal(String(own(own(pill)[0]!)[0]!.native.Text), '3')
    assert.ok(badge.applied!.width < 60)
    const ring = own(find('feedback-badge-live'))[0]!
    assert.equal(Number(ring.state.decoration.BorderThickness.Left), 2)
  })
  await check('A selectable chip toggles through its control and removes on its own', async () => {
    const border = () => colour(find('feedback-chip').state.decoration.BorderBrush)
    assert.deepEqual(border(), channels(mavis.colors.border))
    await click(labelled('Design'))
    await waitFor('chip on')
    assert.deepEqual(border(), channels(mavis.colors.primary))
    await click(labelled('Remove Design'))
    await waitFor('chip removed')
  })
  await check('A progress bar fills to its value and a busy one moves a segment', () => {
    const fill = own(find('feedback-progress'))[0]!
    assert.deepEqual(colour(fill.state.decoration.Background), channels(mavis.colors.primary))
    const busy = find('feedback-progress-busy')
    assert.ok(Math.abs(own(busy)[0]!.applied!.width - busy.applied!.width * 0.32) <= 1)
  })
  await check('Skeletons pulse instead of sweeping, which needs a clip Windows lacks', () => {
    const skeleton = find('feedback-skeleton')
    assert.deepEqual(colour(skeleton.state.decoration.Background), channels(mavis.colors.border))
    assert.equal(skeleton.applied!.height, 16)
    assert.equal(own(find('feedback-skeleton-shimmer')).length, 0)
  })
  await check('A notification enters above the screen and closes from its button', async () => {
    await click(find('feedback-notify'))
    await delay(400)
    const card = notices(host.overlay)[0]!
    assert.ok(card, 'The notification is above the screen')
    assert.equal(
      card.applied!.width,
      440,
      `card ${card.applied!.width} in ${card.parent?.applied?.width} (${card.parent?.kind}), viewport ${host.backend.viewport().width}`,
    )
    await click(labelled('Close notification'))
    await delay(400)
    assert.equal(notices(host.overlay).length, 0)
  })
  await check('A tooltip opens above its button while the pointer is over it', async () => {
    const trigger = labelled('About notifications')
    trigger.props.onHover(true)
    await delay(250)
    await settle()
    const layer = find('feedback-tooltip')
    assert.equal(layer.parent, host.overlay)
    const above = host.frameInWindow(layer)
    assert.ok(above.y + above.height <= host.frameInWindow(trigger).y)
    trigger.props.onHover(false)
    await delay(300)
    await settle()
    assert.equal(host.find('feedback-tooltip'), undefined)
  })
  await check('The notification center edits its model through its buttons', async () => {
    assert.ok(labelled('Unread: 2'))
    await click(labelled('Mark as read: Build passed'))
    assert.ok(labelled('Unread: 1'))
    await click(labelled('Dismiss: Invoice paid'))
    await delay(100)
    assert.equal(host.backend.focused(), labelled('Unread'))
  })
}
