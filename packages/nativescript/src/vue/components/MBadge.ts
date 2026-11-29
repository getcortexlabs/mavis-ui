import { defineComponent, h, mergeProps, watch } from 'nativescript-vue'
import {
  badgeProps,
  useMavisTheme,
  useMomentPresence,
  useMotionLoop,
} from '@getcortexlabs/mavis-core/vue'
import { badgeColors } from '@getcortexlabs/mavis-core'
import { useMotionEnvironment } from '../use-motion-environment.js'
import { MBox } from './layout.js'
import { MText } from './MText.js'

export const MBadge = defineComponent({
  name: 'MBadge',
  inheritAttrs: false,
  props: badgeProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const presence = useMomentPresence(() => props.visible, { appear: () => props.appear })
    const environment = useMotionEnvironment()
    const ring = useMotionLoop(
      () => props.pulse && props.visible && !environment.state.reduced && !environment.state.paused,
      () => ({
        frames: { scale: [1, 1.35], opacity: [0.55, 0] },
        options: { type: 'tween', duration: 1800, ease: 'easeOut' },
        rest: { scale: 1, opacity: 0 },
      }),
    )
    watch(
      () => props.text,
      () => presence.play('bump'),
      { flush: 'post' },
    )
    return () => {
      if (!presence.present.value) return null
      const colors = badgeColors(theme.value.colors, props.tone)
      const label = h(
        MText,
        mergeProps(props.pulse ? {} : attrs, {
          id: props.id,
          text: String(props.text),
          motionSurface: presence.surface,
          variant: 'caption',
          accessibilityLabel: props.accessibilityLabel,
          accessibilityHidden: props.accessibilityHidden,
          style: {
            ...colors,
            alignSelf: 'flex-start',
            fontSize: props.size === 'sm' ? 11 : 13,
            fontWeight: '600',
            padding: props.size === 'sm' ? '3 8' : '5 10',
            borderRadius: 999,
            textAlignment: 'center',
            minWidth: props.size === 'sm' ? 22 : 28,
          },
        }),
      )
      if (!props.pulse) return label
      return h(
        MBox,
        mergeProps(attrs, {
          clipToBounds: false,
          style: { alignSelf: 'flex-start' },
          ...environment.handlers,
        }),
        {
          default: () => [
            h(MBox, {
              motionSurface: ring,
              radius: 'full',
              accessible: false,
              accessibilityHidden: true,
              isUserInteractionEnabled: false,
              style: { borderWidth: 2, borderColor: colors.color, opacity: 0 },
            }),
            label,
          ],
        },
      )
    }
  },
})
