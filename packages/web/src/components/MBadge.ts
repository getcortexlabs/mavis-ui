import { useMotionSurface } from '../use-motion-surface.js'
import { useMotionEnvironment } from '../motion-environment.js'
import { badgePulse, fontFamily } from '@getcortexlabs/mavis-core'
import { defineComponent, h, markRaw, mergeProps, shallowRef, watch } from 'vue'
import {
  badgeProps,
  useMavisTheme,
  useMomentPresence,
  useMotionLoop,
  useTextRoll,
  viewAttrs,
} from '@getcortexlabs/mavis-core/vue'
import { badgeColors } from '@getcortexlabs/mavis-core'
import { createMotionSurface } from '@getcortexlabs/mavis-core/experimental'
import { webAttrs } from '../style.js'
import { MText } from './MText.js'
import { installMotionFeatures } from '../motion-features.js'
import { text } from '../features/glyphs.js'

installMotionFeatures([text])

const inherit = {
  fontFamily: 'inherit',
  fontSize: 'inherit',
  fontWeight: 'inherit',
  letterSpacing: 'inherit',
  lineHeight: 'inherit',
  color: 'inherit',
  textAlign: 'inherit',
  whiteSpace: 'inherit',
} as const

export const MBadge = defineComponent({
  name: 'MBadge',
  inheritAttrs: false,
  props: badgeProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const presence = useMomentPresence(() => props.visible, { appear: () => props.appear })
    const motion = useMotionSurface(() => presence.surface)
    const element = shallowRef<HTMLElement>()
    const environment = useMotionEnvironment(element)
    // The same ring as the other renderers, through the region's Jolt runtime.
    const ring = useMotionLoop(
      () => props.pulse && props.visible && !environment.reduced,
      badgePulse,
      () => environment.paused,
    )
    const halo = useMotionSurface(() => (props.pulse ? ring : undefined))
    watch(
      () => props.text,
      () => presence.play('bump'),
      { flush: 'post' },
    )
    // The count rolls under the bump; the label and the visible text change at once.
    const count = markRaw(createMotionSurface())
    useTextRoll(
      () => count,
      () => props.text,
    )
    return () =>
      presence.present.value
        ? h(
            'span',
            mergeProps(webAttrs({ ...attrs, ...viewAttrs(props) }), {
              ...motion,
              ref: element,
              class: 'm-badge',
              role: props.accessibilityLabel ? 'img' : undefined,
              'data-pulse': props.pulse || undefined,
              inert: !props.visible || undefined,
              style: {
                ...badgeColors(theme.value.colors, props.tone),
                display: 'inline-block',
                alignSelf: 'flex-start',
                boxSizing: 'border-box',
                maxWidth: '100%',
                minWidth: props.size === 'sm' ? '22px' : '28px',
                padding: props.size === 'sm' ? '3px 8px' : '5px 10px',
                borderRadius: '999px',
                fontFamily: fontFamily(theme.value.typography.body.fontFamily, 'web'),
                fontSize: props.size === 'sm' ? '0.6875rem' : '0.8125rem',
                fontWeight: 600,
                lineHeight: 1.4,
                textAlign: 'center',
                overflowWrap: 'anywhere',
                whiteSpace: 'normal',
              },
            }),
            [
              props.pulse
                ? h('span', { ...halo, class: 'm-badge-ring', 'aria-hidden': 'true' })
                : null,
              h(MText, {
                as: 'span',
                text: String(props.text),
                motionSurface: count,
                style: inherit,
              }),
            ],
          )
        : null
  },
})
