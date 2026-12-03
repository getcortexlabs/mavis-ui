import { defineComponent, h } from 'vue'
import { iconGlyph, nonNegative, resolveIconSize } from '@getcortexlabs/mavis-core'
import {
  iconProps,
  inlineContent,
  textProps,
  useLayoutShrink,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { hostAttrs, typography } from '../style.js'
import { useMotionSurface } from '../motion.js'
import { useDesktopHost, useNode } from '../context.js'

const levels = { h1: 1, h2: 2, h3: 3, h4: 4, h5: 5, h6: 6 } as const

export const MText = defineComponent({
  name: 'MText',
  inheritAttrs: false,
  props: textProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const { target } = useDesktopHost().backend
    const shrink = useLayoutShrink()
    const node = useNode()
    useMotionSurface(() => props.motionSurface, node)
    return () => {
      const { maxLines, selectable, ...rest } = attrs
      const runs =
        props.text !== undefined ? [{ text: props.text }] : inlineContent(slots.default?.())
      const styled = runs.some((run) => run.weight || run.tone || run.strong || run.italic)
      for (const run of runs)
        if (run.tone && !(run.tone in theme.value.colors))
          throw new RangeError(`Unknown text tone: ${run.tone}`)
      const lines = maxLines === undefined ? 0 : nonNegative(Number(maxLines), 'maxLines')
      return h('text', {
        ref: node,
        text: runs.map((run) => run.text).join(''),
        runs: styled
          ? JSON.stringify(
              runs.map((run) => ({
                text: run.text,
                weight: run.weight,
                color: run.tone && theme.value.colors[run.tone],
                italic: run.italic,
              })),
            )
          : undefined,
        ...typography(theme.value, target, props.variant, props.weight),
        color: theme.value.colors[props.tone],
        textAlign: props.align,
        maxLines: props.wrap ? lines : 1,
        selectable: selectable === '' || selectable === true || undefined,
        heading: levels[props.as as keyof typeof levels],
        grow: nonNegative(props.grow, 'grow'),
        shrink: nonNegative(props.shrink ?? shrink.value, 'shrink'),
        ...hostAttrs('MText', props, rest),
      })
    }
  },
})

/** A glyph of the bundled Lucide font: it takes the size and colour of text. */
export const MIcon = defineComponent({
  name: 'MIcon',
  inheritAttrs: false,
  props: iconProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const node = useNode()
    useMotionSurface(() => props.motionSurface, node)
    return () => {
      const size = resolveIconSize(props.size)
      return h('text', {
        ref: node,
        text: iconGlyph(props.name),
        icon: true,
        fontFamily: 'lucide',
        fontSize: size,
        color: theme.value.colors[props.tone],
        textAlign: 'center',
        maxLines: 1,
        width: size,
        height: size,
        shrink: 0,
        ...hostAttrs('MIcon', { id: props.id, accessibilityLabel: props.label }, attrs),
        role: props.label ? 'img' : undefined,
        accessibilityHidden: props.label ? undefined : true,
      })
    }
  },
})
