import {
  onActivated,
  onDeactivated,
  onMounted,
  onScopeDispose,
  onUpdated,
  ref,
  shallowRef,
  watch,
} from 'vue'
import { elasticSelection, type SelectionBounds } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import type { Keyframes, WebRuntime } from '@rafaelaugusto/jolt/web'
import { useConnectedMotion } from './connected-motion.js'
import { useMotionContext } from './motion-context.js'

const base = 100

/**
 * A marker that travels elastically when its destination changes and follows the same
 * destination instantly through resize, reorder and direction changes. The marker keeps a
 * fixed base geometry: its observers never read a box that Jolt is animating. With `rows`, the
 * destinations may sit on more than one row and the marker also follows their top.
 */
export function useElasticIndicator(
  read: () => HTMLElement | undefined,
  options: { rows?: boolean; preview?: () => SelectionBounds | undefined } = {},
) {
  const marker = ref<HTMLElement>()
  const { theme } = useMavisTheme()
  const state = shallowRef<{ target?: HTMLElement; bounds?: SelectionBounds }>({})
  let observer: ResizeObserver | undefined
  let mutations: MutationObserver | undefined
  let parent: HTMLElement | null | undefined
  const measured = new Set<Element>()
  function measure() {
    if (!observer) return
    const target = read()
    const bounds: SelectionBounds | undefined =
      target && target.offsetWidth
        ? {
            x: target.offsetLeft,
            width: target.offsetWidth,
            ...(options.rows ? { y: target.offsetTop } : {}),
          }
        : undefined
    const previous = state.value
    if (
      previous.target !== target ||
      previous.bounds?.x !== bounds?.x ||
      previous.bounds?.y !== bounds?.y ||
      previous.bounds?.width !== bounds?.width
    )
      state.value = { target, bounds }
  }
  function observe() {
    if (!observer) return
    const nextParent = marker.value?.parentElement
    if (parent !== nextParent) {
      mutations?.disconnect()
      parent = nextParent
      for (let node = parent; node; node = node.parentElement)
        mutations?.observe(node, {
          attributes: true,
          attributeFilter: ['dir', 'class', 'style'],
          childList: node === parent,
        })
    }
    const next = new Set<Element>(parent ? [parent, ...parent.children] : [])
    if (marker.value) next.delete(marker.value)
    for (const element of measured)
      if (!next.has(element)) {
        observer.unobserve(element)
        measured.delete(element)
      }
    for (const element of next)
      if (!measured.has(element)) {
        observer.observe(element)
        measured.add(element)
      }
    measure()
  }
  function start() {
    if (observer || typeof ResizeObserver === 'undefined') return
    observer = new ResizeObserver(measure)
    if (typeof MutationObserver !== 'undefined') mutations = new MutationObserver(observe)
    observe()
  }
  function stop() {
    observer?.disconnect()
    observer = undefined
    mutations?.disconnect()
    mutations = undefined
    parent = undefined
    measured.clear()
  }
  useConnectedMotion(marker, useMotionContext(), (runtime, element) => {
    let playback: ReturnType<WebRuntime['animate']> | undefined
    let shown: { target?: HTMLElement; bounds?: SelectionBounds } = {}
    const rest = (bounds: SelectionBounds | undefined) => ({
      x: bounds?.x ?? 0,
      ...(options.rows ? { y: bounds?.y ?? 0 } : {}),
      scaleX: Math.max(0.0001, (bounds?.width ?? 0) / base),
      opacity: bounds ? 1 : 0,
    })
    function place(next: typeof shown) {
      playback?.stop()
      playback = undefined
      runtime.set(element, rest(next.bounds))
    }
    function apply(next: typeof shown) {
      const travels =
        shown.bounds && next.bounds && shown.target && next.target && shown.target !== next.target
      if (travels && !runtime.reducedMotion()) {
        const { keyframes, transition } = elasticSelection(
          theme.value,
          shown.bounds!,
          next.bounds!,
          base,
        )
        const previous = playback
        playback = runtime.animate(element, keyframes as Keyframes, {
          ...transition,
          ease: [...transition.ease],
          times: [...transition.times],
        })
        previous?.stop()
      } else place(next)
      shown = next
    }
    place(state.value)
    shown = state.value
    const display = element.ownerDocument.defaultView!.getComputedStyle(element).display
    const geometry = ['inline', 'none', 'contents'].includes(display)
      ? undefined
      : runtime.observeGeometry(element)
    const off = watch(state, apply, { flush: 'post' })
    const offPreview =
      options.preview &&
      watch(
        options.preview,
        (bounds) => {
          if (bounds) place({ bounds })
          else place(state.value)
        },
        { flush: 'sync' },
      )
    const offMotion = runtime.onReducedMotion((reduced) => {
      if (reduced) place(shown)
    })
    return () => {
      off()
      offPreview?.()
      offMotion()
      playback?.stop()
      runtime.release(element)
      geometry?.dispose()
    }
  })
  watch(read, observe, { flush: 'post' })
  onMounted(start)
  onUpdated(observe)
  onActivated(start)
  onDeactivated(stop)
  onScopeDispose(stop)
  return marker
}
