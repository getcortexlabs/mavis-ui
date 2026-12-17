import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'

// CI reuses Vite 8 from the native Vite consumer and the installed Web tarballs.
const [consumer, tools] = process.argv.slice(2)
const directory = consumer
  ? undefined
  : JSON.parse(readFileSync('artifacts/release/consumers-tarballs.json', 'utf8')).directory
const root = consumer ? resolve(consumer) : join(directory, 'web')
const viteRoot = tools || (directory && join(directory, 'native-vite'))
const load = (path) => import(pathToFileURL(path).href)
const { build, version } = viteRoot
  ? await load(resolve(viteRoot, 'node_modules/vite/dist/node/index.js'))
  : await import('vite')
const jolt = JSON.parse(
  readFileSync(join(root, 'node_modules/@rafaelaugusto/jolt/package.json'), 'utf8'),
).version
const { mavisWeb } = await load(join(root, 'node_modules/@getcortexlabs/mavis-web/dist/vite.js'))
async function measure(plugin) {
  const input = join(root, 'deck-only.mjs')
  const { output } = await build({
    root,
    configFile: false,
    logLevel: 'error',
    plugins: [
      {
        name: 'deck-only',
        resolveId: (id) => (id === input ? id : null),
        load: (id) =>
          id === input
            ? "import { MSwipeDeck } from '@getcortexlabs/mavis-web'; window.MSwipeDeck = MSwipeDeck"
            : null,
      },
      plugin && mavisWeb(),
    ],
    build: {
      target: 'es2022',
      write: false,
      minify: true,
      rollupOptions: { input, external: /^(?:vue(?:\/|$)|@vue\/)/ },
    },
  })
  const chunks = output.filter((c) => c.type === 'chunk')
  const byName = new Map(chunks.map((c) => [c.fileName, c]))
  const closure = (start) => {
    const reached = new Set([start])
    for (const chunk of reached)
      for (const id of chunk.imports) if (byName.has(id)) reached.add(byName.get(id))
    return reached
  }
  const size = (group) => [...group].reduce((n, c) => n + gzipSync(c.code, { level: 9 }).length, 0)
  const uses = (group, suffix) =>
    [...group].some((c) => Object.keys(c.modules).some((id) => id.endsWith(suffix)))
  const initial = closure(chunks.find((c) => c.isEntry))
  const extra = (suffix) => {
    const entry = chunks.find((c) => c.facadeModuleId?.endsWith(suffix))
    assert(
      entry && [...initial].some((c) => c.dynamicImports.includes(entry.fileName)),
      'Missing deferred ' + suffix,
    )
    return closure(entry).difference(initial)
  }
  const graph = extra('/entries/interaction.js')
  const layout = extra('/button-size.js')
  assert(uses(graph, '/core/interaction-graph.js'), 'deckDocument needs runtime compilation')
  assert(!uses(initial.union(graph), '/components/MImage.js'), 'Cover images must remain optional')
  const engine = '/web/engine.js'
  return {
    plugin,
    initial: size(initial),
    graph: size(graph.difference(layout)),
    layout: size(layout.difference(graph)),
    shared: size(graph.intersection(layout)),
    combined: size(initial.union(graph)),
    initialEngine: uses(initial, engine),
    graphEngine: uses(graph, engine),
    layoutEngine: uses(layout, engine),
  }
}
const results = [await measure(true), await measure(false)]
mkdirSync('artifacts/release', { recursive: true })
writeFileSync(
  'artifacts/release/deck-consumer.json',
  JSON.stringify({ vite: version, jolt, results }, null, 2) + '\n',
)
console.log('Vite', version, 'Jolt', jolt, 'gzip bytes, shared counted once in combined')
console.table(results)
const [optimized, plain] = results
assert(
  !optimized.initialEngine && optimized.initial < 80000,
  'Full engine or oversized deck at startup',
)
assert(optimized.layoutEngine, 'Button width animation must still be available')
assert(plain.initial < 106000 && plain.combined < 124000, 'Synchronous fallback exceeded budget')
assert(
  !optimized.graphEngine && optimized.combined < 100000,
  'Graph loaded the full engine or exceeded 100 KB gzip',
)
