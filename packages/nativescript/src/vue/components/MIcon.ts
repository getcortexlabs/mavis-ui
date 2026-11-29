import { defineComponent, h, mergeProps, registerElement, watch } from 'nativescript-vue'
import { iconProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { iconFontFamily, iconGlyph, resolveIconSize } from '@getcortexlabs/mavis-core'
import { MavisLabel } from '../../native/label'
import { isIOS } from '@nativescript/core'
import { replaceMotionSymbol } from '@getcortexlabs/mavis-core/experimental'
import { useMotionSurface } from '../use-motion-surface.js'

registerElement('MavisIcon', () => MavisLabel)

export const MIcon = defineComponent({
  name: 'MIcon',
  inheritAttrs: false,
  props: iconProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const motion = useMotionSurface(() => props.motionSurface)
    // Read once. Jolt writes the new SF Symbol before Vue patches the same src, so the
    // native content transition runs instead of an immediate image swap.
    const replacing = props.replace && props.motionSurface !== undefined
    if (replacing && isIOS)
      watch(
        () => props.systemName,
        (name, previous) => {
          const surface = props.motionSurface
          if (!name || !previous || name === previous || !surface?.available) return
          if (!surface.supports('symbol')) return
          try {
            replaceMotionSymbol(surface, { replace: `sys://${name}` })
          } catch {
            return
          }
        },
        { flush: 'pre' },
      )
    return () => {
      const size = resolveIconSize(props.size)
      return h(
        props.systemName && isIOS ? 'Image' : 'MavisIcon',
        mergeProps(
          { onLoaded: motion.onLoaded, onUnloaded: motion.onUnloaded },
          {
            id: props.id,
            key: props.systemName && isIOS ? (replacing ? 'symbol' : props.systemName) : 'glyph',
            ...(props.systemName && isIOS
              ? {
                  src: `sys://${props.systemName}`,
                  width: size,
                  height: size,
                  tintColor: theme.value.colors[props.tone],
                }
              : { text: iconGlyph(props.name) }),
            textWrap: false,
            accessible: Boolean(props.label),
            accessibilityHidden: !props.label,
            accessibilityRole: 'image',
            accessibilityLabel: props.label,
            style: {
              fontFamily: iconFontFamily,
              fontSize: size,
              color: theme.value.colors[props.tone],
              textAlignment: 'center',
              verticalAlignment: 'middle',
              flexShrink: 0,
            },
          },
          attrs,
        ),
      )
    }
  },
})
