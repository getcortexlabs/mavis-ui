import { defineComponent, h, onBeforeUnmount, watch } from 'nativescript-vue'
import type { EventData, View } from '@nativescript/core'
import { animate } from '@rafaelaugusto/jolt'
import { menuItemMotion, momentMotion } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'

/** A menu action's private view: it arrives in turn and acknowledges the choice. */
export const MenuItemMotion = defineComponent({
  name: 'MMenuItemMotion',
  props: {
    index: { type: Number, default: 0 },
    above: Boolean,
    chosen: Boolean,
  },
  setup(props, { slots }) {
    const { theme } = useMavisTheme()
    let target: View | undefined
    let playback: ReturnType<typeof animate> | undefined
    function stop() {
      playback?.stop()
      playback = undefined
    }
    function unload() {
      stop()
      target = undefined
    }
    watch(
      () => props.chosen,
      (chosen) => {
        if (!chosen || !target?.isLoaded) return
        const { keyframes, transition } = momentMotion(theme.value, 'bump')
        stop()
        playback = animate(target, keyframes, transition)
      },
      { flush: 'post' },
    )
    onBeforeUnmount(unload)
    return () =>
      h(
        'StackLayout',
        {
          onLoaded: (event: EventData) => {
            unload()
            target = event.object as View
            const arrival = menuItemMotion(theme.value, props.index, props.above)
            // The staggered start holds the first frame, so later actions do not flash in.
            target.opacity = arrival.from.opacity
            target.translateY = arrival.from.y
            playback = animate(target, arrival.to, arrival.transition)
          },
          onUnloaded: unload,
        },
        slots.default?.(),
      )
  },
})
