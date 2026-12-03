import { defineComponent, h, markRaw, onBeforeUnmount, ref } from 'vue'
import {
  createMotionRegion,
  createMotionSurface,
  whenMotionAvailable,
} from '@getcortexlabs/mavis-core/experimental'
import {
  MBox,
  MButton,
  MColumn,
  MRow,
  MText,
  type NativeNode,
} from '../../../packages/desktop/src/index'
import { desktopValues } from '../../../packages/desktop/src/motion-values'
import type { AppKitContext, XamlContext } from './context'

const stops = ['Lisbon', 'Porto', 'Coimbra', 'Faro']

/** A column of keyed stops that arrive in turn, glide when they change places and leave. */
export const Section = defineComponent({
  name: 'RegionSection',
  setup() {
    const region = markRaw(createMotionRegion())
    const surfaces = new Map(stops.map((stop) => [stop, markRaw(createMotionSurface())]))
    const shown = ref(false)
    const order = ref([...stops])
    const stop = whenMotionAvailable([region, ...surfaces.values()], () => {
      const entering = region.viewportEnter([...surfaces.values()])
      return () => entering.dispose()
    })
    onBeforeUnmount(stop)
    const change = (next: string[]) =>
      region.animateLayout(
        () => {
          order.value = next
        },
        { exit: 'fadeOut' },
      )
    return () =>
      h(MColumn, { id: 'region-section', gap: 'md' }, () => [
        h(MText, { text: 'Arriving in sequence', variant: 'heading', as: 'h2' }),
        h(MRow, { gap: 'sm' }, () => [
          h(MButton, {
            id: 'region-show',
            text: 'Show the stops',
            size: 'sm',
            onClick: () => {
              shown.value = true
            },
          }),
          h(MButton, {
            id: 'region-reverse',
            text: 'Reverse',
            size: 'sm',
            variant: 'secondary',
            onClick: () => change([...order.value].reverse()),
          }),
          h(MButton, {
            id: 'region-drop',
            text: 'Drop the first',
            size: 'sm',
            variant: 'secondary',
            onClick: () => change(order.value.slice(1)),
          }),
        ]),
        shown.value
          ? h(MColumn, { id: 'region-stops', gap: 'sm', motionRegion: region }, () =>
              order.value.map((name) =>
                h(
                  MBox,
                  {
                    key: name,
                    id: `region-${name}`,
                    height: 40,
                    radius: 'md',
                    backgroundColor: '#E8EEF6',
                    paddingX: 'md',
                    motionSurface: surfaces.get(name),
                  },
                  () => h(MRow, { align: 'center' }, () => h(MText, { text: name })),
                ),
              ),
            )
          : null,
      ])
  },
})

