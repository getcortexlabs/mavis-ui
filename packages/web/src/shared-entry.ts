import type { WebInteractiveNavigation, WebRuntime } from '@rafaelaugusto/jolt/web'
import {
  openSharedEntry,
  regionState,
  type SharedEntryOptions,
  type SharedEntryState,
  type SharedNavigationEntry,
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
  let returning = false
  let disposed = false
  const notify = (value: SharedEntryState) => {
    if (state !== value) {
      state = value
      options.onState?.(value)
    }
  }
  const entry = runtime.sharedNavigationEntry(container, {
    tag: options.tag,
    source: target,
    detail: target,
    navigationTimeout: timeout,
    returnTarget: {
      key: options.tag,
      async resolve(context) {
        await options.realize?.(context)
        if (!context.signal.aborted) return target()
      },
      fallbackFocus: () => container.querySelector<HTMLElement>('main h1, h1') ?? undefined,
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
  async function back() {
    if (
      returning ||
      state === 'disposed' ||
      entry.state !== 'idle' ||
      options.canBegin?.() === false
    )
      return false
    returning = true
    try {
      await entry.back()
      return !disposed && state === 'returned'
    } finally {
      returning = false
    }
  }
  const unbind = options.region.onAvailable(() => {
    const target = webRegion(regionState(options.region).adapter).target
    const input = runtime.interactiveNavigation(target, {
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
      input.dispose()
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
      return openSharedEntry((route) => entry.open(route), navigate, timeout, globalThis)
    },
    back() {
      void back()
    },
    cancel() {
      gesture?.cancel()
      entry.cancel()
    },
    dispose,
  }
}
