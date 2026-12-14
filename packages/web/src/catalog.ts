import { animateSize } from '@rafaelaugusto/jolt/web/layout'
import { registerFieldSize } from './components/field-size.js'
import type { App, Component } from 'vue'
import { installComponents, type CatalogOptions } from './registration.js'
import { listChanges } from '@rafaelaugusto/jolt/web/lists'
import { reorder } from '@rafaelaugusto/jolt/web/reorder'
import { boardDriver } from './kanban-driver.js'
import { dropZones } from '@rafaelaugusto/jolt/web/gestures'
import { registerListDrivers } from './list-drivers.js'
import { allMotionFeatures } from './features/index.js'
import { createWebSharedNavigation } from './shared-navigation.js'
import type { SharedNavigationOptions } from '@getcortexlabs/mavis-core/experimental'
import { sharedNavigationKey } from '@getcortexlabs/mavis-core/vue'
import { prepareIconReplacement } from './components/icon-replacement.js'
export type MavisOptions = CatalogOptions & {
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
      const { sharedNavigation, ...services } = options
      registerFieldSize(animateSize)
      prepareIconReplacement()
      boardDriver.value = dropZones
      registerListDrivers({ listChanges, reorder })
      installComponents({ ...services, motion: allMotionFeatures }, defaults).install(app)
      createMavisSharedNavigation(sharedNavigation).install(app)
    },
  }
}
