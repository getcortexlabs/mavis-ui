import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const direct = ['plain', 'react', 'angular', 'svelte', 'solid']
const consumers = [...direct, 'vue']
const platforms = ['ios', 'android']

export function planNativeAdapters(files, { full = false, draft = false } = {}) {
  const selected = { ios: new Set(), android: new Set(), installations: new Set() }
  function include(frameworks, targets = platforms) {
    for (const framework of frameworks) {
      selected.installations.add(framework)
      if (framework !== 'vue') for (const target of targets) selected[target].add(framework)
    }
  }
  if (full || files === null) include(consumers)
  for (const file of files ?? []) {
    if (/\.md$|(?:^|\/)LICENSE$/.test(file)) continue
    const framework =
      file.match(/^packages\/(react|angular|svelte|solid)-nativescript\//)?.[1] ??
      file.match(/^examples\/native-adapters\/src\/_(plain|react|angular|svelte|solid)\.ts$/)?.[1]
    const targets = /\.android\.[^/]+$|\/(?:platforms\/android|App_Resources\/Android)\//.test(file)
      ? ['android']
      : /\.ios\.[^/]+$|\/(?:platforms\/ios|App_Resources\/iOS)\//.test(file)
        ? ['ios']
        : platforms
    if (framework) include([framework], targets)
    else if (
      ['examples/native-adapters/src/Catalog.svelte', 'scripts/build-svelte-adapter.mjs'].includes(
        file,
      )
    ) {
      include(['svelte'])
    } else if (/^packages\/(core|nativescript)\/src\/vue\//.test(file)) {
      // The direct /native entry re-exports shared-navigation, which imports shared-entry.
      if (/^packages\/nativescript\/src\/vue\/shared-(entry|navigation)\.ts$/.test(file))
        include(consumers)
      else include(['vue'])
    } else if (
      /^packages\/(?:core|nativescript|[^/]+-nativescript)\/|^examples\/(?:native-adapters|catalog\/App_Resources)\//.test(
        file,
      )
    ) {
      include(consumers, targets)
    } else if (
      /^(package(?:-lock)?\.json|tsconfig(?:\.[\w-]+)?\.json|\.github\/workflows\/native-adapters\.yml)$/.test(
        file,
      ) ||
      /^scripts\/(?:[^/]*native-adapter[^/]*|check-native-simulator|native-recording|install-acceptance-tarballs|pack-release|publish-release)\.mjs$/.test(
        file,
      ) ||
      /^test\/(?:native-adapter[^/]*|native-recording)\.(?:spec\.ts|test\.mjs)$/.test(file) ||
      file === 'test/types/native-adapters.ts'
    )
      include(consumers)
  }
  if (draft && !full) {
    selected.android.clear()
    selected.ios.clear()
  }
  return Object.fromEntries(
    Object.entries(selected).map(([key, values]) => [
      key,
      consumers.filter((framework) => values.has(framework)),
    ]),
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const full =
    process.env.GITHUB_EVENT_NAME !== 'pull_request' ||
    process.env.GITHUB_HEAD_REF?.startsWith('release/')
  let files = []
  if (!full) {
    try {
      files = execFileSync(
        'git',
        ['diff', '--no-renames', '--name-only', '-z', process.env.CI_BASE, 'HEAD', '--'],
        { encoding: 'utf8' },
      )
        .split('\0')
        .filter(Boolean)
    } catch {
      console.warn('PR base unavailable. Selecting all applicable adapter checks.')
      files = null
    }
  }
  const plan = planNativeAdapters(files, { full, draft: process.env.CI_DRAFT === 'true' })
  console.log(JSON.stringify(plan))
  for (const [key, values] of Object.entries(plan))
    appendFileSync(process.env.GITHUB_OUTPUT, key + '=' + JSON.stringify(values) + '\n')
}
