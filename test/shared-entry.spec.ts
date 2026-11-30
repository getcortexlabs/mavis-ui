import { describe, expect, it, vi } from 'vitest'
import {
  createMotionRegion,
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
})
