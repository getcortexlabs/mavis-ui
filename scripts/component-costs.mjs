// Measure *installed* named imports. One build per entry prevents unrelated
// consumers from changing Rollup's shared chunk decisions.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import { componentNames } from '@getcortexlabs/mavis-core'
const args = process.argv.slice(2)
const dir = JSON.parse(
  readFileSync(process.env.MAVIS_CONSUMERS ?? 'artifacts/release/consumers-tarballs.json', 'utf8'),
).directory
const root = join(dir, 'web')
const load = (file) => import(pathToFileURL(file).href)
const { build, version } = args.includes('--vite6')
  ? await import('vite')
  : await load(join(dir, 'native-vite/node_modules/vite/dist/node/index.js'))
const { mavisWeb } = await load(join(root, 'node_modules/@getcortexlabs/mavis-web/dist/vite.js'))
const jolt = JSON.parse(
  readFileSync(join(root, 'node_modules/@rafaelaugusto/jolt/package.json')),
).version
const entry = (names, suffix = '') => `import { ${names} } from '@getcortexlabs/mavis-web${suffix}'
import {createMavisServices} from '@getcortexlabs/mavis-web/services'
window.demo={${names},plugin:createMavisServices()}`
const cases = {
  MSheet: entry('MSheet'),
  scroll: entry('MSheet', '/scroll-sheet'),
  gestures:
    entry('MSheet') +
    "\nimport {createMotionGesture} from '@getcortexlabs/mavis-core/experimental'; window.demo.gesture=createMotionGesture()",
  image: entry('MSheet,MImageViewer'),
  region:
    entry('MBox') +
    "\nimport {createMotionRegion} from '@getcortexlabs/mavis-core/experimental'; window.demo.region=createMotionRegion()",
  lazy: "import {createMavis} from '@getcortexlabs/mavis-web/lazy';window.demo=createMavis()",
  eager: "import {createMavis} from '@getcortexlabs/mavis-web';window.demo=createMavis()",
}
if (!args.includes('--sheets'))
  for (const name of [...componentNames].sort()) cases[name] = entry(name)
const rows = {}
for (const [name, code] of Object.entries(cases)) {
  const input = join(root, '.component-cost.js')
  const { output } = await build({
    root,
    configFile: false,
    logLevel: 'error',
    plugins: [
      {
        name: 'component-cost',
        resolveId: (id) => (id === input ? input : null),
        load: (id) => (id === input ? code : null),
      },
      mavisWeb(),
    ],
    build: {
      target: 'es2022',
      write: false,
      minify: true,
      rollupOptions: { input, external: /^(?:vue(?:\/|$)|@vue\/)/ },
    },
  })
  const chunks = output.filter((c) => c.type === 'chunk')
  const initial = new Set(chunks.filter((c) => c.isEntry))
  const byName = new Map(chunks.map((c) => [c.fileName, c]))
  for (const c of initial)
    for (const dep of c.imports) if (byName.has(dep)) initial.add(byName.get(dep))
  const deferred = chunks.filter((c) => !initial.has(c))
  function count(group) {
    let gzip = 0,
      brotli = 0,
      engine = false
    const controls = new Set(),
      features = new Set()
    for (const chunk of group) {
      gzip += gzipSync(chunk.code, { level: 9 }).length
      brotli += brotliCompressSync(chunk.code, {
        params: { [constants.BROTLI_PARAM_QUALITY]: 6 },
      }).length
      for (const [file, info] of Object.entries(chunk.modules)) {
        if (!info.renderedLength) continue
        if (file.endsWith('/web/engine.js')) engine = true
        const component = file.match(/\/dist\/components\/(M[A-Z]\w*)\.js$/)
        if (component && component[1] !== name) controls.add(component[1])
        const feature = file.match(/\/jolt\/dist\/web\/entries\/([^/]+)\.js$/)
        if (feature) features.add(feature[1])
      }
    }
    return { gzip, brotli, engine, controls: [...controls].sort(), features: [...features].sort() }
  }
  const sheet = chunks.find((c) => c.facadeModuleId?.endsWith('/sheet-motion.js'))
  const opening = new Set(initial)
  if (sheet) opening.add(sheet)
  for (const c of opening)
    for (const dep of c.imports) if (byName.has(dep)) opening.add(byName.get(dep))
  rows[name] = {
    initial: count(initial),
    deferred: count(deferred),
    ...(['MSheet', 'gestures', 'scroll', 'image'].includes(name)
      ? { opening: count(opening) }
      : {}),
  }
  if (['MSheet', 'gestures', 'image'].includes(name)) assert(sheet, 'Missing sheet enhancement')
  console.log(
    name,
    rows[name].initial.gzip,
    rows[name].deferred.gzip,
    rows[name].initial.engine,
    rows[name].deferred.engine,
  )
}
if (!args.includes('--measure')) {
  for (const name of ['MSheet', 'gestures', 'scroll', 'image'])
    assert.equal(rows[name].opening.engine, false, name + ' loaded the engine before zoom')
  for (const name of ['region', 'lazy', 'MImageViewer'])
    assert(!rows[name].initial.engine, name + ' needs only the core at startup')
  assert(rows.eager.initial.engine)
}
const report = { vite: version, jolt, rows }
writeFileSync(
  resolve(args.find((a) => !a.startsWith('--')) ?? 'artifacts/release/component-costs.json'),
  JSON.stringify(report, null, 2) + '\n',
)
if (!args.includes('--measure')) {
  const baseline = JSON.parse(readFileSync('test/performance/components.json', 'utf8'))
  assert.equal(version, baseline.vite)
  assert.equal(jolt, baseline.jolt)
  assert.deepEqual(Object.keys(rows).sort(), Object.keys(baseline.rows).sort())
  for (const [name, row] of Object.entries(rows)) {
    for (const stage of Object.keys(baseline.rows[name])) {
      const before = baseline.rows[name][stage],
        after = row[stage]
      for (const encoding of ['gzip', 'brotli']) {
        const limit = before[encoding] + Math.max(256, Math.ceil(before[encoding] * 0.02))
        assert(
          after[encoding] <= limit,
          `${name} ${stage} ${encoding}: ${after[encoding]} > ${limit}`,
        )
      }
      if (!before.engine) assert(!after.engine, name + ' loaded the full engine in ' + stage)
      for (const child of after.controls)
        assert(before.controls.includes(child), name + ' now imports ' + child + ' in ' + stage)
    }
  }
}
