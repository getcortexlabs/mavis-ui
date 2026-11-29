import { defineComponent, h, mergeProps, ref, type SlotsType, type VNode } from 'vue'
import { listItemProps, actionEmits, useItemState } from '@getcortexlabs/mavis-core/vue'
import { buttonIconPose, listItemLabel } from '@getcortexlabs/mavis-core'
import { MCard } from './MCard.js'
import { MRow, MColumn } from './layout.js'
import { MText } from './MText.js'
import { MIcon } from './MIcon.js'

export const MListItem = defineComponent({
  name: 'MListItem',
  inheritAttrs: false,
  props: listItemProps,
  emits: actionEmits,
  slots: Object as SlotsType<{ leading?: () => VNode[]; trailing?: () => VNode[] }>,
  setup(props, { attrs, slots, emit }) {
    const hovered = ref(false)
    const focused = ref(false)
    const pressed = ref(false)
    const live = () => props.interactive && !props.disabled
    // The default chevron leans the way a Button's chevron does: further while pressed.
    const chevron = useItemState(() => ({
      x: buttonIconPose(
        'chevron-right',
        !live()
          ? 'rest'
          : pressed.value
            ? 'press'
            : hovered.value || focused.value
              ? 'hover'
              : 'rest',
      ).x,
    }))
    const pointer = {
      onPointerenter: (event: PointerEvent) => {
        if (event.pointerType !== 'touch') hovered.value = true
      },
      onPointerleave: () => {
        hovered.value = false
        pressed.value = false
      },
      onPointerdown: (event: PointerEvent) => {
        if (event.button === 0) pressed.value = true
      },
      onPointerup: () => {
        pressed.value = false
      },
      onPointercancel: () => {
        pressed.value = false
      },
      onFocusin: (event: FocusEvent) => {
        focused.value = (event.target as Element).matches(':focus-visible')
      },
      onFocusout: () => {
        focused.value = false
      },
    }
    return () => {
      const label = listItemLabel(props.title, props.description, props.accessibilityLabel)
      return h(
        MCard,
        mergeProps(attrs, props.interactive ? pointer : {}, {
          id: props.id,
          width: props.width,
          grow: props.grow,
          shrink: props.shrink,
          padding: 'md',
          radius: 'md',
          interactive: props.interactive,
          disabled: props.disabled,
          accessibilityHidden: props.accessibilityHidden,
          accessibilityLabel: props.interactive ? label : undefined,
          style: { borderWidth: '0' },
          onClick: () => emit('click'),
        }),
        {
          default: () =>
            h(
              MRow,
              { gap: 'md' },
              {
                default: () => [
                  slots.leading ? h(MColumn, { shrink: 0 }, { default: slots.leading }) : null,
                  h(
                    MColumn,
                    { width: 0, grow: 1, gap: 'xs' },
                    {
                      default: () => [
                        h(MText, { text: props.title, style: { fontWeight: '600' } }),
                        props.description
                          ? h(MText, { text: props.description, variant: 'caption', tone: 'muted' })
                          : null,
                      ],
                    },
                  ),
                  slots.trailing
                    ? h(MColumn, { shrink: 1, align: 'end' }, { default: slots.trailing })
                    : props.interactive
                      ? h(MIcon, {
                          name: 'chevron-right',
                          size: 'sm',
                          tone: 'muted',
                          motionSurface: chevron,
                          class: 'm-list-item-chevron',
                        })
                      : null,
                ],
              },
            ),
        },
      )
    }
  },
})
