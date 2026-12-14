// Interpose only to observe the view and Jolt callbacks. All options and events pass through.
export * from 'measured-jolt'
import { isIOS } from '@nativescript/core'
import { drag as original } from 'measured-jolt'
export function drag(view, options) {
  const trace = { view, predict: options.predict, moves: [], offsets: [], releases: [] }
  globalThis.mavisTrace = trace
  return original(view, {
    ...options,
    onMove(event) {
      trace.moves.push([
        event.x,
        event.velocityX,
        isIOS ? CACurrentMediaTime() : view.android.getTranslationX(),
      ])
      options.onMove?.(event)
    },
    onRelease(event) {
      trace.releases.push([event.x, event.velocityX, event.target.x])
      options.onRelease?.(event)
    },
  })
}
