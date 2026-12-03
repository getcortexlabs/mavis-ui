import { onBeforeUnmount, watch, type ShallowRef } from 'vue'
import {
  bindMotionSurface,
  type MotionFrames,
  type MotionOptions,
  type MotionPlayback,
  type MotionPoseValues,
  type MotionSurface,
  type MotionSurfaceAdapter,
} from '@getcortexlabs/mavis-core/experimental'
import { pressMotion, type MavisTheme } from '@getcortexlabs/mavis-core'
import type { RevealHost } from '@getcortexlabs/mavis-core/vue'
import type { DesktopHost } from './host.js'
import type {
  DesktopEase,
  DesktopMotionValues,
  DesktopPlayback,
  DesktopTransition,
  NativeNode,
} from './node.js'
import { useDesktopHost } from './context.js'
import { restingValues } from './motion-values.js'

const channels = new Set(['opacity', 'x', 'y', 'scale', 'scaleX', 'scaleY', 'rotate'])
const surfaceNodes = new WeakMap<MotionSurfaceAdapter, NativeNode>()

/** The node a surface adapter of this package moves, for a region to judge where it is. */
export function surfaceNode(adapter: MotionSurfaceAdapter) {
  return surfaceNodes.get(adapter)
}

/** A driver call as a shared playback, which a timeline can also hold and continue. */
export function sharedPlayback(playback: DesktopPlayback): MotionPlayback {
  return {
    finished: playback.finished,
    stop: () => playback.cancel(),
    pause: () => playback.pause?.(),
    play: () => playback.play?.(),
    get paused() {
      return Boolean(playback.paused)
    },
  } as MotionPlayback
}

/** The transition of a shared motion option on the desktop drivers: a spring, or a tween. */
export function desktopTransition(
  options: MotionOptions,
  reducedMotion: boolean,
): DesktopTransition {
  const { delay, velocity } = options
  const repeats =
    options.type === 'gravity'
      ? {}
      : {
          repeat: options.repeat,
          repeatType: options.repeatType,
          repeatDelay: options.repeatDelay,
        }
  const transition: DesktopTransition =
    options.type === 'spring'
      ? { type: 'spring', duration: options.duration, bounce: options.bounce, velocity, ...repeats }
      : {
          type: 'tween',
          duration: options.duration ?? 240,
          ease: options.type === 'gravity' ? undefined : options.ease,
          ...repeats,
        }
  if (!reducedMotion) transition.delay = delay
  transition.reducedMotion = reducedMotion
  // The drivers read every key they are given, an unset one included.
  return Object.fromEntries(
    Object.entries(transition).filter(([, value]) => value !== undefined),
  ) as DesktopTransition
}

/** A desktop playback a motion surface can pause, resume and stop as one. */
interface SurfacePlayback extends MotionPlayback {
  readonly paused: boolean
  pause(): void
  play(): void
}

const mirrored: Record<DesktopEase, DesktopEase> = {
  linear: 'linear',
  easeIn: 'easeOut',
  easeOut: 'easeIn',
  easeInOut: 'easeInOut',
}

function backwards(transition: DesktopTransition): DesktopTransition {
  const { ease } = transition
  if (ease === undefined) return transition
  return {
    ...transition,
    ease:
      typeof ease === 'string' ? mirrored[ease] : [...ease].reverse().map((one) => mirrored[one]),
  }
}

/**
 * Jolt's desktop drivers play finite tracks: a repeat there is a count up to 1000, laid out as one
 * native keyframe list. An endless repeat plays one cycle at a time instead, under one handle:
 * the first after `delay`, each later one after holding the end for `repeatDelay`, every other one
 * backwards for `reverse`, as Jolt lays out its own loops. It ends only when stopped, or when a
 * cycle is interrupted; a cycle that cannot play over time (reduced motion) stops the loop where
 * it is, without completing.
 */
