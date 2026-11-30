import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, KeepAlive, nextTick, ref } from 'vue'
import { useImageReturn } from '@getcortexlabs/mavis-core/vue'
import { node, renderer } from './renderer.js'
import {
  createMotionRegion,
  directSharedEntry,
  createSharedNavigation,
  openSharedEntry,
} from '@getcortexlabs/mavis-core/experimental'

const options = () => ({ tag: 'trip', region: createMotionRegion(), back: vi.fn(async () => true) })

describe('application-owned shared entries', () => {
  it('deduplicates the route callback and reports a refusal separately from a visual result', async () => {
    const navigate = vi.fn(async () => false)
    const context = { animated: false, signal: new AbortController().signal }
    const result = await openSharedEntry(async (route) => {
      const [first, second] = await Promise.all([route(context), route(context)])
      expect([first, second]).toEqual([false, false])
      return { status: 'unavailable', reason: 'route-unchanged', navigated: true }
    }, navigate)
    expect(navigate).toHaveBeenCalledOnce()
    expect(result).toMatchObject({ status: 'unavailable', committed: false, navigated: true })
  })

  it('runs fallback routes without snapshots, coalesces back requests and respects disposal', async () => {
    const shared = createSharedNavigation(() => undefined)
    const request = options(),
      entry = shared.entry(request)
    expect(await entry.open(() => true)).toMatchObject({
      status: 'unavailable',
      reason: 'unsupported',
      committed: true,
    })
    expect(entry.state).toBe('idle')
    entry.back()
    entry.back()
    await vi.waitFor(() => expect(entry.state).toBe('returned'))
    expect(request.back).toHaveBeenCalledOnce()
    shared.dispose()
    expect(entry.state).toBe('disposed')
    expect(() => shared.entry(options())).toThrow('disposed')
  })

  it('cancels a pending guard and retries without letting the old route change entry state', async () => {
    const shared = createSharedNavigation(() => undefined)
    const entry = shared.entry(options())
    let oldSignal: { readonly aborted: boolean } | undefined
    const first = entry.open(({ signal }) => {
      oldSignal = signal
      return new Promise(() => {})
    })
    await vi.waitFor(() => expect(oldSignal).toBeDefined())
    entry.cancel()
    expect(oldSignal?.aborted).toBe(true)
    expect(await first).toMatchObject({ status: 'cancelled', navigated: true, committed: false })
    expect(entry.state).toBe('ready')
    expect(await entry.open(() => true)).toMatchObject({ committed: true })
    shared.dispose()
  })

  it('settles only the held photo intent that owns the pending return', async () => {
    let settle: ((value: boolean) => void) | undefined
    const shared = createSharedNavigation(() => undefined)
    const navigateBack = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          settle = resolve
        }),
    )
    const entry = shared.entry({ ...options(), gesture: 'photo', back: navigateBack })
    const dismissal = () => ({
      state: { x: 0, y: 101, progress: 0.6, pending: true, scale: 1 },
      velocity: 320,
      complete: vi.fn(() => true),
      cancel: vi.fn(() => true),
    })
    await entry.open(() => true)
    const owner = dismissal(),
      duplicate = dismissal()
    entry.returnPhoto(owner)
    entry.returnPhoto(duplicate)
    await vi.waitFor(() => expect(navigateBack).toHaveBeenCalledOnce())
    expect(duplicate.cancel).toHaveBeenCalledOnce()
    settle!(false)
    await vi.waitFor(() => expect(owner.cancel).toHaveBeenCalledOnce())
    expect(entry.state).toBe('idle')
    const replacement = dismissal()
    entry.returnPhoto(replacement)
    await vi.waitFor(() => expect(navigateBack).toHaveBeenCalledTimes(2))
    entry.dispose()
    expect(replacement.cancel).toHaveBeenCalledOnce()
    settle!(true)
    await vi.waitFor(() => expect(replacement.cancel).toHaveBeenCalledOnce())
    expect(replacement.complete).not.toHaveBeenCalled()
    shared.dispose()
  })

  it('waits for the application router after the native surface is already presented', async () => {
    const signal = new AbortController().signal
    const result = await openSharedEntry(
      async (route) => {
        void route({ signal })
        return { status: 'unavailable', reason: 'unsupported-source', navigated: true }
      },
      () => new Promise((resolve) => setTimeout(() => resolve(true), 5)),
    )
    expect(result).toMatchObject({ navigated: true, committed: true })
  })

  it('aborts abandoned route callbacks and never turns a rejected route into a successful commit', async () => {
    const shared = createSharedNavigation(() => undefined),
      entry = shared.entry(options())
    const navigate = vi.fn()
    const opening = entry.open(navigate)
    entry.dispose()
    expect((await opening).committed).toBe(false)
    expect(navigate).not.toHaveBeenCalled()
    expect(entry.state).toBe('disposed')
    const rejected = shared.entry(options())
    expect(
      await rejected.open(async () => {
        throw new Error('guard')
      }),
    ).toMatchObject({ status: 'failed', committed: false })
    expect(rejected.state).toBe('ready')
    shared.dispose()
  })
  it('a cached photo releases its previous dismissal owner and reacquires after activation', async () => {
    const shared = createSharedNavigation(() => undefined)
    const request = options()
    const entry = shared.entry({ ...request, gesture: 'photo' })
    await entry.open(() => true)
    let read!: ReturnType<typeof useImageReturn>
    const Photo = defineComponent({
      setup() {
        read = useImageReturn(
          () => 'mountains',
          () => entry,
        )
        return () => h('photo')
      },
    })
    const active = ref(true)
    const app = renderer.createApp({
      render: () => h(KeepAlive, null, () => (active.value ? h(Photo) : null)),
    })
    app.mount(node('root'))
    const cached = read()
    const intent = {
      state: { x: 0, y: 90, scale: 1, progress: 0.6, pending: true },
      velocity: 120,
      cancel: vi.fn(() => true),
      complete: vi.fn(() => true),
    }
    active.value = false
    await nextTick()
    active.value = true
    await nextTick()
    cached.onDismiss?.(intent)
    expect(intent.cancel).toHaveBeenCalledOnce()
    expect(request.back).not.toHaveBeenCalled()
    read().onDismiss?.(intent)
    await vi.waitFor(() => expect(intent.complete).toHaveBeenCalledOnce())
    expect(request.back).toHaveBeenCalledOnce()
    app.unmount()
    shared.dispose()
  })
  it('a return without a snapshot keeps a committed route when its keyed realization expires', async () => {
    const clock = globalThis
    vi.useFakeTimers()
    try {
      let signal: { aborted: boolean } | undefined
      const realize = vi.fn((context: { signal: { aborted: boolean } }) => {
        signal = context.signal
        return new Promise<boolean>(() => {})
      })
      const entry = directSharedEntry({ ...options(), key: 12, realize }, clock, 'idle')
      entry.back()
      await vi.advanceTimersByTimeAsync(0)
      expect(realize).toHaveBeenCalledWith(expect.objectContaining({ key: 12, tag: 'trip' }))
      expect(entry.state).toBe('returning')
      await vi.advanceTimersByTimeAsync(1500)
      expect(signal?.aborted).toBe(true)
      expect(entry.state).toBe('returned')
      entry.dispose()
    } finally {
      vi.useRealTimers()
    }
  })
})
