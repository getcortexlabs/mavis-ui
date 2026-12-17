import type { SharedNavigationEntry, SharedPhotoDismissal } from '../shared-navigation-entry.js'
import { markRaw, nextTick, onDeactivated, onScopeDispose, watch } from '@vue/runtime-core'
import {
  createMotionSurface,
  type MotionBlur,
  type MotionPlayback,
  type MotionSurface,
} from '../experimental.js'
import { componentMotion, replacementMotion } from '../motion.js'
import type { MavisTheme } from '../theme/types.js'
import { useMavisTheme } from './theme.js'

export type ImageReveal = 'fade' | 'settle' | 'none'
export const imageReveals: readonly ImageReveal[] = ['fade', 'settle', 'none']

/**
 * A zoom intent belongs to one decoded image and one route. A live replacement
 * cancels its guard. Ordinary route unmount during a committed return must finish.
 */
export function useImageReturn(
  source: () => string,
  current: () => SharedNavigationEntry | undefined,
) {
  let revision = 0
  let pending: { entry: SharedNavigationEntry } | undefined
  watch(
    () => [source(), current()],
    () => {
      revision++
      pending?.entry.cancel()
      pending = undefined
    },
    { flush: 'sync' },
  )
  const releaseContact = () => {
    revision++
    pending = undefined
  }
  onDeactivated(releaseContact)
  onScopeDispose(releaseContact)
  return () => {
    const entry = current(),
      owner = revision
    if (!entry) return { dismiss: false as const }
    return {
      dismiss: 'vertical' as const,
      onDismiss(intent: SharedPhotoDismissal) {
        if (owner !== revision || pending || intent.state.scale > 1.001) {
          intent.cancel()
          return
        }
        const held = (pending = { entry })
        function finish(complete: boolean) {
          if (pending === held) pending = undefined
          return complete ? intent.complete() : intent.cancel()
        }
        entry.returnPhoto({
          state: intent.state,
          velocity: intent.velocity,
          cancel: () => finish(false),
          complete: () => finish(true),
        })
      },
    }
  }
}

/** The motion of a decoded photo settling into its frame. */
export function imageRevealMotion(theme: Readonly<MavisTheme>, reveal: ImageReveal) {
  const motion = theme.motion
  if (reveal === 'none') return undefined
  if (reveal === 'fade')
    return {
      keyframes: { opacity: [0, 1] },
      transition: componentMotion(theme as MavisTheme, 'overlay'),
    }
  return {
    keyframes: { opacity: [0, 1], scale: [1.06, 1] },
    transition: {
      type: 'spring' as const,
      duration: motion.enterDuration * 3.6,
      bounce: Math.min(0.12, motion.releaseBounce * 0.3),
    },
    blur: { from: 1, duration: motion.enterDuration * 2.6 },
  }
}

/**
 * The reveal of an MImage. It plays whenever a decoded image binds the surface: on first load and
 * after a new source decodes. With `blur`, a renderer that blurs content (the Web filter) also
 * sharpens the photo; native material blur is tinted and is not used. While `crossing` reports a
 * previous picture still on screen, a new one fades in over it instead, as the handover fades out.
 */
export function useImageReveal(
  reveal: () => ImageReveal,
  blur: boolean,
  crossing: () => boolean = () => false,
) {
  return usePhotoTransition(
    reveal,
    crossing,
    blur ? (owner, amount) => owner.blur({ amount, radius: 14 }) : undefined,
  )
}

/** Fixed comparison photos use the normal fade and never request a blur filter. */
export function useImageFade(crossing: () => boolean) {
  return usePhotoTransition(() => 'fade', crossing)
}

