import type { SharedNavigationEntry } from '@getcortexlabs/mavis-core/experimental'
import { webSharedEntry } from './shared-entry.js'
import { inject, onActivated, onDeactivated, watch, type VNode } from 'vue'
import { createWebRuntime, type WebRuntime } from '@rafaelaugusto/jolt/web'
import {
  checkSharedNavigationOptions,
  checkSharedTag,
  createSharedNavigation,
  type SharedNavigationAdapter,
  type SharedNavigationOptions,
} from '@getcortexlabs/mavis-core/experimental'
import { sharedNavigationKey, type SharedNavigationProvider } from '@getcortexlabs/mavis-core/vue'
import { sharedNavigation } from '@rafaelaugusto/jolt/web/shared-navigation'

type Navigation = ReturnType<typeof sharedNavigation>

/**
 * One flight owner per application. It borrows no page runtime, so the source page can unmount
 * during the route while the overlay keeps flying; the document body holds both screens.
 */
export function createWebSharedNavigation(
  options: SharedNavigationOptions = {},
): SharedNavigationProvider & { dispose(): void } {
  checkSharedNavigationOptions(options)
  const document = typeof globalThis.document === 'undefined' ? undefined : globalThis.document
  const tags = new Map<string, HTMLElement[]>()
  const attached = new Map<string, { target: HTMLElement; detach(): void }>()
  let activeEntry: SharedNavigationEntry | undefined
  let runtime: WebRuntime | undefined,
    control: Navigation | undefined,
    disposed = false
  const ready = () => {
    if (disposed || !document?.body) return undefined
    if (!control) {
      runtime ??= createWebRuntime(document)
      control = sharedNavigation(runtime, document.body, {
        navigationTimeout: options.navigationTimeout ?? 3000,
        ...(options.transition ? { transition: options.transition as never } : {}),
      })
      for (const tag of tags.keys()) attach(tag)
    }
    return control
  }
  const attach = (tag: string) => {
    attached.get(tag)?.detach()
    attached.delete(tag)
    const target = tags
      .get(tag)
      ?.filter((element) => element.isConnected)
      .at(-1)
    if (!target || !control || control.disposed) return
    try {
      attached.set(tag, { target, detach: control.attach(target, tag) })
    } catch (error) {
      if (!(error instanceof Error) || !/Duplicate/.test(error.message)) throw error
    }
  }
  const adapter: SharedNavigationAdapter = {
    get supported() {
      return (
        Boolean(document?.body) && !disposed && typeof document?.body.showPopover === 'function'
      )
    },
    get state() {
      return control?.state ?? (disposed ? 'disposed' : 'idle')
    },
    entry(request) {
      if (disposed || !document?.body) return undefined
      if (
        (activeEntry && !['returned', 'disposed'].includes(activeEntry.state)) ||
        (control && !['idle', 'disposed'].includes(control.state))
      ) {
        return {
          state: 'ready',
          open: async () => ({
            status: 'unavailable',
            reason: 'busy',
            navigated: false,
            committed: false,
          }),
          back() {},
          returnPhoto(intent) {
            intent.cancel()
          },
          cancel() {},
          dispose() {},
        }
      }
      activeEntry?.dispose()
      for (const registration of attached.values()) registration.detach()
      attached.clear()
      control?.dispose()
      control = undefined
      runtime ??= createWebRuntime(document)
      activeEntry = webSharedEntry(
        runtime,
        document.body,
        request,
        () =>
          tags
            .get(request.tag)
            ?.filter((element) => element.isConnected)
            .at(-1),
        options.navigationTimeout,
      )
      return activeEntry
    },
    navigate(request) {
      if (activeEntry && !['returned', 'disposed'].includes(activeEntry.state)) {
        return {
          finished: Promise.resolve({ status: 'unavailable', reason: 'busy', navigated: false }),
          cancel() {},
        }
      }
      activeEntry?.dispose()
      activeEntry = undefined
      const navigation = ready()
      if (!navigation) return undefined
      for (const tag of tags.keys()) if (!attached.get(tag)?.target.isConnected) attach(tag)
      return navigation.navigate({
        tag: request.tag,
        navigate: request.navigate,
        ...(request.transition ? { transition: request.transition as never } : {}),
      })
    },
    cancel() {
      control?.cancel()
    },
  }
  const navigation = createSharedNavigation(() => adapter, globalThis)
  return {
    navigation,
    register(tag, target) {
      checkSharedTag(tag)
      const element = target as HTMLElement
      const list = tags.get(tag) ?? []
      list.push(element)
      tags.set(tag, list)
      if (control) attach(tag)
      let released = false
      return () => {
        if (released) return
        released = true
        const rest = (tags.get(tag) ?? []).filter((item) => item !== element)
        if (rest.length) tags.set(tag, rest)
        else tags.delete(tag)
        if (attached.get(tag)?.target === element) {
          attached.get(tag)!.detach()
          attached.delete(tag)
          if (rest.length && control) attach(tag)
        }
      }
    },
    dispose() {
      if (disposed) return
      navigation.dispose()
      disposed = true
      for (const entry of attached.values()) entry.detach()
      attached.clear()
      tags.clear()
      control?.dispose()
      runtime?.dispose()
      control = runtime = undefined
    },
  }
}

/** Register only a currently mounted and active tagged surface. */
export function useSharedTag(tag: () => string | undefined, surface: () => unknown) {
  const provider = inject(sharedNavigationKey, undefined)
  let element: HTMLElement | undefined, release: (() => void) | undefined
  const sync = () => {
    release?.()
    release = undefined
    const value = tag()
    if (value === undefined || !element || !provider) return
    release = provider.register(value, element)
  }
  watch(
    tag,
    (value) => {
      if (value !== undefined) checkSharedTag(value)
      if (value !== undefined && surface())
        throw new TypeError('Place sharedTag and motionSurface on separate surfaces.')
      sync()
    },
    { immediate: true },
  )
  onActivated(() => {
    if (element?.isConnected && !release) sync()
  })
  onDeactivated(() => {
    release?.()
    release = undefined
  })
  return {
    onVnodeMounted: (node: VNode) => {
      element = node.el as HTMLElement
      sync()
    },
    onVnodeBeforeUnmount: () => {
      release?.()
      release = undefined
      element = undefined
    },
  }
}
