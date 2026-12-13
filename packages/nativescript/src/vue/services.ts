import type { App } from 'nativescript-vue'
import { isIOS } from '@nativescript/core'
import { fullEngine } from '@rafaelaugusto/jolt/engine'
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
import { systemAppearance } from '../native/appearance'
import { systemBackKey, type ClaimSystemBack } from './system-back.js'
import { createNativeSharedNavigation } from './shared-navigation.js'
import type { SharedNavigationOptions } from '@getcortexlabs/mavis-core/experimental'

export type MavisServiceOptions = Omit<ThemeContextOptions, 'source'> & {
  toast?: { closeLabel?: string; countdown?: boolean }
  claimSystemBack?: ClaimSystemBack
  navigation?: MavisNavigation
  /** Experimental Jolt flights between `sharedTag` boxes on two pages of a Frame. */
  sharedNavigation?: SharedNavigationOptions
}

/** Application-owned services without global component registration. */
export function createMavisServices(options: MavisServiceOptions = {}) {
  fullEngine()
  return {
    install(app: App) {
      app.provide(platformKey, createPlatformContext(isIOS ? 'ios' : 'android'))
      installAppToast(app, options.toast)
      const {
        toast: _toast,
        claimSystemBack,
        navigation,
        sharedNavigation: flights,
        ...theme
      } = options
      const context = createThemeContext({ ...theme, source: systemAppearance() })
      app.provide(themeKey, context)
      app.provide(systemBackKey, claimSystemBack)
      app.provide(navigationKey, navigation)
      const shared = createNativeSharedNavigation(flights)
      app.provide(sharedNavigationKey, shared)
      app.onUnmount(() => {
        shared.dispose()
        context.dispose()
        navigation?.dispose?.()
      })
    },
  }
}
