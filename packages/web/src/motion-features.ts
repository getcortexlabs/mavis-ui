import type {
  MotionRegionAdapter,
  MotionSurfaceAdapter,
} from '@getcortexlabs/mavis-core/experimental'
import type { WebMotionScope, WebReadableValue, WebRuntime } from '@rafaelaugusto/jolt/web'

/** The declared surface a feature extends: its Jolt owner, element and shared bookkeeping. */
export interface WebSurfaceMotion {
  readonly runtime: WebRuntime
  readonly target: HTMLElement
  readonly owner: WebRuntime | WebMotionScope
  readonly enabled: () => boolean
  readonly sources: WeakMap<object, WebReadableValue>
  readonly refreshes: Map<object, () => void>
  readonly sections: Set<{ interrupt(properties: readonly string[]): void }>
  /** Section links release the channels that application motion takes over. */
  interrupt(properties: readonly string[]): void
  /** The element of an MText surface declared with plain text. */
  text(): HTMLElement
}

/** The declared region a feature extends, and the elements of its surfaces. */
export interface WebRegionMotion {
  readonly runtime: WebRuntime
  readonly target: HTMLElement
  resolve(surface: MotionSurfaceAdapter): HTMLElement
  steps<T>(items: readonly T[]): readonly unknown[]
}

/**
 * One Web motion capability, with the Jolt code it needs. A surface or region gets its methods
 * once the feature is installed: by a component module that uses it, by `createMavis()`, or by
 * the application through `createMavisServices({ motion })`.
 */
export interface WebMotionFeature {
  readonly name: string
  readonly prepare?: (runtime: WebRuntime) => void
  readonly requires?: readonly WebMotionFeature[]
  readonly surface?: (motion: WebSurfaceMotion) => Partial<MotionSurfaceAdapter>
  readonly region?: (motion: WebRegionMotion) => Partial<MotionRegionAdapter>
}

// The feature that provides each method. Only names: the code arrives with the feature.
const surfaceMethods = {
  motionValue: 'values',
  springValue: 'values',
  bind: 'values',
  map: 'values',
  mapColor: 'values',
  scalar: 'values',
  readVelocity: 'values',
  animateValue: 'values',
  stopValue: 'values',
  playbackProgress: 'values',
  drag: 'drag',
  pointerFollow: 'pointer',
  decay: 'decay',
  sensor: 'sensors',
  haptic: 'haptics',
  scrollLinked: 'scroll',
  scrollSection: 'scroll',
  particles: 'particles',
  confetti: 'particles',
  blur: 'blur',
  glass: 'glass',
  shape: 'shapes',
  drawing: 'drawing',
  gradientText: 'gradientText',
  animateText: 'text',
  rollTo: 'text',
  gradient: 'gradient',
  shimmer: 'loading',
  loader: 'loading',
  circular: 'circular',
  liquid: 'liquid',
  imageEffect: 'imageEffects',
  symbolEffect: 'symbolEffects',
  followKeyboard: 'keyboard',
} as const satisfies Partial<Record<keyof MotionSurfaceAdapter, string>>
const regionMethods = {
  animateLayout: 'layout',
  sharedLayout: 'sharedLayout',
  viewportEnter: 'viewport',
  timeline: 'timeline',
  seekableTimeline: 'timeline',
  states: 'states',
  reorder: 'reorder',
  scrollHeader: 'scrollHeader',
  physicsWorld: 'physics',
  onKeyboard: 'keyboard',
  diagnostics: 'diagnostics',
} as const satisfies Partial<Record<keyof MotionRegionAdapter, string>>
export type WebSurfaceFeatureMethods = Pick<
  Required<MotionSurfaceAdapter>,
  keyof typeof surfaceMethods
>
export type WebRegionFeatureMethods = Pick<
  Required<MotionRegionAdapter>,
  keyof typeof regionMethods
>

const installed = new Map<string, WebMotionFeature>()

/** Installing is idempotent; a feature stays installed for the document's lifetime. */
export function installMotionFeatures(features: readonly WebMotionFeature[]) {
  for (const feature of features) {
    if (installed.get(feature.name) === feature) continue
    installed.set(feature.name, feature)
    if (feature.requires) installMotionFeatures(feature.requires)
  }
}

/** Advanced application layers must be ready synchronously, even on first bind. */
const prepared = new WeakSet<WebRuntime>()
export function prepareMotionRuntime(runtime: WebRuntime) {
  const prepare = installed.get('engine')?.prepare
  if (prepare && !prepared.has(runtime)) {
    prepare(runtime)
    prepared.add(runtime)
  }
  return runtime
}

export function isMotionFeatureInstalled(name: string) {
  return installed.has(name)
}

function missing(name: string, method: string) {
  return new Error(
    `This motion calls ${method}(), which needs the Web motion feature "${name}". Import ${name} from '@getcortexlabs/mavis-web/motion' and pass it to createMavisServices({ motion: [${name}] }), or install Mavis with createMavis().`,
  )
}

/** Methods that run a feature's implementation, created the first time this surface uses it. */
function forward<M, A>(
  methods: readonly (readonly [string, string])[],
  motion: M,
  create: (feature: WebMotionFeature) => ((motion: M) => Partial<A>) | undefined,
) {
  const made = new Map<WebMotionFeature, Partial<A>>()
  const forwarded: Record<string, (...args: unknown[]) => unknown> = {}
  for (const [method, name] of methods)
    forwarded[method] = (...args) => {
      const feature =
        installed.get(name) ??
        (method === 'drag' && (args[0] as { value?: unknown })?.value
          ? installed.get('swipe')
          : undefined) ??
        (name === 'values' && method !== 'playbackProgress'
          ? installed.get('coreValues')
          : undefined)
      const factory = feature && create(feature)
      if (!feature || !factory) throw missing(name, method)
      let implementation = made.get(feature)
      if (!implementation) made.set(feature, (implementation = factory(motion)))
      return (implementation[method as keyof A] as (...args: unknown[]) => unknown)(...args)
    }
  return forwarded
}

const surfaceEntries = Object.entries(surfaceMethods)
const regionEntries = Object.entries(regionMethods)
export function surfaceFeatureMethods(motion: WebSurfaceMotion) {
  return forward<WebSurfaceMotion, MotionSurfaceAdapter>(
    surfaceEntries,
    motion,
    (feature) => feature.surface,
  ) as unknown as WebSurfaceFeatureMethods
}

export function regionFeatureMethods(motion: WebRegionMotion) {
  return forward<WebRegionMotion, MotionRegionAdapter>(
    regionEntries,
    motion,
    (feature) => feature.region,
  ) as unknown as WebRegionFeatureMethods
}
