import { h, onBeforeUnmount, registerElement, type VNodeChild } from 'nativescript-vue'
import type { EventData, View } from '@nativescript/core'
import { animate, reducedMotion, set } from '@rafaelaugusto/jolt'
import { GestureSurface, gestures } from '@rafaelaugusto/jolt/gestures'
import { usePageTurn, type PageKey, type PageOptions } from '@getcortexlabs/mavis-core/vue'

registerElement('MavisPages', () => GestureSurface, { viewFlags: 4 })
export function useNativePages<T extends PageKey>(options: PageOptions<T>) {
  let track: GestureSurface | undefined, current: View | undefined, other: View | undefined
  let input: ReturnType<typeof gestures> | undefined
  let stops: (() => void)[] = []
  let offset = 0,
    suppressedUntil = 0
  const turn = usePageTurn(options, {
    width: () => track?.getActualSize().width ?? 0,
    rtl: () =>
      track?.android?.getLayoutDirection() === 1 ||
      track?.ios?.effectiveUserInterfaceLayoutDirection === 1,
    reduced: () => !track || reducedMotion(),
    stop() {
      for (const stop of stops) stop()
      stops = []
    },
    paint(x, y) {
      offset = y
      if (current) set(current, { x })
      if (other) set(other, { x: y })
    },
    settle(from, to, a, b, done) {
      if (!current) return done()
      const slide = (el: View, start: number, end: number) => {
        const animation = animate(
          el,
          { x: [start, end] },
          { duration: 210, ease: [0.18, 0.8, 0.28, 1] },
        )
        stops.push(() => animation.stop())
        return animation.finished
      }
      const all = [slide(current, from, to)]
      if (other) all.push(slide(other, a, b))
      void Promise.all(all).then(done)
    },
  })
  function unload() {
    input?.dispose()
    input = undefined
    turn.reset()
    track = undefined
  }
  function load(e: EventData) {
    unload()
    track = e.object as GestureSurface
    input = gestures(track, {
      pan: { axis: 'x', threshold: 9, failOffset: 12 },
      onContactStart() {
        suppressedUntil = 0
      },
      onMove(event) {
        if (options.enabled()) {
          suppressedUntil = Date.now() + 450
          turn.move(event.x)
        }
      },
      onEnd(event) {
        turn.end(event.x, event.velocityX)
        input?.jumpTo({ x: 0 })
      },
      onCancel() {
        turn.cancel()
        input?.jumpTo({ x: 0 })
      },
    })
  }
  onBeforeUnmount(unload)
  function render(content: VNodeChild, preview: (key: T) => VNodeChild, fill = false) {
    const neighbour = turn.adjacent.value
    return h(
      'MavisPages',
      { row: fill ? 1 : 0, clipToBounds: true, onLoaded: load, onUnloaded: unload },
      [
        h(
          'GridLayout',
          {
            onLoaded: (e: EventData) => (current = e.object as View),
            onUnloaded: () => (current = undefined),
          },
          [content],
        ),
        neighbour != null
          ? h(
              'GridLayout',
              {
                accessibilityHidden: true,
                isUserInteractionEnabled: false,
                onLoaded: (e: EventData) => {
                  other = e.object as View
                  set(other, { x: offset })
                },
                onUnloaded: () => (other = undefined),
              },
              [preview(neighbour)],
            )
          : null,
      ],
    )
  }
  return { render, turn, acceptTap: () => Date.now() > suppressedUntil }
}
