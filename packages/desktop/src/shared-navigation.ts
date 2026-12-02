import {
  checkSharedTag,
  createSharedNavigation,
  type SharedNavigationAdapter,
} from '@getcortexlabs/mavis-core/experimental'
import type { SharedNavigationProvider } from '@getcortexlabs/mavis-core/vue'

/**
 * Shared navigation on the desktop hosts. They have no flight between two screens yet (#472), so
 * `supported` is false and `navigate()` runs the route at once and resolves `unavailable` with the
 * reason `unsupported`, as the Web renderer does where the browser cannot fly.
 */
export function createDesktopSharedNavigation(): SharedNavigationProvider & { dispose(): void } {
  const adapter: SharedNavigationAdapter = {
    supported: false,
    state: 'idle',
    navigate: () => undefined,
    cancel() {},
  }
  const navigation = createSharedNavigation(() => adapter, globalThis)
  return {
    navigation,
    register(tag) {
      checkSharedTag(tag)
      return () => {}
    },
    dispose: () => navigation.dispose(),
  }
}
