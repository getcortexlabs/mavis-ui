import { watchEffect, type App, type Component } from 'vue'
import type { MavisNavigation } from '@getcortexlabs/mavis-core'
import {
  MSpan,
  MThemeProvider,
  createPlatformContext,
  createThemeContext,
  installAppToast,
  navigationKey,
  platformKey,
  sharedNavigationKey,
  themeKey,
  type ThemeContextOptions,
} from '@getcortexlabs/mavis-core/vue'
import { desktopHostKey } from './context.js'
import type { DesktopHost } from './host.js'
import { desktopRenderer } from './renderer.js'
import { createDesktopSharedNavigation } from './shared-navigation.js'
import { MBox, MColumn, MGrid, MRow } from './components/layout.js'
import { MIcon, MText } from './components/text.js'
import { MButton, MCard, MLink } from './components/actions.js'
import { MInput } from './components/MInput.js'
import { MReveal } from './components/MReveal.js'
import { MScreen } from './components/MScreen.js'
import { MAlert, MEmptyState } from './components/feedback.js'
import * as charts from './families/charts.js'
import * as choices from './families/choices.js'
import * as dates from './families/dates.js'
import * as feedback from './families/feedback.js'
import * as fields from './families/fields.js'
import * as lists from './families/lists.js'
import * as media from './families/media.js'
import * as motion from './families/motion.js'
import * as navigation from './families/navigation.js'
import * as overlays from './families/overlays.js'
import * as structure from './families/structure.js'

export {
  MAlert,
  MBox,
  MButton,
  MCard,
  MColumn,
  MEmptyState,
  MGrid,
  MIcon,
  MInput,
  MLink,
  MReveal,
  MRow,
  MScreen,
  MSpan,
  MText,
  MThemeProvider,
}
export * from './families/structure.js'
export * from './families/media.js'
export * from './families/feedback.js'
export * from './families/overlays.js'
export * from './families/choices.js'
export * from './families/fields.js'
export * from './families/navigation.js'
export * from './families/lists.js'
export * from './families/dates.js'
export * from './families/charts.js'
export * from './families/motion.js'
export {
  useMavisTheme,
  useMavisNavigation,
  useMavisPlatform,
  useToast,
} from '@getcortexlabs/mavis-core/vue'
export type {
  Appearance,
  AppearanceMode,
  AppearanceSource,
  MavisThemeContext,
  ThemePair,
} from '@getcortexlabs/mavis-core/vue'
export * from '@getcortexlabs/mavis-core'
export { desktopRenderer } from './renderer.js'
export { createDesktopHost, type DesktopHost, type FocusScopeOptions } from './host.js'
export { desktopHostKey, useDesktopHost } from './context.js'
export {
  addDesktopCommands,
  checkShortcut,
  useDesktopCommands,
  useWindowTitle,
  type DesktopCommands,
} from './window.js'
export {
  createDesktopNavigation,
  type DesktopNavigationOptions,
  type DesktopRoute,
  type DesktopRouter,
} from './router.js'
export { createDesktopSharedNavigation } from './shared-navigation.js'
export {
  createDesktopFilePicker,
  createDesktopFileSource,
  getDesktopFile,
  type DesktopFile,
} from './files.js'
export { layoutTree, type LayoutNode, type LayoutProps, type Frame } from './layout.js'
export type {
  Backend,
  Cursor,
  DragEvent,
  FileRequest,
  KeyEvent,
  MenuCommand,
  NativeHost,
  NativeNode,
} from './node.js'
export {
  acceptedProps,
  commonAttributes,
  desktopComponents,
  type DesktopComponent,
  type DesktopTarget,
} from './contract.js'

const components = {
  MAlert,
  MBox,
  MButton,
  MCard,
  MColumn,
  MEmptyState,
  MGrid,
  MIcon,
  MInput,
  MLink,
  MReveal,
  MRow,
  MScreen,
  MSpan,
  MText,
  MThemeProvider,
  ...(structure as Record<string, Component>),
  ...(media as Record<string, Component>),
  ...(feedback as Record<string, Component>),
  ...(overlays as Record<string, Component>),
  ...(choices as Record<string, Component>),
  ...(fields as Record<string, Component>),
  ...(navigation as Record<string, Component>),
  ...(lists as Record<string, Component>),
  ...(dates as Record<string, Component>),
  ...(charts as Record<string, Component>),
  ...(motion as Record<string, Component>),
}

export type MavisDesktopOptions = Omit<ThemeContextOptions, 'source'> & {
  host: DesktopHost
  navigation?: MavisNavigation
  /** The notifications of `useToast({ scope: 'app' })`, shown by the screen that is active. */
  toast?: { closeLabel?: string; countdown?: boolean }
  /** Pass false to import components where they are used instead of registering them. */
  components?: false | Record<string, Component>
}

/** One plugin per application. `system` appearance follows the operating system. */
export function createMavis(options: MavisDesktopOptions) {
  return {
    install(app: App) {
      const { host, navigation, toast, components: registered, ...theme } = options
      const context = createThemeContext({
        ...theme,
        source: {
          current: () => host.backend.systemAppearance(),
          observe: (listener) => host.backend.onSystemAppearance(listener),
        },
      })
      app.provide(themeKey, context)
      app.provide(desktopHostKey, host)
      app.provide(navigationKey, navigation)
      installAppToast(app, toast)
      const shared = createDesktopSharedNavigation()
      app.provide(sharedNavigationKey, shared)
      app.provide(platformKey, createPlatformContext(host.backend.target))
      const stop = watchEffect(() => {
        const current = context.theme.value
        host.backend.appearance(current.appearance === 'dark', current.colors.background)
      })
      app.onUnmount(() => {
        stop()
        context.dispose()
        shared.dispose()
        navigation?.dispose?.()
      })
      if (registered === false) return
      for (const [name, component] of Object.entries(registered ?? components))
        app.component(name, component)
    },
  }
}

/**
 * A Vue application whose elements are native views of the host. An error thrown while it
 * mounts is thrown by `mount`, in production as in development, so the app ends with that
 * error instead of opening an empty window.
 */
export function createDesktopApp(
  host: DesktopHost,
  root: Component,
  props?: Record<string, unknown>,
) {
  const app = desktopRenderer(host).createApp(root, props)
  const mount = app.mount
  app.mount = ((...args: Parameters<typeof mount>) => {
    const throwing = app.config.throwUnhandledErrorInProduction
    app.config.throwUnhandledErrorInProduction = true
    try {
      return mount(...args)
    } finally {
      app.config.throwUnhandledErrorInProduction = throwing
    }
  }) as typeof mount
  return app
}
