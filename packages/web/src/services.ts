import { iconOptionsKey, type MavisIconOptions } from './icons.js'
export type { MavisIconOptions } from './icons.js'
import type { App } from 'vue'
import type { MavisNavigation } from '@getcortexlabs/mavis-core'
import {
  createThemeContext,
  installAppToast,
  themeKey,
  navigationKey,
  platformKey,
  createPlatformContext,
  touchPredictionKey,
  touchPredictionOption,
  type ThemeContextOptions,
} from '@getcortexlabs/mavis-core/vue'
import { systemAppearance } from './appearance.js'
import { installMotionFeatures, type WebMotionFeature } from './motion-features.js'

export type MavisServiceOptions = Omit<ThemeContextOptions, 'source'> &
  MavisIconOptions & {
    toast?: { closeLabel?: string; countdown?: boolean }
    navigation?: MavisNavigation
    /**
     * Web motion features for application surfaces and regions, from
     * `@getcortexlabs/mavis-web/motion`. Components install the features they use themselves.
     */
    motion?: readonly WebMotionFeature[]
    /**
     * Draws surfaces that follow the finger (carousel, swipe actions, swipe deck, toast) where
     * the browser predicts the pointer is heading. Only Chromium supplies predictions. Off by
     * default.
     */
    touchPrediction?: boolean
  }

/** Application-owned services without global component registration. */
export function createMavisServices(options: MavisServiceOptions = {}) {
  return {
    install(app: App) {
      app.provide(platformKey, createPlatformContext('web'))
      app.provide(touchPredictionKey, touchPredictionOption(options.touchPrediction))
      installAppToast(app, options.toast)
      if (options.motion) installMotionFeatures(options.motion)
      const {
        toast: _toast,
        icons,
        iconFallback,
        navigation,
        motion: _motion,
        touchPrediction: _touchPrediction,
        ...theme
      } = options
      const context = createThemeContext({ ...theme, source: systemAppearance() })
      app.provide(themeKey, context)
      app.provide(iconOptionsKey, { icons, iconFallback })
      app.provide(navigationKey, navigation)
      app.onUnmount(() => {
        context.dispose()
        navigation?.dispose?.()
      })
    },
  }
}
