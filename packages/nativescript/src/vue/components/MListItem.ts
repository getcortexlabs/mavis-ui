import { defineComponent, h, mergeProps, ref, type SlotsType, type VNode } from 'nativescript-vue'
import type { TouchGestureEventData } from '@nativescript/core'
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
    const pressed = ref(false)
    // The default chevron leans the way a Button's chevron does while a finger holds the row.
    const chevron = useItemState(() => ({
      x: buttonIconPose(
        'chevron-right',
        props.interactive && !props.disabled && pressed.value ? 'press' : 'rest',
      ).x,
    }))
    const touch = {
      onTouch: ({ action }: TouchGestureEventData) => {
        if (action === 'down') pressed.value = true
        else if (action === 'up' || action === 'cancel') pressed.value = false
      },
      onUnloaded: () => {
        pressed.value = false
      },
    }
    return () => {
      const label = listItemLabel(props.title, props.description, props.accessibilityLabel)
      return h(
        MCard,
        mergeProps(attrs, props.interactive ? touch : {}, {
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
          style: { borderWidth: 0 },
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
