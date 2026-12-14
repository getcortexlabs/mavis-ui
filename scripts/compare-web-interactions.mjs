import { chromium } from '@playwright/test'
import { build, preview } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { arch, cpus, platform, release } from 'node:os'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { compareInteractions } from '../test/performance/report.ts'

const [reference, selection = 'all', fault] = process.argv.slice(2)
const names = ['board', 'list', 'sheet', 'drawing', 'dashboard']
if (
  !reference ||
  (selection !== 'all' && !names.includes(selection)) ||
  (fault && !['delay', 'retained'].includes(fault))
)
  throw Error(
    'Usage: node scripts/compare-web-interactions.mjs BASE_CHECKOUT [all|board|list|sheet|drawing|dashboard] [delay|retained]',
  )
const tasks = selection === 'all' ? names : [selection]
const output = resolve('artifacts/performance', fault ? 'injected-' + fault : 'comparison')
mkdirSync(output, { recursive: true })
const save = (file, value) =>
  writeFileSync(join(output, file + '.json'), JSON.stringify(value, null, 2) + '\n')
const fixture = readFileSync('test/performance/composed.mjs')
const digest = (data) => createHash('sha256').update(data).digest('hex')
const services = []
const versions = (root, path) =>
  JSON.parse(readFileSync(join(root, path, 'package.json'), 'utf8')).version
async function prepare(root) {
  const dir = join(root, 'artifacts', 'interaction-app')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'main.js'), fixture)
  writeFileSync(
    join(dir, 'index.html'),
    '<meta charset="utf-8"><main></main><script type="module" src="/main.js"></script>',
  )
  const config = {
    root: dir,
    configFile: false,
    logLevel: 'error',
    mode: 'production',
    build: { minify: 'esbuild' },
    preview: { host: '127.0.0.1', port: 0, open: false },
  }
  const result = await build(config)
  const server = await preview(config)
  services.push(server)
  const git = (...args) =>
    execFileSync('git', ['-c', 'safe.directory=' + root, '-C', root, ...args], {
      encoding: 'utf8',
    }).trim()
  return {
    url: server.resolvedUrls.local[0],
    meta: {
      commit: git('rev-parse', 'HEAD'),
      dirty: Boolean(git('status', '--porcelain', '--untracked-files=no')),
      bundle: digest(
        result.output
          .filter((m) => m.type === 'chunk')
          .map((m) => m.code)
          .join('\n'),
      ),
      core: versions(root, 'packages/core'),
      web: versions(root, 'packages/web'),
      jolt: versions(root, 'node_modules/@rafaelaugusto/jolt'),
    },
    vue: versions(root, 'node_modules/vue'),
  }
}
let browser
try {
  const base = await prepare(resolve(reference))
  const next = await prepare(process.cwd())
  browser = await chromium.launch()
  const viewport = { width: 390, height: 844 }
  const findings = []
  for (const name of tasks) {
    const reports = {}
    for (const [key, build] of [
      ['baseline', base],
      ['candidate', next],
    ]) {
      const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.addInitScript(() => {
        const frame = window.requestAnimationFrame.bind(window)
        window.scheduledFrames = 0
        window.requestAnimationFrame = (callback) => {
          window.scheduledFrames++
          return frame(callback)
        }
      })
      try {
        const cdp = await page.context().newCDPSession(page)
        await cdp.send('Performance.enable')
        await page.goto(build.url)
        const metrics = async () =>
          Object.fromEntries(
            (await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
          )
        await page.exposeFunction('idleCounts', async () => ({
          layouts: (await metrics()).LayoutCount,
          frames: await page.evaluate(() => window.scheduledFrames),
        }))
        const a = await metrics()
        const data = await page.evaluate(
          ([task, injection]) => window.measureMavis(task, injection),
          [name, key === 'candidate' ? fault : null],
        )
        const b = await metrics()
        const report = {
          environment: {
            renderer: 'web',
            build: 'vite-esbuild-production',
            browserVersion: browser.version(),
            host: [platform(), arch(), release(), cpus()[0].model],
            viewport,
            vue: build.vue,
            node: process.version,
            suite: name,
            fixture: digest(fixture),
            motion: 'reduce',
            core: build.meta.core,
            web: build.meta.web,
            jolt: build.meta.jolt,
          },
          source: build.meta,
          ...data,
          errors,
          browser: {
            layouts: b.LayoutCount - a.LayoutCount,
            layoutSeconds: b.LayoutDuration - a.LayoutDuration,
            scriptSeconds: b.ScriptDuration - a.ScriptDuration,
            heapUsed: b.JSHeapUsedSize,
          },
        }
        save(name + '-' + key, report)
        reports[key] = report
      } catch (error) {
        save(name + '-' + key + '-failure', { error: String(error), errors, source: build.meta })
        await page.screenshot({ path: join(output, name + '-' + key + '.png') })
        throw error
      } finally {
        await page.close()
      }
    }
    const result = compareInteractions(reports.candidate, reports.baseline, {
      allowVersionChanges: true,
    })
    save(name + '-comparison', result)
    console.log(name, JSON.stringify(result))
    if (result.status !== 'pass') findings.push(name + ': ' + result.status)
  }
  if (findings.length) throw Error(findings.join(', '))
} finally {
  await browser?.close()
  for (const server of services) await server.close()
}
