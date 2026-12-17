import { nextTick, onScopeDispose, shallowRef, watch } from '@vue/runtime-core'

export type PageKey = string | number
export interface PageOptions<T extends PageKey> {
  current: () => T | null | undefined
  neighbour: (direction: number) => T | undefined
  select: (next: T) => void
  order: (next: T, previous: T) => number
  enabled: () => boolean
  progress?: (to: T | undefined, fraction: number) => void
}
export interface PageHost {
  width(): number
  rtl(): boolean
  reduced(): boolean
  paint(x: number, adjacent: number): void
  settle(
    from: number,
    to: number,
    neighbourFrom: number,
    neighbourTo: number,
    done: () => void,
  ): void
  stop(): void
}

/** A release requests a change. Only the controlled key commits a turn. */
export function usePageTurn<T extends PageKey>(options: PageOptions<T>, host: PageHost) {
  const adjacent = shallowRef<T>()
  let x = 0,
    side = 0,
    width = 0,
    revision = 0,
    active = false
  function reset() {
    revision++
    host.stop()
    adjacent.value = undefined
    x = side = 0
    active = false
    host.paint(0, 0)
    options.progress?.(undefined, 0)
  }
  function move(distance: number) {
    if (!options.enabled() || !distance) {
      if (active) reset()
      return
    }
    if (!active) {
      reset()
      width = host.width()
      if (!width) return
      active = true
    }
    side = distance < 0 ? 1 : -1
    const next = options.neighbour(side * (host.rtl() ? -1 : 1))
    adjacent.value = next
    x = Math.sign(distance) * Math.min(width, Math.abs(distance)) * (next === undefined ? 0.18 : 1)
    host.paint(x, x + side * width)
    options.progress?.(next, Math.abs(x) / width)
    const token = revision
    void nextTick(() => {
      if (token === revision && active) host.paint(x, x + side * width)
    })
  }
  function cancel() {
    if (!active) return
    const token = ++revision
    active = false
    options.progress?.(undefined, 0)
    if (!x || host.reduced()) return reset()
    host.settle(x, 0, x + side * width, side * width, () => {
      if (token === revision) reset()
    })
  }
  function end(distance: number, velocity: number) {
    // The last sample can reverse direction after the last painted frame.
    if (distance && (!active || Math.sign(distance) === side)) move(distance)
    if (!active) return
    const next = adjacent.value
    if (
      next === undefined ||
      !options.enabled() ||
      Math.abs(distance) < 8 ||
      (Math.abs(distance) < Math.min(width * 0.24, 96) &&
        -side * (distance + velocity * 0.12) < Math.min(width * 0.32, 120))
    )
      return cancel()
    const token = revision
    options.select(next)
    void nextTick(() => {
      if (token === revision) cancel()
    })
  }
  watch(
    options.current,
    (next, previous) => {
      if (next == null || previous == null || host.reduced()) return reset()
      const direction = Math.sign(options.order(next, previous)) * (host.rtl() ? -1 : 1)
      if (!direction) return reset()
      const offset = active && adjacent.value === next ? x : 0
      const distance = direction * host.width()
      if (!distance) return reset()
      const token = ++revision
      host.stop()
      active = false
      adjacent.value = previous
      options.progress?.(undefined, 0)
      void nextTick(() => {
        if (token !== revision) return
        host.settle(offset + distance, 0, offset, -distance, () => {
          if (token === revision) reset()
        })
      })
    },
    { flush: 'sync' },
  )
  onScopeDispose(reset)
  return { adjacent, move, end, cancel, reset }
}
