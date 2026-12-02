import {
  createRouterNavigation,
  type MavisNavigation,
  type MavisRouter,
} from '@getcortexlabs/mavis-core'
import type { DesktopHost } from './host.js'
import { addCommands, setWindowTitles } from './window.js'

/** The part of a route the desktop reads: Vue Router's `RouteLocationNormalized` has it. */
export interface DesktopRoute {
  fullPath: string
  meta: Record<PropertyKey, unknown>
}

/** Vue Router, and any router with the same history methods and an after hook. */
export interface DesktopRouter extends MavisRouter {
  forward(): unknown
  afterEach(hook: (to: DesktopRoute, from: DesktopRoute, failure?: unknown) => unknown): () => void
  readonly currentRoute: { readonly value: DesktopRoute }
}

export interface DesktopNavigationOptions {
  /** The window title when neither the screen nor the route gives one: the application's name. */
  name?: string
  /** The window title of a route. By default `meta.title` when it is a string. */
  title?: (route: DesktopRoute) => string | undefined
  /**
   * Back and Forward. On the Mac they are items of a menu, with Command-[ and Command-]; on
   * Windows they are Alt-Left and Alt-Right. Pass labels to translate them, or false to leave
   * those keys to the application.
   */
  history?: false | { menu?: string; back?: string; forward?: string }
}

/**
 * The application's router as the navigation of the desktop host: links and buttons with an
 * `href` push routes, the window title follows the route, and Back and Forward walk the history.
 * Pass the result to `createMavis({ navigation })`; unmounting the application releases it.
 */
export function createDesktopNavigation(
  host: DesktopHost,
  router: DesktopRouter,
  options: DesktopNavigationOptions = {},
): MavisNavigation & { dispose(): void } {
  const routeTitle = (route: DesktopRoute) => {
    const text = options.title
      ? options.title(route)
      : typeof route.meta.title === 'string'
        ? route.meta.title
        : undefined
    return text?.trim() || undefined
  }
  setWindowTitles(host, { name: options.name, route: routeTitle(router.currentRoute.value) })
  const stops = [
    router.afterEach((to, _from, failure) => {
      if (!failure) setWindowTitles(host, { route: routeTitle(to) })
    }),
  ]
  if (options.history !== false) {
    const labels = options.history ?? {}
    const back = () => void router.back()
    const forward = () => void router.forward()
    if (host.backend.target === 'macos') {
      const commands = addCommands(
        host,
        labels.menu ?? 'Navigate',
        [
          { label: labels.back ?? 'Back', shortcut: 'mod+[', action: back },
          { label: labels.forward ?? 'Forward', shortcut: 'mod+]', action: forward },
        ],
        false,
      )
      stops.push(commands.remove)
    } else
      stops.push(
        host.onKey((event) => {
          if (!event.alt || event.mod || event.shift) return false
          if (event.key === 'ArrowLeft') back()
          else if (event.key === 'ArrowRight') forward()
          else return false
          return true
        }),
      )
  }
  let disposed = false
  return {
    ...createRouterNavigation(router),
    dispose() {
      if (disposed) return
      disposed = true
      for (const stop of stops) stop()
      setWindowTitles(host, { route: undefined, name: undefined })
    },
  }
}
