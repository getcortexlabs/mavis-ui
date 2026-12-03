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
import type { DesktopMotionValues, DesktopPlayback, DesktopTransition, NativeNode } from './node.js'
import { useDesktopHost } from './context.js'
import { desktopScrollLink } from './motion-scroll.js'
import { desktopValues } from './motion-values.js'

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

/**
 * One Jolt handle owns the planar channels through repeats, pauses and cancellation.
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
    scrollLinked: desktopScrollLink(host, node),
    ...desktopValues(host, node),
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
