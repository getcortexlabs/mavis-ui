import { computed, nextTick, ref, watch } from 'vue'
import type { DesktopHost } from '../host.js'
import type { KeyEvent, NativeNode } from '../node.js'

export interface RovingItem {
  key: string
  disabled?: boolean
}

const steps: Record<'x' | 'y', Record<string, 1 | -1>> = {
  x: { ArrowRight: 1, ArrowLeft: -1 },
  y: { ArrowDown: 1, ArrowUp: -1 },
}

/**
 * One tab stop for a set of controls, as a tab list is: the selected control takes the keyboard
 * by Tab, and the arrow keys, Home and End move it among the others without choosing them.
 */
export function useRoving(
  host: DesktopHost,
  options: {
    items: () => readonly RovingItem[]
    current: () => string | undefined
    disabled: () => boolean
    axis: 'x' | 'y'
    /** Called once the keyboard has moved, to bring the control into view. */
    reveal?: (node: NativeNode) => void
  },
) {
  const nodes = new Map<string, NativeNode>()
  const binders = new Map<string, (node: unknown) => void>()
  const chosen = ref(options.current())
  watch(options.current, (key) => {
    chosen.value = key
  })
  const enabled = () => (options.disabled() ? [] : options.items().filter((item) => !item.disabled))
  const stop = computed(() => {
    const items = enabled()
    return (
      items.find((item) => item.key === chosen.value) ??
      items.find((item) => item.key === options.current()) ??
      items[0]
    )?.key
  })

  async function move(key: string) {
    chosen.value = key
    // The control takes the keyboard once it is a tab stop again.
    await nextTick()
    const node = nodes.get(key)
    if (!node || host.closed) return
    host.backend.focus(node)
    options.reveal?.(node)
  }

  // A control that leaves or is disabled while it has the keyboard hands it to the tab stop.
  watch(
    () => [
      options.items().map((item) => `${item.key}${item.disabled ? '!' : ''}`),
      options.disabled(),
    ],
    () => {
      const focused = host.backend.focused()
      const had = [...nodes].find(([, node]) => node === focused)?.[0]
      if (had === undefined) return
      void nextTick(() => {
        if (enabled().some((item) => item.key === had)) return
        const key = stop.value
        const node = key === undefined ? undefined : nodes.get(key)
        if (node) host.backend.focus(node)
      })
    },
    { flush: 'pre' },
  )

  return {
    /** The key of the control that is the tab stop. */
    stop,
    bind(key: string) {
      let binder = binders.get(key)
      if (!binder)
        binders.set(
          key,
          (binder = (node: unknown) => {
            if (node) nodes.set(key, node as NativeNode)
            else nodes.delete(key)
          }),
        )
      return binder
    },
    node: (key: string) => nodes.get(key),
    /** The keys a control of the set handles; true when one moved the keyboard. */
    onKey(key: string, event: KeyEvent) {
      if (event.mod || event.alt || event.shift) return false
      const items = enabled()
      if (!items.length) return false
      const index = items.findIndex((item) => item.key === key)
      const step = steps[options.axis][event.key]
      const target =
        event.key === 'Home'
          ? items[0]
          : event.key === 'End'
            ? items.at(-1)
            : step
              ? items[(index + step + items.length) % items.length]
              : undefined
      if (!target) return false
      if (target.key !== key) void move(target.key)
      return true
    },
  }
}
