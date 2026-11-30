import { computed, watch, type Ref } from 'vue'
import { useConnectedMotion } from './connected-motion.js'
import { useMotionContext } from './motion-context.js'
import {
  bindMotionScrollSource,
  type MotionScrollAdapter,
  type MotionScrollSource,
} from '@getcortexlabs/mavis-core/experimental'

import { scrollGeometry } from './scroll-geometry.js'

const sources = new WeakMap<
  MotionScrollAdapter,
  { target: HTMLElement; geometry: ReturnType<typeof scrollGeometry> }
>()
export function webScrollGeometry(adapter: MotionScrollAdapter) {
  const source = sources.get(adapter)
  if (!source) throw new TypeError('Use a mounted scrolling MScreen in this renderer.')
  return source.geometry
}
export function webScrollElement(adapter: MotionScrollAdapter) {
  const source = sources.get(adapter)
  if (!source) throw new TypeError('Use a scrolling MScreen in this renderer.')
  return source.target
}

export function useScrollMotion(
  element: Ref<HTMLElement | undefined>,
  source: () => MotionScrollSource | undefined,
  enabled: () => boolean,
) {
  let release: (() => void) | undefined
  const clear = () => {
    release?.()
    release = undefined
  }
  const attach = (target: HTMLElement) => {
    clear()
    const reference = source()
    if (!enabled() || !reference) return
    const adapter: MotionScrollAdapter = { kind: 'web' }
    const geometry = scrollGeometry(target, () => reference.refresh())
    sources.set(adapter, { target, geometry })
    try {
      const unbind = bindMotionScrollSource(reference, adapter)
      release = () => {
        geometry.dispose()
        sources.delete(adapter)
        unbind()
      }
    } catch (error) {
      geometry.dispose()
      sources.delete(adapter)
      throw error
    }
  }
  const target = computed(() => (enabled() && source() ? element.value : undefined))
  useConnectedMotion(target, useMotionContext(), (_, connected) => {
    const stop = watch([source, enabled], () => attach(connected), {
      immediate: true,
      flush: 'post',
    })
    return () => {
      stop()
      clear()
    }
  })
}
