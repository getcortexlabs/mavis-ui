import assert from 'node:assert/strict'
import test from 'node:test'
import { nativeJoltPlan } from '../scripts/native-jolt-plan.mjs'
const names = (plan) => plan.matrix.flatMap((group) => group.probes)
test('a shared change or unavailable diff retains each acceptance exactly once', () => {
  const expected = [
    'dashboard',
    'jolt15',
    'performance',
    'pointer',
    'preference',
    'screen-components',
    'touch',
    'visuals',
  ]
  for (const files of [
    [],
    ['packages/core/src/motion.ts'],
    ['examples/catalog/shared/pages/NewPage.vue'],
  ]) {
    const result = nativeJoltPlan(files)
    assert.deepEqual(names(result).sort(), expected)
    assert.equal(result.browser, true)
    assert.equal(result.matrix.length, 5)
    assert.deepEqual(
      result.matrix
        .filter((group) => group.packed)
        .flatMap((group) => group.probes)
        .sort(),
      ['dashboard', 'preference', 'visuals'],
    )
  }
})
test('native harness and browser test changes select only their applicable consumers', () => {
  const result = nativeJoltPlan([
    'examples/catalog/src/pointer-check.ts',
    'scripts/check-native-screen-components.mjs',
    'test/browser/kanban-drop.browser.ts',
    'docs/guide/web.md',
  ])
  assert.deepEqual(names(result), ['pointer', 'screen-components'])
  assert.equal(result.browser, true)
  assert.deepEqual(nativeJoltPlan(['test/browser/kanban-drop.browser.ts']), {
    native: false,
    browser: true,
    matrix: [],
  })
  assert.deepEqual(names(nativeJoltPlan(['scripts/check-native-recorded-catalog.mjs'])), [
    'visuals',
    'dashboard',
  ])
  assert.equal(nativeJoltPlan(['packages/nativescript/src/native/press.ts']).browser, false)
  assert.equal(nativeJoltPlan(['packages/core/README.md']).native, false)
  assert.equal(names(nativeJoltPlan(['packages/core/README.md'], true)).length, 8)
})
test('performance tooling selects only the two native measurement jobs', () => {
  for (const path of [
    'test/performance/report.ts',
    'scripts/check-native-performance.mjs',
    'examples/catalog/src/performance-check.ts',
  ]) {
    assert.deepEqual(names(nativeJoltPlan([path])), ['performance'])
  }
})
