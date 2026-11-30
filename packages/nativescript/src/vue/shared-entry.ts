import {
  Application,
  Frame,
  isAndroid,
  type EventData,
  type TouchGestureEventData,
  type View,
} from '@nativescript/core'
import { animate, drag, type Drag } from '@rafaelaugusto/jolt'
import { sharedNavigationEntry } from '@rafaelaugusto/jolt/shared-navigation'
import {
  directSharedEntry,
  openSharedEntry,
  regionState,
  type SharedEntryOptions,
  type SharedEntryState,
  type SharedNavigationEntry,
} from '@getcortexlabs/mavis-core/experimental'
import { findSharedTag } from './shared-tag.js'
import { nativeRegionTarget } from '../native/motion-region.js'

export function nativeSharedEntry(
  options: SharedEntryOptions,
  timeout?: number,
): SharedNavigationEntry | undefined {
  const frame = Frame.topmost()
  if (!frame?.isLoaded || !frame.currentPage) return undefined
  // Android touch exploration chooses a new first node when a flight re-exposes
  // a hidden Page. Keep the live semantic tree and let the router restore the
  // current item after it is realized. Standard pointer navigation keeps its flight.
  if (
    options.gesture === 'photo' &&
    isAndroid &&
    Application.android.context?.getSystemService('accessibility')?.isTouchExplorationEnabled()
  ) {
    const direct = directSharedEntry(
      {
        ...options,
        onState(value) {
          if (value === 'disposed' || value === 'returned')
            Application.off(Application.suspendEvent, suspend)
          options.onState?.(value)
        },
      },
      globalThis,
    )
    const suspend = () => direct.dispose()
    Application.on(Application.suspendEvent, suspend)
    return direct
  }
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
      key: String(options.key ?? options.tag),
      fallbackFocus: (page) =>
        options.fallbackFocusId ? page.getViewById<View>(options.fallbackFocusId) : undefined,
      async resolve({ key, page, signal }) {
        const found = await options.realize?.({ key: options.key ?? key, tag: options.tag, signal })
        return signal.aborted || found === false ? undefined : findSharedTag(page, options.tag)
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
    if (options.axis === 'y' && options.gesture !== 'photo') {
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
      if (isAndroid && options.axis === 'y' && options.gesture !== 'photo') {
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
    returnPhoto(intent) {
      if (disposed || entry.state !== 'idle' || options.canBegin?.() === false) {
        intent.cancel()
        return
      }
      void entry.returnToSource({ velocity: { x: 0, y: intent.velocity } }).then(
        (result) => {
          if (result.navigated) intent.complete()
          else intent.cancel()
        },
        () => {
          intent.cancel()
        },
      )
    },
    cancel() {
      pendingRoute?.abort()
      vertical?.cancel()
      entry.cancel()
    },
    dispose,
  }
}
