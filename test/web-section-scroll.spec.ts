import { expect, it, vi } from 'vitest'
import { scrollGeometry } from '../packages/web/src/scroll-geometry.js'
import { webSectionScroll } from '../packages/web/src/section-scroll.js'
vi.mock('@rafaelaugusto/jolt/web/scroll', async (original) =>
  (await import('./jolt-web-owner.js')).ownerMethods(await original(), ['scrollLinked']),
)

it('coalesces geometry changes outside resize delivery and cancels pending work on disposal', () => {
  let height = 400
  let resize!: () => void
  const frames = new Map<number, FrameRequestCallback>()
  let sequence = 0
  const view = {
    ResizeObserver: class {
      constructor(callback: () => void) {
        resize = callback
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame(callback: FrameRequestCallback) {
      frames.set(++sequence, callback)
      return sequence
    },
    cancelAnimationFrame: (id: number) => frames.delete(id),
    addEventListener() {},
    removeEventListener() {},
  }
  const source = {
    ownerDocument: { defaultView: view },
    contains: () => true,
    clientTop: 0,
    clientHeight: 600,
    scrollTop: 0,
    scrollHeight: 2600,
    children: [] as unknown[],
    parentElement: null,
    getBoundingClientRect: () => ({ top: 0 }),
  }
  const section = {
    isConnected: true,
    parentElement: source,
    getBoundingClientRect: () => ({ top: 800, height }),
  }
  source.children = [section]
  const dispose = vi.fn()
  const scrollLinked = vi.fn(
    (_source: unknown, _target: unknown, _frames: unknown, _options: unknown) => ({
      execution: 'scheduler',
      refresh: vi.fn(),
      dispose,
    }),
  )
  const geometry = scrollGeometry(source as never, () => link.refresh())
  const link = webSectionScroll(
    { scrollLinked } as never,
    source as never,
    section as never,
    {} as HTMLElement,
    { y: [0, -80], opacity: [0.4, 1] },
    {},
    geometry.anchor,
  )
  expect(scrollLinked).toHaveBeenCalledOnce()
  height = 800
  resize()
  resize()
  expect(scrollLinked).toHaveBeenCalledOnce()
  expect(frames.size).toBe(1)
  for (const [id, callback] of frames) {
    frames.delete(id)
    callback(0)
  }
  expect(scrollLinked).toHaveBeenCalledTimes(2)
  expect(scrollLinked.mock.calls[1]?.[3]).toMatchObject({ range: [200, 1600] })
  link.interrupt(['y'])
  height = 1000
  resize()
  for (const [id, callback] of frames) {
    frames.delete(id)
    callback(0)
  }
  expect(scrollLinked.mock.calls[2]?.[2]).toEqual({ opacity: [0.4, 1] })
  resize()
  expect(frames.size).toBe(1)
  link.dispose()
  geometry.dispose()
  expect(frames.size).toBe(0)
  expect(dispose).toHaveBeenCalledTimes(3)
})

it('shares the measured ancestor path across two links and releases it after the last owner', () => {
  const observe = vi.fn(),
    unobserve = vi.fn(),
    disconnect = vi.fn()
  const resize = vi.fn(function () {
    return { observe, unobserve, disconnect }
  })
  const mutations = vi.fn(function () {
    return { observe: vi.fn(), disconnect: vi.fn() }
  })
  const source = {
    children: [] as unknown[],
    contains: () => true,
    ownerDocument: {
      defaultView: {
        ResizeObserver: resize,
        MutationObserver: mutations,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    },
  }
  const parent = { children: [] as unknown[], parentElement: source }
  const section = { parentElement: parent }
  parent.children.push(section)
  source.children.push(parent)
  const geometry = scrollGeometry(source as never, vi.fn())
  const first = geometry.anchor(section as never)
  const second = geometry.anchor(section as never)
  expect(resize).toHaveBeenCalledTimes(1)
  expect(mutations).toHaveBeenCalledTimes(1)
  expect(observe.mock.calls.filter(([node]) => node === section)).toHaveLength(1)
  first()
  expect(unobserve).not.toHaveBeenCalledWith(section)
  second()
  expect(unobserve).toHaveBeenCalledWith(section)
  geometry.dispose()
  expect(disconnect).toHaveBeenCalledOnce()
})
