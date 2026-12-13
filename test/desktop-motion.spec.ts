import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import {
  MAnimatedText,
  MConfetti,
  MGradientBackground,
  MMarquee,
  MNumberFlow,
  MParticleField,
  MScreen,
  iconGlyph,
  mavis,
  type NativeNode,
} from '../packages/desktop/src/index'
import { harness } from './desktop-harness'

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

/** Drivers whose movements run until they are cancelled, as a long one does on a real host. */
function endless(view: ReturnType<typeof harness>) {
  const calls: {
    node: NativeNode
    property: string
    to: number
    instant: boolean
    cancelled: boolean
    paused: boolean
  }[] = []
  view.host.backend.motion = (node) => ({
    animate(
      target: string | Record<string, number | readonly (number | null)[]>,
      ...rest: unknown[]
    ) {
      const grouped = typeof target !== 'string'
      const options = (grouped ? rest[0] : rest[1]) as { reducedMotion?: boolean } | undefined
      const values = grouped ? target : { [target]: rest[0] as number }
      const instant = Boolean(options?.reducedMotion)
      const made = Object.entries(values).flatMap(([key, value]) =>
        (key === 'scale' ? ['scaleX', 'scaleY'] : [key]).map((property) => ({
          node,
          property,
          to: (Array.isArray(value) ? value.at(-1) : value) as number,
          instant,
          cancelled: false,
          paused: false,
        })),
      )
      calls.push(...made)
      return {
        finished: instant ? Promise.resolve(true) : new Promise<boolean>(() => {}),
        get paused() {
          return made.some((call) => call.paused)
        },
        pause() {
          for (const call of made) call.paused = true
        },
        play() {
          for (const call of made) call.paused = false
        },
        cancel() {
          for (const call of made) call.cancelled = true
        },
      }
    },
    configure() {},
    dispose() {},
  })
  return calls
}

