import { h } from 'vue'
import { createRouter, createMemoryHistory, RouterView } from 'vue-router'
import { createHost } from '#desktop-host'
import {
  createDesktopApp,
  createMavis,
  createRouterNavigation,
  mavis,
  midnight,
  useMavisTheme,
} from '#mavis'
import { persistence, storageFile } from './storage'
import { routes } from '#shared-ui/routes'
import { createDirectory, directoryKey } from '#shared-ui/directory-store'
import { createDirectoryStorage } from './directory-storage'
let application: ReturnType<typeof createDesktopApp> | undefined
const host = createHost({
  title: '__MAVIS_NAME__',
  onClose() {
    application?.unmount()
  },
})
const directory = createDirectory(createDirectoryStorage(persistence(() => host.closed)))
const router = createRouter({ history: createMemoryHistory(), routes })
application = createDesktopApp(host, { render: () => h(RouterView) })
application
  .use(router)
  .use(
    createMavis({
      host,
      theme: mavis,
      darkTheme: midnight,
      appearance: '__MAVIS_APPEARANCE__',
      navigation: createRouterNavigation(router),
    }),
  )
  .provide(directoryKey, directory)
// A menu is the Mac's place for navigation commands; the Windows host has no menu bar.
if ('addMenu' in host)
  host.addMenu('Navigate', [
    { label: 'Back', key: '[', action: () => router.back() },
    { label: 'Forward', key: ']', action: () => router.forward() },
    { label: 'All places', key: '1', action: () => void router.push('/') },
  ])
await router.push('/')
await router.isReady()
application.mount(host.root)
host.show()
await directory.restore()
if (process.env.MAVIS_DESKTOP_CHECK) {
  const { pathToFileURL } = await import('node:url')
  const { default: check } = await import(pathToFileURL(process.env.MAVIS_DESKTOP_CHECK).href)
  await check({
    host,
    application,
    storageFile,
    directory,
    router,
    theme: application.runWithContext(useMavisTheme),
  })
}
