import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'

const root = process.argv[2]
  ? resolve(process.argv[2])
  : join(JSON.parse(readFileSync('artifacts/release/consumers-tarballs.json', 'utf8')).directory, 'web')
const entries = {
  full: `import { createMavis } from '@getcortexlabs/mavis-web'; import '@getcortexlabs/mavis-web/style.css'; export const plugin = createMavis();`,
  services: `export { createMavisServices } from '@getcortexlabs/mavis-web/services';`,
  selected: `import { createMavisServices } from '@getcortexlabs/mavis-web/services'; import { MButton } from '@getcortexlabs/mavis-web'; import { h } from 'vue'; import '@getcortexlabs/mavis-web/base.css'; export const Button = MButton; export const plugin = createMavisServices({ icons: { search: { render: () => h('svg', { viewBox: '0 0 24 24' }, [h('path', { d: 'M2 2L22 22' })]) } }, iconFallback: 'none' });`,
  compiled: `import { createMavisServices } from '@getcortexlabs/mavis-web/services'; import '@getcortexlabs/mavis-web/base.css'; import Page from './.mavis-modular-compiled.vue'; export { Page }; export const plugin = createMavisServices();`,
}
const compiledPage = `<template>
  <main>
    <h1 v-motion="'fadeInUp'">Mavis</h1>
    <p v-for="(line, index) in ['One', 'Two']" :key="line" :style="{ '--i': index }" v-motion="['fadeInUp', { stagger: 40 }]">{{ line }}</p>
    <a href="#plans" v-motion:hover="{ y: -2 }" v-motion:press>Plans</a>
    <section id="plans" v-motion:inview="'zoomIn'">Plans</section>
  </main>
</template>
`
const compiledConfig = `import vue from '@vitejs/plugin-vue'
import { jolt } from '@rafaelaugusto/jolt/vite'
export default { plugins: [jolt(), vue()] }
`
// 85.7 KB with Web motion features installed by the components that use them (Jolt 0.1.0-rc.24).
const selectedInitialBudget = 90_000
const results = {}
for (const [name, code] of Object.entries(entries)) {
  const entry = join(root, `.mavis-modular-${name}.ts`)
  const page = join(root, '.mavis-modular-compiled.vue')
  const config = name === 'compiled' ? join(root, '.mavis-modular-compiled.config.mjs') : undefined
  writeFileSync(entry, code)
  if (config) {
    writeFileSync(page, compiledPage)
    writeFileSync(config, compiledConfig)
  }
  try {
    const bundle = await build({
      root,
      configFile: config ?? false,
      logLevel: 'warn',
      build: {
        write: false,
        assetsInlineLimit: 0,
        minify: 'esbuild',
        rollupOptions: {
          input: entry,
          preserveEntrySignatures: 'strict',
          external: ['vue', '@vue/runtime-core'],
        },
      },
    })
    const output = (Array.isArray(bundle) ? bundle : [bundle]).flatMap((result) => result.output)
    const chunks = output.filter((item) => item.type === 'chunk')
    const js = chunks.map((chunk) => chunk.code).join('\n')
    const modules = chunks.flatMap((chunk) => Object.keys(chunk.modules))
    const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]))
    const initial = new Set()
    const load = (chunk) => {
      if (!chunk || initial.has(chunk)) return
      initial.add(chunk)
      for (const name of chunk.imports) load(byName.get(name))
    }
    for (const chunk of chunks) if (chunk.isEntry) load(chunk)
    const initialJs = [...initial].map((chunk) => chunk.code).join('\n')
    const initialModules = [...initial].flatMap((chunk) =>
      Object.entries(chunk.modules)
        .filter(([, info]) => info.renderedLength > 0)
        .map(([path]) => path),
    )
    const assets = output
      .filter((item) => item.type === 'asset')
      .map((asset) => ({ name: asset.fileName, bytes: Buffer.byteLength(asset.source) }))
    results[name] = {
      jsBytes: Buffer.byteLength(js),
      gzipBytes: gzipSync(js).byteLength,
      initialGzipBytes: gzipSync(initialJs).byteLength,
      assets,
      modules,
    }
    if (name === 'services') {
      assert(
        !modules.some((path) => /\/components\//.test(path)),
        'Services must not include the component registry',
      )
      assert(
        !modules.some((path) => path.includes('@rafaelaugusto/jolt')),
        'Services must not include motion backends',
      )
    }
    if (name === 'selected') {
      assert(
        modules.some((path) => path.includes('/components/MButton')),
        'Selected Button missing',
      )
      assert(
        !modules.some((path) => /\/components\/(?:MSheet|MDatePicker|MGrid)/.test(path)),
        'Unselected components retained',
      )
      assert(
        !assets.some((asset) => /\.(woff2?|ttf)$/.test(asset.name)),
        'Selective SVG entry bundled the font',
      )
      const features = (pattern) =>
        initialModules.flatMap((path) => path.match(pattern)?.[1] ?? []).sort()
      assert.deepEqual(
        features(/@getcortexlabs\/mavis-web\/dist\/features\/([\w-]+)\.js$/),
        ['paint'],
        'A page with one Button must install only the Web motion features its components use',
      )
      assert.deepEqual(
        features(/@rafaelaugusto\/jolt\/dist\/web\/features\/([\w-]+)\.js$/),
        ['hosts', 'loading', 'size'],
        'A page with one Button must load only the Jolt features its motion uses',
      )
      assert(
        results[name].initialGzipBytes <= selectedInitialBudget,
        `A page with one Button loads ${results[name].initialGzipBytes} bytes of gzip JavaScript, over its ${selectedInitialBudget} byte budget`,
      )
    }
    if (name === 'compiled') {
      assert(
        !initialModules.some((path) => path.includes('@rafaelaugusto/jolt')),
        'Compiled motion must not load Jolt in the initial chunks',
      )
      assert(
        modules.some((path) => /@rafaelaugusto\/jolt\/dist\/web\/compiled\.js$/.test(path)),
        'Compiled in-view motion lost its fallback for browsers without view timelines',
      )
      assert(
        output.some(
          (item) =>
            item.type === 'asset' &&
            item.fileName.endsWith('.css') &&
            /@keyframes j[\w-]+/.test(String(item.source)),
        ),
        'Compiled motion is missing from the stylesheet',
      )
    }
  } finally {
    rmSync(entry, { force: true })
    if (config) {
      rmSync(page, { force: true })
      rmSync(config, { force: true })
    }
  }
}
assert(
  results.selected.jsBytes < results.full.jsBytes,
  'Selective entry must be smaller than full registration',
)
assert(
  results.full.assets.some((asset) => /\.woff2$/.test(asset.name)),
  'Full installation lost the default font',
)
mkdirSync('artifacts/release', { recursive: true })
writeFileSync(
  resolve('artifacts/release/modular-consumer.json'),
  JSON.stringify(results, null, 2) + '\n',
)
console.log(
  'Packed modular consumer:',
  JSON.stringify(
    Object.fromEntries(Object.entries(results).map(([name, { modules, ...size }]) => [name, size])),
  ),
)
