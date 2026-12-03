import { type EventData, type View } from '@nativescript/core'
import { animate } from '@rafaelaugusto/jolt'
import { defineComponent, h, onScopeDispose, type VNode } from 'nativescript-vue'
import { componentMotion } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { ChromeGlass } from './ChromeGlass.js'

/** Keep the material views as siblings so UIKit can fuse their moving edges. */
export const GlassDialPanel = defineComponent({
  props: { above: Boolean, anchorWidth: Number, anchorOffset: Number },
  setup(props, { slots, expose }) {
    const { theme } = useMavisTheme()
    const actions = new Map<View, { x: number; y: number; playback?: ReturnType<typeof animate> }>()
    let trigger: View | undefined
    let expanded = true
    function play(view: View, entering: boolean, fresh = false) {
      const state = actions.get(view)!
      state.playback?.stop()
      state.playback = animate(
        view,
        entering
          ? fresh
            ? { x: [state.x, 0], y: [state.y, 0] }
            : { x: 0, y: 0 }
          : { x: state.x, y: state.y },
        componentMotion(theme.value, 'overlay'),
      )
      return state.playback.finished
    }
    function layout({ object }: EventData) {
      const view = object as View
      if (
        !trigger?.isLoaded ||
        !trigger.getActualSize().height ||
        !view.getActualSize().height ||
        actions.has(view)
      )
        return
      const offset = trigger.getLocationRelativeTo(view)
      if (!offset) return
      actions.set(view, {
        x: offset.x + (trigger.getActualSize().width - view.getActualSize().width) / 2,
        y: offset.y + (trigger.getActualSize().height - view.getActualSize().height) / 2,
      })
      if (expanded) void play(view, true, true)
    }
    function toggle(open: boolean) {
      expanded = open
      return Promise.all([...actions.keys()].map((view) => play(view, open)))
    }
    expose({ toggle })
    onScopeDispose(() => {
      for (const state of actions.values()) state.playback?.stop()
      actions.clear()
    })
    return () => {
      const nodes = slots.default?.() ?? []
      const row = (index: number) => (props.above ? index : index + 1)
      const actionsViews = nodes.map((node: VNode, index: number) =>
        h(
          ChromeGlass,
          {
            key: node.key ?? 'close',
            row: row(index),
            capsule: true,
            marginBottom: props.above ? 12 : 0,
            marginTop: props.above ? 0 : 12,
            onLayoutChanged: layout,
            onUnloaded: ({ object }: EventData) => {
              const view = object as View
              actions.get(view)?.playback?.stop()
              actions.delete(view)
            },
          },
          () => node,
        ),
      )
      return h(
        'MavisGlassContainer',
        {
          rows: Array(nodes.length + 1)
            .fill('auto')
            .join(','),
          glassSpacing: 6,
        },
        [
          h(
            ChromeGlass,
            {
              key: 'trigger',
              capsule: true,
              row: props.above ? nodes.length : 0,
              width: props.anchorWidth,
              marginLeft: props.anchorOffset,
              horizontalAlignment: 'left',
              onLoaded: ({ object }: EventData) => {
                trigger = object as View
              },
              onLayoutChanged: ({ object }: EventData) => {
                const parent = (object as View).parent as View | undefined
                parent?.eachChildView((child) => {
                  if (child !== trigger) layout({ object: child, eventName: 'layoutChanged' })
                  return true
                })
              },
            },
            slots.trigger,
          ),
          ...actionsViews,
        ],
      )
    }
  },
})
