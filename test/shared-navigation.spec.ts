import { describe, expect, it, vi } from 'vitest'
import {
  checkSharedNavigationOptions,
  checkSharedTag,
  createSharedNavigation,
  type SharedNavigationAdapter,
  type SharedNavigationRaw,
} from '../packages/core/src/shared-navigation'

type Pending = {
  request: Parameters<SharedNavigationAdapter['navigate']>[0]
  finish(result: SharedNavigationRaw): void
  cancel: ReturnType<typeof vi.fn>
}

function adapter(supported = true) {
  const flights: Pending[] = []
  const value: SharedNavigationAdapter & { flights: Pending[]; available: boolean } = {
    flights,
    available: true,
    supported,
    state: 'idle',
    navigate(request) {
      if (!value.available) return undefined
      let finish!: (result: SharedNavigationRaw) => void
      const finished = new Promise<SharedNavigationRaw>((resolve) => {
        finish = resolve
      })
      const cancel = vi.fn()
      flights.push({ request, finish, cancel })
      return { finished, cancel }
    },
    cancel: vi.fn(),
  }
  return value
}

describe('shared navigation', () => {
  it('runs the route once and reports a committed completion', async () => {
    const fake = adapter()
    const navigation = createSharedNavigation(() => fake)
    const route = vi.fn(async () => undefined)
    const flight = navigation.navigate({ tag: 'trip-1', navigate: route })
    const pending = fake.flights[0]!
    await pending.request.navigate({ animated: false })
    await pending.request.navigate({ animated: false })
    pending.finish({ status: 'completed', navigated: true })
    await expect(flight.finished).resolves.toEqual({
      status: 'completed',
      navigated: true,
      committed: true,
    })
    expect(route).toHaveBeenCalledTimes(1)
    expect(route).toHaveBeenCalledWith({ animated: false })
  })

  it('keeps one flight and answers a second request as busy without its route', async () => {
    const fake = adapter()
    const navigation = createSharedNavigation(() => fake)
    navigation.navigate({ tag: 'a', navigate: () => undefined })
    const second = vi.fn()
    const result = await navigation.navigate({ tag: 'b', navigate: second }).finished
    expect(result).toEqual({
      status: 'unavailable',
      reason: 'busy',
      navigated: false,
      committed: false,
    })
    expect(second).not.toHaveBeenCalled()
    expect(fake.flights).toHaveLength(1)
  })

  it('distinguishes a refused router result and a rejected route from a commit', async () => {
    const fake = adapter()
    const navigation = createSharedNavigation(() => fake)
    const refused = navigation.navigate({ tag: 'a', navigate: () => false })
    await fake.flights[0]!.request.navigate({ animated: false })
    fake.flights[0]!.finish({ status: 'completed', navigated: true })
    expect(await refused.finished).toMatchObject({ navigated: true, committed: false })

    const failure = Object.assign(new Error('Navigation aborted'), { type: 4 })
    const aborted = navigation.navigate({ tag: 'b', navigate: async () => failure })
    await fake.flights[1]!.request.navigate({ animated: false })
    fake.flights[1]!.finish({ status: 'completed', navigated: true })
    expect(await aborted.finished).toMatchObject({ committed: false, error: failure })

    const error = new Error('guard')
    const rejected = navigation.navigate({
      tag: 'c',
      navigate: () => Promise.reject(error),
    })
    await Promise.resolve(fake.flights[2]!.request.navigate({ animated: false })).catch(() => {})
    fake.flights[2]!.finish({
      status: 'failed',
      reason: 'navigation-error',
      navigated: true,
      error,
    })
    expect(await rejected.finished).toEqual({
      status: 'failed',
      reason: 'navigation-error',
      navigated: true,
      committed: false,
      error,
    })
  })

  it('reports a timeout without claiming a pending route as committed', async () => {
    const fake = adapter()
    const navigation = createSharedNavigation(() => fake)
    const flight = navigation.navigate({ tag: 'a', navigate: () => new Promise(() => {}) })
    void fake.flights[0]!.request.navigate({ animated: false })
    fake.flights[0]!.finish({
      status: 'unavailable',
      reason: 'navigation-timeout',
      navigated: true,
    })
    expect(await flight.finished).toEqual({
      status: 'unavailable',
      reason: 'navigation-timeout',
      navigated: true,
      committed: false,
    })
  })

  it('cancels only the visual flight and never repeats or rolls back the route', async () => {
    const fake = adapter()
    const navigation = createSharedNavigation(() => fake)
    const route = vi.fn()
    const flight = navigation.navigate({ tag: 'a', navigate: route })
    await fake.flights[0]!.request.navigate({ animated: false })
    flight.cancel()
    expect(fake.flights[0]!.cancel).toHaveBeenCalledTimes(1)
    fake.flights[0]!.finish({ status: 'cancelled', reason: 'cancelled', navigated: true })
    expect(await flight.finished).toMatchObject({
      status: 'cancelled',
      navigated: true,
      committed: true,
    })
    expect(route).toHaveBeenCalledTimes(1)
  })

  it('waits for a route that was still running when the flight was cancelled', async () => {
    const fake = adapter()
    const navigation = createSharedNavigation(() => fake)
    let commit!: () => void
    const flight = navigation.navigate({
      tag: 'a',
      navigate: () =>
        new Promise<void>((resolve) => {
          commit = resolve
        }),
    })
    void fake.flights[0]!.request.navigate({ animated: false })
    flight.cancel()
    fake.flights[0]!.finish({ status: 'cancelled', reason: 'cancelled', navigated: true })
    await Promise.resolve()
    commit()
    expect(await flight.finished).toMatchObject({ status: 'cancelled', committed: true })
  })

  it('still routes when the renderer cannot fly or no flight starts', async () => {
    const unsupported = createSharedNavigation(() => adapter(false))
    const route = vi.fn()
    expect(unsupported.supported).toBe(false)
    expect(await unsupported.navigate({ tag: 'a', navigate: route }).finished).toEqual({
      status: 'unavailable',
      reason: 'unsupported',
      navigated: true,
      committed: true,
    })
    expect(route).toHaveBeenCalledWith({ animated: false })

    const fake = adapter()
    fake.available = false
    const frameless = createSharedNavigation(() => fake)
    expect(
      (await frameless.navigate({ tag: 'a', navigate: () => undefined }).finished).reason,
    ).toBe('no-frame')

    const late = adapter()
    const missing = createSharedNavigation(() => late)
    const other = vi.fn()
    const flight = missing.navigate({ tag: 'a', navigate: other })
    late.flights[0]!.finish({ status: 'unavailable', reason: 'missing-source', navigated: false })
    expect(await flight.finished).toEqual({
      status: 'unavailable',
      reason: 'missing-source',
      navigated: true,
      committed: true,
    })
    expect(other).toHaveBeenCalledTimes(1)
  })

  it('does not route after the visual flight was cancelled before it started', async () => {
    const fake = adapter()
    const navigation = createSharedNavigation(() => fake)
    const route = vi.fn()
    const flight = navigation.navigate({ tag: 'a', navigate: route })
    flight.cancel()
    fake.flights[0]!.finish({ status: 'cancelled', reason: 'cancelled', navigated: false })
    expect(await flight.finished).toMatchObject({ status: 'cancelled', navigated: false })
    expect(route).not.toHaveBeenCalled()
  })

  it('ends with the application and rejects invalid requests before routing', async () => {
    const fake = adapter()
    const navigation = createSharedNavigation(() => fake)
    navigation.dispose()
    expect(navigation.state).toBe('disposed')
    const route = vi.fn()
    expect(await navigation.navigate({ tag: 'a', navigate: route }).finished).toMatchObject({
      reason: 'disposed',
      navigated: false,
    })
    expect(route).not.toHaveBeenCalled()
    const live = createSharedNavigation(() => adapter())
    expect(() => live.navigate({ tag: '1a', navigate: route })).toThrow(TypeError)
    expect(() => live.navigate({ tag: 'a', navigate: 'x' as never })).toThrow(TypeError)
    expect(() =>
      live.navigate({
        tag: 'a',
        navigate: route,
        transition: { type: 'gravity' } as never,
      }),
    ).toThrow(TypeError)
    expect(() => checkSharedTag('voyage-coast.1')).not.toThrow()
    expect(() => checkSharedTag('x'.repeat(101))).toThrow(TypeError)
    expect(() => checkSharedNavigationOptions({ navigationTimeout: 0 })).toThrow(RangeError)
    expect(() => checkSharedNavigationOptions({ navigationTimeout: 10_001 })).toThrow(RangeError)
  })
})
