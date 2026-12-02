// Renders the desktop gallery through the real AppKit host with no window on screen, checks the
// native views it produced and writes a picture of them.
//
//   npm ci --prefix examples/appkit && node scripts/check-desktop-gallery.mjs
//
// MAVIS_DESKTOP_WINDOW=1 shows the window and waits, for a person to look at it.
import { build } from 'esbuild'
import { cpSync, mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

if (process.platform !== 'darwin' || process.arch !== 'arm64')
  throw new Error('The AppKit runtime needs macOS on Apple Silicon.')
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const output = resolve(root, 'artifacts/desktop-gallery')
mkdirSync(output, { recursive: true })
const source = (path) => resolve(root, path)
await build({
  entryPoints: [source('test/desktop/gallery-check.ts')],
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
})
cpSync(source('packages/desktop/fonts'), resolve(output, 'fonts'), { recursive: true })
const runtime = createRequire(source('examples/appkit/package.json'))
await import(pathToFileURL(runtime.resolve('@nativescript/macos-node-api')).href)
objc.import('AppKit')
objc.import('QuartzCore')
const { run } = await import(pathToFileURL(resolve(output, 'main.mjs')).href)
const report = await run({ output, window: Boolean(process.env.MAVIS_DESKTOP_WINDOW) })
writeFileSync(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n')
console.log(`${report.checks.length} checks passed. Picture: ${report.picture}`)
process.exit(0)