describe('desktop motion family', () => {
  it('lifts a line softly around its centre once its last word lands', async () => {
    vi.useFakeTimers()
    try {
      const view = harness()
      const mounted = view.mount(() =>
        h(MScreen, () =>
          h(MAnimatedText, { id: 'line', text: 'It lands', stagger: 5, settle: true }),
        ),
      )
      await vi.advanceTimersByTimeAsync(0)
      await mounted
      const line = view.find('line')
      const lift = () =>
        view.log.animations
          .filter((entry) => entry.node === line && entry.property === 'scaleX')
          .map((entry) => entry.to)
      expect(lift()).toEqual([])
      await vi.advanceTimersByTimeAsync(80)
      expect(lift()).toEqual([1, expect.closeTo(1.042, 3), 1])
    } finally {
      vi.useRealTimers()
    }
  })

  it('poses every word of an animated text and lets them land in turn', async () => {
    const view = harness()
    const text = ref('Every word lands')
    const shown = ref<{ replay(): void }>()
    await view.mount(() =>
      h(MScreen, () =>
        h(MAnimatedText, { ref: shown, id: 'line', text: text.value, stagger: 10, delay: 5 }),
      ),
    )
    const line = view.find('line')
    const words = line.children.filter((child) => child.kind === 'text')
    expect(line.props.label).toBe('Every word lands')
    expect(words.map((word) => [word.props.text, word.props.accessibilityHidden])).toEqual([
      ['Every', true],
      ['word', true],
      ['lands', true],
    ])
    const moves = () =>
      view.log.animations
        .filter((entry) => words.includes(entry.node))
        .map((entry) => [words.indexOf(entry.node), entry.property, entry.to])
    expect(moves()).toEqual(
      words.flatMap((_, index) => [
        [index, 'opacity', 0],
        [index, 'y', 16],
      ]),
    )
    await wait(80)
    expect(moves().slice(6)).toEqual(
      words.flatMap((_, index) => [
        [index, 'opacity', 1],
        [index, 'y', 0],
      ]),
    )
    view.log.animations.length = 0
    shown.value!.replay()
    expect(moves().length).toBe(6)
    view.host.setReducedMotion(true)
    await view.settle()
    expect(view.find('line').kind).toBe('text')
    expect(view.find('line').props.text).toBe('Every word lands')
    await expect(
      harness().mount(() => h(MScreen, () => h(MAnimatedText, { text: 'Hi', tooltip: 'No' }))),
    ).rejects.toThrow('MAnimatedText does not take tooltip on desktop')
  })

  it('rolls a number into its new value and says which way it went', async () => {
    const view = harness()
    const value = ref(1234.5)
    await view.mount(() =>
      h(MScreen, () =>
        h(MNumberFlow, {
          id: 'total',
          value: value.value,
          label: 'Total',
          trend: true,
          announce: true,
          format: { style: 'currency', currency: 'usd' },
        }),
      ),
    )
    const total = view.find('total')
    expect(total.props).toMatchObject({ text: '$1,234.50', label: 'Total: $1,234.50' })
    value.value = 10
    await view.settle()
    expect(total.props.text).toBe('$10.00')
    expect(view.log.announcements).toEqual(['Total: $10.00'])
    const offset = Math.round(mavis.typography.title.fontSize * 0.6)
    const moves = () =>
      view.log.animations
        .filter((entry) => entry.node === total)
        .map((entry) => [entry.property, entry.to])
    expect(moves()).toEqual([
      ['opacity', 0],
      ['y', -offset],
      ['opacity', 1],
      ['y', 0],
    ])
    expect(view.all().some((node) => node.props.text === iconGlyph('trending-down'))).toBe(true)
  })

  it('moves a marquee strip, holds it under the pointer and stills it under reduced motion', async () => {
    const view = harness()
    const calls = endless(view)
    const paused = ref(false)
    const items = [
      { id: 1, label: 'Water' },
      { id: 2, label: 'Stretch' },
    ]
    await view.mount(() =>
      h(MScreen, () =>
        h(MMarquee, {
          id: 'strip',
          label: 'Reminders',
          items,
          autoplay: true,
          paused: paused.value,
          itemWidth: 100,
          gap: 10,
          'onUpdate:paused': (value: boolean) => {
            paused.value = value
          },
        }),
      ),
    )
    await wait(60)
    const track = view.find('strip-track')
    // The strip starts on mount and starts over once the first layout gives it more copies.
    const live = () =>
      calls.filter(
        (call) => call.node === track && !call.instant && !call.cancelled && !call.paused,
      )
    expect(live().map((call) => call.to)).toEqual([-220])
    expect(track.props.width).toBeGreaterThanOrEqual(440)
    expect(view.find('strip').props).toMatchObject({ label: 'Reminders', role: 'group' })
    // The pointer holds the one endless loop where it is, and letting go goes on with it.
    const [loop] = live()
    const count = calls.length
    view.find('strip-viewport').props.onHover(true)
    await view.settle()
    expect(live()).toHaveLength(0)
    expect(loop).toMatchObject({ paused: true, cancelled: false })
    view.find('strip-viewport').props.onHover(false)
    await view.settle()
    expect(live()).toEqual([loop])
    expect(calls).toHaveLength(count)
    view.find('strip-toggle').props.onPress()
    await view.settle()
    expect(paused.value).toBe(true)
    expect(live()).toHaveLength(0)
    view.host.setReducedMotion(true)
    await view.settle()
    expect(view.find('strip-track').props.wrap).toBe(true)
    expect(view.find('strip-track').props.width).toBeUndefined()
    expect(view.find('strip-toggle').props.disabled).toBe(true)
    expect(view.texts().filter((text) => text === 'Water')).toHaveLength(1)
  })

  it('bursts confetti above the window on a new trigger and lets go of it', async () => {
    const view = harness()
    const trigger = ref(0)
    const events: string[] = []
    const confetti = ref<{ stop(): void }>()
    const app = await view.mount(() =>
      h(MScreen, () =>
        h(MConfetti, {
          ref: confetti,
          id: 'party',
          trigger: trigger.value,
          count: 12,
          onBurst: () => events.push('burst'),
          onSkipped: (reason: string) => events.push(reason),
        }),
      ),
    )
    const pieces = () => view.host.overlay.children.filter((child) => child.kind === 'view')
    expect(pieces()).toHaveLength(0)
    trigger.value++
    await view.settle()
    expect(events).toEqual(['burst'])
    expect(pieces()).toHaveLength(12)
    expect(pieces()[0]!.props).toMatchObject({ passthrough: true, accessibilityHidden: true })
    const piece = pieces()[0]!
    expect(
      view.log.animations.filter((entry) => entry.node === piece).map((entry) => entry.property),
    ).toEqual(expect.arrayContaining(['x', 'rotate', 'y', 'opacity']))
    confetti.value!.stop()
    await view.settle()
    expect(pieces()).toHaveLength(0)
    view.host.setReducedMotion(true)
    trigger.value++
    await view.settle()
    expect(events).toEqual(['burst', 'reduced-motion'])
    expect(pieces()).toHaveLength(0)
    view.host.setReducedMotion(null)
    trigger.value++
    await view.settle()
    expect(pieces()).toHaveLength(12)
    app.unmount()
    // The empty overlay leaves with the app: only the window's root is left.
    expect(view.host.nodes.size).toBe(1)
  })

  it('emits particles while active and clears them when it stops', async () => {
    const view = harness()
    const active = ref(true)
    await view.mount(() =>
      h(MScreen, () =>
        h(MParticleField, {
          id: 'field',
          active: active.value,
          density: 20,
          lifetime: 400,
          shape: 'ring',
          height: 120,
        }),
      ),
    )
    const field = view.find('field')
    expect(field.props).toMatchObject({ height: 120, clip: true, backgroundColor: '#202A32' })
    await wait(560)
    const sparks = () => field.children.filter((child) => child.kind === 'view')
    expect(sparks().length).toBeGreaterThan(0)
    expect(sparks()[0]!.props).toMatchObject({ alignSelf: 'end', borderWidth: 1 })
    expect(
      view.log.animations.filter((entry) => entry.node === sparks()[0]).map((entry) => entry.to),
    ).toEqual([expect.any(Number), expect.any(Number), 0])
    active.value = false
    await view.settle()
    expect(sparks()).toHaveLength(0)
    await wait(300)
    expect(sparks()).toHaveLength(0)
  })

  it('stops the marquee, particles and gradient while the window is hidden', async () => {
    const view = harness()
    const calls = endless(view)
    await view.mount(() =>
      h(MScreen, () => [
        h(MMarquee, {
          id: 'strip',
          label: 'Reminders',
          items: [
            { id: 1, label: 'Water' },
            { id: 2, label: 'Stretch' },
          ],
          autoplay: true,
          itemWidth: 100,
          gap: 10,
        }),
        h(MParticleField, { id: 'field', active: true, density: 20, lifetime: 400, height: 120 }),
        h(MGradientBackground, {
          id: 'glow',
          colors: ['#112233', '#445566'],
          angle: 90,
          active: true,
          duration: 1000,
          height: 60,
        }),
      ]),
    )
    await wait(260)
    const track = view.find('strip-track')
    const live = () =>
      calls.filter(
        (call) => call.node === track && !call.instant && !call.cancelled && !call.paused,
      )
    const field = view.find('field')
    const sparks = () => field.children.filter((child) => child.kind === 'view')
    const glow = view.find('glow')
    expect(live()).toHaveLength(1)
    expect(sparks().length).toBeGreaterThan(0)
    expect(glow.props.gradient.angle).toBeGreaterThan(90)
    const started = calls.length
    await view.visible(false)
    const angle = glow.props.gradient.angle
    expect(live()).toHaveLength(0)
    expect(sparks()).toHaveLength(0)
    await wait(260)
    expect(calls.slice(started).filter((call) => call.node === track && !call.instant)).toEqual([])
    expect(sparks()).toHaveLength(0)
    expect(glow.props.gradient.angle).toBe(angle)
    await view.visible(true)
    await wait(260)
    expect(live()).toHaveLength(1)
    expect(calls.slice(started).filter((call) => call.node === track && !call.instant)).toEqual([])
    expect(sparks().length).toBeGreaterThan(0)
    expect(glow.props.gradient.angle).toBeGreaterThan(angle)
  })

  it('does not play a particle burst again when the window shows', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, () =>
        h(MParticleField, {
          id: 'field',
          active: true,
          density: 20,
          lifetime: 200,
          duration: 1000,
          height: 120,
        }),
      ),
    )
    await wait(300)
    const field = view.find('field')
    const sparks = () => field.children.filter((child) => child.kind === 'view')
    expect(sparks().length).toBeGreaterThan(0)
    await view.visible(false)
    await view.visible(true)
    await wait(300)
    expect(sparks()).toHaveLength(0)
  })

  it('turns a gradient while active and holds it under reduced motion', async () => {
    const view = harness()
    const colors = ['#112233', '#445566', '#778899']
    const shown = ref(true)
    await view.mount(
      defineComponent(
        () => () =>
          h(MScreen, () =>
            shown.value
              ? h(MGradientBackground, {
                  id: 'glow',
                  colors,
                  angle: 90,
                  active: true,
                  duration: 1000,
                  height: 60,
                })
              : null,
          ),
      ),
    )
    const glow = view.find('glow')
    expect(glow.props).toMatchObject({ height: 60, backgroundColor: '#112233', clip: true })
    expect(glow.props.gradient.colors).toEqual(colors)
    await wait(260)
    expect(glow.props.gradient.angle).toBeGreaterThan(90)
    view.host.setReducedMotion(true)
    await view.settle()
    expect(glow.props.gradient.angle).toBe(90)
    await wait(150)
    expect(glow.props.gradient.angle).toBe(90)
    view.host.setReducedMotion(null)
    await view.settle()
    shown.value = false
    await view.settle()
    expect(view.host.find('glow')).toBeUndefined()
  })

  it('renders the family on the Windows host', async () => {
    const view = harness({ width: 800, height: 600 }, 'windows')
    await view.mount(() =>
      h(MScreen, () => [
        h(MAnimatedText, { id: 'line', text: 'Hello there', by: 'letter' }),
        h(MNumberFlow, { id: 'count', value: 3 }),
        h(MConfetti, { id: 'party' }),
        h(MGradientBackground, { id: 'glow' }),
        h(MParticleField, { id: 'field' }),
        h(MMarquee, { id: 'strip', label: 'Strip', items: [{ id: 'a', label: 'A' }] }),
      ]),
    )
    expect(view.find('line').children.map((word) => word.children.length)).toEqual([5, 5])
    expect(view.find('count').props.text).toBe('3')
    expect(view.find('glow').props.gradient).toMatchObject({ angle: 130 })
    expect(view.find('strip-toggle').props.disabled).toBeUndefined()
  })
})
