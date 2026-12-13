import { expect, it, vi } from 'vitest'
import { registerMotionImage, webImageEffect } from '../packages/web/src/image-effects.js'
import type { WebRuntime } from '@rafaelaugusto/jolt/web'
vi.mock('@rafaelaugusto/jolt/web/effects', async (original) =>
  (await import('./jolt-web-owner.js')).ownerMethods(await original(), ['imageEffect']),
)

it('does not let an older destination decode replace a newer image operation', async () => {
  const decoded: (() => void)[] = []
  class Destination {
    src = ''
    decode() {
      return new Promise<void>((resolve) => decoded.push(resolve))
    }
  }
  const image = {
    complete: true,
    naturalWidth: 100,
    isConnected: true,
    src: 'original',
    ownerDocument: { defaultView: { Image: Destination } },
  } as unknown as HTMLImageElement
  const release = registerMotionImage(image, { current: () => true, commit: async () => true })
  const run = vi.fn(() => ({ finished: new Promise<boolean>(() => {}), stop() {}, progress: 0 }))
  const owner = { imageEffect: run } as unknown as WebRuntime
  const old = webImageEffect(owner, image, 'dissolve', { to: 'old.png' })
  const latest = webImageEffect(owner, image, 'dissolve', { to: 'latest.png' })
  decoded[1]!()
  await latest
  decoded[0]!()
  await expect(old).rejects.toThrow(/changed/)
  expect(run).toHaveBeenCalledOnce()
  release()
})

it('rejects dissolve source replacement when srcset owns image selection', async () => {
  const image = {
    complete: true,
    naturalWidth: 100,
    srcset: 'small.png 320w',
    isConnected: true,
  } as HTMLImageElement
  const commit = vi.fn(async () => true)
  const release = registerMotionImage(image, { current: () => true, commit })
  const run = vi.fn()
  await expect(
    webImageEffect({ imageEffect: run } as unknown as WebRuntime, image, 'dissolve', {
      to: 'next.png',
    }),
  ).rejects.toThrow(/srcset/)
  expect(run).not.toHaveBeenCalled()
  expect(commit).not.toHaveBeenCalled()
  release()
})

it('keeps the original model when an older dissolve finishes while its replacement decodes', async () => {
  const decodes: (() => void)[] = []
  class Destination {
    src = ''
    decode() {
      return new Promise<void>((resolve) => decodes.push(resolve))
    }
  }
  const image = {
    complete: true,
    naturalWidth: 100,
    isConnected: true,
    src: 'initial.png',
    ownerDocument: { defaultView: { Image: Destination } },
  } as unknown as HTMLImageElement
  const commit = vi.fn(async () => true)
  const dispose = registerMotionImage(image, { current: () => true, commit })
  const completions: (() => void)[] = []
  const owner = {
    imageEffect: () => ({
      progress: 1,
      stop() {},
      finished: new Promise<boolean>((resolve) => completions.push(() => resolve(true))),
    }),
  } as unknown as WebRuntime
  const preparing = webImageEffect(owner, image, 'dissolve', { to: 'first.png' })
  decodes[0]!()
  const first = await preparing
  const next = webImageEffect(owner, image, 'dissolve', { to: 'next.png' })
  image.src = 'first.png'
  completions[0]!()
  expect(await first.finished).toBe(false)
  expect(image.src).toBe('initial.png')
  expect(commit).not.toHaveBeenCalled()
  decodes[1]!()
  const replacement = await next
  image.src = 'next.png'
  completions[1]!()
  expect(await replacement.finished).toBe(true)
  expect(commit).toHaveBeenCalledExactlyOnceWith('next.png')
  dispose()
})
