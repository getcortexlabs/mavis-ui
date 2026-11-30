import {
  Frame,
  isAndroid,
  type EventData,
  type Page,
  type TouchGestureEventData,
  type View,
} from '@nativescript/core'
import { animate, drag, type Drag } from '@rafaelaugusto/jolt'
import { sharedNavigationEntry } from '@rafaelaugusto/jolt/shared-navigation'
import {
  openSharedEntry,
  regionState,
  type SharedEntryOptions,
  type SharedEntryState,
  type SharedNavigationEntry,
} from '@getcortexlabs/mavis-core/experimental'
import { nativeRegionTarget } from '../native/motion-region.js'

function findTag(page: Page, tag: string) {
  let result: View | undefined
  function visit(view: View) {
    if (view.sharedTransitionTag === tag && !view.sharedTransitionIgnore) {
      result = view
      return
    }
    if (view !== page && (view.typeName === 'Frame' || view.typeName === 'Page')) return
    view.eachChildView((child) => {
      visit(child)
      return !result
    })
  }
  visit(page)
  return result
}

export function nativeSharedEntry(
  options: SharedEntryOptions,
  timeout?: number,
): SharedNavigationEntry | undefined {
  const frame = Frame.topmost()
  if (!frame?.isLoaded || !frame.currentPage) return undefined
  const lifetime = new AbortController()
  let state: SharedEntryState = 'ready'
  let disposed = false
  let pendingRoute: AbortController | undefined
  let vertical: Drag | undefined
  let restore: ReturnType<typeof animate> | undefined
  const notify = (value: SharedEntryState) => {
    if (state !== value) {
      state = value
      options.onState?.(value)
    }
  }
  const entry = sharedNavigationEntry(frame, {
    tag: options.tag,
    navigationTimeout: timeout,
    canBegin: () =>
      !lifetime.signal.aborted && options.canBegin?.() !== false && !vertical?.dragging,
    async back(route) {
      if (lifetime.signal.aborted) return false
      const signal = (pendingRoute = new AbortController()).signal
      const value = await options.back({ ...route, signal })
      return value !== false && !(value instanceof Error)
    },
    returnTarget: {
      key: options.tag,
      async resolve({ key, page, signal }) {
        await options.realize?.({ key, signal })
        return signal.aborted ? undefined : findTag(page, key)
      },
    },
    onState(event) {
      if (event.state === 'disposed') {
        queueMicrotask(dispose)
        return
      }
      if (event.outcome === 'completed' && event.state !== 'opening') notify('returned')
      else if (event.state === 'tracking') notify('tracking')
      else if (['finishing', 'committing'].includes(event.state)) notify('returning')
      else if (event.state === 'idle') notify('idle')
      else if (event.state === 'opening') notify(event.state)
    },
  })
  const unbind = options.region.onAvailable(() => {
    const target = nativeRegionTarget(regionState(options.region).adapter)
    const grantContact = (event: EventData) => {
      const { action } = event as TouchGestureEventData
      if (action === 'down' && entry.state === 'idle' && options.canBegin?.() !== false)
        target.android?.getParent()?.requestDisallowInterceptTouchEvent(true)
      if (action === 'up' || action === 'cancel')
        target.android?.getParent()?.requestDisallowInterceptTouchEvent(false)
    }
    if (options.axis === 'y') {
      if (isAndroid) target.on('touch', grantContact)
      const handle = drag(target, {
        axis: 'y',
        bounds: { top: 0 },
        snap: [0],
        onStart: () => {
          if (entry.state !== 'idle' || options.canBegin?.() === false) handle.cancel()
          else notify('tracking')
        },
        onRelease(event) {
          const threshold = Math.max(76, target.getActualSize().height * 0.35)
          if (event.y + event.velocityY * 0.2 < threshold || options.canBegin?.() === false) {
            void event.animation.finished.then(() => {
              if (state === 'tracking') notify('idle')
            })
            return
          }
          event.animation.stop()
          void entry.returnToSource({ velocity: { x: 0, y: event.velocityY } }).then((result) => {
            if (result.status !== 'completed' && target.isLoaded && !lifetime.signal.aborted)
              restore = animate(target, { y: 0 }, { type: 'spring', duration: 280, bounce: 0 })
          })
        },
      })
      vertical = handle
    }
    return () => {
      if (isAndroid && options.axis === 'y') {
        target.off('touch', grantContact)
        target.android?.getParent()?.requestDisallowInterceptTouchEvent(false)
      }
      restore?.stop()
      restore = undefined
      vertical?.dispose()
      vertical = undefined
      queueMicrotask(() => {
        if (!options.region.available && state === 'idle' && entry.state === 'idle') dispose()
      })
    }
  })
  function dispose() {
    if (disposed) return
    disposed = true
    lifetime.abort()
    pendingRoute?.abort()
    unbind()
    entry.dispose()
    notify('disposed')
  }
  return {
    get state() {
      return state
    },
    open(navigate) {
      return openSharedEntry(
        (route) =>
          entry.open((args) => {
            const signal = (pendingRoute = new AbortController()).signal
            return route({ ...args, signal })
          }),
        navigate,
        timeout,
        globalThis,
      )
    },
    back() {
      if (!lifetime.signal.aborted && options.canBegin?.() !== false) entry.back()
    },
    cancel() {
      pendingRoute?.abort()
      vertical?.cancel()
      entry.cancel()
    },
    dispose,
  }
}
