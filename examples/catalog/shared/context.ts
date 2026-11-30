import type { VirtualListHandle } from '@getcortexlabs/mavis-core'
import {
  createMotionRegion,
  type SharedEntryRouteOptions,
  type SharedNavigationEntry,
  type SharedEntryState,
} from '@getcortexlabs/mavis-core/experimental'
import { inject, markRaw, ref, shallowRef, type InjectionKey } from 'vue'

type RouteOptions = Pick<SharedEntryRouteOptions, 'animated' | 'transition'>
interface Navigation {
  /** Native routers take `options`; Web routers ignore it. */
  push(path: string, options?: RouteOptions): unknown
  back(fallback?: string, options?: RouteOptions): unknown
  /** The link address for an in-app path; hash routers add their prefix here. */
  href?(path: string): string
  /** Let a router with its own accessibility announcements settle focus on the current cell. */
  useReturnFocus?(
    current: () => { list: string; tag: string } | undefined,
    fallback: string,
  ): () => void
}

export function createCatalog(navigation: Navigation) {
  return {
    navigation: { ...navigation, href: navigation.href ?? ((path: string) => path) },
    voyage: {
      entry: shallowRef<SharedNavigationEntry>(),
      region: markRaw(createMotionRegion()),
      axis: ref<'x' | 'y'>('x'),
      state: ref<SharedEntryState>('ready'),
    },
    postcards: {
      order: ref(['mountains', 'lake', 'coast']),
      list: shallowRef<VirtualListHandle>(),
      entry: shallowRef<SharedNavigationEntry>(),
      region: markRaw(createMotionRegion()),
      key: ref<string>(),
      result: ref<'found' | 'missing' | 'unavailable' | undefined>(),
      refuse: ref(false),
      focus: shallowRef<() => void>(),
    },
    memberName: ref('Alex'),
    locked: ref(true),
    climate: ref(true),
    temperature: ref(21),
    preferences: ref(false),
    chargeLimit: ref(80),
  }
}

export const catalogKey: InjectionKey<ReturnType<typeof createCatalog>> = Symbol('catalog')

export function useCatalog() {
  const catalog = inject(catalogKey)
  if (!catalog) throw new Error('Catalog must be provided when starting the app')
  return catalog
}
