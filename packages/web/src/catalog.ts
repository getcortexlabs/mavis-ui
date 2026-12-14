import { animateSize } from '@rafaelaugusto/jolt/web/layout'
import { registerFieldSize } from './components/field-size.js'
import type { App, Component } from 'vue'
import { createMavisServices, type MavisServiceOptions } from './services.js'
import { allMotionFeatures } from './features/index.js'
import { createWebSharedNavigation } from './shared-navigation.js'
import type { SharedNavigationOptions } from '@getcortexlabs/mavis-core/experimental'
import { sharedNavigationKey } from '@getcortexlabs/mavis-core/vue'
import { prepareIconReplacement } from './components/icon-replacement.js'
export type MavisOptions = MavisServiceOptions & {
  components?: false | Record<string, Component>
  /** Experimental Jolt flights between `sharedTag` boxes on two routes. */
  sharedNavigation?: SharedNavigationOptions
}

/**
 * Jolt flights between `sharedTag` boxes, for apps that install `createMavisServices` instead of
 * `createMavis`. Without it, `useSharedNavigation()` still routes, without a flight.
 */
export function createMavisSharedNavigation(options: SharedNavigationOptions = {}) {
  return {
    install(app: App) {
      const shared = createWebSharedNavigation(options)
      app.provide(sharedNavigationKey, shared)
      app.onUnmount(() => shared.dispose())
    },
  }
}

export function installCatalog(options: MavisOptions, defaults: () => Record<string, Component>) {
  return {
    install(app: App) {
      const { components, sharedNavigation, ...services } = options
      registerFieldSize(animateSize)
      prepareIconReplacement()
      createMavisServices({ ...services, motion: allMotionFeatures }).install(app)
      createMavisSharedNavigation(sharedNavigation).install(app)
      if (components === false) return
      for (const [name, component] of Object.entries(components ?? defaults())) {
        app.component(name, component)
      }
    },
  }
}
