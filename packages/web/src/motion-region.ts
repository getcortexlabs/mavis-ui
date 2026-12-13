import { onBeforeUnmount, provide, shallowRef, watch, type VNode } from 'vue'
import { bindMotionRegion, type MotionRegion } from '@getcortexlabs/mavis-core/experimental'
import { createMotionContext, motionContextKey, useMotionContext } from './motion-context.js'
import { isComponentMotionRegion } from '@getcortexlabs/mavis-core/vue'
import { useConnectedMotion } from './connected-motion.js'
import { regionFeatures } from './lazy-motion.js'
import { regions } from './motion-registry.js'

export { webRegion, webRegionDiagnostics } from './motion-registry.js'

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
  const later = regionFeatures()
  let release: (() => void) | undefined
  let cancel = () => {}
  const clear = () => {
    cancel()
    cancel = () => {}
    release?.()
    release = undefined
  }
  useConnectedMotion(element, context, (runtime, target) => {
    const stop = watch(
      reference,
      (region) => {
        clear()
        if (!region) return
        cancel = later(({ regionAdapter }) => {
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
        })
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
