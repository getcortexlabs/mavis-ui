import { cloneVNode, defineComponent, onBeforeUnmount } from 'nativescript-vue'
import { Application, ScrollView, type EventData, type View } from '@nativescript/core'
import { reducedMotion } from '@rafaelaugusto/jolt'
import type { ChartSight as Sight } from '@getcortexlabs/mavis-core/vue'

function scroller(view: View) {
  for (let parent = view.parent as View | undefined; parent; parent = parent.parent as View)
    if (parent instanceof ScrollView) return parent
}

/**
 * Reports when its only child is first inside the nearest scroll view, from layout and scroll
 * events. It adds no view of its own and stops listening once seen.
 */
export const ChartSight = defineComponent({
  name: 'MavisChartSight',
  emits: { sight: (_state: Sight) => true },
  setup(_, { slots, emit }) {
    let target: View | undefined,
      root: ScrollView | undefined,
      seen = false,
      last: boolean | undefined
    function check() {
      if (seen || !target?.isLoaded || Application.suspended) return
      const size = target.getActualSize()
      let visible = size.width > 0 && size.height > 0
      if (visible && root?.isLoaded) {
        const point = target.getLocationRelativeTo(root),
          bounds = root.getActualSize()
        visible =
          !!point &&
          point.x < bounds.width &&
          point.x + size.width > 0 &&
          point.y < bounds.height &&
          point.y + size.height > 0
      }
      if (visible) {
        seen = true
        detach()
      }
      if (visible || last !== visible) emit('sight', { visible, reduced: reducedMotion() })
      last = visible
    }
    function detach() {
      root?.off('scroll', check)
      root?.off('layoutChanged', check)
      target?.off('layoutChanged', check)
      root = undefined
    }
    function load(event: EventData) {
      detach()
      target = event.object as View
      if (seen) return
      root = scroller(target)
      root?.on('scroll', check)
      root?.on('layoutChanged', check)
      target.on('layoutChanged', check)
      check()
    }
    function unload() {
      detach()
      target = undefined
    }
    onBeforeUnmount(unload)
    return () => {
      const [only] = slots.default?.() ?? []
      return only ? cloneVNode(only, { onLoaded: load, onUnloaded: unload }) : null
    }
  },
})
