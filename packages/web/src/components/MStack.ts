import { useMotionRegion } from '../motion-region.js'
import { computed, defineComponent, h, mergeProps, provide, shallowRef, watch } from 'vue'
import { resolveSpace, stackLayout } from '@getcortexlabs/mavis-core'
import {
  stackProps,
  layoutDirection,
  useLayoutShrink,
  useMavisTheme,
  useComponentLayout,
  viewAttrs,
} from '@getcortexlabs/mavis-core/vue'
import { boxStyle, webAttrs } from '../style.js'
import { useContentWidth } from '../content-width.js'
import { installMotionFeatures } from '../motion-features.js'
import { layout } from '../features/layout.js'

installMotionFeatures([layout])

const align = {
  start: 'flex-start',
  end: 'flex-end',
  center: 'center',
  stretch: 'stretch',
} as const
const justify = {
  start: 'flex-start',
  end: 'flex-end',
  center: 'center',
  between: 'space-between',
  around: 'space-around',
} as const

export const MStack = defineComponent({
  name: 'MStack',
  inheritAttrs: false,
  props: stackProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const element = shallowRef<HTMLElement>()
    const width = useContentWidth(element, () => props.responsive !== undefined)
    const layout = computed(() =>
      stackLayout(
        {
          direction: props.direction,
          gap: props.gap,
          align: props.align,
          justify: props.justify,
          wrap: props.wrap,
        },
        props.responsive,
        width.value,
      ),
    )
    let measured = false
    watch(
      width,
      () => {
        measured = width.value !== undefined
      },
      { flush: 'post' },
    )
    const automatic = useComponentLayout(
      () => JSON.stringify(layout.value),
      false,
      // Establish the initial responsive layout before capturing animated changes.
      () => props.responsive === undefined || measured,
    )
    const motion = useMotionRegion(() => props.motionRegion ?? automatic)
    const direction = computed(() => layout.value.direction ?? props.direction)
    provide(layoutDirection, direction)
    return () =>
      h(
        'div',
        mergeProps(
          {
            ...motion,
            ref: element,
            class: 'm-stack',
            style: {
              ...boxStyle(theme.value, props, shrink.value),
              display: 'flex',
              flexDirection: direction.value,
              alignItems: align[layout.value.align ?? props.align],
              justifyContent: justify[layout.value.justify ?? props.justify],
              flexWrap: layout.value.wrap ? 'wrap' : 'nowrap',
              gap: `${resolveSpace(theme.value, layout.value.gap ?? 'none')}px`,
            },
          },
          webAttrs({ ...attrs, ...viewAttrs(props) }),
        ),
        slots.default?.(),
      )
  },
})
