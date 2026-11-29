import { useIconContent } from '../icons.js'
import { defineComponent, h, mergeProps, onBeforeUnmount, render, watch, type VNode } from 'vue'
import { iconProps, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { resolveIconSize, type IconName } from '@getcortexlabs/mavis-core'
import { replaceMotionSymbol } from '@getcortexlabs/mavis-core/experimental'
import { webAttrs } from '../style.js'
import { useMotionSurface } from '../use-motion-surface.js'

export const MIcon = defineComponent({
  name: 'MIcon',
  inheritAttrs: false,
  props: iconProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const renderIcon = useIconContent()
    const motion = useMotionSurface(() => props.motionSurface)
    // Read once: Vue keeps rendering the first artwork and Jolt swaps the live layer.
    const replacing = props.replace && props.motionSurface !== undefined
    let rendered = props.name
    let host: HTMLElement | undefined
    const layers = new Set<HTMLElement>()
    const layer = (name: IconName) => {
      const element = host!.ownerDocument.createElement('span')
      element.setAttribute('data-jolt-symbol-layer', '')
      element.setAttribute('aria-hidden', 'true')
      const { content } = renderIcon(name, resolveIconSize(props.size))
      if (typeof content === 'string') element.textContent = content
      else {
        render(content as VNode, element)
        layers.add(element)
      }
      return element
    }
    const retire = (keep: HTMLElement) => {
      for (const element of [...layers])
        if (element !== keep && !element.isConnected) {
          render(null, element)
          layers.delete(element)
        }
    }
    if (replacing)
      watch(
        () => props.name,
        (name, previous) => {
          if (name === previous) return
          if (!host) {
            rendered = name
            return
          }
          const next = layer(name)
          const surface = props.motionSurface
          let played = false
          if (surface?.available && surface.supports('symbol'))
            try {
              replaceMotionSymbol(surface, { replace: next })
              played = true
            } catch {
              played = false
            }
          if (!played) host.replaceChildren(next)
          retire(next)
        },
        { flush: 'pre' },
      )
    onBeforeUnmount(() => {
      for (const element of layers) render(null, element)
      layers.clear()
    })
    const own = {
      onVnodeMounted: (vnode: VNode) => {
        host = vnode.el as HTMLElement
      },
      onVnodeBeforeUnmount: () => {
        host = undefined
      },
    }
    return () => {
      const icon = renderIcon(replacing ? rendered : props.name, resolveIconSize(props.size))
      const size = `${resolveIconSize(props.size)}px`
      return h(
        'span',
        mergeProps(
          motion,
          own,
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
              { key: 'layer', 'data-jolt-symbol-layer': '', 'aria-hidden': 'true' },
              icon.content,
            )
          : icon.content,
      )
    }
  },
})
