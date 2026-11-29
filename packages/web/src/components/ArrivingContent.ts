import { defineComponent, h, ref, type PropType } from 'vue'
import type { Keyframes } from '@rafaelaugusto/jolt/web'
import { useConnectedMotion } from '../connected-motion.js'
import { useMotionContext } from '../motion-context.js'

export interface Arrival {
  keyframes: Partial<Record<string, readonly (number | null)[]>>
  transition: object
}

/**
 * A wrapper that plays one arrival when it connects and then returns to a plain element.
 * Application content keeps no transform ancestor after the motion, and whatever owns focus
 * or a role stays outside this node.
 */
export const ArrivingContent = defineComponent({
  name: 'MavisArrivingContent',
  props: {
    arrival: { type: Object as PropType<Arrival | null>, default: null },
    delay: { type: Number, default: 0 },
  },
  setup(props, { slots }) {
    const element = ref<HTMLElement>()
    useConnectedMotion(element, useMotionContext(), (runtime, target) => {
      // Reduced motion settles spatial channels at once but still fades; an arrival is decoration.
      if (!props.arrival || runtime.reducedMotion()) return () => {}
      const playback = runtime.animate(target, props.arrival.keyframes as Keyframes, {
        ...props.arrival.transition,
        ...(props.delay ? { delay: props.delay } : {}),
      })
      // App content may resize while it arrives; Jolt accepts that only from an observed surface.
      const geometry = runtime.observeGeometry(target)
      let released = false
      const release = () => {
        if (released) return
        released = true
        playback.stop()
        runtime.release(target)
        geometry.dispose()
      }
      void playback.finished.then(release)
      return release
    })
    return () => h('div', { ref: element, style: { minWidth: 0 } }, slots.default?.())
  },
})
