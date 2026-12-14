import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const directory = mkdtempSync(join(tmpdir(), 'mavis-nuxt-'))
cpSync('test/consumers/nuxt', directory, { recursive: true })
mkdirSync(join(directory, 'app/components/demos'), { recursive: true })
for (const file of ['MenuDemo.vue', 'TransferListDemo.vue'])
  cpSync(`examples/catalog/shared/demos/${file}`, join(directory, 'app/components/demos', file))
writeFileSync(
  join(directory, 'app/components/ReducedMotionCheck.vue'),
  readFileSync('examples/catalog-web/src/ReducedMotionCheck.vue', 'utf8').replaceAll(
    '../../catalog/shared/demos/',
    './demos/',
  ),
)
cpSync(
  'examples/catalog/shared/pages/PlatformMotionCheck.vue',
  join(directory, 'app/components/PortableScene.vue'),
)
for (const name of ['collections', 'collections-static'])
  cpSync(
    'examples/catalog/shared/pages/CollectionCheck.vue',
    join(directory, `app/pages/${name}.vue`),
  )
for (const file of ['AfterglowScene.vue', 'afterglow-motion.ts'])
  cpSync(`examples/catalog/shared/${file}`, join(directory, 'app/components', file))
mkdirSync(join(directory, 'app/components/pages'), { recursive: true })
cpSync('examples/catalog/shared/depth-motion.ts', join(directory, 'app/components/depth-motion.ts'))
cpSync(
  'examples/catalog/shared/pages/DepthCheck.vue',
  join(directory, 'app/components/pages/DepthCheck.vue'),
)
mkdirSync(join(directory, 'app/components/locale'), { recursive: true })
for (const file of ['index.ts', 'messages.ts'])
  cpSync(`examples/catalog/shared/locale/${file}`, join(directory, 'app/components/locale', file))
cpSync(
  'examples/catalog-web/src/HorizonsScene.vue',
  join(directory, 'app/components/HorizonsScene.vue'),
)
cpSync(
  'examples/catalog-web/src/PassageScene.vue',
  join(directory, 'app/components/PassageScene.vue'),
)
writeFileSync(
  join(directory, 'app/components/GalleryScene.vue'),
  readFileSync('examples/catalog-web/src/GalleryScene.vue', 'utf8').replaceAll(
    '../../catalog/shared/assets/',
    './visual-catalog/assets/',
  ),
)
mkdirSync(join(directory, 'app/components/visual-catalog/pages'), { recursive: true })
mkdirSync(join(directory, 'app/components/visual-catalog/field'), { recursive: true })
for (const file of [
  'context.ts',
  'ThemeSwitch.vue',
  'pages/Lustre.vue',
  'pages/Current.vue',
  'pages/Prism.vue',
  'pages/Orbit.vue',
  'pages/Field.vue',
  'field/FieldScene.vue',
  'field/physics.ts',
])
  cpSync(`examples/catalog/shared/${file}`, join(directory, 'app/components/visual-catalog', file))
mkdirSync(join(directory, 'app/components/visual-catalog/assets'), { recursive: true })
for (const file of ['forma-image.ts', 'avatar-image.ts'])
  cpSync(
    `examples/catalog/shared/assets/${file}`,
    join(directory, 'app/components/visual-catalog/assets', file),
  )
mkdirSync(join(directory, 'app/components/visual-catalog/locale'), { recursive: true })
for (const file of ['index.ts', 'messages.ts'])
  cpSync(
    `examples/catalog/shared/locale/${file}`,
    join(directory, 'app/components/visual-catalog/locale', file),
  )
const pkg = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'))
const manifest = JSON.parse(readFileSync('artifacts/release/packages/manifest.json', 'utf8'))
for (const entry of manifest.filter(({ name }) =>
  ['@getcortexlabs/mavis-core', '@getcortexlabs/mavis-web'].includes(name),
)) {
  pkg.dependencies[entry.name] = `file:${resolve('artifacts/release/packages', entry.filename)}`
}
writeFileSync(join(directory, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`)
mkdirSync('artifacts/ssr', { recursive: true })
writeFileSync(
  'artifacts/ssr/nuxt.json',
  `${JSON.stringify({ directory, nuxt: pkg.dependencies.nuxt }, null, 2)}\n`,
)
for (const args of [
  ['install', '--no-audit', '--no-fund'],
  ['exec', 'nuxt', 'prepare'],
  ['run', 'typecheck'],
  ['run', 'build'],
]) {
  execFileSync('npm', args, {
    cwd: directory,
    stdio: 'inherit',
    env: { ...process.env, NUXT_TELEMETRY_DISABLED: '1' },
  })
}
console.log(`Nuxt consumer built: ${directory}`)

const lock = readFileSync(join(directory, 'package-lock.json'), 'utf8')
if (/node_modules\/(?:@nativescript\/|nativescript-vue|react-dom|react\/)/.test(lock))
  throw new Error('Nuxt consumer installed an unrelated renderer')
writeFileSync(
  join(directory, 'singleton.cjs'),
  `
const assert = require('node:assert/strict')
const { createRequire } = require('node:module')
const { realpathSync } = require('node:fs')
const web = createRequire(require.resolve('@getcortexlabs/mavis-web'))
const core = createRequire(require.resolve('@getcortexlabs/mavis-core/vue'))
for (const id of ['@vue/runtime-core', '@vue/reactivity', '@vue/shared']) {
  assert.equal(realpathSync(web.resolve(id)), realpathSync(require.resolve(id)), id)
  assert.equal(realpathSync(core.resolve(id)), realpathSync(require.resolve(id)), id)
}
`,
)
execFileSync(process.execPath, ['singleton.cjs'], { cwd: directory, stdio: 'inherit' })
