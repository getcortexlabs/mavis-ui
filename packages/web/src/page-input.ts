import { gestures } from '@rafaelaugusto/jolt/web/gestures'
import type { WebRuntime } from '@rafaelaugusto/jolt/web'

export function pageInput(
  runtime: WebRuntime,
  target: HTMLElement,
  enabled: () => boolean,
  turn: {
    move(x: number): void
    end(x: number, velocity: number): void
    cancel(): void
  },
) {
  const drag = gestures(runtime, target, {
    pan: { axis: 'x', threshold: 9, failOffset: 12 },
    onMove: (event) => turn.move(event.x),
    onEnd: (event) => {
      turn.end(event.x, event.velocityX)
      drag.jumpTo({ x: 0 })
    },
    onCancel() {
      turn.cancel()
      drag.jumpTo({ x: 0 })
    },
  })
  function accepts(origin: EventTarget | null) {
    if (!enabled()) return false
    const selection = target.ownerDocument.getSelection()
    if (
      selection &&
      !selection.isCollapsed &&
      selection.anchorNode &&
      target.contains(selection.anchorNode)
    )
      return false
    for (
      let node = origin as HTMLElement | null;
      node && node !== target;
      node = node.parentElement
    ) {
      if (
        node.matches('input,textarea,select,[contenteditable],[role="slider"],[data-mavis-pages]')
      )
        return false
      if (
        node.scrollWidth > node.clientWidth + 1 &&
        /auto|scroll/.test(getComputedStyle(node).overflowX)
      )
        return false
    }
    return true
  }
  function start(event: PointerEvent) {
    if (!event.isPrimary || !accepts(event.target)) {
      drag.pause()
      turn.cancel()
    } else {
      drag.play()
    }
  }
  let total = 0,
    timer: ReturnType<typeof setTimeout> | undefined
  function wheel(event: WheelEvent) {
    if (
      event.ctrlKey ||
      event.defaultPrevented ||
      !event.cancelable ||
      Math.abs(event.deltaX) <= Math.abs(event.deltaY) ||
      !accepts(event.target)
    )
      return
    event.preventDefault()
    total -=
      event.deltaX * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? target.clientWidth : 1)
    turn.move(total)
    clearTimeout(timer)
    timer = setTimeout(() => {
      turn.end(total, 0)
      total = 0
    }, 100)
  }
  target.addEventListener('pointerdown', start, true)
  target.addEventListener('wheel', wheel, { passive: false })
  return () => {
    target.removeEventListener('pointerdown', start, true)
    target.removeEventListener('wheel', wheel)
    clearTimeout(timer)
    drag.dispose()
  }
}
