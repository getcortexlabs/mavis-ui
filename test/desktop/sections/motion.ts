import { defineComponent, h, ref } from 'vue'
import {
  MAnimatedText,
  MButton,
  MColumn,
  MConfetti,
  MGradientBackground,
  MMarquee,
  MNumberFlow,
  MParticleField,
  MRow,
  MText,
} from '../../../packages/desktop/src/index'
import type { AppKitContext, XamlContext } from './context'

/** The part of the gallery that shows the motion family. */
export const Section = defineComponent({
  name: 'MotionSection',
  setup() {
    // The effects wait for the checks to start them, so a gallery left mounted stays quiet.
    const active = ref(false)
    const visitors = ref(1234)
    const celebrate = ref(0)
    const outcome = ref('no burst')
    return () =>
      h(MColumn, { id: 'motion-section', gap: 'md' }, () => [
        h(MAnimatedText, {
          id: 'motion-headline',
          text: 'Every word lands in turn',
          variant: 'heading',
          duration: 300,
          stagger: 20,
        }),
        h(MRow, { gap: 'md', align: 'center' }, () => [
          h(MNumberFlow, {
            id: 'motion-visitors',
            value: visitors.value,
            label: 'Visitors',
            variant: 'heading',
            duration: 300,
            trend: true,
          }),
          h(MButton, {
            id: 'motion-more',
            text: 'Add visitors',
            size: 'sm',
            onClick: () => {
              visitors.value += 111
            },
          }),
        ]),
        h(MMarquee, {
          id: 'motion-marquee',
          label: 'Small reminders',
          autoplay: true,
          speed: 60,
          itemWidth: 120,
          items: [
            { id: 'water', label: 'Drink water' },
            { id: 'stretch', label: 'Stretch' },
            { id: 'window', label: 'Look away' },
          ],
        }),
        h(MRow, { gap: 'md', align: 'center' }, () => [
          h(
            MConfetti,
            {
              id: 'motion-confetti',
              trigger: celebrate.value,
              count: 12,
              onBurst: () => {
                outcome.value = 'burst'
              },
              onSkipped: (reason: string) => {
                outcome.value = reason
              },
            },
            () =>
              h(MButton, {
                id: 'motion-celebrate',
                text: 'Celebrate',
                size: 'sm',
                onClick: () => {
                  celebrate.value++
                },
              }),
          ),
          h(MText, { id: 'motion-outcome', text: outcome.value }),
        ]),
        h(
          MGradientBackground,
          { id: 'motion-gradient', height: 72, active: active.value, duration: 2000, angle: 90 },
          () =>
            h(MColumn, { padding: 'md' }, () =>
              h(MText, { text: 'A slow gradient', tone: 'onPrimary' }),
            ),
        ),
        h(MParticleField, {
          id: 'motion-particles',
          height: 72,
          active: active.value,
          density: 24,
          lifetime: 1200,
          speed: 40,
          size: 4,
        }),
        h(MButton, {
          id: 'motion-effects',
          text: active.value ? 'Stop the effects' : 'Start the effects',
          size: 'sm',
          variant: 'secondary',
          onClick: () => {
            active.value = !active.value
          },
        }),
      ])
  },
})