const rows = (find: (id: string) => NativeNode, names = stops) =>
  names.map((name) => find(`region-${name}`))

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const assert: AppKitContext['assert'] = context.assert
  const { api, find, settle, delay, pass, host } = context
  host.setReducedMotion(false)
  // The Jolt drivers settle at once when the system reduces motion, as on a hosted runner; then
  // only the end of each movement can be checked.
  const moving = !api.NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion
  // Bring the section to the top of the window, so the stops arrive in view.
  const screen = find('gallery')
  const section = host.frameInWindow(find('region-section'))
  host.backend.scrollTo(screen, 0, host.backend.scrollOffset(screen).y + section.y)
  await settle()
  find('region-show').native.performClick(null)
  await settle()
  const boxes = rows(find)
  const opacity = (node: NativeNode) => node.native.layer.animationForKey('jolt.opacity')
  if (moving) {
    boxes.forEach((box, index) => {
      const fade = opacity(box)
      assert.ok(fade, `Stop ${index + 1} fades in`)
      const delay = index * 70
      // The delay is part of the track: it holds the first keyframe, then plays 450 ms.
      assert.ok(
        Math.abs(Number(fade.duration) - (450 + delay) / 1000) < 0.001,
        `Stop ${index + 1} waits ${delay} ms: ${Number(fade.duration)}`,
      )
      assert.equal(Number(fade.values.objectAtIndex(0)), 0)
      if (index)
        assert.ok(
          Math.abs(Number(fade.keyTimes.objectAtIndex(1)) - delay / (450 + delay)) < 0.001,
          'and is still while it waits',
        )
      const rise = box.native.layer.animationForKey('jolt.transform.translation.y')
      assert.equal(Number(rise.values.objectAtIndex(0)), 20, 'and rises from below')
    })
    await delay(120)
    const presented = boxes.map((box) =>
      Number((box.native.layer.presentationLayer() ?? box.native.layer).opacity),
    )
    assert.ok(
      presented[0]! > presented[3]!,
      `The first stop is further along than the last: ${presented.join(', ')}`,
    )
  }
  await delay(900)
  for (const box of boxes) {
    assert.equal(Number(box.native.layer.opacity), 1)
    assert.equal(Number(box.native.layer.valueForKeyPath('transform.translation.y')), 0)
  }
  pass('Keyed stops of a column arrive in turn as they come into the window')

  const tops = boxes.map((box) => host.frameInWindow(box).y)
  find('region-reverse').native.performClick(null)
  await settle()
  const reversed = rows(find, [...stops].reverse())
  assert.deepEqual(
    reversed.map((box) => host.frameInWindow(box).y),
    tops,
    'The stops change places',
  )
  if (moving) {
    const glide = boxes[0]!.native.layer.animationForKey('jolt.transform.translation.y')
    assert.ok(glide, 'The first stop glides to its new place')
    const values = glide.values
    assert.equal(
      Math.round(Number(values.objectAtIndex(0))),
      Math.round(tops[0]! - tops[3]!),
      'from where it was',
    )
    assert.equal(Number(values.objectAtIndex(Number(values.count) - 1)), 0)
  }
  await delay(700)
  for (const box of boxes)
    assert.equal(Number(box.native.layer.valueForKeyPath('transform.translation.y')), 0)
  pass('A keyed child glides from its previous frame to its new one')

  const leaving = find('region-Faro')
  const view = leaving.native
  find('region-drop').native.performClick(null)
  await settle()
  assert.equal(host.find('region-Faro'), undefined, 'The dropped stop leaves the layout')
  if (moving) {
    assert.ok(view.superview, 'and stays on screen while it fades')
    assert.ok(opacity(leaving), 'It fades out')
    const middle = { x: view.frame.origin.x + 10, y: view.frame.origin.y + 10 }
    assert.equal(view.hitTest(middle), null, 'and takes no pointer')
    assert.equal(view.accessibilityHidden, true, 'and is not read')
  }
  await delay(700)
  assert.equal(view.superview, null, 'It is removed once it has left')
  assert.equal(host.nodes.has(leaving), false)
  pass('A removed keyed child fades out where it was, out of reach, and is then released')
  const values = desktopValues(host, find('region-Lisbon'))
  const value = values.motionValue!(0)
  const follower = values.springValue!(value, { stiffness: 120, damping: 16 })
  try {
    value.set(20)
    const window = find('region-Lisbon').native.window
    const visible = Boolean(
      window.visible &&
      !window.miniaturized &&
      Number(window.occlusionState) & 2 &&
      !api.NSApplication.sharedApplication.hidden,
    )
    if (moving) {
      await delay(80)
      if (visible) {
        assert.ok(
          follower.get() > 0 && follower.get() < 20,
          'The AppKit spring traverses an intermediate value',
        )
        assert.ok(follower.getVelocity() > 0, 'AppKit reports the velocity of a moving spring')
      } else {
        assert.equal(follower.get(), 0, 'An occluded AppKit window holds its spring')
        assert.equal(follower.getVelocity(), 0)
      }
    }
    follower.stop()
    const held = follower.get()
    value.set(40)
    assert.equal(follower.get(), held)
    follower.jump()
    assert.equal(follower.get(), 40)
    assert.equal(follower.paused, true)
    follower.resume()
    host.setReducedMotion(true)
    value.set(60)
    assert.equal(follower.get(), 60)
    pass('A window-owned AppKit spring holds, jumps and settles under reduced motion')
  } finally {
    follower.dispose()
    value.dispose()
  }
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const assert: XamlContext['assert'] = context.assert
  const { find, click, delay, host, check } = context
  host.setReducedMotion(false)
  await check('Keyed stops of a column arrive and rest in place', async () => {
    const screen = find('gallery')
    const section = host.frameInWindow(find('region-section'))
    host.backend.scrollTo(screen, 0, host.backend.scrollOffset(screen).y + section.y)
    await click(find('region-show'))
    await delay(900)
    for (const box of rows(find)) {
      assert.equal(Number(box.native.Opacity), 1)
      assert.equal(Number(box.native.RenderTransform?.TranslateY ?? 0), 0)
    }
  })
  await check('Keyed stops change places and rest at their new frames', async () => {
    const tops = rows(find).map((box) => box.frame!.y)
    await click(find('region-reverse'))
    await delay(700)
    const reversed = rows(find, [...stops].reverse())
    assert.deepEqual(
      reversed.map((box) => box.frame!.y),
      tops,
    )
    for (const box of reversed) assert.equal(Number(box.native.RenderTransform?.TranslateY ?? 0), 0)
  })
  await check('A dropped stop leaves and is released', async () => {
    const leaving = find('region-Faro')
    await click(find('region-drop'))
    await delay(700)
    assert.equal(host.find('region-Faro'), undefined)
    assert.equal(host.nodes.has(leaving), false)
  })
}