function endless(
  start: (
    values: Record<string, readonly number[]>,
    transition: DesktopTransition,
  ) => DesktopPlayback,
  frames: Record<string, readonly number[]>,
  transition: DesktopTransition,
  reduced: () => boolean,
): SurfacePlayback & { readonly duration: number; progress: number } {
  const { repeat: _repeat, repeatType, repeatDelay = 0, delay, ...cycle } = transition
  for (const [key, values] of Object.entries(frames))
    if (values.length < 2)
      throw new TypeError(
        `Desktop motion repeats keyframes endlessly: give "${key}" its start and end.`,
      )
  let current: DesktopPlayback | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let cycles = 0
  let holding = false
  let held = false
  let stopped = false
  let ended: Record<string, readonly number[]> = frames
  let settle!: (completed: boolean) => void
  const finished = new Promise<boolean>((resolve) => (settle = resolve))
  function end(completed: boolean) {
    if (stopped) return
    stopped = true
    clearTimeout(timer)
    current?.cancel()
    current = undefined
    settle(completed)
  }
  function advance() {
    let values: Record<string, readonly number[]>
    let options: DesktopTransition
    if (cycles > 0 && repeatDelay > 0 && !holding) {
      holding = true
      values = Object.fromEntries(
        Object.entries(ended).map(([key, list]) => [key, [list.at(-1)!, list.at(-1)!]]),
      )
      options = { type: 'tween', duration: repeatDelay, ease: 'linear', reducedMotion: false }
    } else {
      holding = false
      const backward = repeatType === 'reverse' && cycles % 2 === 1
      values = backward
        ? Object.fromEntries(
            Object.entries(frames).map(([key, list]) => [key, [...list].reverse()]),
          )
        : frames
      options = backward ? backwards(cycle) : { ...cycle }
      if (cycles === 0 && delay) options.delay = delay
      ended = values
      cycles++
    }
    // A cycle that settles before the next turn played nothing over time: looping it would spin.
    let turned = false
    clearTimeout(timer)
    timer = setTimeout(() => (turned = true), 0)
    const playback = (current = start(values, options))
    if (held) playback.pause()
    void playback.finished.then((completed) => {
      if (stopped || current !== playback) return
      clearTimeout(timer)
      if (!completed) end(false)
      else if (turned && !reduced()) advance()
    })
  }
  advance()
  return {
    finished,
    stop: () => end(false),
    get paused() {
      return held
    },
    pause() {
      held = true
      current?.pause()
    },
    play() {
      held = false
      current?.play()
    },
    duration: Infinity,
    get progress(): number {
      throw new RangeError('Progress requires a finite animation.')
    },
    set progress(_value: number) {
      throw new RangeError('Progress requires a finite animation.')
    },
  }
}

/**
 * The finite part of a motion surface: opacity, translation, scale and rotation, through Jolt's
 * desktop drivers, under one handle. Channels the drivers do not have (3D rotation, shadow, paths)
 * stay at rest, and continuous values and pointer input hold their resting values.
 */
export function surfaceAdapter(host: DesktopHost, node: NativeNode): MotionSurfaceAdapter {
  function run(
    values: MotionFrames | MotionPoseValues,
    options: MotionOptions,
    immediate: boolean,
  ): SurfacePlayback {
    const grouped: Record<string, readonly number[]> = {}
    for (const [key, value] of Object.entries(values)) {
      if (!channels.has(key)) continue
      const frames = (Array.isArray(value) ? value : [value]).filter(
        (frame): frame is number => typeof frame === 'number',
      )
      if (frames.length) grouped[key] = frames
    }
    const single = (list: readonly number[]) => (list.length > 1 ? list : list[0]!)
    const play = (frames: Record<string, readonly number[]>, transition: DesktopTransition) =>
      host
        .motion(node)
        .animate(
          Object.fromEntries(
            Object.entries(frames).map(([key, list]) => [key, single(list)]),
          ) as DesktopMotionValues,
          transition,
        )
    const reduced = immediate || host.reducedMotion()
    const transition = desktopTransition(options, reduced)
    if (!Object.keys(grouped).length) return still()
    if (transition.repeat === Infinity)
      return endless(play, grouped, transition, () => host.reducedMotion())
    const playback = play(grouped, transition)
    return {
      finished: playback.finished,
      stop: () => playback.cancel(),
      get paused() {
        return playback.paused
      },
      pause: () => playback.pause(),
      play: () => playback.play(),
    }
  }
  const adapter: MotionSurfaceAdapter = {
    animate: (values, options = {}) => run(values, options, false),
    set: (values) => run(values, {}, true),
    ...restingValues(host, node),
  }
  surfaceNodes.set(adapter, node)
  return adapter
}

