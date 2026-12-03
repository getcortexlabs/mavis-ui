import { defineComponent, h, watch } from 'vue'
import { nonNegative } from '@getcortexlabs/mavis-core'
import { revealProps, useMavisTheme, useRevealState } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { revealHost } from '../motion.js'
import { boxProps, hostAttrs } from '../style.js'
import { MColumn } from './layout.js'

export const MReveal = defineComponent({
  name: 'MReveal',
  inheritAttrs: false,
  props: revealProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const state = useRevealState(() => props.show)
    const node = useNode()
    watch(
      node,
      (target) => {
        if (target) return state.attach(revealHost(host, target, () => theme.value))
      },
      { flush: 'post' },
    )
    return () => {
      const { show, id, accessibilityLabel, accessibilityHidden, grow, shrink, width, ...content } =
        props
      if (!state.present.value) return null
      const box = boxProps(theme.value, { grow, shrink: shrink ?? 0, width })
      return h(
        'view',
        {
          ref: node,
          grow: nonNegative(box.grow, 'grow'),
          shrink: box.shrink,
          width: box.width,
          direction: 'column',
          align: 'stretch',
          state: state.phase.value,
          ...hostAttrs('MReveal', { id, accessibilityLabel }, attrs),
          accessibilityHidden: !show || accessibilityHidden || undefined,
        },
        [h(MColumn, content, slots)],
      )
    }
  },
})
