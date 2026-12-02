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
import type { MavisTheme } from '@getcortexlabs/mavis-core'
import type { RevealHost } from '@getcortexlabs/mavis-core/vue'
import type { DesktopHost } from './host.js'
import type { DesktopMotionProperty, DesktopPlayback, NativeNode } from './node.js'
import { useDesktopHost } from './context.js'

const channels: Record<string, readonly DesktopMotionProperty[]> = {
  opacity: ['opacity'],
  x: ['x'],
  y: ['y'],
  scale: ['scaleX', 'scaleY'],
  scaleX: ['scaleX'],
  scaleY: ['scaleY'],
  rotate: ['rotate'],
}

/**
 * The finite part of a motion surface: opacity, translation, scale and rotation, through Jolt's
 * desktop drivers. Channels the drivers do not have (3D rotation, shadow, paths) stay at rest.
 */
export function surfaceAdapter(host: DesktopHost, node: NativeNode): MotionSurfaceAdapter {
  function run(
    values: MotionFrames | MotionPoseValues,
    options: MotionOptions,
    immediate: boolean,
  ) {
    const active = new Set<DesktopPlayback>()
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const motion = host.motion(node)
    const tracks = Object.entries(values).flatMap(([key, value]) => {
      const properties = channels[key]
      if (!properties) return []
      const frames = (Array.isArray(value) ? value : [value]).filter(
        (frame): frame is number => typeof frame === 'number',
      )
      return frames.length ? properties.map((property) => ({ property, frames })) : []
    })
    const duration = immediate ? 0 : (options.duration ?? 240)
    const play = async () => {
      const results = await Promise.all(
        tracks.map(async ({ property, frames }) => {
          const steps = frames.length > 1 ? frames.slice(1) : frames
          if (frames.length > 1 && !immediate)
            await motion.animate(property, frames[0]!, { reducedMotion: true }).finished
          for (const to of steps) {
            if (stopped) return false
            const playback = motion.animate(property, to, {
              duration: duration / steps.length,
              ease: options.ease,
              reducedMotion: immediate || host.reducedMotion(),
            })
            active.add(playback)
            const done = await playback.finished
            active.delete(playback)
            if (!done) return false
          }
          return true
        }),
      )
      return !stopped && results.every(Boolean)
    }
    const finished =
      !immediate && options.delay
        ? new Promise<boolean>((resolve) => {
            timer = setTimeout(() => resolve(play()), options.delay)
          })
        : play()
    return {
      finished,
      stop() {
        stopped = true
        clearTimeout(timer)
        for (const playback of active) playback.cancel()
      },
    } satisfies MotionPlayback
  }
  return {
    animate: (values, options = {}) => run(values, options, false),
    set: (values) => run(values, {}, true),
  }
}

/** Binds a declared surface to the host node of a component for as long as both exist. */
export function useMotionSurface(
  surface: () => MotionSurface | undefined,
  node: ShallowRef<NativeNode | undefined>,
) {
  const host = useDesktopHost()
  let release: (() => void) | undefined
  watch(
    [surface, node],
    ([reference, target]) => {
      release?.()
      release =
        reference && target ? bindMotionSurface(reference, surfaceAdapter(host, target)) : undefined
    },
    { immediate: true, flush: 'post' },
  )
  onBeforeUnmount(() => {
    release?.()
    release = undefined
  })
}

/** Content fades and settles into place; the space it takes opens and closes with the layout. */
export function revealHost(
  host: DesktopHost,
  node: NativeNode,
  theme: () => MavisTheme,
): RevealHost {
  let active: DesktopPlayback[] = []
  return {
    animate(open, fromClosed) {
      for (const playback of active) playback.cancel()
      const motion = host.motion(node)
      const tokens = theme().motion
      const reducedMotion = host.reducedMotion()
      if (open && fromClosed) {
        motion.animate('opacity', 0, { reducedMotion: true })
        motion.animate('y', reducedMotion ? 0 : tokens.enterOffset, { reducedMotion: true })
      }
      const start = () => {
        active = open
          ? [
              motion.animate('opacity', 1, {
                duration: tokens.enterDuration,
                ease: tokens.ease,
                reducedMotion,
              }),
              motion.animate('y', 0, {
                duration: tokens.enterDuration,
                ease: tokens.ease,
                reducedMotion,
              }),
            ]
          : [
              motion.animate('opacity', 0, {
                duration: tokens.exitDuration,
                ease: tokens.ease,
                reducedMotion,
              }),
            ]
        return Promise.all(active.map((playback) => playback.finished)).then((results) =>
          results.every(Boolean),
        )
      }
      // An entrance starts once the content has a frame, so the first painted frame is the pose.
      const finished =
        open && fromClosed
          ? new Promise<boolean>((resolve) => host.afterLayout(() => resolve(start())))
          : start()
      return {
        finished,
        stop() {
          for (const playback of active) playback.cancel()
        },
      }
    },
    interactive() {},
    captureFocus() {},
    restoreFocus() {},
    release() {
      for (const playback of active) playback.cancel()
      active = []
    },
  }
}
