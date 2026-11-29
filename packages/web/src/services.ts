import { iconOptionsKey, type MavisIconOptions } from './icons.js'
export type { MavisIconOptions } from './icons.js'
import type { App } from 'vue'
import type { MavisNavigation } from '@getcortexlabs/mavis-core'
import {
  createThemeContext,
  installAppToast,
  themeKey,
  navigationKey,
  sharedNavigationKey,
  platformKey,
  createPlatformContext,
  type ThemeContextOptions,
} from '@getcortexlabs/mavis-core/vue'
import { systemAppearance } from './appearance.js'
import { createWebSharedNavigation } from './shared-navigation.js'
import type { SharedNavigationOptions } from '@getcortexlabs/mavis-core/experimental'

export type MavisServiceOptions = Omit<ThemeContextOptions, 'source'> &
  MavisIconOptions & {
    toast?: { closeLabel?: string; countdown?: boolean }
    navigation?: MavisNavigation
    /** Experimental Jolt flights between `sharedTag` boxes on two routes. */
    sharedNavigation?: SharedNavigationOptions
  }

/** Application-owned services without global component registration. */
export function createMavisServices(options: MavisServiceOptions = {}) {
  return {
    install(app: App) {
      app.provide(platformKey, createPlatformContext('web'))
      installAppToast(app, options.toast)
      const {
        toast: _toast,
        icons,
        iconFallback,
        navigation,
        sharedNavigation: flights,
        ...theme
      } = options
      const context = createThemeContext({ ...theme, source: systemAppearance() })
      app.provide(themeKey, context)
      app.provide(iconOptionsKey, { icons, iconFallback })
      app.provide(navigationKey, navigation)
      const shared = createWebSharedNavigation(flights)
      app.provide(sharedNavigationKey, shared)
      app.onUnmount(() => {
        shared.dispose()
        context.dispose()
        navigation?.dispose?.()
      })
    },
  }
}
