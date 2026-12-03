import { defineComponent, h, watch, type ShallowRef } from 'vue'
import type { MavisTheme } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost } from '../context.js'
import type { DesktopHost } from '../host.js'
import type { NativeNode } from '../node.js'
import { shadowValue, typography } from '../style.js'
import { MButton } from './actions.js'

/** The colour laid over the screen below a dialog, a sheet or the command palette. */
export const scrimColor = '#00000059'

/** The surface every layer above the screen is drawn on. */
export function surface(theme: MavisTheme, radius = theme.radius.lg) {
  return {
    backgroundColor: theme.colors.surface,
    radius,
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadow: shadowValue(theme.elevation.lg),
  }
}

export function within(node: NativeNode | null | undefined, ancestor: NativeNode | undefined) {
  for (let current = node; current && ancestor; current = current.parent)
    if (current === ancestor) return true
  return false
}

export function attached(host: DesktopHost, node: NativeNode | null | undefined) {
  return Boolean(node?.native) && within(node, host.root)
}

/** The host node a component instance rendered. */
export const nodeOf = (instance: unknown) =>
  (instance as { $el?: NativeNode } | null | undefined)?.$el

export function findKind(node: NativeNode | undefined, kind: string): NativeNode | undefined {
  if (!node) return undefined
  if (node.kind === kind) return node
  for (const child of node.children) {
    const found = findKind(child, kind)
    if (found) return found
  }
}

/** Brings a child of a scrolling view into its visible part. */
export function reveal(host: DesktopHost, node: NativeNode | undefined, margin = 0) {
  if (!node?.frame) return false
  let y = 0
  let child = node
  while (child.parent && child.parent.kind !== 'scroll') {
    y += child.frame?.y ?? 0
    child = child.parent
  }
  const scroll = child.parent
  if (!scroll?.frame || !scroll.native) return false
  y += child.frame?.y ?? 0
  const offset = host.backend.scrollOffset(scroll)
  const height = node.frame.height
  const visible = scroll.frame.height
  let next: number | undefined
  if (y - margin < offset.y) next = Math.max(0, y - margin)
  else if (y + height + margin > offset.y + visible) next = y + height + margin - visible
  if (next === undefined) return false
  host.backend.scrollTo(scroll, offset.x, next)
  return true
}

/** A panel fades in over the enter duration of the theme once it has been laid out. */
export function useEntrance(node: ShallowRef<NativeNode | undefined>) {
  const host = useDesktopHost()
  const { theme } = useMavisTheme()
  watch(
    node,
    (target) => {
      if (!target) return
      const motion = host.motion(target)
      const tokens = theme.value.motion
      motion.animate('opacity', 0, { reducedMotion: true })
      host.afterLayout(() => {
        if (node.value !== target) return
        motion.animate('opacity', 1, {
          duration: tokens.enterDuration,
          ease: tokens.ease,
          reducedMotion: host.reducedMotion(),
        })
      })
    },
    { flush: 'post' },
  )
}

/** The title row of a dialog, a sheet or the palette, with the button that closes it. */
export const PanelHeader = defineComponent({
  name: 'MavisPanelHeader',
  props: {
    title: String,
    closeLabel: String,
    paddingX: { type: Number, default: 0 },
    paddingTop: { type: Number, default: 0 },
  },
  emits: { close: () => true },
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const { target } = useDesktopHost().backend
    return () =>
      h(
        'view',
        {
          direction: 'row',
          align: 'center',
          gap: theme.value.space.sm,
          paddingLeft: props.paddingX,
          paddingRight: Math.max(0, props.paddingX - theme.value.space.sm),
          paddingTop: props.paddingTop,
          shrink: 0,
        },
        [
          props.title
            ? h('text', {
                text: props.title,
                ...typography(theme.value, target, 'heading'),
                color: theme.value.colors.text,
                heading: 2,
                width: 0,
                grow: 1,
              })
            : h('view', { grow: 1 }),
          props.closeLabel
            ? h(MButton, {
                variant: 'ghost',
                size: 'sm',
                icon: 'x',
                shrink: 0,
                accessibilityLabel: props.closeLabel,
                onClick: () => emit('close'),
              })
            : null,
        ],
      )
  },
})