const confetti = (host: { overlay: { children: { kind: string }[] } }) =>
  host.overlay.children.filter((child) => child.kind === 'view').length

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const assert: AppKitContext['assert'] = context.assert
  const { find, textOf, settle, delay, pass, host } = context
  // A hosted runner may reduce motion; these checks are about the motion, so the app asks for it.
  host.setReducedMotion(false)
  await settle()
  // The Jolt drivers still settle at once when the system reduces motion, as on a hosted runner;
  // then only the end of each movement can be checked.
  const moving = !context.api.NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion
  const headline = find('motion-headline')
  assert.equal(String(headline.native.accessibilityLabel), 'Every word lands in turn')
  const words = headline.children.filter((child) => child.kind === 'text')
  assert.deepEqual(
    words.map((word) => textOf(word)),
    ['Every', 'word', 'lands', 'in', 'turn'],
  )
  assert.ok(words.every((word) => word.native.accessibilityHidden))
  assert.ok(words.every((word) => Number(word.native.layer.opacity) === 1))
  pass('Animated text lands word by word on its own fields and is read as one line')

  const visitors = find('motion-visitors')
  assert.equal(textOf(visitors), '1,234')
  find('motion-more').native.performClick(null)
  await settle()
  assert.equal(textOf(visitors), '1,345')
  assert.equal(String(visitors.native.accessibilityLabel), 'Visitors: 1,345')
  // The roll starts from the pose below, not from where the number was before.
  const roll = visitors.native.layer.animationForKey('jolt.transform.translation.y')
  if (moving) {
    assert.ok(roll, 'The new value rolls in')
    assert.ok(Number(roll.values.objectAtIndex(0)) > 0, `from below: ${String(roll.values)}`)
  }
  await delay(500)
  assert.equal(Number(visitors.native.layer.opacity), 1)
  assert.equal(Number(visitors.native.layer.valueForKeyPath('transform.translation.y')), 0)
  pass('A number rolls into its new value and takes the name of it')

  const more = find('motion-more').native
  const scale = () => Number(more.layer.valueForKeyPath('transform.scale.x'))
  more.pressChange(true)
  await delay(400)
  assert.ok(Math.abs(scale() - 0.97) < 0.005, `A pressed button scales down: ${scale()}`)
  more.pressChange(false)
  await delay(800)
  assert.ok(Math.abs(scale() - 1) < 0.005, `and springs back: ${scale()}`)
  pass('A pressed button scales down with the theme and springs back on release')

  const key = 'jolt.transform.translation.x'
  const strip = find('motion-marquee-track').native.layer
  for (let attempt = 0; moving && attempt < 40 && !strip.animationForKey(key); attempt++)
    await delay(25)
  if (moving) assert.ok(strip.animationForKey(key), 'The marquee strip moves')
  const viewport = find('motion-marquee-viewport').native
  assert.equal(viewport.layer.masksToBounds, true)
  viewport.mouseEntered(null)
  await settle()
  assert.equal(strip.animationForKey(key), null, 'and holds still under the pointer')
  viewport.mouseExited(null)
  await settle()
  if (moving) assert.ok(strip.animationForKey(key), 'and moves on when the pointer leaves')
  pass('A marquee strip moves in a clipped row and holds still under the pointer')

  const before = confetti(host)
  find('motion-celebrate').native.performClick(null)
  await settle()
  assert.equal(textOf(find('motion-outcome')), 'burst')
  assert.equal(confetti(host), before + 12)
  const piece = host.overlay.children.filter((child) => child.kind === 'view').at(-1)!
  if (moving)
    assert.ok(piece.native.layer.animationForKey('jolt.transform.rotation.z'), 'Confetti spins')
  assert.equal(piece.native.hitTest({ x: 1, y: 1 }), null, 'and lets the pointer through')
  await delay(2200)
  assert.equal(confetti(host), before)
  pass('Confetti bursts above the window and is released when it lands')

  const gradient = find('motion-gradient')
  const start = () => String(gradient.state.gradient.startPoint.x)
  const first = start()
  find('motion-effects').native.performClick(null)
  await settle()
  await delay(400)
  assert.notEqual(start(), first, 'The gradient turns')
  const field = find('motion-particles')
  const sparks = () => field.children.filter((child) => child.kind === 'view')
  for (let attempt = 0; attempt < 20 && !sparks().length; attempt++) await delay(50)
  assert.ok(sparks().length > 0, 'Particles rise from the bottom of the field')
  if (moving) assert.ok(sparks()[0]!.native.layer.animationForKey('jolt.opacity'), 'and fade')
  find('motion-effects').native.performClick(null)
  await settle()
  assert.equal(sparks().length, 0)
  const still = start()
  await delay(300)
  assert.equal(start(), still)
  pass('A gradient turns and a particle field emits until they are stopped')
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const assert: XamlContext['assert'] = context.assert
  const { find, caption, click, delay, host, check } = context
  // A hosted runner may reduce motion; these checks are about the motion, so the app asks for it.
  host.setReducedMotion(false)
  await delay(300)
  await check('Animated text lands word by word and is read as one line', () => {
    const headline = find('motion-headline')
    const words = headline.children.filter((child) => child.kind === 'text')
    assert.deepEqual(
      words.map((word) => String(word.native.Text)),
      ['Every', 'word', 'lands', 'in', 'turn'],
    )
    assert.equal(headline.props.label, 'Every word lands in turn')
  })
  await check('A number takes its new value', async () => {
    await click(find('motion-more'))
    assert.equal(String(find('motion-visitors').native.Text), '1,345')
  })
  await check(
    'A pressed button scales down with the theme and springs back on release',
    async () => {
      // Read from the transform the driver animates, as the window presents it.
      const more = find('motion-more')
      const scale = () => Number(more.native.RenderTransform?.ScaleX ?? 1)
      more.state.grid.PointerPressed(null, {})
      await delay(400)
      assert.ok(Math.abs(scale() - 0.97) < 0.005, `A pressed button scales down: ${scale()}`)
      more.native.PointerCaptureLost(null, {})
      await delay(800)
      assert.ok(Math.abs(scale() - 1) < 0.005, `and springs back: ${scale()}`)
    },
  )
  await check('A marquee lays its cards out in a row with a play control', () => {
    assert.ok(find('motion-marquee-track').children.length >= 3)
    assert.equal(caption(find('motion-marquee-toggle')), 'Pause motion')
  })
  await check('Confetti bursts above the window and is released', async () => {
    const before = confetti(host)
    await click(find('motion-celebrate'))
    assert.equal(confetti(host), before + 12)
    await delay(2200)
    assert.equal(confetti(host), before)
  })
  await check('A gradient and a particle field run until they are stopped', async () => {
    assert.equal(host.visible(), true, 'A window that is shown can be seen')
    const fill = find('motion-gradient').state.decoration.Background
    assert.equal(Number(fill.GradientStops.Size), 3)
    await click(find('motion-effects'))
    const field = find('motion-particles')
    const sparks = () => field.children.filter((child) => child.kind === 'view')
    for (let attempt = 0; attempt < 20 && !sparks().length; attempt++) await delay(50)
    assert.ok(sparks().length > 0)
    await click(find('motion-effects'))
    assert.equal(sparks().length, 0)
  })
}
