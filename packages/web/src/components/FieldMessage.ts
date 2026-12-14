import { defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { fieldMessageProps, useFieldMessage, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { motionRecipe, resolveSpace } from '@getcortexlabs/mavis-core'
import { fieldSize } from './field-size.js'
import type { animateSize } from '@rafaelaugusto/jolt/web/layout'
import { useMotionContext } from '../motion-context.js'
import { MText } from './MText.js'

/**
 * A field's helper, error or description. Its height eases as the message arrives, changes and
 * leaves; a changed text crosses into the next. The outgoing copy is out of the layout and the
 * accessibility tree from the start, so the new text is the one described, at once.
 */
export const FieldMessage = defineComponent({
  name: 'MavisFieldMessage',
  inheritAttrs: false,
  props: fieldMessageProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const context = useMotionContext()
    const copies = useFieldMessage(props)
    const box = ref<HTMLElement>()
    let lease: ReturnType<typeof context.acquire> | undefined
    let size: ReturnType<typeof animateSize> | undefined
    let from: number | undefined
    let mounted = false
    const live = () => copies.value.find((copy) => !copy.leaving)?.key
    watch(
      live,
      () => {
        const element = box.value
        // A running easing carries its own height into the next one.
        from =
          size || !fieldSize()
            ? undefined
            : element?.isConnected
              ? parseFloat(getComputedStyle(element).height)
              : 0
      },
      { flush: 'pre' },
    )
    watch(
      live,
      (key) => {
        const element = box.value
        const start = from
        from = undefined
        if (!mounted || !element?.isConnected) return
        const animateSize = fieldSize()
        if (!animateSize || (!size && start === undefined)) return
        lease ??= context.acquire(element.ownerDocument)
        if (!size && start !== undefined && Number.isFinite(start))
          element.style.height = `${start}px`
        try {
          const operation = animateSize(
            lease.runtime,
            element,
            { height: 'auto' },
            motionRecipe(theme.value, key === undefined ? 'exit' : 'enter').transition,
          )
          size = operation
          const settle = () => {
            if (size !== operation) return
            size = undefined
            element.style.removeProperty('height')
          }
          void operation.finished.then(settle, settle)
        } catch {
          // Decoration only: a box Jolt cannot measure takes its new height at once.
          element.style.removeProperty('height')
        }
      },
      { flush: 'post' },
    )
    onMounted(() => {
      mounted = true
      if (props.text) fieldSize()
    })
    onBeforeUnmount(() => {
      size?.stop({ restore: true })
      size = undefined
      lease?.release()
      lease = undefined
    })
    return () => {
      if (!copies.value.length) return null
      const gap = resolveSpace(theme.value, props.gap)
      return h(
        'div',
        {
          ref: box,
          class: 'm-field-message',
          style: {
            position: 'relative',
            overflow: 'clip',
            minWidth: 0,
            marginTop: gap ? `-${gap}px` : undefined,
          },
        },
        copies.value.map((copy) =>
          h(
            MText,
            mergeProps(attrs, {
              key: copy.key,
              as: 'p',
              id: copy.leaving ? undefined : props.id,
              text: copy.value.text,
              variant: props.variant,
              tone: copy.value.tone,
              motionSurface: copy.surface,
              accessibilityHidden: copy.leaving || undefined,
              style: {
                paddingTop: gap ? `${gap}px` : undefined,
                ...(copy.leaving ? { position: 'absolute', top: 0, insetInline: 0 } : {}),
              },
            }),
          ),
        ),
      )
    }
  },
})
