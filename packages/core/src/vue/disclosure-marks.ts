import { defineComponent, h, type Component, type PropType } from '@vue/runtime-core'
import type { IconName } from '../icon.js'
import { useComponentMoment, useComponentState } from './component-motion.js'

/** Decorative header marks shared by both renderers; the header keeps every semantic. */
export function createDisclosureMarks(Icon: Component) {
  const Chevron = defineComponent({
    name: 'MDisclosureChevron',
    props: { expanded: Boolean },
    setup(props) {
      const turn = useComponentState(() => ({ rotate: props.expanded ? 180 : 0 }), 'feedback')
      return () =>
        h(Icon, {
          name: 'chevron-down',
          size: 'sm',
          tone: props.expanded ? 'primary' : 'muted',
          motionSurface: turn,
        })
    },
  })
  const Leading = defineComponent({
    name: 'MDisclosureIcon',
    props: {
      name: { type: String as PropType<IconName>, required: true as const },
      expanded: Boolean,
    },
    setup(props) {
      const { surface } = useComponentMoment(
        () => props.expanded,
        (expanded) => (expanded ? 'bump' : false),
      )
      return () =>
        h(Icon, {
          name: props.name,
          tone: props.expanded ? 'primary' : 'muted',
          motionSurface: surface,
        })
    },
  })
  return { Chevron, Leading }
}
