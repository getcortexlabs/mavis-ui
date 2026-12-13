import { onBeforeUnmount, provide, shallowRef, watch, type VNode } from 'vue'
import {
  bindMotionRegion,
  type MotionRegion,
  type MotionRegionAdapter,
  type MotionStep,
  type MotionSurfaceAdapter,
  type MotionTimelineStep,
} from '@getcortexlabs/mavis-core/experimental'
import { sequence, type WebRuntime } from '@rafaelaugusto/jolt/web'
import { createMotionContext, motionContextKey, useMotionContext } from './motion-context.js'
import { isComponentMotionRegion } from '@getcortexlabs/mavis-core/vue'
import { webSurfaceTarget } from './motion-surface.js'
import { useConnectedMotion } from './connected-motion.js'
import { regionFeatureMethods, type WebRegionMotion } from './motion-features.js'

const regions = new WeakMap<MotionRegionAdapter, { target: HTMLElement; runtime: WebRuntime }>()
export function webRegion(adapter: MotionRegionAdapter) {
  const region = regions.get(adapter)
  if (!region) throw new TypeError('Use a mounted Web motion region.')
  return region
}
const focusable =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
/** Before a render removes the children at `leaving`, the nearest child that stays takes focus. */
function handoffFocus(target: HTMLElement, leaving: readonly number[], count: number) {
  const active = target.ownerDocument.activeElement
  if (!active || active === target || !target.contains(active)) return
  const children = [...target.children]
  if (children.length !== count) return
  const index = children.findIndex((child) => child.contains(active))
  if (!leaving.includes(index)) return
  for (let distance = 1; distance < count; distance++)
    for (const at of [index + distance, index - distance]) {
      if (at < 0 || at >= count || leaving.includes(at)) continue
      const child = children[at]!
      const next = child.matches(focusable) ? child : child.querySelector(focusable)
      if (next instanceof HTMLElement && !next.closest('[inert]')) {
        next.focus({ preventScroll: true })
        if (next.ownerDocument.activeElement === next) return
      }
    }
}
function regionAdapter(runtime: WebRuntime, target: HTMLElement): MotionRegionAdapter {
  const resolve = (surface: MotionSurfaceAdapter) => {
    const value = webSurfaceTarget(surface)
    if (value.runtime !== runtime || !target.contains(value.target))
      throw new TypeError('Declare each surface inside this motion region.')
    return value.target
  }
  const steps = (
    items: readonly (MotionStep<MotionSurfaceAdapter> | MotionTimelineStep<MotionSurfaceAdapter>)[],
  ) =>
    items.map((step) =>
      typeof step === 'function' || 'run' in step
        ? step
        : ([resolve(step[0]), step[1], step[2]] as const),
    )
  const adapter: MotionRegionAdapter = {
    ...regionFeatureMethods({ runtime, target, resolve, steps: steps as WebRegionMotion['steps'] }),
    kind: 'web',
    handoffFocus: (leaving, count) => handoffFocus(target, leaving, count),
    sequence: (items) =>
      sequence(runtime, steps(items) as unknown as Parameters<typeof sequence>[1]),
  }
  regions.set(adapter, { target, runtime })
  return adapter
}

/** The MBox is the stable input/layout region, separate from every animated child. */
export function useMotionRegion(reference: () => MotionRegion | undefined) {
  const declared = Boolean(reference())
  if (!declared) {
    watch(reference, (region) => {
      if (region)
        throw new Error('Declare motionRegion when mounting MBox; remount to add a region.')
    })
    return {}
  }
  const context = isComponentMotionRegion(reference()!) ? useMotionContext() : createMotionContext()
  provide(motionContextKey, context)
  const element = shallowRef<HTMLElement>()
  let release: (() => void) | undefined
  const clear = () => {
    release?.()
    release = undefined
  }
  useConnectedMotion(element, context, (runtime, target) => {
    const stop = watch(
      reference,
      (region) => {
        clear()
        if (!region) return
        const adapter = regionAdapter(runtime, target)
        try {
          const unbind = bindMotionRegion(region, adapter)
          release = () => {
            try {
              unbind()
            } finally {
              regions.delete(adapter)
            }
          }
        } catch (error) {
          regions.delete(adapter)
          throw error
        }
      },
      { immediate: true, flush: 'post' },
    )
    return () => {
      stop()
      clear()
    }
  })
  onBeforeUnmount(clear)
  return {
    onVnodeMounted: (node: VNode) => {
      element.value = node.el as HTMLElement
    },
    onVnodeBeforeUnmount: () => {
      element.value = undefined
      clear()
    },
  }
}
