import {
  defineComponent,
  h,
  mergeProps,
  watch,
  type Component,
  type PropType,
} from '@vue/runtime-core'
import { momentStagger } from '../motion.js'
import { useComponentMoment, useComponentState } from './component-motion.js'
import { useMavisTheme } from './theme.js'

/**
 * Decorative cells animate independently; the real editor never moves. The cell's box leans
 * toward the active position while its digit pops in as it arrives, and every digit takes its
 * turn in one wave when the code is complete.
 */
export function createPinCell(Text: Component, Box: Component) {
  return defineComponent({
    name: 'MPinCell',
    inheritAttrs: false,
    props: {
      active: Boolean,
      digit: String,
      complete: Boolean,
      index: { type: Number, default: 0 },
      digitStyle: { type: Object as PropType<Record<string, unknown>>, default: undefined },
    },
    setup(props, { attrs }) {
      const { theme } = useMavisTheme()
      const surface = useComponentState(() => ({ scale: props.active ? 1.04 : 1 }), 'feedback')
      // A complete code is greeted by the wave below; a pasted code does not pop every cell too.
      const digit = useComponentMoment(
        () => props.digit,
        (value, previous) => (value && value !== previous && !props.complete ? 'pop' : false),
      )
      watch(
        () => props.complete,
        (complete) => {
          if (complete) digit.play('bump', momentStagger(theme.value, props.index))
        },
        { flush: 'post' },
      )
      return () =>
        h(Box, mergeProps(attrs, { motionSurface: surface, accessibilityHidden: true }), () =>
          h(Text, {
            motionSurface: digit.surface,
            text: props.digit ?? '',
            accessibilityHidden: true,
            style: props.digitStyle,
          }),
        )
    },
  })
}
