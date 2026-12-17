import { afterEach, expect, it, vi } from 'vitest'
import type { View } from '@nativescript/core'
import { syncChoiceTraits } from '../packages/nativescript/src/vue/accessibility.js'

afterEach(() => vi.unstubAllGlobals())

it('toggles the disabled iOS flag without losing selected or high UIKit traits', () => {
  const selected = 1 << 1
  const disabled = 1 << 8
  vi.stubGlobal('UIAccessibilityTraitNotEnabled', disabled)
  const original = 2 ** 38 + selected
  const view = { ios: { accessibilityTraits: original }, isEnabled: false } as View
  syncChoiceTraits(view)
  syncChoiceTraits(view)
  expect(view.ios.accessibilityTraits).toBe(original + disabled)
  view.isEnabled = true
  syncChoiceTraits(view)
  syncChoiceTraits(view)
  expect(view.ios.accessibilityTraits).toBe(original)
})

it('ignores hosts without UIKit and views waiting for their native handle', () => {
  syncChoiceTraits(undefined)
  syncChoiceTraits({} as View)
  const view = { ios: { accessibilityTraits: 3 }, isEnabled: false } as View
  syncChoiceTraits(view)
  expect(view.ios.accessibilityTraits).toBe(3)
})
