// Probe static, immediate Web feedback in an isolated application. The slider
// itself borrows a runtime, so it must retain its existing application call.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync, brotliCompressSync } from 'node:zlib'
import { jolt } from '@rafaelaugusto/jolt/vite'
mkdirSync('artifacts/release', { recursive: true })
const tools = [await import('vite')]
if (!process.argv.includes('--local')) {
  const directory = JSON.parse(
    readFileSync('artifacts/release/consumers-tarballs.json', 'utf8'),
  ).directory
  tools.push(
    await import(
      pathToFileURL(resolve(directory, 'native-vite/node_modules/vite/dist/node/index.js')).href
    ),
  )
}
const results = []
for (const { build, version } of tools) {
  for (const [kind, feedback] of Object.entries({
    immediate: "haptic(runtime,'light')",
    dynamic: 'haptic(runtime,button.dataset.strength)',
    delayed:
      "runtime.animate(button,{opacity:[0.8,1]},{duration:220,haptic:{times:[0.5],style:'light'}})",
  })) {
    const entry = resolve('artifacts/release/pilot-' + kind + '.js')
    const source = `import {createWebRuntime} from '@rafaelaugusto/jolt/web'
 import {haptic} from '@rafaelaugusto/jolt/web/haptics'
 const runtime=createWebRuntime(document)
 const button=document.querySelector('button')
 button.addEventListener('click',()=>{
 runtime.animate(button,{x:[0,3,0]},{duration:160})
 ${feedback}
 })`
    let report
    const { output } = await build({
      configFile: false,
      logLevel: 'error',
      plugins: [
        jolt({
          report: (r) => {
            report = r
          },
        }),
        {
          name: 'feedback-probe',
          resolveId: (id) => (id === entry ? entry : null),
          load: (id) => (id === entry ? source : null),
        },
      ],
      build: { write: false, target: 'es2022', minify: true, rollupOptions: { input: entry } },
    })
    const chunks = output.filter((c) => c.type === 'chunk')
    assert(report)
    if (kind === 'immediate') {
      assert.equal(report.waapi, 1)
      assert.equal(report.haptics, 1)
      assert.equal(report.dynamic.length, 0)
      assert.equal(chunks.length, 1)
      writeFileSync(
        'artifacts/release/feedback-vite' + version.split('.')[0] + '.js',
        chunks[0].code,
      )
    } else {
      assert.equal(report.haptics, 0)
      assert(report.dynamic.length > 0)
    }
    const bytes = (stage) =>
      chunks
        .filter((c) => c.isEntry === stage)
        .reduce(
          (sum, c) => ({
            gzip: sum.gzip + gzipSync(c.code).length,
            brotli: sum.brotli + brotliCompressSync(c.code).length,
          }),
          { gzip: 0, brotli: 0 },
        )
    const row = {
      version,
      kind,
      initial: bytes(true),
      deferred: bytes(false),
      waapi: report.waapi,
      haptics: report.haptics,
      dynamic: report.dynamic.length,
    }
    console.log(row)
    results.push(row)
  }
}
writeFileSync('artifacts/release/compiler.json', JSON.stringify(results, null, 2))

if (process.argv.includes('--browser')) {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch()
  try {
    for (const { version } of tools) {
      const page = await browser.newPage({ reducedMotion: 'no-preference' })
      const errors = []
      page.on('pageerror', (err) => errors.push(err.message))
      await page.setContent('<button>Apply</button>')
      await page.evaluate(() => {
        window.effects = []
        Object.defineProperty(navigator, 'vibrate', {
          configurable: true,
          value(duration) {
            window.effects.push([duration, document.getAnimations().length])
            return true
          },
        })
      })
      await page.addScriptTag({
        type: 'module',
        path: resolve('artifacts/release/feedback-vite' + version.split('.')[0] + '.js'),
      })
      await page.locator('button').click()
      assert.deepEqual(await page.evaluate(() => window.effects), [[10, 1]])
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.locator('button').click()
      await page.evaluate(() => Object.defineProperty(navigator, 'vibrate', { value: undefined }))
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.locator('button').click()
      assert.equal(await page.evaluate(() => window.effects.length), 1)
      assert.deepEqual(errors, [])
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
