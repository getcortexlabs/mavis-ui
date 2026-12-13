import type { WebInteractiveNavigation, WebRuntime } from '@rafaelaugusto/jolt/web'
import { interactiveNavigation } from '@rafaelaugusto/jolt/web/interactive-navigation'
import { sharedNavigationEntry } from '@rafaelaugusto/jolt/web/shared-navigation'
import {
  openSharedEntry,
  regionState,
  type SharedEntryOptions,
  type SharedEntryState,
  type SharedPhotoDismissal,
  type SharedNavigationEntry,
  type SharedNavigationResult,
} from '@getcortexlabs/mavis-core/experimental'
import { webRegion } from './motion-region.js'

export function webSharedEntry(
  runtime: WebRuntime,
  container: HTMLElement,
  options: SharedEntryOptions,
  target: () => HTMLElement | undefined,
  timeout?: number,
): SharedNavigationEntry {
  let state: SharedEntryState = 'ready'
  let gesture: WebInteractiveNavigation | undefined
  let opening: Promise<SharedNavigationResult> | undefined
  let generation = 0
  let returning = false
  let disposed = false
  const notify = (value: SharedEntryState) => {
    if (state !== value) {
      state = value
      options.onState?.(value)
    }
  }
  const entry = sharedNavigationEntry(runtime, container, {
    tag: options.tag,
    source: target,
    detail: target,
    navigationTimeout: timeout,
    returnTarget: {
      key: String(options.key ?? options.tag),
      async resolve(context) {
        const found = await options.realize?.({
          ...context,
          key: options.key ?? context.key,
          tag: options.tag,
        })
        if (!context.signal.aborted && found !== false) return target()
      },
      fallbackFocus: () =>
        (options.fallbackFocusId
          ? container.ownerDocument.getElementById(options.fallbackFocusId)
          : container.querySelector<HTMLElement>('main h1, h1')) ?? undefined,
    },
    async back(context) {
      if (context.signal.aborted) return false
      const value = await options.back(context)
      return value !== false && !(value instanceof Error)
    },
    onState(value) {
      notify(value)
    },
  })
  async function back(intent?: SharedPhotoDismissal) {
    if (returning || disposed || options.canBegin?.() === false) {
      intent?.cancel()
      return false
    }
    returning = true
    const owner = generation
    try {
      // A visible detail may receive Back or a completed drag before its
      // opening presentation settles. Coalesce until this same entry is idle.
      if (opening) await opening
      if (
        owner !== generation ||
        disposed ||
        entry.state !== 'idle' ||
        options.canBegin?.() === false
      ) {
        intent?.cancel()
        return false
      }
      if (intent) await entry.returnFrom(intent)
      else await entry.back()
      return !disposed && state === 'returned'
    } finally {
      returning = false
    }
  }
  const unbind = options.region.onAvailable(() => {
    const target = webRegion(regionState(options.region).adapter).target
    const input =
      options.gesture === 'photo'
        ? undefined
        : interactiveNavigation(runtime, target, {
            axis: options.axis,
            navigationTimeout: timeout,
            canBegin: () =>
              entry.state === 'idle' &&
              !returning &&
              options.canBegin?.() !== false &&
              !target.ownerDocument.activeElement?.matches(
                'input,textarea,select,[contenteditable]:not([contenteditable="false"])',
              ),
            async commit({ signal }) {
              return !signal.aborted && back()
            },
            onState(value) {
              if (value === 'tracking') notify('tracking')
              else if (value === 'idle' && entry.state === 'idle') notify('idle')
            },
          })
    gesture = input
    return () => {
      input?.dispose()
      if (gesture === input) gesture = undefined
      // The route may release and replace its presentation within the same Vue commit.
      queueMicrotask(() => {
        if (!options.region.available && !returning && entry.state === 'idle') dispose()
      })
    }
  })
  function dispose() {
    if (disposed) return
    disposed = true
    unbind()
    entry.dispose()
  }
  return {
    get state() {
      return state
    },
    open(navigate) {
      const result = openSharedEntry((route) => entry.open(route), navigate, timeout, globalThis)
      opening = result
      void result.then(() => {
        if (opening === result) opening = undefined
      })
      return result
    },
    back() {
      void back()
    },
    returnPhoto(intent) {
      void back(intent)
    },
    cancel() {
      generation++
      gesture?.cancel()
      entry.cancel()
    },
    dispose,
  }
}
