import { defineComponent, h, mergeProps, onBeforeUnmount, watch } from 'nativescript-vue'
import type { EventData, View } from '@nativescript/core'
import { animateSize } from '@rafaelaugusto/jolt'
import { fieldMessageProps, useFieldMessage, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { motionRecipe, resolveSpace } from '@getcortexlabs/mavis-core'
import { MBox } from './layout.js'
import { MText } from './MText.js'

/**
 * A field's helper, error or description. Its height eases as the message arrives, changes and
 * leaves; a changed text crosses into the next. The outgoing copy takes no room and is hidden from
 * assistive technology from the start, so the new text is the one read, at once.
 */
export const FieldMessage = defineComponent({
  name: 'MavisFieldMessage',
  inheritAttrs: false,
  props: fieldMessageProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const copies = useFieldMessage(props)
    const heights = new Map<number, number>()
    let box: View | undefined
    let size: ReturnType<typeof animateSize> | undefined
    const release = () => {
      size?.stop({ restore: true })
      size = undefined
    }
    watch(
      () => copies.value.find((copy) => !copy.leaving)?.key,
      (key) => {
        // Layout has not run since the patch: Jolt starts from the height the message has now.
        if (!box?.isLoaded) return
        try {
          size = animateSize(
            box,
            { height: 'auto' },
            motionRecipe(theme.value, key === undefined ? 'exit' : 'enter').transition,
          )
        } catch {
          // Decoration only: a view Jolt cannot measure takes its new height at once.
        }
      },
      { flush: 'post' },
    )
    onBeforeUnmount(release)
    return () => {
      if (!copies.value.length) return null
      const gap = resolveSpace(theme.value, props.gap)
      for (const key of heights.keys())
        if (!copies.value.some((copy) => copy.key === key)) heights.delete(key)
      return h(
        MBox,
        mergeProps(
          {
            clipToBounds: true,
            style: { marginTop: -gap },
            onLoaded: (event: EventData) => {
              box = event.object as View
            },
            onUnloaded: () => {
              release()
              box = undefined
            },
          },
          attrs,
        ),
        () =>
          copies.value.map((copy) =>
            h(MText, {
              key: copy.key,
              text: copy.value.text,
              variant: props.variant,
              tone: copy.value.tone,
              motionSurface: copy.surface,
              accessibilityHidden: copy.leaving,
              onLayoutChanged: (event: EventData) => {
                if (!copy.leaving)
                  heights.set(copy.key, (event.object as View).getActualSize().height)
              },
              style: {
                paddingTop: gap,
                verticalAlignment: 'top',
                // A leaving copy keeps its place on screen but gives its height back to the box.
                ...(copy.leaving ? { marginBottom: -(heights.get(copy.key) ?? 0) } : {}),
              },
            }),
          ),
      )
    }
  },
})
