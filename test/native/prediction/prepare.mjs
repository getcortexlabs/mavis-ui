// Create an isolated test catalog. The distributed catalog and its Android dependencies stay intact.
import {
  cpSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { resolve } from 'node:path'

const ios = process.argv[2] === '--ios'
if ((ios && !process.argv[3]) || (!ios && process.argv[2]))
  throw Error('Usage: node test/native/prediction/prepare.mjs [--ios /path/to/jolt]')
const app = resolve(ios ? 'artifacts/prediction-ios' : 'artifacts/prediction-android')
const catalog = resolve('examples/catalog')
const id = 'com.getcortexlabs.mavis.measure515'
const probe = resolve('test/native/prediction')
mkdirSync(app + '/src', { recursive: true })
if (!existsSync(app + '/node_modules'))
  symlinkSync(catalog + '/node_modules', app + '/node_modules', 'dir')
cpSync(catalog + '/App_Resources', app + '/App_Resources', { recursive: true })
for (const file of [
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'nativescript.config.ts',
  'webpack.config.js',
]) {
  copyFileSync(catalog + '/' + file, app + '/' + file)
}
function edit(file, change) {
  writeFileSync(app + '/' + file, change(readFileSync(app + '/' + file, 'utf8')))
}
for (const file of [
  'nativescript.config.ts',
  'App_Resources/Android/src/main/AndroidManifest.xml',
  'App_Resources/iOS/Info.plist',
]) {
  edit(file, (s) =>
    s.replaceAll('com.getcortexlabs.mavis.catalog', id).replaceAll('Mavis UI', 'Mavis 515'),
  )
}
edit('webpack.config.js', (s) =>
  s.replace(
    '  return webpack.resolveConfig()',
    () => `  webpack.chainWebpack(config => {
    config.module.rule('measure-motion-offset').test(/touch-prediction[.]js$/).use('measurement').loader(resolve(__dirname,'observe-offset.cjs'))
    config.resolve.alias.set('measured-core$', require.resolve('@getcortexlabs/mavis-core/vue'))
    config.resolve.alias.set('@getcortexlabs/mavis-core/vue$', resolve(__dirname, 'src/drag-deck.js'))
    config.resolve.alias.set('measured-jolt$', require.resolve('@rafaelaugusto/jolt'))
    config.resolve.alias.set('@rafaelaugusto/jolt$', resolve(__dirname, 'src/observe.js'))
  })
  return webpack.resolveConfig()`,
  ),
)
writeFileSync(app + '/src/app.ts', "import './benchmark.js'\n")
copyFileSync(probe + '/app.js', app + '/src/benchmark.js')
copyFileSync(probe + '/observe-offset.cjs', app + '/observe-offset.cjs')
copyFileSync(probe + '/drag-deck.js', app + '/src/drag-deck.js')
copyFileSync(probe + '/observe.js', app + '/src/observe.js')
if (ios) {
  // Use the observer from the Jolt demo. No copy enters a distributed package.
  const source = resolve(process.argv[3], 'demo/native-fixture/platforms/ios/src')
  const dest = app + '/App_Resources/iOS/src'
  mkdirSync(dest, { recursive: true })
  for (const ext of ['h', 'm']) {
    const file = '/JoltPredictionTrace.' + ext
    copyFileSync(source + file, dest + file)
  }
  // UIKit reports a prediction once per event, even when it delivers many
  // coalesced samples. Mark the last sample in the test app's copy only.
  edit('App_Resources/iOS/src/JoltPredictionTrace.m', (source) => {
    const delivery =
      'last && isfinite(ahead.y) ? @(ahead.y) : (id)NSNull.null,\n            @(CACurrentMediaTime())'
    if (!source.includes(delivery)) throw Error('Review the Jolt iOS touch trace format.')
    return source.replace(delivery, delivery + ', @(last)')
  })
  writeFileSync(
    dest + '/module.modulemap',
    'module MavisPredictionProbe { header "JoltPredictionTrace.h" export * }\n',
  )
  copyFileSync(probe + '/iphone.js', app + '/src/manual.js')
} else {
  writeFileSync(app + '/src/manual.js', 'export const manual = undefined\n')
  const source = app + '/App_Resources/Android/src/main/java/' + id.replaceAll('.', '/')
  mkdirSync(source, { recursive: true })
  copyFileSync(probe + '/PredictionProbe.java', source + '/PredictionProbe.java')
}
