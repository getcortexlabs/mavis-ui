import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { renderer, node } from './renderer.js'
import {
  bindMotionSurface,
  checkMotionRepeat,
  createMotionSurface,
  type MotionOptions,
  type MotionSurfaceAdapter,
} from '../packages/core/src/experimental.js'
import { checkSharedNavigationOptions } from '../packages/core/src/shared-navigation.js'
import {
  badgePulse,
  progressLoop,
  skeletonCycle,
  skeletonPulse,
  skeletonWave,
} from '../packages/core/src/index.js'
import { useMotionLoop, type MotionLoopCycle } from '../packages/core/src/vue/feedback-motion.js'
import { surfaceAdapter } from '../packages/desktop/src/motion.js'
import type { DesktopTransition } from '../packages/desktop/src/node.js'
import type { DesktopHost } from '../packages/desktop/src/host.js'

type Played = {
  kind: 'animate' | 'set'
  values: Record<string, unknown>
  options?: Record<string, unknown>
  paused: boolean
  stopped: boolean
}
function driver() {
  const played: Played[] = []
  const record = (kind: Played['kind'], values: object, options?: object) => {
    const entry: Played = {
      kind,
      values: values as Record<string, unknown>,
      options: options as Record<string, unknown> | undefined,
      paused: false,
      stopped: false,
    }
    played.push(entry)
    return {
      finished: new Promise<boolean>(() => {}),
      stop: () => void (entry.stopped = true),
      get paused() {
        return entry.paused
      },
      pause: () => void (entry.paused = true),
      play: () => void (entry.paused = false),
    }
  }
  const adapter = {
    animate: (values: object, options: object) => record('animate', values, options),
    set: (values: object) => record('set', values),
    gradient: () => ({
      type: 'linear',
      animate: () => ({ finished: Promise.resolve(true), stop() {} }),
      dispose() {},
    }),
  } as unknown as MotionSurfaceAdapter
  return { played, adapter }
}
const releases: (() => void)[] = []
afterEach(() => {
  for (const release of releases.splice(0)) release()
})

describe('repeat in the shared motion options', () => {
  it('accepts a count or Infinity on springs and tweens and rejects it on gravity', () => {
    expect(() =>
      checkMotionRepeat({ type: 'tween', duration: 400, repeat: Infinity }),
    ).not.toThrow()
    expect(() =>
      checkMotionRepeat({ type: 'spring', repeat: 3, repeatType: 'reverse', repeatDelay: 200 }),
    ).not.toThrow()
    expect(() =>
      checkMotionRepeat({ type: 'gravity', repeat: 2 } as unknown as MotionOptions),
    ).toThrow('Gravity lands once')
    for (const repeat of [-1, 1.5, 1001, Number.NaN])
      expect(() => checkMotionRepeat({ type: 'tween', duration: 400, repeat })).toThrow(RangeError)
    expect(() =>
      checkMotionRepeat({
        type: 'tween',
        repeat: 1,
        repeatType: 'bounce',
      } as unknown as MotionOptions),
    ).toThrow("repeatType is 'loop' or 'reverse'.")
    expect(() => checkMotionRepeat({ type: 'tween', repeat: 1, repeatDelay: -5 })).toThrow(
      RangeError,
    )
    expect(() => checkMotionRepeat({ type: 'tween', duration: 0, repeat: Infinity })).toThrow(
      'duration above zero',
    )
    expect(() => checkMotionRepeat({ type: 'tween', repeat: Infinity }, false)).toThrow(
      'cannot loop endlessly',
    )
  })

  it('validates a surface playback and a gradient before the renderer sees them', () => {
    const surface = createMotionSurface()
    const { played, adapter } = driver()
    releases.push(bindMotionSurface(surface, adapter))
    expect(() =>
      surface.animate({ y: [0, 10] }, { type: 'gravity', repeat: Infinity } as never),
    ).toThrow('Gravity lands once')
    expect(played).toHaveLength(0)
    const loop = surface.animate({ opacity: [1, 0.5, 1] }, { duration: 800, repeat: Infinity })
    expect(played).toHaveLength(1)
    expect(played[0]!.options).toMatchObject({ repeat: Infinity })
    loop.pause()
    expect(played[0]!.paused).toBe(true)
    loop.resume()
    expect(played[0]!.paused).toBe(false)
    loop.stop()
    expect(played[0]!.stopped).toBe(true)
    const gradient = surface.gradient({ type: 'linear', colors: ['#000000', '#ffffff'] })
    expect(() => gradient.animate({ angle: 90 }, { duration: 400, repeat: Infinity })).toThrow(
      'cannot loop endlessly',
    )
    expect(() => gradient.animate({ angle: 90 }, { duration: 400, repeat: 2 })).not.toThrow()
  })

  it('keeps shared navigation flights to one play', () => {
    expect(() =>
      checkSharedNavigationOptions({ transition: { type: 'spring', repeat: 1 } as never }),
    ).toThrow('A shared navigation flight plays once')
  })

  it('describes the decorative loops every renderer shares', () => {
    expect(skeletonPulse(300)).toEqual({
      frames: { opacity: [1, 0.45, 1] },
      options: {
        type: 'tween',
        duration: skeletonCycle,
        ease: 'easeInOut',
        repeat: Infinity,
        delay: 300,
      },
      rest: { opacity: 1 },
    })
    expect(skeletonPulse().options).not.toHaveProperty('delay')
    // Two placeholders on the same row run a third of a second apart, on one clock.
    const left = skeletonWave({ x: 0, y: 0 }, 10_000)
    const right = skeletonWave({ x: 1000, y: 0 }, 10_000)
    expect((right - left + skeletonCycle) % skeletonCycle).toBe(350)
    expect(badgePulse().options).toMatchObject({ repeat: Infinity, repeatDelay: 540 })
    expect(progressLoop(100)).toMatchObject({
      frames: { x: [0, 26, 84, 26, 0] },
      rest: { x: 34, scaleX: 1 },
    })
  })
})