function usePhotoTransition(
  reveal: () => ImageReveal,
  crossing: () => boolean,
  blur?: (owner: MotionSurface, amount: number) => MotionBlur,
) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  onScopeDispose(
    surface.use((owner) => {
      if (crossing() && reveal() !== 'none') {
        const { enter } = replacementMotion(theme.value, 'fade')
        const playback = owner.animate(enter.keyframes, enter.transition)
        return () => playback.stop()
      }
      const recipe = imageRevealMotion(theme.value, reveal())
      if (!recipe) {
        owner.set({ opacity: 1, scale: 1 })
        return
      }
      const playback = owner.animate(recipe.keyframes, recipe.transition)
      let sharpen: MotionBlur | undefined
      const fade = 'blur' in recipe ? recipe.blur : undefined
      if (fade && blur && owner.supports('blur')) {
        try {
          const effect = blur(owner, fade.from)
          sharpen = effect
          void effect
            .animate(0, { type: 'tween', duration: fade.duration, ease: 'easeOut' })
            .finished.then(() => {
              if (!effect.disposed) effect.dispose()
            })
        } catch {
          sharpen = undefined
        }
      }
      return () => {
        playback.stop()
        if (sharpen && !sharpen.disposed) sharpen.dispose()
      }
    }),
  )
  return surface
}

/**
 * The handle of a comparison divider. Holding it lifts and stretches it along the divider; a
 * keyboard step nudges it toward the side it moves to. Both are decoration only.
 */
export function useCompareHandle(held: () => boolean, vertical: () => boolean) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let rest: MotionPlayback | undefined, nudge: MotionPlayback | undefined
  const pose = () =>
    held()
      ? vertical()
        ? { scaleX: 1.2, scaleY: 0.9 }
        : { scaleX: 0.9, scaleY: 1.2 }
      : { scaleX: 1, scaleY: 1 }
  onScopeDispose(
    surface.use((owner) => {
      owner.set({ ...pose(), x: 0, y: 0 })
      return () => {
        rest?.stop()
        nudge?.stop()
      }
    }),
  )
  watch(
    () => [held(), vertical()],
    () =>
      void nextTick(() => {
        if (!surface.available) return
        const motion = theme.value.motion
        rest = surface.animate(pose(), {
          type: 'spring',
          duration: motion.releaseDuration,
          bounce: held()
            ? Math.min(0.4, motion.releaseBounce)
            : Math.min(0.5, motion.releaseBounce * 1.2),
        })
      }),
    { flush: 'post' },
  )
  return {
    surface,
    nudge(direction: number) {
      if (!surface.available || !direction) return
      const motion = theme.value.motion
      const travel = motion.enterOffset * 0.6 * Math.sign(direction)
      nudge = surface.animate(vertical() ? { y: [0, travel, 0] } : { x: [0, travel, 0] }, {
        type: 'tween',
        duration: motion.releaseDuration * 0.6,
        ease: 'easeOut',
      })
    },
  }
}

/** Keyframes of the one-time comparison hint, as offsets in percent of the frame. */
export function compareHintFrames(): readonly number[] {
  return [0, 7, -5, 2, 0]
}

/**
 * The thirds of a crop frame. They glow while the photo is being adjusted and settle back to a
 * faint guide afterwards. `animated: false` switches at once.
 */
export function useCropGrid(active: () => boolean, animated: () => boolean) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let playback: MotionPlayback | undefined
  const read = () => ({ opacity: active() ? 1 : 0.35 })
  onScopeDispose(
    surface.use((owner) => {
      owner.set(read())
      return () => playback?.stop()
    }),
  )
  watch(
    active,
    (value) =>
      void nextTick(() => {
        if (!surface.available || active() !== value) return
        if (!animated()) {
          playback?.stop()
          surface.set(read())
          return
        }
        playback = surface.animate(read(), {
          type: 'tween',
          duration: theme.value.motion.enterDuration * (value ? 1 : 3),
          ease: 'easeOut',
        })
      }),
    { flush: 'post' },
  )
  return surface
}

/** The entrance of a carousel slide: it travels further after a faster swipe and gains depth. */
export function slideEntrance(
  theme: Readonly<MavisTheme>,
  side: number,
  velocity = 0,
): {
  keyframes: Record<string, readonly number[]>
  transition: ReturnType<typeof componentMotion>
} {
  const travel = Math.min(140, 48 + Math.abs(velocity) * 0.05)
  return {
    keyframes: { x: [side * travel, 0], opacity: [0.55, 1], scale: [0.94, 1] },
    transition: componentMotion(theme as MavisTheme, 'layout'),
  }
}
