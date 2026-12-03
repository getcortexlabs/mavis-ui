import { computed, defineComponent, h, nextTick, provide, shallowRef, watch } from 'vue'
import { resolveSpace, stackLayout } from '@getcortexlabs/mavis-core'
import {
  layoutDirection,
  stackProps,
  useLayoutShrink,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useNode } from '../context.js'
import { boxProps, hostAttrs } from '../style.js'
import { useFrame } from './structure-frame.js'
import { useMotionRegion } from '../motion-region.js'

/** A row or a column that changes with its own content width, keeping the children it has. */
export const MStack = defineComponent({
  name: 'MStack',
  inheritAttrs: false,
  props: stackProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const shrink = useLayoutShrink()
    const node = useNode()
    useMotionRegion(() => props.motionRegion, node)
    const width = shallowRef<number>()
    const box = computed(() => boxProps(theme.value, props, shrink.value))
    // A stack sized by its content has a width that depends on the direction the width selects.
    // A layout pass caused by the stack's own change may move the width again, twice at most.
    let settling = false
    let chained = 0
    let change = 0
    useFrame(node, (frame) => {
      if (props.responsive === undefined) return
      const content = Math.max(0, frame.width - 2 * (box.value.paddingX ?? 0))
      if (content === width.value) return
      if (!settling) chained = 0
      else if (++chained > 2) return
      width.value = content
      settling = true
      const own = ++change
      void nextTick(() => {
        if (own === change) settling = false
      })
    })
    watch(
      () => props.responsive === undefined,
      (fixed) => {
        if (fixed) width.value = undefined
      },
    )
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
    const direction = computed(() => layout.value.direction ?? props.direction)
    provide(layoutDirection, direction)
    return () =>
      h(
        'view',
        {
          ref: node,
          ...box.value,
          direction: direction.value,
          justify: layout.value.justify ?? props.justify,
          align: layout.value.align ?? props.align,
          wrap: layout.value.wrap || undefined,
          gap: resolveSpace(theme.value, layout.value.gap ?? 'none'),
          ...hostAttrs('MStack', props, attrs),
        },
        slots.default?.(),
      )
  },
})