describe('useMotionLoop', () => {
  function host(setup: () => void) {
    const app = renderer.createApp(
      defineComponent({
        setup() {
          setup()
          return () => null
        },
      }),
    )
    app.mount(node('root'))
    releases.push(() => app.unmount())
  }
  it('plays one endless playback, holds it while paused and rests while it does not run', async () => {
    const running = ref(false),
      paused = ref(false),
      width = ref(100)
    let surface!: ReturnType<typeof useMotionLoop>
    host(() => {
      surface = useMotionLoop(
        () => running.value,
        (): MotionLoopCycle => progressLoop(width.value),
        () => paused.value,
      )
    })
    const { played, adapter } = driver()
    releases.push(bindMotionSurface(surface, adapter))
    expect(played).toEqual([expect.objectContaining({ kind: 'set', values: { x: 34, scaleX: 1 } })])
    width.value = 200
    await nextTick()
    expect(played.at(-1)).toMatchObject({ kind: 'set', values: { x: 68, scaleX: 1 } })
    running.value = true
    await nextTick()
    const loop = played.at(-1)!
    expect(loop).toMatchObject({ kind: 'animate', options: { repeat: Infinity, duration: 1600 } })
    paused.value = true
    await nextTick()
    expect(loop.paused).toBe(true)
    paused.value = false
    await nextTick()
    expect(loop).toMatchObject({ paused: false, stopped: false })
    expect(played).toHaveLength(3)
    width.value = 300
    await nextTick()
    expect(loop.stopped).toBe(true)
    expect(played.at(-1)!.values).toMatchObject({ x: [0, 78, 252, 78, 0] })
    paused.value = true
    running.value = false
    await nextTick()
    expect(played.at(-1)!.kind).toBe('set')
    expect(played.at(-1)!.values.x).toBeCloseTo(102)
    running.value = true
    await nextTick()
    // A loop that starts while paused waits where it starts.
    expect(played.at(-1)).toMatchObject({ kind: 'animate', paused: true })
  })
})

