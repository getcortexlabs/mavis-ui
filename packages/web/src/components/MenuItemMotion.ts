import { defineComponent, h, ref, watch } from 'vue'
import { menuItemMotion, momentMotion } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import type { Keyframes, WebRuntime } from '@rafaelaugusto/jolt/web'
import { useConnectedMotion } from '../connected-motion.js'
import { useMotionContext } from '../motion-context.js'

/** A menu action's private box: it arrives in turn and acknowledges the choice. */
export const MenuItemMotion = defineComponent({
  name: 'MMenuItemMotion',
  props: {
    index: { type: Number, default: 0 },
    above: Boolean,
    chosen: Boolean,
  },
  setup(props, { slots }) {
    const { theme } = useMavisTheme()
    const element = ref<HTMLElement>()
    useConnectedMotion(element, useMotionContext(), (runtime, target) => {
      const arrival = menuItemMotion(theme.value, props.index, props.above)
      runtime.set(target, arrival.from)
      const geometry = runtime.observeGeometry(target)
      let playback: ReturnType<WebRuntime['animate']> = runtime.animate(
        target,
        arrival.to,
        arrival.transition,
      )
      const off = watch(
        () => props.chosen,
        (chosen) => {
          if (!chosen) return
          const { keyframes, transition } = momentMotion(theme.value, 'bump')
          playback = runtime.animate(target, keyframes as Keyframes, transition)
        },
      )
      return () => {
        off()
        playback.stop()
        runtime.release(target)
        geometry.dispose()
      }
    })
    return () =>
      h(
        'div',
        { ref: element, class: 'm-menu-item', 'data-chosen': props.chosen || undefined },
        slots.default?.(),
      )
  },
})
