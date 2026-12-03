// Renders the desktop gallery through a real host and checks the native views it produced.
//
// macOS, with no window on screen, also writing a picture of the views:
//   npm ci --prefix examples/appkit && node scripts/check-desktop-gallery.mjs
//   MAVIS_DESKTOP_WINDOW=1 shows the window and waits, for a person to look at it.
//
// Windows, in a window, from the node.exe whose manifest allows XAML Islands (see
// packages/create-mavis/templates/desktop/windows/prepare-host.mjs):
//   npm install --prefix artifacts/windows-runtime @nativescript/windows-napi
//   artifacts/windows-runtime/node.exe scripts/check-desktop-gallery.mjs
import { build } from 'esbuild'
import { cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const windows = process.platform === 'win32'
if (!windows && (process.platform !== 'darwin' || process.arch !== 'arm64'))
  throw new Error('The gallery needs macOS on Apple Silicon or Windows.')
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const output = resolve(root, 'artifacts/desktop-gallery')
mkdirSync(output, { recursive: true })
const source = (path) => resolve(root, path)
const runtime = createRequire(
  source(
    windows
      ? (process.env.MAVIS_WINDOWS_RUNTIME ?? 'artifacts/windows-runtime/package.json')
      : 'examples/appkit/package.json',
  ),
)
await build({
  entryPoints: [source(`test/desktop/gallery-check${windows ? '-windows' : ''}.ts`)],
  outfile: resolve(output, 'main.mjs'),
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  sourcemap: 'inline',
  logLevel: 'warning',
  define: {
    'process.env.NODE_ENV': '"development"',
    __VUE_OPTIONS_API__: 'true',
    __VUE_PROD_DEVTOOLS__: 'false',
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
  },
  alias: {
    '@getcortexlabs/mavis-core/experimental': source('packages/core/src/experimental.ts'),
    '@getcortexlabs/mavis-core/vue': source('packages/core/src/vue/index.ts'),
    '@getcortexlabs/mavis-core': source('packages/core/src/index.ts'),
  },
  plugins: [
    {
      // The Windows runtime is a native addon: it is loaded from where it was installed.
      name: 'windows-runtime',
      setup(bundle) {
        bundle.onResolve({ filter: /^@nativescript\/windows-napi$/ }, () => ({
          path: pathToFileURL(runtime.resolve('@nativescript/windows-napi')).href,
          external: true,
        }))
      },
    },
  ],
})
cpSync(source('packages/desktop/fonts'), resolve(output, 'fonts'), { recursive: true })
if (!windows) {
  await import(pathToFileURL(runtime.resolve('@nativescript/macos-node-api')).href)
  objc.import('AppKit')
  objc.import('QuartzCore')
}
if (windows) {
  // A run that ends without its report says why, with the stack and the memory it had.
  const memory = () => `${Math.round(process.memoryUsage().rss / 1048576)} MB`
  process.on('uncaughtException', (error) => console.error('Uncaught:', error?.stack ?? error))
  process.on('unhandledRejection', (error) => console.error('Unhandled:', error?.stack ?? error))
  process.on('exit', (code) => console.error(`Exit ${code} at ${memory()}`))
}
const { run } = await import(pathToFileURL(resolve(output, 'main.mjs')).href)
const report = await run(
  windows
    ? {
        output,
        runtime: runtime('@nativescript/windows-napi'),
        capture: source('scripts/capture-desktop-window.ps1'),
      }
    : { output, window: Boolean(process.env.MAVIS_DESKTOP_WINDOW) },
)
writeFileSync(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n')
console.log(`${report.checks.length} checks passed. Picture: ${report.picture}`)
if (report.failures?.length) {
  console.error(`${report.failures.length} failed:\n  ${report.failures.join('\n  ')}`)
  process.exit(1)
}
process.exit(0)
