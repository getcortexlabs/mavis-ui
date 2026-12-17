import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'

const root = process.argv[2]
  ? resolve(process.argv[2])
  : join(
      JSON.parse(readFileSync('artifacts/release/consumers-tarballs.json', 'utf8')).directory,
      'web',
    )
const pageWith = (components, feature) => `
  import { createMavisServices } from '@getcortexlabs/mavis-web/services'
  export { ${components} } from '@getcortexlabs/mavis-web'
  ${feature ? `import { ${feature} } from '@getcortexlabs/mavis-web/motion'` : ''}
  export const plugin = createMavisServices({ motion: [${feature ?? ''}] })
`
// One component per consumer. Check the startup cost and the cost with lazy chunks.
const componentBudgets = {
  MSwipeActions: [118_000, 126_000],
  MSwipeDeck: [114_000, 149_000],
  MAnimatedText: [76_000, 76_000],
  MGauge: [92_000, 93_000],
  MCarousel: [107_000, 117_000],
  MNumberFlow: [87_000, 87_000],
  // The new horizontal month preview and divider recognizers share a deferred
  // Jolt gesture chunk. See test/performance.md for isolated vs shared costs.
  MCalendar: [66_000, 118_000],
  MTimePicker: [65_000, 137_000],
  MDatePicker: [69_000, 140_000],
  MImageCompare: [45_000, 52_000],
  MImageCropper: [64_000, 115_000],
  MResizablePanels: [64_000, 108_000],
  MScheduler: [66_000, 117_000],
  MSearchBar: [112_000, 125_000],
  MKanban: [77_000, 138_000],
  MSparkline: [114_000, 130_000],
  MHeatmap: [100_000, 115_000],
  MGradientBackground: [89_000, 89_000],
  MMasonry: [82_000, 82_000],
  MTreeSelect: [115_000, 130_000],
  MDataTable: [78_000, 155_000],
  MVirtualList: [34_000, 85_000],
}
const entries = {
  ...Object.fromEntries(Object.keys(componentBudgets).map((name) => [name, pageWith(name)])),
  chip: pageWith('MChip'),
  card: pageWith('MCard'),
  icon: pageWith('MIcon'),
  input: pageWith('MInput'),
  pair: pageWith('MButton, MCard'),
  basics: pageWith('MButton, MCard, MIcon, MInput'),
  swipeActionsPlugin: pageWith('MSwipeActions'),
  swipeDeckPlugin: pageWith('MSwipeDeck'),
  lazy: `import { createMavis } from '@getcortexlabs/mavis-web/lazy'; import '@getcortexlabs/mavis-web/style.css'; export const plugin = createMavis();`,
  coreValues: pageWith('MBox', 'coreValues'),
  scroll: pageWith('MScreen, MBox', 'scroll'),
  header: pageWith('MScreen, MBox', 'scrollHeader'),
  layers: pageWith('MCard', 'engine'),
  sheet: pageWith('MSheet'),
  scrollSheet: pageWith('MSheet').replace(
    "from '@getcortexlabs/mavis-web'",
    "from '@getcortexlabs/mavis-web/scroll-sheet'",
  ),
  auto: `import {createMavisServices} from '@getcortexlabs/mavis-web/services'
  import {IconSun} from '@getcortexlabs/mavis-web/icons'
  import '@getcortexlabs/mavis-web/styles/button.css'
  import Page from './.mavis-modular-compiled.vue'
  export {Page}
  export const plugin=createMavisServices({icons:{sun:IconSun},iconFallback:'none'})`,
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
import { mavisWeb } from '@getcortexlabs/mavis-web/vite'
export default { plugins: [jolt(), vue(), mavisWeb({iconNames: ['sun']})] }
`
// Check the code reachable immediately. Deferred decorations are measured separately.
const coreBudgets = {
  lazy: 88_000,
  MVirtualList: 34_000,
  MKanban: 77_000,
  ...Object.fromEntries(
    [
      'MDataTable',
      'MCalendar',
      'MTimePicker',
      'MDatePicker',
      'MImageCompare',
      'MImageCropper',
      'MResizablePanels',
      'MScheduler',
    ].map((name) => [name, componentBudgets[name][0]]),
  ),
  auto: 33_000,
  icon: 35_000,
  input: 58_000,
  pair: 47_000,
  basics: 63_000,
  sheet: 52_000,
  scrollSheet: 66_000,
  selected: 44_000,
  chip: 69_000,
  card: 42_000,
  coreValues: 42_000,
  scroll: 72_000,
}
const totalBudgets = { icon: 68_000, input: 111_000, basics: 114_000, auto: 91_000, pair: 109_000 }
const results = {}
for (const [name, code] of Object.entries(entries)) {
  const entry = join(root, `.mavis-modular-${name}.ts`)
  const page = join(root, '.mavis-modular-compiled.vue')
  const config = ['compiled', 'auto', 'swipeActionsPlugin', 'swipeDeckPlugin'].includes(name)
    ? join(root, '.mavis-modular-compiled.config.mjs')
    : undefined
  writeFileSync(entry, code)
  if (config) {
    writeFileSync(
      page,
      name === 'compiled'
        ? compiledPage
        : `<template><m-button text="Save" icon="sun" /></template>`,
    )
    writeFileSync(
      config,
      name.startsWith('swipe')
        ? compiledConfig.replace("mavisWeb({iconNames: ['sun']})", 'mavisWeb()')
        : compiledConfig,
    )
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
      initialBytes: Buffer.byteLength(initialJs),
      initialModules,
      initialGzipBytes: gzipSync(initialJs).byteLength,
      assets,
      modules,
    }
    const engines = initialModules.filter((file) =>
      /@rafaelaugusto\/jolt\/dist\/web\/engine\.js$/.test(file),
    )
    if (name in componentBudgets) {
      const [initial, total] = componentBudgets[name]
      const file =
        {
          MCalendar: 'discovery-controls',
          MSearchBar: 'editor-controls',
          MSparkline: 'dashboard-charts',
          MGradientBackground: 'dashboard-effects',
        }[name] ?? name
      assert(
        initialModules.some((path) => path.endsWith('/dist/components/' + file + '.js')),
        name + ' is missing',
      )
      // A virtual list can reorder its own rows. No other entry here needs the Web reorder driver.
      assert(
        !modules.some(
          (path) =>
            path.endsWith('/dist/components/MSortableList.js') ||
            (name !== 'MVirtualList' && path.endsWith('/dist/web/reorder.js')),
        ),
        name + ' includes unrelated reordering',
      )
      const unrelated = {
        MSparkline: 'MKanban',
        MKanban: 'dashboard-charts',
        MHeatmap: 'MScheduler',
        MGradientBackground: 'dashboard-charts',
      }[name]
      if (unrelated)
        assert(
          !modules.some((path) => path.endsWith('/dist/components/' + unrelated + '.js')),
          name + ' includes ' + unrelated,
        )
      for (const [key, limit] of [
        ['initialGzipBytes', initial],
        ['gzipBytes', total],
      ])
        assert(
          results[name][key] <= limit,
          name + ' ' + key + ' ' + results[name][key] + ' exceeds ' + limit,
        )
    }
    if (name in coreBudgets) {
      assert.equal(engines.length, 0, `${name} pulled in the full Jolt engine`)
      assert(
        results[name].initialGzipBytes <= coreBudgets[name],
        `${name} initially loads ${results[name].initialGzipBytes} bytes gzip, budget ${coreBudgets[name]}`,
      )
    }
    if (name === 'sheet' || name === 'scrollSheet') {
      const auto = (path) => path.endsWith('/dist/web/features/bottom-sheet.js')
      assert(!initialModules.some(auto), name + ' must keep the auto engine off the startup path')
      assert.equal(
        modules.some(auto),
        name === 'sheet',
        'Only the automatic entry needs both sheet drivers',
      )
      assert(
        modules.some((path) => path.endsWith('/dist/web/scroll-sheet.js')),
        name + ' lost native scrolling',
      )
      if (name === 'scrollSheet')
        assert(!modules.some((path) => path.endsWith('/dist/web/features/gesture-sheet.js')))
      assert(
        results[name].gzipBytes <= (name === 'sheet' ? 124_000 : 116_000),
        name + ' grew across lazy chunks',
      )
    }
    if (name === 'auto') {
      assert(
        initialModules.some((file) => file.endsWith('/dist/components/MButton.js')),
        'Template tag was not imported',
      )
      assert(
        initialModules.some((file) => file.endsWith('/dist/icons-svg.js')),
        'Missing SVG',
      )
      assert(
        !modules.some((file) => file.includes('/components/MSheet.js')),
        'Unexpected component',
      )
      const css = output.find((item) => item.type === 'asset' && item.fileName.endsWith('.css'))
      assert(
        css &&
          String(css.source).includes('.m-button') &&
          String(css.source).includes('forced-colors'),
      )
      assert(!String(css.source).includes('.m-sheet') && Buffer.byteLength(css.source) < 3000)
      assert(!assets.some((a) => a.name.endsWith('.woff2')))
    }
    if (['header', 'layers'].includes(name))
      assert.equal(engines.length, 1, `${name} must include exactly one Jolt engine`)
    if (name === 'swipeActionsPlugin' || name === 'swipeDeckPlugin') {
      const coreInput = initialModules.some((path) => path.endsWith('/web/functions/value-drag.js'))
      // In both builds, pointer input must be available on first contact.
      assert(coreInput || initialModules.some((path) => path.endsWith('/web/functions/drag.js')))
      if (coreInput) assert.equal(engines.length, 0, 'Value-only swipe loaded the full engine')
      assert(results[name].initialGzipBytes <= (coreInput ? 86_000 : 113_000))
    }
    if (name === 'lazy') {
      for (const component of ['MSwipeDeck', 'MKanban', 'MDataTable']) {
        const isComponent = (file) => file.endsWith('/components/' + component + '.js')
        assert(modules.some(isComponent), 'Lazy catalog lost ' + component)
        assert(!initialModules.some(isComponent), 'Lazy catalog eagerly loaded ' + component)
      }
      for (const file of [
        'features/index.js',
        'components/MStack.js',
        'components/MToast.js',
        'components/MImage.js',
      ]) {
        assert(
          !initialModules.some((path) => path.endsWith('/dist/' + file)),
          'Lazy catalog eagerly loaded ' + file,
        )
      }
      assert(results.lazy.gzipBytes < 420_000, 'Lazy catalog exceeds 420 KB gzip in total')
    }
    if (name in totalBudgets)
      assert(results[name].gzipBytes <= totalBudgets[name], name + ' grew across lazy chunks')
    if (name === 'icon') {
      assert(!initialModules.some((file) => file.endsWith('/components/icon-replacement.js')))
      assert(modules.some((file) => file.endsWith('/components/icon-replacement.js')))
    }
    if (name === 'auto')
      assert(
        !modules.some((file) => file.endsWith('/mavis-core/dist/icons.js')),
        'Explicit icon subset kept the full font catalog',
      )
    if (name === 'MSwipeDeck') {
      const photo = (file) => file.endsWith('/components/MImage.js')
      assert(!initialModules.some(photo) && modules.some(photo), 'Deck photos must load on demand')
    }
    if (name === 'MImageCompare') {
      assert(
        !modules.some((file) => file.endsWith('/web/zoomable.js')),
        'Comparison photos imported zoom',
      )
    }
    if (name === 'MImageCropper' || name === 'MScheduler') {
      assert(
        !initialModules.some((file) => file.endsWith('/mavis-core/dist/icons.js')),
        name + ' pulled the icon catalog into its text buttons',
      )
      assert(
        !initialModules.some((file) => file.endsWith('/components/contact-driver.js')),
        name + ' must defer gestures',
      )
    }
    if (name === 'full') {
      const messages = {}
      for (const renderer of ['core', 'web']) {
        const path = join(
          root,
          'node_modules/@getcortexlabs/mavis-' + renderer,
          'dist/validation-messages.json',
        )
        Object.assign(messages, JSON.parse(readFileSync(path, 'utf8')))
      }
      // Non-Vite consumers keep the diagnostic and its error type.
      const { sliderScale } = await import(
        pathToFileURL(join(root, 'node_modules/@getcortexlabs/mavis-core/dist/index.js')).href
      )
      const message = 'Slider min must be less than max'
      assert.throws(() => sliderScale(1, 1, 1), { name: 'RangeError', message })
      assert(!js.includes(message), 'Production retained the full slider error')
      const codes = [...js.matchAll(/Mavis (M[CW][0-9A-F]{6})/g)]
      assert(
        codes.some(([, code]) => messages[code] === message),
        'Missing production slider diagnostic',
      )
      for (const [, code] of codes) assert(messages[code], 'Missing validation message ' + code)
      const graph = (path) => path.endsWith('/dist/web/interaction-graph.js')
      assert(!initialModules.some(graph), 'Full registration must defer the deck interpreter')
      assert(modules.some(graph), 'The first mounted deck must be able to load its interpreter')
      assert(results.full.initialGzipBytes <= 365_000, 'Full Web registration exceeds 365 KB gzip')
      assert(
        results.full.gzipBytes <= 393_000,
        'Full Web registration exceeds 393 KB gzip including deferred chunks',
      )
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
    if (name === 'selected' || name === 'card') {
      const tracker = (file) => file.endsWith('/dist/pointer-tracking.js')
      assert(modules.some(tracker), `${name} needs its hover tracker`)
      assert(!initialModules.some(tracker), `${name} must defer the hover tracker`)
    }
    if (name === 'selected') {
      assert(
        !initialModules.some((path) => path.endsWith('/mavis-core/dist/experimental.js')),
        'Button loaded the motion surface runtime at startup',
      )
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
        [],
        'A page with one Button must install only the Web motion features its components use',
      )
      assert.deepEqual(
        features(/@rafaelaugusto\/jolt\/dist\/web\/features\/([\w-]+)\.js$/),
        [],
        'A page with one Button must load only the Jolt features its motion uses',
      )
      for (const feature of ['size', 'loading']) {
        assert(
          modules.some((file) => file.endsWith(`/dist/web/features/${feature}.js`)),
          `Loading a button must still have access to ${feature}`,
        )
      }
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
    Object.fromEntries(
      Object.entries(results).map(([name, { modules, initialModules, ...size }]) => [name, size]),
    ),
  ),
)
