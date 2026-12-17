import { componentHaptic } from '../surface-binding.js'
import { markRaw, onScopeDispose, watch } from '@vue/runtime-core'
import { createMotionSurface, type MotionPlayback } from '../experimental.js'
import { buttonIconPose, type ButtonIconState } from '../button-motion.js'
import { momentMotion, pressMotion } from '../motion.js'
import type { IconName } from '../icon.js'
import { useMavisTheme } from './theme.js'

/** @internal A private icon surface that follows its button's hover and press. */
export function useButtonIconMotion(
  name: () => IconName | undefined,
  state: () => ButtonIconState,
) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  onScopeDispose(
    surface.use((owner) => {
      owner.set(buttonIconPose(name(), state()))
    }),
  )
  watch(
    [state, name],
    ([next]) => {
      if (!surface.available) return
      const press = pressMotion(theme.value.motion)
      surface.animate(
        buttonIconPose(name(), next),
        next === 'press' ? press.pressed[1] : press.released[1],
      )
    },
    { flush: 'post' },
  )
  return surface
}

/**
 * The result of an action, played on the control that started it. Pass `surface` as the
 * `motionSurface` of an MButton or MCard, then call `confirm()` or `refuse()` when the work
 * settles. The control's own press and the surface's other channels are left alone.
 */
export function useActionOutcome(options: { haptic?: boolean } = {}) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let active: MotionPlayback | undefined
  onScopeDispose(surface.use(() => () => active?.stop()))
  function play(kind: 'bump' | 'shake', haptic: 'light' | 'medium') {
    if (!surface.available) return false
    const { keyframes, transition } = momentMotion(theme.value, kind)
    active = surface.animate(keyframes, {
      ...transition,
      ...(options.haptic === false ? {} : componentHaptic(surface, haptic)),
    })
    return true
  }
  return {
    surface,
    /** Returns false while the control is not mounted or loaded. */
    confirm: () => play('bump', 'light'),
    refuse: () => play('shake', 'medium'),
  }
}
