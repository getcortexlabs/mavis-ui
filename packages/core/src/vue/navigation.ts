import { inject, type InjectionKey } from '@vue/runtime-core'
import { resolveNavigation, type MavisNavigation, type NavigationOptions } from '../link.js'
import {
  createSharedNavigation,
  type MavisSharedNavigation,
  type SharedNavigationProvider,
} from '../shared-navigation.js'

export const navigationKey: InjectionKey<MavisNavigation | undefined> = Symbol('mavis-navigation')

export function useMavisNavigation(): MavisNavigation {
  const navigation = inject(navigationKey, undefined)
  if (!navigation) throw new Error('Provide navigation when installing Mavis in this app.')
  return navigation
}

export type { SharedNavigationProvider }
export const sharedNavigationKey: InjectionKey<SharedNavigationProvider | undefined> =
  Symbol('mavis-shared-navigation')

let fallback: MavisSharedNavigation | undefined
/** Experimental. Without a renderer flight (SSR, tests) routes still run, reporting `unsupported`. */
export function useSharedNavigation(): MavisSharedNavigation {
  return (
    inject(sharedNavigationKey, undefined)?.navigation ??
    (fallback ??= createSharedNavigation(() => undefined))
  )
}

/** Renderer helper; read reactive component props at render/activation time. */
export function useNavigationOptions(options: NavigationOptions) {
  const navigation = inject(navigationKey, undefined)
  return () => resolveNavigation(options, navigation)
}
