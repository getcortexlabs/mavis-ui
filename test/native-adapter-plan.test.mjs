import assert from 'node:assert/strict'
import { test } from 'node:test'
import { planNativeAdapters } from '../scripts/native-adapter-plan.mjs'

const all = ['plain', 'react', 'angular', 'svelte', 'solid']

test('release branches, manual runs and shared dependency changes retain the full matrix', () => {
  const full = { ios: all, android: all, installations: [...all, 'vue'] }
  assert.deepEqual(planNativeAdapters([], { full: true }), full)
  for (const file of [
    'package-lock.json',
    'packages/core/src/theme/resolve.ts',
    'packages/nativescript/src/components/controller.ts',
    'examples/native-adapters/src/_model.ts',
    'packages/nativescript/src/vue/shared-entry.ts',
    'packages/nativescript/src/vue/shared-navigation.ts',
    'scripts/pack-release.mjs',
    'scripts/native-recording.mjs',
    'packages/nativescript/src/future-runtime.ts',
    'packages/future-nativescript/package.json',
    'examples/native-adapters/src/new-fixture.ts',
  ])
    assert.deepEqual(planNativeAdapters([file]), full, file)
})

test('a bridge or framework fixture selects only its consumers, including both sides of a rename', () => {
  assert.deepEqual(
    planNativeAdapters([
      'packages/react-nativescript/src/index.ts',
      'examples/native-adapters/src/_react.ts',
      'examples/native-adapters/src/Catalog.svelte',
      'scripts/build-svelte-adapter.mjs',
    ]),
    { ios: ['react', 'svelte'], android: ['react', 'svelte'], installations: ['react', 'svelte'] },
  )
  for (const framework of all)
    assert.deepEqual(planNativeAdapters([`examples/native-adapters/src/_${framework}.ts`]).ios, [
      framework,
    ])
})

test('platform implementations and resources exercise the affected device matrix', () => {
  assert.deepEqual(
    planNativeAdapters([
      'packages/nativescript/src/native/box.ios.ts',
      'packages/react-nativescript/src/bridge.android.ts',
    ]),
    { ios: all, android: ['react'], installations: [...all, 'vue'] },
  )
  assert.deepEqual(
    planNativeAdapters(['packages/nativescript/platforms/android/include.gradle']).ios,
    [],
  )
  assert.deepEqual(
    planNativeAdapters(['examples/catalog/App_Resources/iOS/Info.plist']).android,
    [],
  )
})

test('Vue-only sources keep their isolated install and catalog, Web and docs changes use no direct devices', () => {
  assert.deepEqual(
    planNativeAdapters([
      'packages/nativescript/src/vue/components/dialog.ts',
      'packages/core/src/vue/sortable-list.ts',
    ]),
    { ios: [], android: [], installations: ['vue'] },
  )
  assert.deepEqual(
    planNativeAdapters([
      'examples/catalog/shared/demos/Photo.vue',
      'packages/web/src/inspector.ts',
      'packages/solid-nativescript/README.md',
    ]),
    { ios: [], android: [], installations: [] },
  )
})

test('drafts keep Linux package checks and release drafts retain all devices', () => {
  const change = ['packages/react-nativescript/src/index.ts']
  assert.deepEqual(planNativeAdapters(change, { draft: true }), {
    ios: [],
    android: [],
    installations: ['react'],
  })
  assert.deepEqual(planNativeAdapters(change, { draft: true, full: true }).ios, all)
  assert.deepEqual(planNativeAdapters(change, { draft: false }).ios, ['react'])
})

test('an unavailable PR diff selects all package checks and still respects draft mode', () => {
  assert.deepEqual(planNativeAdapters(null, { draft: true }), {
    ios: [],
    android: [],
    installations: [...all, 'vue'],
  })
  assert.deepEqual(planNativeAdapters(null).ios, all)
})
