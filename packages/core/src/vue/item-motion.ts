import { markRaw, nextTick, onScopeDispose, ref, watch } from '@vue/runtime-core'
import { createMotionSurface, type MotionPlayback, type MotionValues } from '../experimental.js'
import { componentMotion, momentMotion, type ComponentMotion } from '../motion.js'
import { useMavisTheme } from './theme.js'

/**
 * A private decorative surface that follows a state. Unlike `useComponentState`, a change plays
 * after the whole flush, so a surface that leaves the tree in the same update is released first
 * and never animated detached.
 */
export function useItemState(read: () => MotionValues, kind: ComponentMotion = 'feedback') {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let active: MotionPlayback | undefined
  onScopeDispose(
    surface.use((owner) => {
      owner.set(read())
      return () => active?.stop()
    }),
  )
  watch(
    read,
    () =>
      void nextTick(() => {
        if (surface.available) active = surface.animate(read(), componentMotion(theme.value, kind))
      }),
    { deep: true, flush: 'post' },
  )
  return surface
}

/**
 * The mark of a selectable chip. Selecting pops the check in; clearing a chip without its own
 * icon lets the check shrink away before it is hidden, so the reserved space never changes.
 * `leaving` keeps the check visible during that exit; the selection itself is never delayed.
 */
export function useChipMark(selected: () => boolean, ownIcon: () => boolean) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  const leaving = ref(false)
  let generation = 0
  let active: MotionPlayback | undefined
  onScopeDispose(
    surface.use((owner) => {
      owner.set({ opacity: 1, scale: 1 })
      return () => active?.stop()
    }),
  )
  watch(
    selected,
    (value) => {
      const token = ++generation
      const exits = !value && !ownIcon()
      leaving.value = exits && surface.available
      void nextTick(() => {
        if (token !== generation) return
        if (!surface.available) {
          leaving.value = false
          return
        }
        const { keyframes, transition } = momentMotion(theme.value, exits ? 'leave' : 'pop')
        const playback = surface.animate(keyframes, transition)
        active = playback
        if (exits)
          void playback.finished.then(() => {
            if (token !== generation) return
            leaving.value = false
            if (surface.available) surface.set({ opacity: 1, scale: 1 })
          })
      })
    },
    { flush: 'post' },
  )
  return { surface, leaving }
}

/**
 * A decoded photo settles into its frame: it fades in and eases from a slight zoom. `ready`
 * reports a decoded image; with `appear`, a photo mounted already decoded plays as well.
 */
export function useAvatarPhoto(ready: () => boolean, appear = false) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let active: MotionPlayback | undefined
  function play() {
    if (!surface.available) return
    active = surface.animate(
      { opacity: [0, 1], scale: [1.06, 1] },
      componentMotion(theme.value, 'overlay'),
    )
  }
  onScopeDispose(
    surface.use((owner) => {
      if (appear && ready()) play()
      else owner.set({ opacity: ready() ? 1 : 0, scale: 1 })
      return () => active?.stop()
    }),
  )
  watch(
    ready,
    (value) =>
      void nextTick(() => {
        if (!surface.available || ready() !== value) return
        if (value) play()
        else {
          active?.stop()
          surface.set({ opacity: 0, scale: 1 })
        }
      }),
    { flush: 'post' },
  )
  return surface
}
