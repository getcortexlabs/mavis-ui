import {
  directSharedEntry,
  type SharedEntryHost,
  type SharedEntryOptions,
  type SharedNavigationEntry,
} from './shared-navigation-entry.js'
export * from './shared-navigation-entry.js'
import type { MotionOnce } from './experimental.js'

export type SharedNavigationStatus = 'completed' | 'cancelled' | 'unavailable' | 'failed'
export type SharedNavigationState = 'idle' | 'preparing' | 'running' | 'disposed'

export interface SharedNavigationResult {
  status: SharedNavigationStatus
  reason?: string
  /** The route callback was invoked. Cancelling the visual flight never rolls the route back. */
  navigated: boolean
  /** The route callback resolved, without returning `false` or a router failure, before the result. */
  committed: boolean
  error?: unknown
}

export type SharedNavigationTransition = Exclude<MotionOnce, { type: 'gravity' }>

export interface SharedNavigationRequest {
  /** Matches one `sharedTag` on the current screen and one on the destination. */
  tag: string
  /**
   * Commit the route exactly once. Pass `options` to a NativeScript router call; Web routers
   * ignore it. Resolve after the destination is mounted; return `false` when it was refused.
   */
  navigate(options: Readonly<{ animated: false }>): unknown
  transition?: SharedNavigationTransition
}

export interface SharedNavigationFlight {
  readonly finished: Promise<SharedNavigationResult>
  /** Ends only the visual flight; a route that already ran stays committed. */
  cancel(): void
}

export interface MavisSharedNavigation {
  /** False when this renderer or environment cannot fly; routes still run directly. */
  readonly supported: boolean
  readonly state: SharedNavigationState
  /** Single flight: a concurrent request resolves `busy` without calling its route. */
  navigate(request: SharedNavigationRequest): SharedNavigationFlight
  entry(options: SharedEntryOptions): SharedNavigationEntry
  cancel(): void
}

export interface SharedNavigationOptions {
  /** Bound for route guards, page creation and the destination's attachment (1–10000 ms). */
  navigationTimeout?: number
  transition?: SharedNavigationTransition
}

export type SharedNavigationRaw = {
  status: string
  reason?: string
  navigated: boolean
  error?: unknown
}

/** Renderer side: Jolt owns snapshots, flights and timeouts; Mavis owns commitment and fallbacks. */
export interface SharedNavigationAdapter {
  readonly supported: boolean
  readonly state: SharedNavigationState
  entry?(options: SharedEntryOptions): SharedNavigationEntry | undefined
  /** Undefined when no flight can start now (for example, no native frame yet). */
  navigate(request: {
    tag: string
    navigate(options: Readonly<{ animated: false }>): unknown
    transition?: SharedNavigationTransition
  }): { readonly finished: Promise<SharedNavigationRaw>; cancel(): void } | undefined
  cancel(): void
}

const tagPattern = /^[A-Za-z][\w.-]{0,99}$/

export function checkSharedTag(tag: unknown): asserts tag is string {
  if (typeof tag !== 'string' || !tagPattern.test(tag))
    throw new TypeError(
      'A shared tag starts with a letter and uses up to 100 letters, digits, _, . or -.',
    )
}

function checkTransition(transition: unknown) {
  if (transition === undefined) return
  if (!transition || typeof transition !== 'object' || Array.isArray(transition))
    throw new TypeError('A shared navigation transition must be an object.')
  if ((transition as { type?: string }).type === 'gravity')
    throw new TypeError('Shared navigation uses spring or tween transitions.')
  if (['repeat', 'repeatType', 'repeatDelay'].some((key) => key in transition))
    throw new TypeError('A shared navigation flight plays once: remove repeat options.')
}

export function checkSharedNavigationOptions(options: SharedNavigationOptions) {
  if (!options || typeof options !== 'object' || Array.isArray(options))
    throw new TypeError('Shared navigation options must be an object.')
  const timeout = options.navigationTimeout
  if (timeout !== undefined && (!Number.isFinite(timeout) || timeout < 1 || timeout > 10_000))
    throw new RangeError('navigationTimeout must be between 1 and 10000 ms.')
  checkTransition(options.transition)
}

function checkRequest(request: SharedNavigationRequest) {
  if (!request || typeof request !== 'object')
    throw new TypeError('Shared navigation needs a request.')
  checkSharedTag(request.tag)
  if (typeof request.navigate !== 'function')
    throw new TypeError('Shared navigation needs a route callback.')
  checkTransition(request.transition)
}

const timers = globalThis as unknown as {
  setTimeout(callback: () => void, delay: number): unknown
  clearTimeout(handle: unknown): void
}

const refused = (value: unknown) => value === false || value instanceof Error

type Route = {
  invoked: boolean
  outcome: 'pending' | 'resolved' | 'rejected'
  value?: unknown
  done: Promise<void>
  run(options?: Readonly<{ animated: false }>): Promise<unknown>
}

function route(request: SharedNavigationRequest): Route {
  let started: Promise<unknown> | undefined
  let finish!: () => void
  const state: Route = {
    invoked: false,
    outcome: 'pending',
    done: new Promise<void>((resolve) => {
      finish = resolve
    }),
    run(options = { animated: false }) {
      if (started) return started
      state.invoked = true
      started = Promise.resolve().then(() => request.navigate(options))
      started.then(
        (value) => {
          state.outcome = 'resolved'
          state.value = value
          finish()
        },
        (error) => {
          state.outcome = 'rejected'
          state.value = error
          finish()
        },
      )
      return started
    },
  }
  return state
}

