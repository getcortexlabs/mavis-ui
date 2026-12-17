import { componentHaptic } from '../surface-binding.js'
import {
  defineComponent,
  h,
  markRaw,
  onScopeDispose,
  ref,
  watch,
  type Component,
} from '@vue/runtime-core'
import {
  createMotionSurface,
  whenMotionAvailable,
  type MotionControlledPlayback,
  type MotionDecoration,
  type MotionFrames,
  type MotionOptions,
  type MotionPlayback,
  type MotionPoseValues,
  type MotionSurface,
} from '../experimental.js'
import { momentMotion, momentStagger, type MomentMotion } from '../motion.js'
import { progressFollow } from '../progress.js'
import { useMavisTheme } from './theme.js'
import { useComponentLayout, useComponentMoment } from './component-motion.js'

function rest(frames: MotionFrames) {
  const values: Record<string, number> = {}
  for (const [key, value] of Object.entries(frames)) {
    const last = Array.isArray(value) ? value[value.length - 1] : value
    if (typeof last === 'number') values[key] = last
  }
  return values as MotionFrames
}

/** Presence that outlives its exit: pop in, shrink out, and only then leave the tree. */
export function useMomentPresence(
  visible: () => boolean,
  options: { appear?: () => boolean; enter?: MomentMotion; leave?: MomentMotion } = {},
) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  const present = ref(visible())
  let playback: MotionPlayback | undefined
  let revision = 0
  let entering = Boolean(present.value && options.appear?.())
  function enter(owner: MotionSurface) {
    const { keyframes, transition } = momentMotion(theme.value, options.enter ?? 'pop')
    playback = owner.animate(keyframes, transition)
  }
  onScopeDispose(
    surface.use((owner) => {
      if (entering) enter(owner)
      entering = false
      return () => playback?.stop()
    }),
  )
  watch(
    visible,
    (next) => {
      const token = ++revision
      if (next) {
        if (!present.value) {
          entering = true
          present.value = true
        } else if (surface.available) {
          const { keyframes, transition } = momentMotion(theme.value, options.enter ?? 'pop')
          playback = surface.animate(rest(keyframes), transition)
        }
        return
      }
      if (!surface.available) {
        present.value = false
        return
      }
      const { keyframes, transition } = momentMotion(theme.value, options.leave ?? 'leave')
      playback = surface.animate(rest(keyframes), transition)
      void playback.finished.then(() => {
        if (token === revision) present.value = false
      })
    },
    { flush: 'post' },
  )
  return {
    surface,
    present,
    /** A moment on the same surface, skipped while it is leaving or absent. */
    play(kind: MomentMotion) {
      if (!surface.available || !visible()) return
      const { keyframes, transition } = momentMotion(theme.value, kind)
      playback = surface.animate(keyframes, transition)
    },
  }
}

/** A decorative loop: one cycle, repeated by Jolt, and the pose it keeps while it does not run. */
export interface MotionLoopCycle {
  frames: MotionFrames
  options: MotionOptions
  rest: MotionPoseValues
}

/**
 * Plays `cycle` as one endless playback while `running` holds, and holds it where it is while
 * `paused` does. `repeat` defaults to `Infinity`; a change to what `cycle` reads starts the loop
 * again from its first frame. While it does not run, the surface keeps the cycle's `rest` pose.
 */
export function useMotionLoop(
  running: () => boolean,
  cycle: () => MotionLoopCycle,
  paused: () => boolean = () => false,
) {
  const surface = markRaw(createMotionSurface())
  onScopeDispose(
    surface.use((owner) => {
      let playback: MotionControlledPlayback | undefined
      // Restart only when the cycle itself changes, not on every reading that leaves it as it was.
      const stopLoop = watch(
        () => {
          const loop = cycle()
          return running() ? `run:${JSON.stringify(loop)}` : `rest:${JSON.stringify(loop.rest)}`
        },
        (key) => {
          playback?.stop()
          playback = undefined
          const { frames, options, rest } = cycle()
          if (key.startsWith('rest:')) {
            owner.set(rest)
            return
          }
          playback = owner.animate(frames, { repeat: Infinity, ...options } as MotionOptions)
          if (paused()) playback.pause()
        },
        { immediate: true },
      )
      const stopPause = watch(paused, (hold) => {
        if (!playback) return
        if (hold) playback.pause()
        else playback.resume()
      })
      return () => {
        stopLoop()
        stopPause()
        playback?.stop()
        playback = undefined
      }
    }),
  )
  return surface
}

