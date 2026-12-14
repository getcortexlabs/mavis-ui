import type { animateSize } from '@rafaelaugusto/jolt/web/layout'

let ready: typeof animateSize | undefined
let loading: Promise<void> | undefined

export function registerFieldSize(animate: typeof animateSize) {
  ready = animate
}

/** The message is never held back by a request for a decorative height transition. */
export function fieldSize() {
  if (!ready && !loading)
    loading = import('@rafaelaugusto/jolt/web/layout').then(
      (module) => registerFieldSize(module.animateSize),
      () => {
        loading = undefined
      },
    )
  return ready
}
