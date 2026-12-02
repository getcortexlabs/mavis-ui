import { defineComponent, h, nextTick, watch } from 'vue'
import { createTour, tourHostProps } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { MButton } from './actions.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './text.js'
import { MPopover } from './MPopover.js'
import { attached, reveal } from './overlay.js'

/** The tour asks for boxes in the vocabulary of the mobile renderer; this one speaks desktop. */
const Box = defineComponent({
  name: 'MavisTourBox',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { isUserInteractionEnabled, opacity, borderColor, ...rest } = attrs as Record<
        string,
        unknown
      >
      const native: Record<string, unknown> = {}
      if (isUserInteractionEnabled === false) native.passthrough = true
      // A motion surface owns the opacity of its box; a still box keeps the one it is given.
      if (opacity !== undefined && !rest.motionSurface) native.opacity = opacity
      return h(
        MBox,
        {
          ...rest,
          borderColor:
            borderColor === 'transparent' ? '#00000000' : (borderColor as string | undefined),
          native: Object.keys(native).length ? native : undefined,
        },
        slots,
      )
    }
  },
})

/** Keeps the control that had the keyboard when the tour began and gives it back at the end. */
const Host = defineComponent({
  name: 'MavisTourHost',
  inheritAttrs: false,
  props: tourHostProps,
  setup(props, { attrs, slots }) {
    const host = useDesktopHost()
    let opener: NativeNode | null = null
    watch(
      () => props.active,
      (active) => {
        if (active) {
          opener = host.backend.focused()
          return
        }
        const target = opener
        opener = null
        // After the last step's panel has given the keyboard back to whatever it had.
        void nextTick(() => {
          if (!props.active && props.restoreFocus && attached(host, target))
            host.backend.focus(target)
        })
      },
      { immediate: true },
    )
    return () => {
      const { id, ...rest } = attrs
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          ...hostAttrs('MTour', { id: id as string | undefined }, rest),
        },
        slots.default?.(),
      )
    }
  },
})

/** Scrolls its target into view when its step comes. */
const TargetHost = defineComponent({
  name: 'MavisTourTargetHost',
  inheritAttrs: false,
  props: tourHostProps,
  setup(props, { attrs, slots }) {
    const host = useDesktopHost()
    const node = useNode()
    watch(
      () => props.active,
      (active) => {
        if (!active) return
        host.afterLayout(() => {
          // The step's panel follows its anchor on the layout that comes after the scroll.
          if (props.active && reveal(host, node.value, 16)) host.layout()
        })
      },
      { immediate: true, flush: 'post' },
    )
    return () =>
      h(
        'view',
        {
          ref: node,
          direction: 'column',
          align: 'stretch',
          ...hostAttrs('MTourTarget', {}, attrs),
        },
        slots.default?.(),
      )
  },
})

export const { MTour, MTourTarget } = createTour(
  {
    Column: MColumn,
    Row: MRow,
    Box,
    Text: MText,
    Button: MButton,
    Popover: MPopover,
    Host,
    TargetHost,
  },
  'native',
)
