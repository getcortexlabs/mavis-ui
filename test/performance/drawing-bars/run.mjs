import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, preview } from 'vite'
import { chromium, firefox, webkit } from 'playwright'
const root = fileURLToPath(new URL('.', import.meta.url))
const outDir = await mkdtemp(join(tmpdir(), 'mavis-chart-benchmark-'))
const config = {
  root,
  configFile: false,
  logLevel: 'error',
  build: { outDir, emptyOutDir: true },
  resolve: { dedupe: ['vue'] },
}
let server
try {
  await build(config)
  server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } })
  const url = server.resolvedUrls.local[0]
  const results = []
  for (const [engine, type] of Object.entries({ chromium, firefox, webkit })) {
    const browser = await type.launch()
    try {
      const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
      await page.goto(url)
      await page.waitForFunction(() => !!window.runMavisChartComparison)
      for (const [categories, series] of [
        [7, 2],
        [32, 4],
        [96, 6],
      ])
        for (const backend of ['svg', 'drawing']) {
          const row = await page.evaluate(
            ([mode, n, s]) => window.runMavisChartComparison(mode, n, s),
            [backend, categories, series],
          )
          results.push({ engine, version: browser.version(), ...row })
        }
    } finally {
      await browser.close()
    }
  }
  const output = resolve('artifacts', 'performance', 'drawing-bars.json')
  await mkdir(resolve('artifacts', 'performance'), { recursive: true })
  await writeFile(output, JSON.stringify(results, null, 2) + '\n')
  console.table(results)
} finally {
  await server?.close()
  await rm(outDir, { recursive: true, force: true })
}
