import type { ChoiceValue } from './choice.js'
import type { MotionRegion } from './experimental-regions.js'
import type { SharedNavigationRaw, SharedNavigationResult } from './shared-navigation.js'

export interface SharedEntrySignal {
  readonly aborted: boolean
  addEventListener(type: 'abort', listener: () => void, options?: { once?: boolean }): void
  removeEventListener(type: 'abort', listener: () => void): void
}

interface SharedEntryAbortController {
  readonly signal: SharedEntrySignal
  abort(): void
}

/** The timers and cancellation primitive supplied by each execution environment. */
export interface SharedEntryHost {
  AbortController: new () => SharedEntryAbortController
  setTimeout(callback: () => void, milliseconds: number): unknown
  clearTimeout(timer: unknown): void
}
const defaultHost = globalThis as unknown as SharedEntryHost

/** Pass these options through to the native router. The app decides when the route commits. */
export interface SharedEntryRouteOptions {
  animated?: boolean
  transition?: object
  signal: SharedEntrySignal
}
export type SharedEntryRoute = (options: SharedEntryRouteOptions) => unknown
export type SharedEntryState =
  'ready' | 'opening' | 'idle' | 'tracking' | 'returning' | 'returned' | 'disposed'
export interface SharedPhotoDismissal {
  readonly state: Readonly<{
    x: number
    y: number
    scale: number
    progress: number
    pending: boolean
  }>
  readonly velocity: number
  cancel(): boolean
  complete(): boolean
}

export interface SharedReturnContext {
  key: ChoiceValue
  tag: string
  signal: SharedEntrySignal
}
export interface SharedEntryOptions {
  tag: string
  /** A dedicated, non-editable detail surface that owns the return gesture. */
  region: MotionRegion
  axis?: 'x' | 'y'
  /** The zoomed image owns the gesture; return from its held dismissal. */
  gesture?: 'region' | 'photo'
  key?: ChoiceValue
  fallbackFocusId?: string
  canBegin?: () => boolean
  back: SharedEntryRoute
  /** Bring the tagged item back into the source list before resolving it. */
  realize?: (context: SharedReturnContext) => void | boolean | Promise<void | boolean>
  onState?: (state: SharedEntryState) => void
}
export interface SharedNavigationEntry {
  readonly state: SharedEntryState
  open(navigate: SharedEntryRoute): Promise<SharedNavigationResult>
  back(): void
  returnPhoto(intent: SharedPhotoDismissal): void
  cancel(): void
  dispose(): void
}

/** A visual result and router commitment are independent, especially for a missing snapshot. */
export async function openSharedEntry(
  run: (route: SharedEntryRoute) => Promise<SharedNavigationRaw>,
  navigate: SharedEntryRoute,
  timeout = 3000,
  host: SharedEntryHost = defaultHost,
): Promise<SharedNavigationResult> {
  let invoked = false
  let committed = false
  let pending: Promise<unknown> | undefined
  try {
    const result = await run((options) => {
      if (options.signal.aborted) return false
      return (pending ??= Promise.resolve().then(async () => {
        if (options.signal.aborted) return false
        invoked = true
        const value = await navigate(options)
        committed = value !== false && !(value instanceof Error)
        return committed
      }))
    })
    if (pending && result.navigated && result.reason !== 'navigation-timeout') {
      // A native Frame can finish presenting before its router resolves the guard/push promise.
      let timer: unknown
      try {
        await Promise.race([
          pending,
          new Promise<void>((resolve) => {
            timer = host.setTimeout(resolve, timeout)
          }),
        ])
      } finally {
        host.clearTimeout(timer)
      }
    }
    return {
      ...result,
      navigated: invoked,
      status: result.status as SharedNavigationResult['status'],
      committed,
    }
  } catch (error) {
    return { status: 'failed', reason: 'navigation-error', navigated: invoked, committed, error }
  }
}

/** SSR, an unmounted Frame and a renderer without snapshots still perform the requested route. */
export function directSharedEntry(
  options: SharedEntryOptions,
  host: SharedEntryHost = defaultHost,
  initial: 'ready' | 'idle' = 'ready',
): SharedNavigationEntry {
  let active: SharedEntryAbortController | undefined
  let state: SharedEntryState = initial
  const notify = (value: SharedEntryState) => {
    state = value
    options.onState?.(value)
  }
  function requestBack(intent?: SharedPhotoDismissal) {
    if (state !== 'idle' || options.canBegin?.() === false) {
      intent?.cancel()
      return
    }
    const operation = (active = new host.AbortController())
    const abort = () => {
      intent?.cancel()
    }
    operation.signal.addEventListener('abort', abort, { once: true })
    notify('returning')
    void Promise.resolve().then(async () => {
      try {
        if (operation.signal.aborted) return
        const result = await options.back({ animated: false, signal: operation.signal })
        if (operation.signal.aborted) return
        if (result === false || result instanceof Error) {
          intent?.cancel()
          notify('idle')
        } else {
          if (options.realize) {
            const resolution = new host.AbortController()
            const abort = () => resolution.abort()
            operation.signal.addEventListener('abort', abort, { once: true })
            const timeout = host.setTimeout(abort, 1500)
            try {
              // A failure to recover a presentation cannot reverse a committed route.
              await Promise.race([
                Promise.resolve()
                  .then(() =>
                    options.realize!({
                      key: options.key ?? options.tag,
                      tag: options.tag,
                      signal: resolution.signal,
                    }),
                  )
                  .catch(() => false),
                new Promise<void>((resolve) =>
                  resolution.signal.addEventListener('abort', resolve, { once: true }),
                ),
              ])
            } finally {
              host.clearTimeout(timeout)
              operation.signal.removeEventListener('abort', abort)
            }
          }
          if (operation.signal.aborted) return
          intent?.complete()
          notify('returned')
        }
      } catch {
        if (!operation.signal.aborted) {
          intent?.cancel()
          notify('idle')
        }
      } finally {
        operation.signal.removeEventListener('abort', abort)
      }
    })
  }
  return {
    get state() {
      return state
    },
    async open(navigate) {
      if (state !== 'ready')
        return { status: 'unavailable', reason: 'busy', navigated: false, committed: false }
      const operation = (active = new host.AbortController())
      notify('opening')
      const result = await openSharedEntry(
        async (route) => {
          const aborted = new Promise<void>((resolve) =>
            operation.signal.addEventListener('abort', () => resolve(), { once: true }),
          )
          await Promise.race([route({ animated: false, signal: operation.signal }), aborted])
          return {
            status: 'unavailable',
            reason: 'unsupported',
            navigated: !operation.signal.aborted,
          }
        },
        navigate,
        undefined,
        host,
      )
      if (operation.signal.aborted) return { ...result, status: 'cancelled', reason: 'cancelled' }
      active = undefined
      notify(result.committed ? 'idle' : 'ready')
      return result
    },
    back: () => requestBack(),
    returnPhoto: requestBack,
    cancel() {
      if (!active || state === 'disposed') return
      active.abort()
      active = undefined
      if (state === 'opening') notify('ready')
      else if (state === 'returning') notify('idle')
    },
    dispose() {
      if (state === 'disposed') return
      active?.abort()
      notify('disposed')
    },
  }
}
