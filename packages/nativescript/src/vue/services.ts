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
  touchPredictionKey,
  touchPredictionOption,
  type ThemeContextOptions,
} from '@getcortexlabs/mavis-core/vue'
import { systemAppearance } from '../native/appearance'
import { systemBackKey, type ClaimSystemBack } from './system-back.js'
import { createNativeSharedNavigation } from './shared-navigation.js'
import type { SharedNavigationOptions } from '@getcortexlabs/mavis-core/experimental'

fullEngine()

export type MavisServiceOptions = Omit<ThemeContextOptions, 'source'> & {
  toast?: { closeLabel?: string; countdown?: boolean }
  claimSystemBack?: ClaimSystemBack
  navigation?: MavisNavigation
  /** Experimental Jolt flights between `sharedTag` boxes on two pages of a Frame. */
  sharedNavigation?: SharedNavigationOptions
  /**
   * Draws surfaces that follow the finger (carousel, swipe actions, swipe deck, toast) where
   * iOS or Android predicts the touch is heading. Android needs
   * `androidx.input:input-motionprediction` in the app. Off by default.
   */
  touchPrediction?: boolean
}

/** Application-owned services without global component registration. */
export function createMavisServices(options: MavisServiceOptions = {}) {
  return {
    install(app: App) {
      app.provide(platformKey, createPlatformContext(isIOS ? 'ios' : 'android'))
      app.provide(touchPredictionKey, touchPredictionOption(options.touchPrediction))
      installAppToast(app, options.toast)
      const {
        toast: _toast,
        claimSystemBack,
        navigation,
        sharedNavigation: flights,
        touchPrediction: _touchPrediction,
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
