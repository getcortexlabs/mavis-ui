import { h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { mkdir, mkdtemp, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { createHost } from '../../../packages/desktop/src/macos'
import {
  createDesktopApp,
  createMavis,
  createRouterNavigation,
  mavis,
  midnight,
  useMavisTheme,
} from '../../../packages/desktop/src/index'
import { routes } from '../../../packages/create-mavis/templates/directory/shared/routes'
import {
  createDirectory,
  directoryKey,
} from '../../../packages/create-mavis/templates/directory/shared/directory-store'
import { createDirectoryStorage } from '../../../packages/create-mavis/templates/directory/host/directory-storage'

const checking = process.argv.includes('--check') || process.argv.includes('--check-host')
const storageFile =
  process.env.MAVIS_APPKIT_STORAGE ??
  (checking
    ? join(await mkdtemp(join(tmpdir(), 'mavis-appkit-check-')), 'directory.json')
    : join(homedir(), 'Library/Application Support/Mavis AppKit Experiment/directory.json'))
let failNextWrite = false
let heldWrite: Promise<void> | undefined
let closed = false
const persistence = {
  async read() {
    try {
      return await readFile(storageFile, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw error
    }
  },
  async write(value: string) {
    await heldWrite
    if (failNextWrite) {
      failNextWrite = false
      throw new Error('Requested test failure')
    }
    if (closed) throw new Error('Window closed')
    await mkdir(dirname(storageFile), { recursive: true })
    const temp = `${storageFile}.${process.pid}.tmp`
    await writeFile(temp, value, 'utf8')
    await rename(temp, storageFile)
  },
}
const directory = createDirectory(createDirectoryStorage(persistence))
const router = createRouter({ history: createMemoryHistory(), routes })
let application: ReturnType<typeof createDesktopApp> | undefined
const host = createHost({
  title: 'Mavis AppKit',
  onClose() {
    closed = true
    application?.unmount()
  },
})
host.addMenu('Navigate', [
  { label: 'Back', key: '[', action: () => router.back() },
  { label: 'Forward', key: ']', action: () => router.forward() },
  { label: 'All places', key: '1', action: () => void router.push('/') },
])
application = createDesktopApp(host, { render: () => h(RouterView) })
application
  .use(router)
  .use(
    createMavis({
      host,
      theme: mavis,
      darkTheme: midnight,
      appearance: 'light',
      navigation: createRouterNavigation(router),
    }),
  )
  .provide(directoryKey, directory)
const theme = application.runWithContext(useMavisTheme)
host.addMenu('View', [
  {
    label: 'Toggle theme',
    key: 't',
    action: () => theme.setAppearance(theme.theme.value.appearance === 'dark' ? 'light' : 'dark'),
  },
])
await router.push('/')
await router.isReady()
application.mount(host.root)
host.show()
await directory.restore()
if (checking) {
  try {
    const { checkDirectory } = await import('./check.mjs')
    await checkDirectory({
      host,
      theme,
      directory,
      router,
      storageFile,
      hostOnly: process.argv.includes('--check-host'),
      failWrite() {
        failNextWrite = true
      },
      holdWrite() {
        let release!: () => void
        heldWrite = new Promise<void>((resolve) => {
          release = resolve
        })
        return () => {
          heldWrite = undefined
          release()
        }
      },
      expectRestored: process.argv.includes('--expect-restored'),
    })
  } finally {
    if (!host.closed) host.window.performClose(null)
    host.stop()
  }
}
