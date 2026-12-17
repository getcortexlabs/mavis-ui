import { h, ref, watch, type VNodeChild } from 'vue'
import { usePageTurn, type PageKey, type PageOptions } from '@getcortexlabs/mavis-core/vue'
import type { WebRuntime } from '@rafaelaugusto/jolt/web'
import { useConnectedMotion } from './connected-motion.js'
import { useMotionContext } from './motion-context.js'

export function useWebPages<T extends PageKey>(options: PageOptions<T>) {
  const track = ref<HTMLElement>(),
    current = ref<HTMLElement>(),
    other = ref<HTMLElement>()
  let runtime: WebRuntime | undefined
  let stops: (() => void)[] = []
  const turn = usePageTurn(options, {
    width: () => track.value?.clientWidth ?? 0,
    rtl: () => !!track.value && getComputedStyle(track.value).direction === 'rtl',
    reduced: () => !runtime || runtime.reducedMotion(),
    stop() {
      for (const stop of stops) stop()
      stops = []
    },
    paint(x, y) {
      if (current.value) runtime?.set(current.value, { x })
      if (other.value) runtime?.set(other.value, { x: y })
    },
    settle(from, to, a, b, done) {
      if (!runtime || !current.value) return done()
      const slide = (el: HTMLElement, start: number, end: number) => {
        runtime!.set(el, { x: start })
        const animation = runtime!.animate(
          el,
          { x: [start, end] },
          { duration: 210, ease: [0.18, 0.8, 0.28, 1] },
        )
        stops.push(() => animation.stop())
        return animation.finished
      }
      const all = [slide(current.value, from, to)]
      if (other.value) all.push(slide(other.value, a, b))
      void Promise.all(all).then(done)
    },
  })
  useConnectedMotion(track, useMotionContext(), (owner, node) => {
    runtime = owner
    const geometry = [current, other].map((element) =>
      watch(
        element,
        (view, _, cleanup) => {
          if (!view) return
          owner.set(view, { x: 0 })
          const observation = owner.observeGeometry(view)
          cleanup(() => {
            observation.dispose()
            owner.release(view)
          })
        },
        { immediate: true, flush: 'post' },
      ),
    )
    let live = true,
      dispose: (() => void) | undefined
    void import('./page-input.js')
      .then(({ pageInput }) => {
        if (live) dispose = pageInput(owner, node, options.enabled, turn)
      })
      .catch(() => {
        /* Preserve keyboard and button navigation if the chunk is offline. */
      })
    return () => {
      live = false
      // KeepAlive has already parked the views. Stop work and release the
      // owned geometry without sending a new pose to a detached target.
      runtime = undefined
      dispose?.()
      turn.reset()
      for (const off of geometry) off()
    }
  })
  function render(content: VNodeChild, preview: (key: T) => VNodeChild, fill = false) {
    const neighbour = turn.adjacent.value
    return h(
      'div',
      {
        ref: track,
        'data-mavis-pages': '',
        style: {
          ...(fill ? { gridRow: 2, gridColumn: 1, minHeight: 0, zIndex: 1 } : {}),
          position: 'relative',
          overflow: 'clip',
          minWidth: 0,
          width: '100%',
          maxWidth: '100%',
        },
      },
      [
        h(
          'div',
          {
            ref: current,
            style: fill
              ? { height: '100%', display: 'grid', gridTemplateRows: 'minmax(0,1fr)' }
              : undefined,
          },
          [content],
        ),
        neighbour != null
          ? h(
              'div',
              {
                ref: other,
                inert: true,
                'aria-hidden': 'true',
                style: {
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  overflow: 'hidden',
                },
              },
              [preview(neighbour)],
            )
          : null,
      ],
    )
  }
  return { render, turn, track }
}
