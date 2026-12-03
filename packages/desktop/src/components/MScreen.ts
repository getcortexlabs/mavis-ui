import { defineComponent, h, provide } from 'vue'
import {
  layoutDirection,
  screenProps,
  useAppToastHost,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { useScrollSource } from '../motion-scroll.js'
import { useMotionRegion } from '../motion-region.js'
import { hostAttrs } from '../style.js'
import { MToast } from './MToast.js'

export const MScreen = defineComponent({
  name: 'MScreen',
  inheritAttrs: false,
  props: screenProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const appToast = useAppToastHost()
    const node = useNode()
    useMotionRegion(() => props.motionRegion, node)
    useScrollSource(host, () => (props.scroll ? props.motionScroll : undefined), node)
    // A region judges entrances by what the window shows: the screen tells the host it moved.
    const scrolled = () => {
      if (node.value) host.scrolled(node.value)
    }
    provide(layoutDirection, 'column')
    return () => {
      const insets = host.backend.insets()
      const screen = h(
        'scroll',
        {
          ref: node,
          scroll: props.scroll ? props.scrollAxis : undefined,
          onScroll: props.scroll ? scrolled : undefined,
          direction: 'column',
          align: 'stretch',
          backgroundColor: theme.value.colors.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          ...hostAttrs('MScreen', props, attrs),
        },
        [
          slots.default?.(),
          appToast?.requested.value
            ? h(MToast, { controller: appToast.controller, closeLabel: appToast.closeLabel })
            : null,
        ],
      )
      return slots.overlay
        ? h('view', { layout: 'layers' }, [
            screen,
            h('view', { absolute: true, layout: 'layers', passthrough: true }, slots.overlay()),
          ])
        : screen
    }
  },
})
