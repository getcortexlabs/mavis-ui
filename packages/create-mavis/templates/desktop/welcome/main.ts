import { createHost } from '#desktop-host'
import { createDesktopApp, createMavis, mavis, midnight, useMavisTheme } from '#mavis'
import { persistence, storageFile } from './storage'
import Welcome from '#shared-ui/Welcome.vue'
import { projectServiceKey } from '#shared-ui/services'
let application: ReturnType<typeof createDesktopApp> | undefined
const host = createHost({
  title: '__MAVIS_NAME__',
  onClose() {
    application?.unmount()
  },
})
const storage = persistence(() => host.closed)
application = createDesktopApp(host, Welcome)
application.use(
  createMavis({ host, theme: mavis, darkTheme: midnight, appearance: '__MAVIS_APPEARANCE__' }),
)
application.provide(projectServiceKey, { save: (name: string) => storage.write(name) })
application.mount(host.root)
host.show()
// A local acceptance hook is loaded only when explicitly supplied by the developer.
if (process.env.MAVIS_DESKTOP_CHECK) {
  const { pathToFileURL } = await import('node:url')
  const { default: check } = await import(pathToFileURL(process.env.MAVIS_DESKTOP_CHECK).href)
  await check({
    host,
    application,
    storageFile,
    theme: application.runWithContext(useMavisTheme),
  })
}
