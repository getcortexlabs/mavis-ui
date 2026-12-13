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
  }

/** Application-owned services without global component registration. */
export function createMavisServices(options: MavisServiceOptions = {}) {
  return {
    install(app: App) {
      app.provide(platformKey, createPlatformContext('web'))
      installAppToast(app, options.toast)
      if (options.motion) installMotionFeatures(options.motion)
      const { toast: _toast, icons, iconFallback, navigation, motion: _motion, ...theme } = options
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
