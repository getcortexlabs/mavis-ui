import { onBeforeUnmount, ref, watch, type ShallowRef } from 'vue'
import {
  bindMotionSurface,
  type MotionFrames,
  type MotionPoseValues,
  type MotionSurface,
} from '@getcortexlabs/mavis-core/experimental'
import { useDesktopHost } from '../context.js'
import { surfaceAdapter } from '../motion.js'
import type { NativeNode } from '../node.js'

function planar<T extends MotionFrames | MotionPoseValues>(values: T): T {
  return Object.fromEntries(Object.entries(values).filter(([key]) => !key.startsWith('scale'))) as T
}

/**
 * Binds a surface for its opacity and translation. The desktop drivers scale around the top-left
 * corner (jolt#570): a pop or a bump would grow out of a corner, so it fades instead.
 */
export function usePlanarSurface(
  surface: () => MotionSurface | undefined,
  node: ShallowRef<NativeNode | undefined>,
) {
  const host = useDesktopHost()
  let release: (() => void) | undefined
  watch(
    [surface, node],
    ([reference, target]) => {
      release?.()
      release = undefined
      if (!reference || !target) return
      const adapter = surfaceAdapter(host, target)
      release = bindMotionSurface(reference, {
        animate: (values, options) => adapter.animate(planar(values), options),
        set: (values) => adapter.set(planar(values)),
      })
    },
    { immediate: true, flush: 'post' },
  )
  onBeforeUnmount(() => {
    release?.()
    release = undefined
  })
}

/** Whether motion should settle at once, kept current when the application overrides it. */
export function useReducedMotion() {
  const host = useDesktopHost()
  const reduced = ref(host.reducedMotion())
  const stop = host.onReducedMotion(() => {
    reduced.value = host.reducedMotion()
  })
  onBeforeUnmount(() => {
    stop()
  })
  return reduced
}

/**
 * Reports the control that has the keyboard after each key pressed in the window. Keyboard focus
 * moves by keys, and the hosts have no focus event for a pressable.
 */
export function useKeyboardFocus(listener: (focused: NativeNode | null) => void) {
  const host = useDesktopHost()
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = host.onKey(() => {
    clearTimeout(timer)
    // The key moves the keyboard after the listeners of the window have seen it.
    timer = setTimeout(() => {
      if (!host.closed) listener(host.backend.focused())
    }, 0)
    return false
  })
  onBeforeUnmount(() => {
    stop()
    clearTimeout(timer)
  })
}

export function within(ancestor: NativeNode | undefined, node: NativeNode | null) {
  if (!ancestor) return false
  for (let current = node; current; current = current.parent) if (current === ancestor) return true
  return false
}
