import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const destination = resolve(process.argv[2] ?? 'artifacts/release/packages')
import { folders } from './publish-release.mjs'
const packages = folders.map((folder) =>
  JSON.parse(readFileSync(`packages/${folder}/package.json`, 'utf8')),
)
const version = packages[0].version
assert.match(version, /^\d+\.\d+\.\d+(?:-(alpha|beta|rc)\.\d+(?:\.\d+)*)?$/)
// Matches channelOf() in publish-release.mjs: stable versions publish to `latest`.
const channel = version.includes('-') ? version.split('-')[1].split('.')[0] : 'latest'
mkdirSync(destination, { recursive: true })

for (const [index, pkg] of packages.entries()) {
  assert.equal(pkg.version, version)
  assert.equal(pkg.private, undefined)
  assert.equal(pkg.license, 'MIT')
  assert.equal(pkg.publishConfig.tag, channel)
  assert.equal(pkg.publishConfig.access, 'public')
  assert.equal(
    readFileSync(`packages/${folders[index]}/LICENSE`, 'utf8'),
    readFileSync('LICENSE', 'utf8'),
  )
  if ([1, 2, 3].includes(index)) assert.equal(pkg.dependencies[packages[0].name], version)
}

const packed = JSON.parse(
  execFileSync(
    'npm',
    [
      'pack',
      ...packages.flatMap(({ name }) => ['--workspace', name]),
      '--pack-destination',
      destination,
      '--json',
    ],
    { encoding: 'utf8' },
  ),
)

const manifest = packed.map((entry, index) => {
  const paths = new Set(entry.files.map((file) => file.path))
  if (index === 0 || index === 2) {
    assert(entry.size < (index === 0 ? 430_000 : 685_000), entry.name + ' compressed package grew')
    for (const file of entry.files.filter((file) => file.path.endsWith('.d.ts')))
      assert(file.size < 170_000, 'Check for expanded icon unions in ' + file.path)
  }
  for (const path of paths) {
    assert(!/\.(?:mp4|mov|m4v|webm|avi|mkv)$/i.test(path), path)
    if (index === 0 || index === 2) {
      assert(!path.endsWith('.map') && !/(?<!\.d)\.ts$/.test(path), path)
      if (path.endsWith('.js') || path.endsWith('.d.ts')) {
        const text = readFileSync(resolve('packages', folders[index], path), 'utf8')
        assert(!text.includes('//# sourceMappingURL='), path)
      }
    }
    assert(!/(node_modules|artifacts|AGENTS\.md|\.aar$|\.tgz$)/.test(path), path)
    if (entry.name !== '@getcortexlabs/create-mavis') assert(!path.includes('App_Resources'), path)
    assert(
      /^(dist\/|src\/|templates\/|fonts\/|platforms\/android\/(java\/|include\.gradle$)|package\.json$|README\.md$|LICENSE$)/.test(
        path,
      ),
      path,
    )
  }
  for (const path of ['LICENSE', 'README.md']) assert(paths.has(path), path)
  if (entry.name === '@getcortexlabs/create-mavis') {
    for (const target of ['macos', 'windows'])
      assert(paths.has(`templates/desktop/${target}/launch.mjs`))
    assert(
      ![...paths].some((path) => path.startsWith('templates/macos/') || path.endsWith('.swift')),
    )
  }
  const checkExport = (value) => {
    if (typeof value === 'string') assert(paths.has(value.replace(/^\.\//, '')), value)
    else for (const target of Object.values(value)) checkExport(target)
  }
  if (packages[index].exports) {
    for (const path of ['dist/index.js', 'dist/index.d.ts']) assert(paths.has(path), path)
    checkExport(packages[index].exports)
  } else {
    checkExport(packages[index].bin)
    assert([...paths].some((path) => path.startsWith('templates/')))
  }
  if (index === 1) {
    assert(paths.has('platforms/android/include.gradle'))
    assert(paths.has('platforms/android/java/com/mavis/ui/FlexLayout.java'))
    assert(paths.has('platforms/android/java/com/mavis/ui/AccessibleSlider.java'))
    assert(paths.has('platforms/android/java/com/mavis/ui/Box.java'))
    assert(paths.has('platforms/android/java/com/mavis/ui/ContentWidth.java'))
    assert(paths.has('platforms/android/java/com/mavis/ui/MeasureMemo.java'))
    assert(paths.has('platforms/android/java/com/mavis/ui/Screen.java'))
    assert(paths.has('dist/native/flex-layout.ios.js'))
    assert(paths.has('fonts/lucide.ttf'))
    assert(paths.has('fonts/LICENSE'))
  }
  if (index === 2) {
    assert.deepEqual(packages[index].sideEffects, [
      './src/style.css',
      './src/base.css',
      './src/icons.css',
      './dist/*.css',
    ])
    for (const group of ['button', 'card', 'controls', 'input', 'sheet'])
      assert(paths.has(`dist/${group}.css`), group)
    assert(paths.has('src/fonts/lucide.woff2'))
    assert(paths.has('src/fonts/LICENSE'))
  }
  if (entry.name === '@getcortexlabs/mavis-desktop') {
    for (const path of ['dist/macos.js', 'dist/windows.js', 'dist/contract.js'])
      assert(paths.has(path), path)
    assert(paths.has('fonts/lucide.ttf'))
    assert(paths.has('fonts/LICENSE'))
  }
  const bytes = readFileSync(resolve(destination, entry.filename))
  assert.equal(`sha512-${createHash('sha512').update(bytes).digest('base64')}`, entry.integrity)
  return {
    name: entry.name,
    version: entry.version,
    filename: entry.filename,
    integrity: entry.integrity,
    shasum: entry.shasum,
    files: paths.size,
    size: entry.size,
  }
})
writeFileSync(resolve(destination, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
writeFileSync(
  resolve(destination, 'SHA256SUMS'),
  manifest
    .map(
      ({ filename }) =>
        `${createHash('sha256')
          .update(readFileSync(resolve(destination, filename)))
          .digest('hex')}  ${filename}\n`,
    )
    .join(''),
)
console.log(JSON.stringify({ destination, packages: manifest }, null, 2))
