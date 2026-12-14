import { useIconContent } from '../icons.js'
import { defineComponent, h, mergeProps, shallowRef, watch } from 'vue'
import { iconProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { resolveIconSize } from '@getcortexlabs/mavis-core'
import type { replaceMotionSymbol } from '@getcortexlabs/mavis-core/experimental'
import { webAttrs } from '../style.js'
import { useMotionSurface } from '../use-motion-surface.js'
// Internal marks can animate their surface without installing replacement effects.
export function createIconGlyph(replace?: typeof replaceMotionSymbol) {
  return defineComponent({
    name: 'MIcon',
    inheritAttrs: false,
    props: iconProps,
    setup(props, { attrs }) {
      const { theme } = useMavisTheme()
      const renderIcon = useIconContent()
      const motion = useMotionSurface(() => props.motionSurface)
      const layer = shallowRef<HTMLElement>()
      if (replace)
        watch(
          () => props.name,
          () => {
            const surface = props.motionSurface
            const next = layer.value
            const host = next?.parentElement
            if (
              !props.replace ||
              !surface?.available ||
              !next ||
              !host ||
              !surface.supports('symbol')
            )
              return
            // Vue has updated the artwork, including application-provided SVG components.
            // Jolt takes a detached layer and puts that same node back synchronously.
            next.remove()
            try {
              replace(surface, { replace: next })
            } catch {
              // An unsupported replacement still shows the controlled icon.
              if (next.parentNode !== host) host.appendChild(next)
            }
          },
          { flush: 'post' },
        )
      return () => {
        const icon = renderIcon(props.name, resolveIconSize(props.size))
        const size = `${resolveIconSize(props.size)}px`
        return h(
          'span',
          mergeProps(
            motion,
            {
              class: 'm-icon',
              style: {
                fontFamily: icon.fontFamily,
                fontSize: size,
                width: size,
                height: size,
                lineHeight: 1,
                color: theme.value.colors[props.tone],
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              },
            },
            webAttrs({ ...attrs, id: props.id }),
            props.label ? { role: 'img', 'aria-label': props.label } : { 'aria-hidden': 'true' },
          ),
          props.motionSurface
            ? h(
                'span',
                { ref: layer, 'data-jolt-symbol-layer': '', 'aria-hidden': 'true' },
                icon.content,
              )
            : icon.content,
        )
      }
    },
  })
}
