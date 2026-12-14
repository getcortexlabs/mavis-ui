import { createCarousel } from '@getcortexlabs/mavis-core/vue'
import { MRow, MColumn, MBox } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { installMotionFeatures } from '../motion-features.js'
import { drag } from '../features/input.js'

installMotionFeatures([drag])

export const MCarousel = createCarousel(
  {
    Box: MBox,
    Column: MColumn,
    Row: MRow,
    Text: MText,
    Button: MButton,
    gestures: (move, direction) => ({
      tabindex: 0,
      onVnodeMounted: (node: { el: unknown }) => {
        if (node.el instanceof HTMLElement)
          direction.value = getComputedStyle(node.el).direction === 'rtl' ? -1 : 1
      },
      onPointerdownCapture: (event: PointerEvent) => {
        const host = event.currentTarget as HTMLElement
        direction.value = getComputedStyle(host).direction === 'rtl' ? -1 : 1
        if (event.defaultPrevented || !event.isPrimary || event.button !== 0) return
        for (const node of event.composedPath()) {
          if (node === host) break
          if (
            node instanceof Element &&
            node.matches(
              'button, a[href], input, select, textarea, [contenteditable], [role="button"]',
            )
          )
            return
        }
        // Default pointer focus may scroll a tall slide and cancel Jolt's active drag.
        // Keep keyboard navigation available without changing the viewport or consuming input.
        host.focus({ preventScroll: true })
      },
      onKeydown: (event: KeyboardEvent) => {
        if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey)
          return
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault()
          direction.value =
            getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl' ? -1 : 1
          move((event.key === 'ArrowRight' ? 1 : -1) * direction.value)
        }
      },
    }),
  },
  'web',
)
