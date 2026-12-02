import {
  Teleport,
  defineComponent,
  h,
  onBeforeUnmount,
  shallowRef,
  watch,
  type PropType,
} from 'vue'
import { placePopover, type PopoverPlacement } from '@getcortexlabs/mavis-core'
import { useDesktopHost } from '../context.js'
import type { NativeNode } from '../node.js'

export type AnchoredDismissal = 'escape' | 'outside'

function scrollIn(node: NativeNode): NativeNode | undefined {
  for (const child of node.children) {
    if (!child.native || child.props.hidden) continue
    if (child.kind === 'scroll') return child
    const found = scrollIn(child)
    if (found) return found
  }
}

/**
 * A layer above the screen: what dialogs, popovers, menus and lists of choices share. It is
 * placed beside a node, or in the middle of the window without one, keeps the keyboard while it
 * is open and asks to be dismissed by Escape or by a click outside. The owner decides whether it
 * closes, and draws the surface in the default slot.
 */
export const Anchored = defineComponent({
  name: 'MavisAnchored',
  props: {
    open: Boolean,
    /** The node the layer is placed beside. */
    anchor: [Object, Function] as PropType<NativeNode | (() => NativeNode | null | undefined)>,
    /** A point of the window to place the layer beside instead: where a secondary click was. */
    point: Object as PropType<{ x: number; y: number }>,
    placement: { type: String as PropType<PopoverPlacement>, default: 'bottom-start' },
    gap: { type: Number, default: 8 },
    margin: { type: Number, default: 8 },
    /** At least as wide as its anchor: a list under its field. */
    matchWidth: Boolean,
    rtl: Boolean,
    /**
     * Tab stays in the layer, and the keyboard returns to where it was when the layer closes.
     * False leaves the keyboard where it is: a list of suggestions under a field being typed in.
     */
    trap: { type: Boolean, default: true },
    /** The control that takes the keyboard when a trapping layer opens; its first one by default. */
    initial: Function as PropType<() => NativeNode | undefined>,
    /** False lets a click outside reach the screen below instead of asking to dismiss. */
    modal: { type: Boolean, default: true },
    /** A colour over the screen below. */
    scrim: String,
    identifier: String,
    label: String,
    role: String,
  },
  emits: {
    dismiss: (reason: AnchoredDismissal) => reason === 'escape' || reason === 'outside',
  },
  setup(props, { emit, slots, expose }) {
    const host = useDesktopHost()
    const layer = shallowRef<NativeNode>()
    const origin = shallowRef<{ x: number; y: number }>()
    const floor = shallowRef(0)
    const cap = shallowRef<number>()
    const stops: (() => void)[] = []
    const anchorOf = () => (typeof props.anchor === 'function' ? props.anchor() : props.anchor)

    /** A layer taller than the window gives up the difference from its first scrolling view. */
    function fit(node: NativeNode, height: number) {
      const scroll = scrollIn(node)
      let next: number | undefined
      if (scroll?.frame && node.frame) {
        const limit = Math.max(0, height - props.margin * 2)
        const natural =
          node.frame.height -
          scroll.frame.height +
          (scroll.contentSize?.height ?? scroll.frame.height)
        if (natural > limit + 0.5) next = limit
      }
      if (cap.value !== next) cap.value = next
    }

    function place() {
      const node = layer.value
      if (!node?.frame) return
      const viewport = host.backend.viewport()
      fit(node, viewport.height)
      const anchor = anchorOf()
      const beside = props.point
        ? { ...props.point, width: 0, height: 0 }
        : anchor?.frame
          ? host.frameInWindow(anchor)
          : undefined
      if (!beside) return
      const next = placePopover(
        beside,
        node.frame,
        { x: 0, y: 0, ...viewport },
        props.placement,
        props.rtl,
        props.gap,
        props.margin,
      )
      if (props.matchWidth && floor.value !== beside.width) floor.value = beside.width
      if (origin.value?.x !== next.x || origin.value?.y !== next.y) origin.value = next
    }

    function close() {
      for (const stop of stops.splice(0)) stop()
      origin.value = undefined
      cap.value = undefined
    }

    watch(
      () => (props.open ? layer.value : undefined),
      (node) => {
        close()
        if (!node) return
        const escape = () => emit('dismiss', 'escape')
        if (props.trap)
          stops.push(host.focusScope(node, { onEscape: escape, initial: props.initial }))
        else
          stops.push(
            host.onKey((event) => {
              if (event.key !== 'Escape') return false
              escape()
              return true
            }),
          )
        // The anchor moves when the window is resized or the screen below is laid out again.
        stops.push(host.onLayout(place))
        host.layout()
      },
      { flush: 'post' },
    )
    watch(
      () => props.point,
      () => {
        if (props.open) host.layout()
      },
    )
    onBeforeUnmount(close)
    expose({
      get node() {
        return layer.value
      },
    })

    return () => {
      if (!props.open) return null
      const anchored = Boolean(props.point || anchorOf())
      const viewport = host.backend.viewport()
      const available = {
        width: Math.max(0, viewport.width - props.margin * 2),
        height: Math.max(0, viewport.height - props.margin * 2),
      }
      return h(Teleport, { to: host.overlay }, [
        props.modal
          ? h('press', {
              key: 'scrim',
              focusable: false,
              accessibilityHidden: true,
              backgroundColor: props.scrim,
              onPress: () => emit('dismiss', 'outside'),
            })
          : null,
        h(
          'view',
          {
            key: 'layer',
            ref: layer,
            identifier: props.identifier,
            label: props.label,
            role: props.role,
            direction: 'column',
            justifySelf: anchored ? 'start' : 'center',
            alignSelf: anchored ? 'start' : 'center',
            offsetX: anchored ? (origin.value?.x ?? 0) : undefined,
            offsetY: anchored ? (origin.value?.y ?? 0) : undefined,
            minWidth: props.matchWidth && floor.value ? floor.value : undefined,
            maxWidth: available.width,
            height: cap.value,
            // Not shown where it is not yet: its place is known after its first layout.
            opacity: anchored && !origin.value ? 0 : undefined,
          },
          slots.default?.({ available }),
        ),
      ])
    }
  },
})
