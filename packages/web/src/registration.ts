import type { App, Component } from 'vue'
import { createMavisServices, type MavisServiceOptions } from './services.js'

export type CatalogOptions = MavisServiceOptions & {
  components?: false | Record<string, Component>
}

export function installComponents(
  options: CatalogOptions,
  defaults: () => Record<string, Component>,
) {
  return {
    install(app: App) {
      const { components, ...services } = options
      createMavisServices(services).install(app)
      if (components === false) return
      for (const [name, component] of Object.entries(components ?? defaults())) {
        app.component(name, component)
      }
    },
  }
}
