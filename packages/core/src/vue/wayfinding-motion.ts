import { markRaw, nextTick, onScopeDispose, watch } from '@vue/runtime-core'
import {
  createMotionSurface,
  whenMotionAvailable,
  type MotionPlayback,
  type MotionScrollSource,
  type MotionSurface,
} from '../experimental.js'
import { componentMotion, momentMotion, momentStagger } from '../motion.js'
import type { MavisTheme } from '../theme/types.js'
import { useMavisTheme } from './theme.js'

/**
 * One staggered arrival for content that joins after mount. It is decided once, at setup:
 * content present from the start, or arriving under reduced motion, appears at rest.
 * `settle` ends the arrival at once, for content that takes focus while it is still moving.
 */
export function useArrival(options: {
  animated: boolean
  index?: number
  reduced?: () => boolean
}) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let playback: MotionPlayback | undefined
  let moving = false
  onScopeDispose(
    surface.use((owner) => {
      if (options.animated && !options.reduced?.()) {
        const { keyframes, transition } = momentMotion(theme.value, 'arrive')
        const delay = momentStagger(theme.value, options.index ?? 0, 4)
        moving = true
        playback = owner.animate(keyframes, { ...transition, ...(delay ? { delay } : {}) })
        void playback.finished.then(() => {
          moving = false
        })
      }
      return () => playback?.stop()
    }),
  )
  return {
    surface,
    settle() {
      if (!moving || !surface.available) return
      moving = false
      playback?.stop()
      surface.set({ opacity: 1, y: 0, scale: 1 })
    },
  }
}

/** How far a condensed app bar travels; the title keeps its leading edge. */
export function appBarCondensePose(theme: Readonly<MavisTheme>, subtitle: boolean) {
  const caption = theme.typography.caption
  const shift = subtitle ? (caption.fontSize * caption.lineHeight + theme.space.xs) / 2 : 0
  return {
    title: { scale: 0.86, y: Math.round(shift * 10) / 10 },
    subtitle: { opacity: 0, y: -4 },
    elevation: { opacity: 1 },
  }
}

/**
 * The surfaces of an app bar that condenses. With a scroll source the bar follows the scroll
 * offset continuously; otherwise it animates to the app-owned `condensed` state.
 */
export function useAppBarCondense(options: {
  scroll: () => MotionScrollSource | undefined
  condensed: () => boolean
  distance: () => number
  subtitle: () => boolean
}) {
  const { theme } = useMavisTheme()
  const title = markRaw(createMotionSurface())
  const subtitle = markRaw(createMotionSurface())
  const elevation = markRaw(createMotionSurface())
  const pose = () => appBarCondensePose(theme.value, options.subtitle())
  const at = (condensed: boolean) => {
    const target = pose()
    return condensed
      ? target
      : { title: { scale: 1, y: 0 }, subtitle: { opacity: 1, y: 0 }, elevation: { opacity: 0 } }
  }
  const surfaces = { title, subtitle, elevation } as const
  type Part = keyof typeof surfaces
  for (const part of Object.keys(surfaces) as Part[]) {
    const surface: MotionSurface = surfaces[part]
    onScopeDispose(
      surface.use((owner) => {
        const source = options.scroll()
        if (!source) {
          owner.set(at(options.condensed())[part])
          return
        }
        owner.set(at(false)[part])
        return whenMotionAvailable([source], () => {
          const rest = at(false)[part] as Record<string, number>
          const end = pose()[part] as Record<string, number>
          const frames = Object.fromEntries(
            Object.keys(end).map((key) => [key, [rest[key] ?? 0, end[key] ?? 0]]),
          )
          const link = owner.scrollLinked(source, frames, {
            range: [0, Math.max(1, options.distance())],
          })
          return () => link.dispose()
        })
      }),
    )
  }
  watch(
    () => [options.condensed(), options.subtitle()] as const,
    ([condensed]) => {
      if (options.scroll()) return
      void nextTick(() => {
        const target = at(condensed)
        for (const part of Object.keys(surfaces) as Part[]) {
          const surface = surfaces[part]
          if (surface.available)
            surface.animate(target[part], componentMotion(theme.value, 'layout'))
        }
      })
    },
    { flush: 'post' },
  )
  return surfaces
}

/**
 * The search icon of a search bar: a small look-around while the text changes, and a calm
 * pulse while the host reports a search in progress. The pulse moves only scale, so reduced
 * motion settles it instead of looping.
 */
export function useSearchIcon(value: () => string, searching: () => boolean) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  onScopeDispose(
    surface.use((owner) => {
      let playback: MotionPlayback | undefined
      let generation = 0
      function pulse() {
        const token = ++generation
        const started = Date.now()
        playback = owner.animate(
          { scale: [1, 1.16, 1] },
          { type: 'tween', duration: theme.value.motion.releaseDuration * 2, ease: 'easeInOut' },
        )
        void playback.finished.then((done) => {
          if (done && token === generation && searching() && Date.now() - started > 16) pulse()
        })
      }
      owner.set({ scale: 1, rotate: 0 })
      const stopSearching = watch(
        searching,
        (active) => {
          generation++
          playback?.stop()
          if (active) pulse()
          else owner.animate({ scale: 1, rotate: 0 }, componentMotion(theme.value, 'feedback'))
        },
        { immediate: searching() },
      )
      const stopTyping = watch(value, (next, previous) => {
        if (searching() || next === previous) return
        generation++
        playback = owner.animate(
          { scale: [1, 1.12, 1], rotate: [0, -10, 0] },
          { ...momentMotion(theme.value, 'bump').transition },
        )
      })
      return () => {
        stopSearching()
        stopTyping()
        generation++
        playback?.stop()
      }
    }),
  )
  return surface
}
