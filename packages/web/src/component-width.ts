import { ref, watch } from 'vue'
import { componentMotion } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useConnectedMotion } from './connected-motion.js'
import { useMotionContext } from './motion-context.js'
import { animateSize } from '@rafaelaugusto/jolt/web/layout'

/** The rail owns its width; labels and focus targets retain their natural geometry. */
export function useComponentWidth(read: () => number) {
  const element = ref<HTMLElement>()
  const { theme } = useMavisTheme()
  useConnectedMotion(element, useMotionContext(), (runtime, target) => {
    target.style.width = `${read()}px`
    let playback: ReturnType<typeof animateSize> | undefined
    const off = watch(
      read,
      (width) => {
        playback = animateSize(runtime, target, { width }, componentMotion(theme.value, 'layout'))
      },
      { flush: 'post' },
    )
    return () => {
      off()
      playback?.stop({ restore: true })
      target.style.width = `${read()}px`
    }
  })
  // Any parent render rewrites every inline style of the host, so the resting width travels as a
  // custom property the stylesheet reads, never as `width`, which belongs to this helper.
  return {
    get style() {
      return { '--m-component-width': `${read()}px` }
    },
    ref: (component: unknown) => {
      element.value = (component as { $el?: HTMLElement } | null)?.$el
    },
  }
}
