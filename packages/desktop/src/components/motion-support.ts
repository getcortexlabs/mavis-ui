import { onBeforeUnmount, ref } from 'vue'
import type { DesktopHost } from '../host.js'
import { hostAttrs } from '../style.js'

/**
 * How long a pose written now takes to reach what the Mac draws. The AppKit driver starts a
 * movement from the presentation layer, which only takes a pose once the run loop commits it, so
 * an entrance started in the same turn would run from the old value.
 */
export const poseDelay = 32

/** Whether motion is reduced, following the host and the application override of it. */
export function useReducedMotion(host: DesktopHost) {
  const reduced = ref(host.reducedMotion())
  const stop = host.onReducedMotion(() => {
    reduced.value = host.reducedMotion()
  })
  onBeforeUnmount(() => {
    stop()
  })
  return reduced
}

/** Whether the window can be seen, for motion that would run behind other windows. */
export function useWindowVisible(host: DesktopHost) {
  const visible = ref(host.visible())
  const stop = host.onVisibility(() => {
    visible.value = host.visible()
  })
  onBeforeUnmount(() => {
    stop()
  })
  return visible
}

/** The host attributes of a component whose published props name only its id. */
export function ownAttrs(name: string, id: string | undefined, attrs: Record<string, unknown>) {
  const { accessibilityLabel, accessibilityHidden, ...rest } = attrs
  return hostAttrs(
    name,
    {
      id,
      accessibilityLabel: accessibilityLabel === undefined ? undefined : String(accessibilityLabel),
      accessibilityHidden: accessibilityHidden === '' || accessibilityHidden === true,
    },
    rest,
  )
}