/** One decorative moment after the surface is presented; later calls replace the playback. */
export function useMomentSurface() {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let playback: MotionPlayback | undefined
  onScopeDispose(surface.use(() => () => playback?.stop()))
  return {
    surface,
    play(kind: MomentMotion, options: Partial<MotionOptions> = {}) {
      if (!surface.available) return
      const { keyframes, transition } = momentMotion(theme.value, kind)
      playback = surface.animate(keyframes, { ...transition, ...options } as MotionOptions)
      return playback
    },
    animate(frames: MotionFrames, options: MotionOptions) {
      if (!surface.available) return
      playback = surface.animate(frames, options)
      return playback
    },
  }
}

/** A private fill that follows a bounded ratio. The first reading is immediate. */
export function useProgressFill(ratio: () => number) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  const read = () => ({ scaleX: Math.max(0.0001, ratio()) })
  onScopeDispose(
    surface.use((owner) => {
      owner.set(read())
    }),
  )
  watch(
    ratio,
    () => {
      if (surface.available) surface.animate(read(), progressFollow(theme.value))
    },
    { flush: 'post' },
  )
  return surface
}

/** Completion is a moment, never a state: it plays when a known reading arrives at its max. */
export function useProgressCompletion(
  complete: () => boolean,
  options: { celebrate: () => boolean; allowed: () => boolean; colors: () => readonly string[] },
) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let playback: MotionPlayback | undefined
  let decoration: MotionDecoration | undefined
  function clear() {
    decoration?.dispose()
    decoration = undefined
  }
  onScopeDispose(
    surface.use(() => () => {
      playback?.stop()
      clear()
    }),
  )
  watch(
    complete,
    (done) => {
      clear()
      if (!done || !surface.available) return
      const celebrate = options.celebrate() && options.allowed()
      playback = surface.animate(
        { scaleY: [1, 2.2, 1] },
        {
          ...momentMotion(theme.value, 'bump').transition,
          ...(celebrate ? componentHaptic(surface, 'light') : {}),
        },
      )
      if (celebrate && surface.supports('confetti'))
        decoration = surface.confetti({ count: 44, colors: options.colors() })
    },
    { flush: 'post' },
  )
  return surface
}

/** Content that takes a placeholder's place. Only a hand-over after mount is animated. */
export function createArrival(ui: { Box: Component; Column: Component }) {
  return defineComponent({
    name: 'MavisArrival',
    inheritAttrs: false,
    props: { animated: Boolean, index: { type: Number, default: 0 } },
    setup(props, { attrs, slots }) {
      const { theme } = useMavisTheme()
      const surface = markRaw(createMotionSurface())
      let playback: MotionPlayback | undefined
      const animated = props.animated
      onScopeDispose(
        surface.use((owner) => {
          if (animated) {
            const { keyframes, transition } = momentMotion(theme.value, 'arrive')
            const delay = momentStagger(theme.value, props.index)
            playback = owner.animate(keyframes, { ...transition, ...(delay ? { delay } : {}) })
          }
          return () => playback?.stop()
        }),
      )
      return () =>
        h(
          ui.Box,
          { ...attrs, motionSurface: surface },
          { default: () => h(ui.Column, null, slots) },
        )
    },
  })
}

/**
 * The staged arrival, idle float and pointer depth of an empty state. `running` is the
 * renderer's reading of reduced motion, `paused` of a hidden document or a background app;
 * `appear` is false while hydrating.
 */
export function useEmptyStateMotion(options: {
  title: () => string
  animated: () => boolean
  running: () => boolean
  paused?: () => boolean
  appear: boolean
}) {
  const region = useComponentLayout(() => 0, false)
  const artwork = useComponentMoment(options.title, 'bump', {
    appear: options.appear ? 'pop' : false,
  }).surface
  const stage = (index: number) =>
    useComponentMoment(undefined, 'arrive', {
      appear: options.appear ? 'arrive' : false,
      index: () => index,
    }).surface
  const title = stage(1)
  const description = stage(2)
  const actions = stage(3)
  const float = useMotionLoop(
    () => options.animated() && options.running(),
    () => ({
      frames: { y: [0, -6, 0] },
      options: { type: 'tween', duration: 3600, ease: 'easeInOut' },
      rest: { y: 0 },
    }),
    options.paused,
  )
  const depth = (travel: number) => {
    const surface = markRaw(createMotionSurface())
    onScopeDispose(
      whenMotionAvailable([region, surface], () =>
        surface.use((motion) => {
          const pointer = motion.pointerFollow(region, {
            range: { x: [-travel, travel], y: [-travel, travel] },
            spring: { stiffness: 120, damping: 18 },
            disabled: !options.animated(),
          })
          motion.bind({ x: pointer.x, y: pointer.y })
          return watch(options.animated, (animated) => pointer.update({ disabled: !animated }))
        }),
      ),
    )
    return surface
  }
  return { region, artwork, title, description, actions, float, icon: depth(3), accent: depth(9) }
}