function settle(
  path: Route,
  status: SharedNavigationStatus,
  reason: string | undefined,
  error?: unknown,
): SharedNavigationResult {
  if (path.outcome === 'rejected')
    return {
      status: 'failed',
      reason: 'navigation-error',
      navigated: true,
      committed: false,
      error: path.value,
    }
  const committed = path.outcome === 'resolved' && !refused(path.value)
  const failure = error ?? (path.value instanceof Error ? path.value : undefined)
  return {
    status,
    ...(reason ? { reason } : {}),
    navigated: path.invoked,
    committed,
    ...(failure !== undefined ? { error: failure } : {}),
  }
}

/**
 * Wraps a renderer adapter. The route callback runs at most once. When the renderer cannot fly
 * (SSR, no native frame, missing source), the route still runs so the destination stays intact.
 */
export function createSharedNavigation(
  resolve: () => SharedNavigationAdapter | undefined,
  host?: SharedEntryHost,
): MavisSharedNavigation & { dispose(): void } {
  const entries = new Set<SharedNavigationEntry>()
  let disposed = false
  let current: { cancel(): void } | undefined
  const direct = (path: Route, reason: string): SharedNavigationFlight => ({
    finished: (async () => {
      await path.run().catch(() => {})
      return settle(path, 'unavailable', reason)
    })(),
    cancel() {},
  })
  return {
    get supported() {
      return !disposed && Boolean(resolve()?.supported)
    },
    get state() {
      return disposed ? 'disposed' : (resolve()?.state ?? 'idle')
    },
    entry(options) {
      if (!options || typeof options !== 'object')
        throw new TypeError('Shared navigation entry options are required.')
      checkSharedTag(options.tag)
      if (
        [options.canBegin, options.realize, options.onState].some(
          (callback) => callback !== undefined && typeof callback !== 'function',
        ) ||
        !options.region ||
        typeof options.region.onAvailable !== 'function' ||
        typeof options.back !== 'function' ||
        (options.axis !== undefined && !['x', 'y'].includes(options.axis)) ||
        (options.gesture !== undefined && !['region', 'photo'].includes(options.gesture)) ||
        (options.key !== undefined &&
          !(typeof options.key === 'string' && options.key.trim()) &&
          !(typeof options.key === 'number' && Number.isFinite(options.key))) ||
        (options.fallbackFocusId !== undefined &&
          (typeof options.fallbackFocusId !== 'string' || !options.fallbackFocusId.trim()))
      )
        throw new TypeError(
          'A shared navigation entry requires a detail region, return route and valid axis.',
        )
      if (disposed) throw new Error('Shared navigation is disposed.')
      let managed: SharedNavigationEntry
      const scoped = {
        ...options,
        onState(state: SharedNavigationEntry['state']) {
          if (state === 'disposed') entries.delete(managed)
          options.onState?.(state)
        },
      }
      const entry = resolve()?.entry?.(scoped) ?? directSharedEntry(scoped, host)
      managed = {
        get state() {
          return entry.state
        },
        open: (route) => entry.open(route),
        back: () => entry.back(),
        returnPhoto: (intent) => entry.returnPhoto(intent),
        cancel: () => entry.cancel(),
        dispose() {
          if (entries.delete(managed)) entry.dispose()
        },
      }
      entries.add(managed)
      return managed
    },
    navigate(request) {
      checkRequest(request)
      if (disposed || current)
        return {
          finished: Promise.resolve({
            status: 'unavailable',
            reason: disposed ? 'disposed' : 'busy',
            navigated: false,
            committed: false,
          }),
          cancel() {},
        }
      const path = route(request)
      const adapter = resolve()
      const raw = adapter?.supported
        ? adapter.navigate({
            tag: request.tag,
            transition: request.transition,
            navigate: (options) => path.run(options),
          })
        : undefined
      if (!raw) return direct(path, adapter?.supported ? 'no-frame' : 'unsupported')
      let cancelled = false
      const flight = {
        cancel: () => {
          cancelled = true
          raw.cancel()
        },
      }
      current = flight
      const finished = raw.finished
        .then(async (result): Promise<SharedNavigationResult> => {
          if (result.reason === 'busy')
            return { status: 'unavailable', reason: 'busy', navigated: false, committed: false }
          if (!path.invoked && !cancelled && result.status !== 'failed') {
            await path.run().catch(() => {})
            return settle(path, 'unavailable', result.reason ?? 'not-started')
          }
          if (path.invoked && path.outcome === 'pending' && result.status === 'cancelled') {
            let stop: unknown
            await Promise.race([
              path.done,
              new Promise<void>((resolve) => {
                stop = timers.setTimeout(resolve, 10_000)
              }),
            ])
            timers.clearTimeout(stop)
          }
          return settle(path, result.status as SharedNavigationStatus, result.reason, result.error)
        })
        .catch((error) => settle(path, 'failed', 'navigation-error', error))
        .finally(() => {
          if (current === flight) current = undefined
        })
      return { finished, cancel: flight.cancel }
    },
    cancel() {
      current?.cancel()
    },
    dispose() {
      if (disposed) return
      current?.cancel()
      for (const entry of entries) entry.dispose()
      disposed = true
    },
  }
}

export type SharedNavigationProvider = {
  navigation: MavisSharedNavigation
  /** Renderer registration for a mounted `sharedTag`; returns a release. */
  register(tag: string, target: unknown): () => void
}
