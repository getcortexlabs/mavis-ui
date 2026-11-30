import { nativeSharedEntry } from './shared-entry.js'
import { Frame } from '@nativescript/core'
import { sharedNavigation, type SharedNavigation } from '@rafaelaugusto/jolt/shared-navigation'
import {
  checkSharedNavigationOptions,
  createSharedNavigation,
  type SharedNavigationAdapter,
  type SharedNavigationOptions,
  type SharedNavigationProvider,
} from '@getcortexlabs/mavis-core/experimental'

/**
 * Jolt owns one native overlay per Frame. Each Frame's controller lives with the application,
 * not with a page, so the source page can leave during the route. Tags are `sharedTransitionTag`s
 * written by MBox, one per page.
 */
export function createNativeSharedNavigation(
  options: SharedNavigationOptions = {},
): SharedNavigationProvider & { dispose(): void } {
  checkSharedNavigationOptions(options)
  const controllers = new Map<Frame, SharedNavigation>()
  let disposed = false,
    last: SharedNavigation | undefined
  const controller = (frame: Frame) => {
    let control = controllers.get(frame)
    if (!control || control.state === 'disposed') {
      control = sharedNavigation(frame, {
        navigationTimeout: options.navigationTimeout ?? 3000,
        ...(options.transition ? { transition: options.transition as never } : {}),
      })
      controllers.set(frame, control)
    }
    return control
  }
  const adapter: SharedNavigationAdapter = {
    get supported() {
      return !disposed
    },
    get state() {
      return disposed ? 'disposed' : (last?.state ?? 'idle')
    },
    entry(request) {
      return nativeSharedEntry(request, options.navigationTimeout)
    },
    navigate(request) {
      const frame = Frame.topmost()
      if (disposed || !frame) return undefined
      for (const [known, control] of controllers)
        if (known !== frame && !known.isLoaded && control.state === 'idle') {
          control.dispose()
          controllers.delete(known)
        }
      last = controller(frame)
      return last.navigate({
        tag: request.tag,
        navigate: request.navigate,
        ...(request.transition ? { transition: request.transition as never } : {}),
      })
    },
    cancel() {},
  }
  const navigation = createSharedNavigation(() => adapter, globalThis)
  return {
    navigation,
    register: () => () => {},
    dispose() {
      if (disposed) return
      navigation.dispose()
      disposed = true
      for (const control of controllers.values()) control.dispose()
      controllers.clear()
      last = undefined
    },
  }
}
