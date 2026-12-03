import { defineComponent, h, type PropType } from 'vue'
import { useRemovalLayout, type RemovalLayoutOptions } from '@getcortexlabs/mavis-core/vue'
import { useNode } from '../context.js'
import { useMotionRegion } from '../motion-region.js'

/** Bind the shared keyed-removal recipe to the view that directly owns the rows. */
export function useDesktopRemoval(
  keys: () => readonly unknown[],
  options: RemovalLayoutOptions = {},
  node = useNode(),
) {
  const region = useRemovalLayout(keys, options)
  useMotionRegion(() => region, node)
  return node
}

/** Each Kanban column owns its capture even when it has its own scroll view. */
export const CollectionLane = defineComponent({
  inheritAttrs: false,
  props: {
    as: { type: String, default: 'view' },
    identities: { type: Array as PropType<readonly unknown[]>, required: true },
    animated: { type: Boolean, default: true },
  },
  setup(props, { attrs, slots }) {
    const node = useDesktopRemoval(() => props.identities, { enabled: () => props.animated })
    return () => h(props.as, { ...attrs, ref: node }, slots.default?.())
  },
})