describe('desktop endless repeats', () => {
  type Call = {
    values: Record<string, unknown>
    transition: DesktopTransition
    paused: boolean
    cancelled: boolean
    finish: (completed: boolean) => void
  }
  function desktop(reduced = () => false) {
    const calls: Call[] = []
    const host = {
      reducedMotion: reduced,
      motion: () => ({
        animate(values: Record<string, unknown>, transition: DesktopTransition) {
          let finish!: (completed: boolean) => void
          const finished = new Promise<boolean>((resolve) => (finish = resolve))
          const call: Call = { values, transition, paused: false, cancelled: false, finish }
          calls.push(call)
          return {
            finished,
            get paused() {
              return call.paused
            },
            pause: () => void (call.paused = true),
            play: () => void (call.paused = false),
            cancel() {
              call.cancelled = true
              finish(false)
            },
          }
        },
      }),
    } as unknown as DesktopHost
    return { calls, adapter: surfaceAdapter(host, {} as never) }
  }
  const turn = () => new Promise((resolve) => setTimeout(resolve, 5))

  it('passes a count to the drivers, which lay it out natively', () => {
    const { calls, adapter } = desktop()
    adapter.animate({ opacity: [1, 0] }, { duration: 200, repeat: 3, repeatType: 'reverse' })
    expect(calls).toHaveLength(1)
    expect(calls[0]!.transition).toMatchObject({ repeat: 3, repeatType: 'reverse' })
  })

  it('plays an endless repeat one cycle at a time, holding and reversing as Jolt does', async () => {
    const { calls, adapter } = desktop()
    const loop = adapter.animate(
      { x: [0, 10, 40] },
      {
        type: 'tween',
        duration: 300,
        ease: ['easeIn', 'linear'],
        delay: 50,
        repeat: Infinity,
        repeatType: 'reverse',
        repeatDelay: 100,
      },
    ) as ReturnType<MotionSurfaceAdapter['animate']> & { pause(): void; play(): void }
    expect(calls[0]!.values).toEqual({ x: [0, 10, 40] })
    expect(calls[0]!.transition).toMatchObject({ duration: 300, delay: 50 })
    expect(calls[0]!.transition).not.toHaveProperty('repeat')
    await turn()
    calls[0]!.finish(true)
    await turn()
    expect(calls[1]!.values).toEqual({ x: [40, 40] })
    expect(calls[1]!.transition).toMatchObject({ duration: 100, ease: 'linear' })
    calls[1]!.finish(true)
    await turn()
    expect(calls[2]!.values).toEqual({ x: [40, 10, 0] })
    expect(calls[2]!.transition).toMatchObject({ ease: ['linear', 'easeOut'] })
    expect(calls[2]!.transition).not.toHaveProperty('delay')
    loop.pause()
    expect(calls[2]!.paused).toBe(true)
    loop.play()
    expect(calls[2]!.paused).toBe(false)
    let result: boolean | undefined
    void loop.finished.then((completed) => (result = completed))
    loop.stop()
    await turn()
    expect(calls[2]!.cancelled).toBe(true)
    expect(result).toBe(false)
    expect(calls).toHaveLength(3)
  })

  it('stops looping when a cycle cannot play over time, and when it is interrupted', async () => {
    let reduced = false
    const { calls, adapter } = desktop(() => reduced)
    const loop = adapter.animate({ opacity: [1, 0.5, 1] }, { duration: 200, repeat: Infinity })
    calls[0]!.finish(true)
    await turn()
    expect(calls).toHaveLength(1)
    let result: boolean | undefined
    void loop.finished.then((completed) => (result = completed))
    loop.stop()
    await turn()
    expect(result).toBe(false)

    const next = adapter.animate({ opacity: [1, 0.5, 1] }, { duration: 200, repeat: Infinity })
    await turn()
    reduced = true
    calls[1]!.finish(true)
    await turn()
    expect(calls).toHaveLength(2)
    reduced = false
    let interrupted: boolean | undefined
    const third = adapter.animate({ opacity: [1, 0.5, 1] }, { duration: 200, repeat: Infinity })
    void third.finished.then((completed) => (interrupted = completed))
    calls[2]!.finish(false)
    await turn()
    expect(interrupted).toBe(false)
    next.stop()
  })

  it('asks for keyframes on every channel it repeats endlessly', () => {
    const { adapter } = desktop()
    expect(() => adapter.animate({ x: 10 }, { duration: 200, repeat: Infinity })).toThrow(
      'give "x" its start and end',
    )
  })
})
