import { expect, it, vi } from 'vitest'

const jolt = vi.hoisted(() => {
  const entrance = { disposed: false, pending: 0, completed: 0, update: vi.fn(), refresh: vi.fn() }
  const scope = {
    viewportEnter: vi.fn(() => entrance),
    release: vi.fn(),
    dispose: vi.fn(),
  }
  const state = { reduced: false, listener: undefined as undefined | (() => void) }
  return { entrance, scope, state }
})
vi.mock('@rafaelaugusto/jolt', () => ({
  animateLayout: vi.fn(),
  seekableTimeline: vi.fn(),
  motionScope: () => jolt.scope,
  reducedMotion: () => jolt.state.reduced,
  onReducedMotion: (listener: () => void) => {
    jolt.state.listener = listener
    return () => (jolt.state.listener = undefined)
  },
}))
vi.mock('@rafaelaugusto/jolt/shared-layout', () => ({ sharedLayout: vi.fn() }))
vi.mock('../packages/nativescript/src/native/motion-surface.js', () => ({
  nativeSceneInput: vi.fn(),
}))
vi.mock('../packages/nativescript/src/native/scroll-motion.js', () => ({
  nativeScrollElement: vi.fn(),
}))
vi.mock('../packages/nativescript/src/native/collection-motion.js', () => ({
  nativeCollectionMotion: () => ({}),
}))
vi.mock('../packages/nativescript/src/native/platform-motion.js', () => ({
  nativePlatformMotion: () => ({}),
}))

import {
  attachNativeMotionRegion,
  registerNativeSurface,
} from '../packages/nativescript/src/native/motion-region.js'
import { bindMotionSurface, createMotionSurface } from '../packages/core/src/experimental.js'
import { createMotionRegion } from '../packages/core/src/experimental-regions.js'
import type { View } from '@nativescript/core'

it('plays region entrances through Jolt’s viewportEnter and holds them under reduced motion', () => {
  const region = { isLoaded: true, parent: undefined } as unknown as View
  const card = { isLoaded: true, parent: region } as unknown as View
  const surface = createMotionSurface()
  const adapter = {
    animate: () => ({ finished: Promise.resolve(true), stop() {} }),
    set: () => ({ finished: Promise.resolve(true), stop() {} }),
  }
  registerNativeSurface(adapter, card)
  bindMotionSurface(surface, adapter)
  const reference = createMotionRegion()
  attachNativeMotionRegion(reference, region)
  const viewport = reference.viewportEnter([surface], { once: false, threshold: 0.3 })
  expect(jolt.scope.viewportEnter).toHaveBeenCalledWith(
    [card],
    { opacity: [0, 1], y: [20, 0] },
    expect.objectContaining({
      once: false,
      amount: 0.3,
      disabled: false,
      transition: { duration: 450, stagger: 70 },
    }),
  )
  jolt.state.reduced = true
  jolt.state.listener?.()
  expect(jolt.entrance.update).toHaveBeenLastCalledWith({ disabled: true })
  jolt.state.reduced = false
  viewport.update({ disabled: true })
  expect(jolt.entrance.update).toHaveBeenLastCalledWith({ disabled: true })
  viewport.dispose()
  expect(jolt.scope.release).toHaveBeenCalledWith(jolt.entrance)
  expect(jolt.state.listener).toBeUndefined()
})
