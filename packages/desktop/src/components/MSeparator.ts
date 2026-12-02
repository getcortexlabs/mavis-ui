import { defineComponent, h } from 'vue'
import { nonNegative, resolveSpace } from '@getcortexlabs/mavis-core'
import { separatorProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { hostAttrs } from '../style.js'

/**
 * A one-point line in the border colour. The space around it is the padding of a clear box, so
 * the line itself stretches across the stack it is in, or is centred when it has a length.
 */
export const MSeparator = defineComponent({
  name: 'MSeparator',
  inheritAttrs: false,
  props: separatorProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    return () => {
      const vertical = props.orientation === 'vertical'
      const spacing = resolveSpace(theme.value, props.spacing)
      const inset = resolveSpace(theme.value, props.inset)
      const length = props.length === undefined ? undefined : nonNegative(props.length, 'length')
      return h(
        'view',
        {
          direction: vertical ? 'row' : 'column',
          align: 'stretch',
          alignSelf: length === undefined ? 'stretch' : 'center',
          paddingX: vertical ? spacing : inset,
          paddingY: vertical ? inset : spacing,
          shrink: 0,
          passthrough: true,
          ...hostAttrs('MSeparator', { id: props.id }, attrs),
          accessibilityHidden: true,
        },
        [
          h('view', {
            width: vertical ? 1 : length,
            height: vertical ? length : 1,
            shrink: 0,
            backgroundColor: theme.value.colors.border,
          }),
        ],
      )
    }
  },
})