/** A playback with nothing to move: complete at once. */
function still(): SurfacePlayback {
  return {
    finished: Promise.resolve(true),
    stop() {},
    paused: false,
    pause() {},
    play() {},
  }
}

/** The middle of the leading edge: a fill grows from where it starts. */
export const leadingEdge = { x: 0, y: 0.5 }

/**
 * Binds a declared surface to the host node of a component for as long as both exist. Scale and
 * rotation pivot on the centre, or on `origin`, in fractions of the size.
 */
export function useMotionSurface(
  surface: () => MotionSurface | undefined,
  node: ShallowRef<NativeNode | undefined>,
  origin?: { x: number; y: number },
) {
  const host = useDesktopHost()
  let release: (() => void) | undefined
  watch(
    [surface, node],
    ([reference, target]) => {
      release?.()
      release = undefined
      if (!reference || !target) return
      if (origin) host.motion(target).configure({ origin })
      release = bindMotionSurface(reference, surfaceAdapter(host, target))
    },
    { immediate: true, flush: 'post' },
  )
  onBeforeUnmount(() => {
    release?.()
    release = undefined
  })
}

/**
 * Scales a pressed control down and springs it back, with the press recipe of the theme. A control
 * whose surface belongs to the application is left to it.
 */
export function usePressScale(
  node: ShallowRef<NativeNode | undefined>,
  theme: () => MavisTheme,
  owned: () => boolean,
) {
  const host = useDesktopHost()
  return (down: boolean) => {
    const target = node.value
    if (!target || owned()) return
    const [values, transition] = pressMotion(theme().motion)[down ? 'pressed' : 'released']
    host.motion(target).animate(values, { ...transition, reducedMotion: host.reducedMotion() })
  }
}

/** Content fades and settles into place; the space it takes opens and closes with the layout. */
export function revealHost(
  host: DesktopHost,
  node: NativeNode,
  theme: () => MavisTheme,
): RevealHost {
  let active: DesktopPlayback | undefined
  return {
    animate(open, fromClosed) {
      active?.cancel()
      const motion = host.motion(node)
      const tokens = theme().motion
      const reducedMotion = host.reducedMotion()
      if (open && fromClosed)
        motion.animate(
          { opacity: 0, y: reducedMotion ? 0 : tokens.enterOffset },
          { reducedMotion: true },
        )
      const start = () => {
        const playback = (active = motion.animate(open ? { opacity: 1, y: 0 } : { opacity: 0 }, {
          type: 'tween',
          duration: open ? tokens.enterDuration : tokens.exitDuration,
          ease: tokens.ease,
          reducedMotion,
        }))
        return playback.finished
      }
      // An entrance starts once the content has a frame, so the first painted frame is the pose.
      const finished =
        open && fromClosed
          ? new Promise<boolean>((resolve) => host.afterLayout(() => resolve(start())))
          : start()
      return {
        finished,
        stop() {
          active?.cancel()
        },
      }
    },
    interactive() {},
    captureFocus() {},
    restoreFocus() {},
    release() {
      active?.cancel()
      active = undefined
    },
  }
}
