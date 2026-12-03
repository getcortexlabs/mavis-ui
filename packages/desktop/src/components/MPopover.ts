import { defineComponent, h, inject, onBeforeUnmount, provide, shallowRef, watch } from 'vue'
import { resolveSpace, type PopoverCloseReason } from '@getcortexlabs/mavis-core'
import { popoverProps, popoverTriggerGlyph, useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { MButton } from './actions.js'
import { Anchored, type AnchoredDismissal } from './anchored.js'
import { surface, useEntrance } from './overlay.js'

/**
 * A panel beside its trigger, above the screen. As a menu it also takes the arrow keys, Home,
 * End, Enter and type-ahead among its controls, and a secondary click opens it at the pointer.
 */
export const MPopover = defineComponent({
  name: 'MPopover',
  inheritAttrs: false,
  props: popoverProps,
  emits: {
    'update:open': (_open: boolean) => true,
    close: (_reason: PopoverCloseReason) => true,
    opened: () => true,
  },
  setup(props, { attrs, slots, emit }) {
    const glyph = inject(popoverTriggerGlyph, undefined)
    provide(popoverTriggerGlyph, undefined)
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const wrapper = useNode()
    const panel = useNode()
    const layer = shallowRef<{ node?: NativeNode }>()
    const point = shallowRef<{ x: number; y: number }>()
    useEntrance(panel)
    const shown = () => props.open && !props.disabled
    const trigger = () => wrapper.value?.children.find((child) => child.kind === 'press')

    function close(reason: PopoverCloseReason) {
      if (!props.open) return
      emit('update:open', false)
      emit('close', reason)
    }
    function open(from?: NativeNode, at?: { x: number; y: number }) {
      if (props.disabled || props.open) return
      if (from && at) {
        const corner = host.frameInWindow(from)
        point.value = { x: corner.x + at.x, y: corner.y + at.y }
      } else point.value = undefined
      // The keyboard comes back to the control that opened the panel when it closes.
      const control = trigger()
      if (control) host.backend.focus(control)
      emit('update:open', true)
    }

    let typed = ''
    let typedAt = 0
    function menuKeys(event: KeyEvent) {
      const node = layer.value?.node
      if (!node || event.mod || event.alt) return false
      const stops = host.tabStops(node)
      const focused = host.backend.focused()
      const index = focused ? stops.indexOf(focused) : -1
      const go = (next: number) => {
        const target = stops[next]
        if (target) host.backend.focus(target)
        return true
      }
      if (event.key === 'ArrowDown') return go(index < 0 ? 0 : (index + 1) % stops.length)
      if (event.key === 'ArrowUp') return go(index <= 0 ? stops.length - 1 : index - 1)
      if (event.key === 'Home') return go(0)
      if (event.key === 'End') return go(stops.length - 1)
      if (event.key === 'Enter') {
        if (index < 0) return false
        stops[index]!.props.onPress?.()
        return true
      }
      if (event.key === 'Tab') {
        close('outside')
        return true
      }
      if (event.key.length !== 1 || event.key === ' ') return false
      const now = Date.now()
      typed = now - typedAt > 700 ? event.key.toLowerCase() : typed + event.key.toLowerCase()
      typedAt = now
      // One letter moves on to the next match; a longer prefix stays on the current one.
      const start = typed.length > 1 ? Math.max(0, index) : index + 1
      const order = [...stops.slice(start), ...stops.slice(0, start)]
      const match = order.find((stop) =>
        String(stop.props.label ?? '')
          .toLowerCase()
          .startsWith(typed),
      )
      if (match) host.backend.focus(match)
      return true
    }

    let release: (() => void) | undefined
    watch(
      () => shown() && props.role === 'menu',
      (active) => {
        release?.()
        release = active ? host.onKey(menuKeys) : undefined
      },
      { immediate: true },
    )
    watch(
      shown,
      (value) => {
        if (!value) return
        host.afterLayout(() => {
          if (shown()) emit('opened')
        })
      },
      { immediate: true },
    )
    watch(
      () => props.open,
      (value) => {
        if (!value) point.value = undefined
      },
    )
    watch(
      () => props.disabled,
      (disabled) => {
        if (disabled && props.open) close('program')
      },
    )
    onBeforeUnmount(() => {
      release?.()
      release = undefined
    })

    return () => {
      if (!props.label.trim() || !props.triggerLabel.trim())
        throw new TypeError('Popovers require panel and trigger labels.')
      if (!Number.isFinite(props.width) || props.width <= 0)
        throw new RangeError('Popover width must be positive and finite.')
      const menu = props.role === 'menu'
      const pad = resolveSpace(theme.value, props.padding)
      const anchorSlot = slots.anchor
      return h(
        'view',
        {
          ref: wrapper,
          direction: 'column',
          align: 'stretch',
          alignSelf: anchorSlot ? 'stretch' : 'start',
          ...hostAttrs('MPopover', {}, attrs),
          onContext:
            menu && anchorSlot
              ? (at: { x: number; y: number }) => open(wrapper.value, at)
              : undefined,
        },
        [
          anchorSlot
            ? anchorSlot()
            : h(
                MButton,
                {
                  text: props.triggerLabel,
                  icon: glyph ? undefined : props.icon,
                  variant: props.variant,
                  disabled: props.disabled,
                  onClick: () => (props.open ? close('trigger') : open()),
                  native: {
                    onKey: (event: KeyEvent) => {
                      if (event.key !== 'ArrowDown' || event.mod || event.alt || props.open)
                        return false
                      open()
                      return true
                    },
                    onContext: menu
                      ? (at: { x: number; y: number }) => open(trigger(), at)
                      : undefined,
                  },
                },
                glyph ? { leading: glyph } : undefined,
              ),
          h(
            Anchored,
            {
              ref: layer,
              open: shown(),
              anchor: () => wrapper.value,
              point: point.value,
              placement: point.value ? 'bottom-start' : props.placement,
              gap: point.value ? 0 : 8,
              identifier: props.id,
              label: props.label,
              role: menu ? 'list' : 'dialog',
              onDismiss: (reason: AnchoredDismissal) => close(reason),
            },
            {
              default: ({ available }: { available: { width: number; height: number } }) =>
                h(
                  'view',
                  {
                    ref: panel,
                    direction: 'column',
                    align: 'stretch',
                    width: props.width,
                    maxWidth: available.width,
                    shrink: 1,
                    ...surface(theme.value, theme.value.radius.md),
                  },
                  [
                    h(
                      'scroll',
                      {
                        scroll: 'y',
                        direction: 'column',
                        align: 'stretch',
                        paddingX: pad,
                        paddingY: pad,
                        shrink: 1,
                      },
                      slots.default?.({ close: () => close('program') }),
                    ),
                  ],
                ),
            },
          ),
        ],
      )
    }
  },
})
