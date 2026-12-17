import { defineComponent, h, ref } from 'vue'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useComponentPaint } from '../component-motion.js'

/** A separate decoration keeps the platform range input and hit target unchanged. */
export const RangeHalo = defineComponent({
  props: { active: Boolean, position: { type: Number, required: true } },
  setup(props) {
    const target = ref<HTMLElement>()
    const { theme } = useMavisTheme()
    useComponentPaint(
      target,
      () => ({ scale: props.active ? 1 : 0.65, opacity: props.active ? 0.18 : 0 }),
      'feedback',
    )
    return () =>
      // Jolt owns opacity and scale; the resting opacity lives in CSS, never in this style.
      h('span', {
        ref: target,
        class: 'm-range-halo',
        'aria-hidden': 'true',
        style: {
          insetInlineStart: `${props.position * 100}%`,
          background: theme.value.colors.primary,
        },
      })
  },
})
