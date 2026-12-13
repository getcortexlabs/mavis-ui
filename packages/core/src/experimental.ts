import {
  controlledMotionPlayback,
  motionPlaybackAdapter,
  type MotionControlledPlayback,
  type MotionValueOptions,
  type MotionDecayOptions,
} from './experimental-playback.js'
import { motionCleanupError } from './motion-errors.js'
import { validateSectionScroll, type SectionScrollOptions } from './section-scroll.js'
export { sectionScrollRange } from './section-scroll.js'
export { motionCleanupError } from './motion-errors.js'
export type { SectionScrollOptions, ScrollEdge } from './section-scroll.js'
export * from './experimental-playback.js'
export * from './experimental-scene.js'
export * from './experimental-effects.js'
export * from './experimental-collections.js'
export * from './experimental-surfaces.js'
export * from './experimental-platforms.js'
export * from './experimental-drawing.js'
export * from './shared-navigation.js'
export * from './gesture-relations.js'
import type { MotionGestureRelate } from './gesture-relations.js'
import {
  checkMotionDrawing,
  type MotionGlyphSurface,
  type MotionGlyphAdapter,
  type MotionSurfaceLifetime,
  type MotionSurfaceOptions,
  type MotionTextGradient,
} from './experimental-drawing.js'
export {
  motionPath,
  motionChannels,
  motionKeyframes,
  resolvePerspective,
  elevationMotion,
  type MotionPath,
  type MotionPathBounds,
  type MotionPathSegment,
  type MotionShadowValues,
} from './experimental-depth.js'
import { validateMotion, type MotionPath, type MotionShadowValues } from './experimental-depth.js'
import {
  mapGradientBindings,
  type MotionVisualSurface,
  type MotionVisualAdapter,
  type MotionGradient,
  type MotionCircular,
} from './experimental-effects.js'
/** Experimental, single-surface motion contract. No platform objects cross this boundary. */
import {
  regionState,
  validatePointer,
  type MotionRegion,
  type MotionRegionAdapter,
  type MotionPointerOptions,
  type MotionPointer,
  type MotionPointerAdapter,
} from './experimental-regions.js'
export * from './experimental-regions.js'
export * from './experimental-sensors.js'
export * from './experimental-haptics.js'
import {
  assertMotionHapticStyle,
  type MotionHapticResult,
  type MotionHapticStyle,
} from './experimental-haptics.js'
import {
  assertMotionSensorKind,
  checkMotionSensorSamples,
  motionSensorUnits,
  type MotionSensorReplay,
  type MotionSensorStatus,
} from './experimental-sensors.js'
import type {
  MotionSensor,
  MotionSensorKind,
  MotionSensorOptions,
  MotionSensorAdapter,
} from './experimental-sensors.js'
export type MotionPlanarValues = Partial<
  Record<'scale' | 'scaleX' | 'scaleY' | 'x' | 'y' | 'rotate' | 'opacity', number>
>
/** rotateX and rotateY read their projection from the nearest box that declares `perspective`. */
export type MotionValues = MotionPlanarValues & Partial<Record<'rotateX' | 'rotateY', number>>
/** Shadow channels animate one existing shadow where `supports('shadow')` is true. */
export type MotionPoseValues = MotionValues & MotionShadowValues
/** Region sequences, timelines and states take these numeric channels. */
export type MotionChannelFrames = {
  [K in keyof MotionValues]?: number | readonly (number | null)[]
}
export type MotionFrames = MotionChannelFrames & {
  [K in keyof MotionShadowValues]?: number | readonly (number | null)[]
} & {
  /** Owns x and y for the whole playback. */
  path?: MotionPath
  /** Faces the path's forward tangent, and then also owns rotate. */
  orient?: boolean
}
export type MotionEase = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut'
/** Plays again after the first play. Springs and tweens only: gravity lands once. */
export interface MotionRepeat {
  /** Extra plays after the first, 0–1000, or `Infinity` to loop until stopped. */
  repeat?: number
  /** `reverse` plays every other repeat backwards. Default `loop`. */
  repeatType?: 'loop' | 'reverse'
  /** Milliseconds held at the end before each repeat. The first play does not wait. */
  repeatDelay?: number
}
export type MotionOptions = (
  | ({
      type?: 'spring' | 'tween'
      duration?: number
      bounce?: number
      /** One easing, or one per segment between keyframes. */
      ease?: MotionEase | readonly MotionEase[]
      acceleration?: never
      restitution?: never
    } & MotionRepeat)
  | {
      type: 'gravity'
      acceleration?: number
      restitution?: number
      duration?: never
      bounce?: never
      ease?: never
      repeat?: never
      repeatType?: never
      repeatDelay?: never
    }
) & {
  velocity?: number
  delay?: number
  haptic?:
    | 'light'
    | 'medium'
    | 'heavy'
    | false
    | { style: 'light' | 'medium' | 'heavy'; times?: readonly number[] }
}
/** A transition that plays once: layout, shared layout, viewport entries, states and navigation. */
export type MotionOnce = MotionOptions & {
  repeat?: never
  repeatType?: never
  repeatDelay?: never
}

/**
 * Validates the portable repeat options before a renderer takes the playback. Jolt plays them:
 * Mavis never restarts a playback to make a loop.
 */
export function checkMotionRepeat(options: MotionOptions | undefined, endless = true) {
  if (!options) return
  const { repeat, repeatType, repeatDelay } = options as MotionRepeat
  if (repeat === undefined && repeatType === undefined && repeatDelay === undefined) return
  if (options.type === 'gravity')
    throw new TypeError(
      'Gravity lands once: remove repeat, repeatType and repeatDelay, or use a spring or tween.',
    )
  if (
    repeat !== undefined &&
    !(repeat === Infinity
      ? endless
      : typeof repeat === 'number' && Number.isInteger(repeat) && repeat >= 0 && repeat <= 1000)
  )
    throw new RangeError(
      endless
        ? 'repeat is 0–1000 extra plays, or Infinity to loop until stopped.'
        : 'repeat is 0–1000 extra plays here; this playback cannot loop endlessly.',
    )
  if (repeatType !== undefined && repeatType !== 'loop' && repeatType !== 'reverse')
    throw new TypeError("repeatType is 'loop' or 'reverse'.")
  if (
    repeatDelay !== undefined &&
    (typeof repeatDelay !== 'number' || !Number.isFinite(repeatDelay) || repeatDelay < 0)
  )
    throw new RangeError('repeatDelay is a finite number of milliseconds, zero or more.')
  if (repeat === Infinity && options.type !== 'spring' && options.duration === 0)
    throw new RangeError('An endless repeat needs a tween that takes time: duration above zero.')
}

export interface MotionPlayback {
  readonly finished: Promise<boolean>
  stop(): void
}
export interface MotionSurface extends MotionVisualSurface, MotionGlyphSurface {
  sensor(kind: MotionSensorKind, options?: MotionSensorOptions): MotionSensor
  /** Opt-in impact feedback on its own, outside an animation. See MotionHapticResult. */
  haptic(style: MotionHapticStyle): MotionHapticResult
  readonly available: boolean
  animate(values: MotionFrames, options?: MotionOptions): MotionControlledPlayback
  set(values: MotionPoseValues): MotionPlayback
  /** Runs once per mount/load. Its resources belong to that presentation. */
  onAvailable(setup: () => void | (() => void)): () => void
  /** A child owner, recreated on mount/load. Late work must use the supplied child. */
  use(setup: (motion: MotionSurface) => void | (() => void)): () => void
  pointerFollow(region: MotionRegion, options?: MotionPointerOptions): MotionPointer
  animateValue(
    value: MotionValue,
    frames: number | readonly (number | null)[],
    options?: MotionValueOptions,
  ): MotionControlledPlayback
  stopValue(value: MotionValue, options?: { layer?: string }): void
  playbackProgress(playback: MotionControlledPlayback): MotionReadable
  decay(
    velocity: { x?: number; y?: number },
    options?: MotionDecayOptions,
  ): MotionControlledPlayback
  motionValue(initial: number): MotionValue
  springValue(source: MotionReadable, options?: MotionSpringOptions): MotionSpring
  bind(values: MotionBindings): MotionBinding
  drag(options: MotionDragOptions): MotionDrag
  /** Re-read a supported size/pivot change without replacing this presentation. */
  refresh(): void
  scrollLinked(
    source: MotionScrollSource,
    frames: MotionScrollFrames,
    options: MotionScrollOptions,
  ): MotionScrollLink
  scrollSection(
    source: MotionScrollSource,
    section: MotionRegion,
    frames: MotionScrollFrames,
    options?: SectionScrollOptions,
  ): MotionScrollLink
}
export interface MotionBinding {
  readonly disposed: boolean
  dispose(): void
}
export interface MotionColor extends MotionBinding {
  get(): string
}
/** Jolt evaluates these operations. Angles use radians; velocity uses source units/second. */
export interface MotionScalarOperations {
  add(value: MotionReadable | number): MotionReadable
  sub(value: MotionReadable | number): MotionReadable
  mul(value: MotionReadable | number): MotionReadable
  div(value: MotionReadable | number): MotionReadable
  min(value: MotionReadable | number): MotionReadable
  max(value: MotionReadable | number): MotionReadable
  clamp(minimum: number, maximum: number): MotionReadable
  abs(): MotionReadable
  sin(): MotionReadable
  cos(): MotionReadable
  /** A first-derivative source. Its own velocity is zero, not estimated acceleration. */
  velocity(): MotionReadable
}
export type MotionScalarOperation = keyof MotionScalarOperations
export interface MotionReadable extends MotionBinding, MotionScalarOperations {
  get(): number
  /** Snapshot of the derivative; reading installs no subscription or frame loop. */
  getVelocity(): number
  to(
    input: readonly number[],
    output: readonly number[],
    options?: { clamp?: boolean },
  ): MotionReadable
  to(input: readonly number[], output: readonly string[]): MotionColor
}
export interface MotionValue extends MotionReadable {
  set(value: number): void
}
export interface MotionSpring extends MotionReadable {
  readonly moving: boolean
  readonly paused: boolean
  getVelocity(): number
  pause(): void
  resume(): void
  /** Holds the current position with zero velocity until resume(). */
  stop(): void
  /** Settles at the source's current value at once; a held follower stays held. */
  jump(): void
}
export interface MotionSpringOptions {
  stiffness?: number
  damping?: number
  mass?: number
  initial?: number
  restDelta?: number
  restSpeed?: number
}
export type MotionBindings = Partial<
  Record<keyof MotionValues | 'borderRadius' | 'borderWidth', MotionReadable>
> &
  Partial<Record<'backgroundColor' | 'borderColor' | 'color', MotionColor>>
export interface MotionDragOptions {
  axis: 'x' | 'y'
  bounds?: { left?: number; right?: number; top?: number; bottom?: number }
  snap?: { x?: readonly number[]; y?: readonly number[] }
  /** Resist beyond `bounds` and spring back instead of stopping hard. */
  rubberband?: boolean
  friction?: number
  /**
   * Lets a drag start on a button or link inside the dragged element once the pointer passes
   * the movement slop; that press is cancelled and its click is not delivered. A tap and
   * keyboard activation still reach the control, and editable fields never start a drag.
   * NativeScript already admits these presses.
   */
  fromPress?: boolean
  /**
   * Draws the surface where the platform predicts the finger is heading while it moves.
   * Move and release events, release velocity and snapping keep the real input. On the Web it
   * reads `PointerEvent.getPredictedEvents()`, which only Chromium fills; elsewhere the surface
   * follows the real pointer. On NativeScript, Android needs `androidx.input:input-motionprediction`.
   * Defaults to false.
   */
  predict?: boolean
  /**
   * Each input move while the drag is active. Use it only to set decoration on other surfaces;
   * it runs once per pointer or pan event, so it must not change application state.
   */
  onMove?: (event: { x: number; y: number; velocityX: number; velocityY: number }) => void
  onRelease?: (event: { x: number; y: number; velocityX: number; velocityY: number }) => void
}
export interface MotionDrag extends MotionBinding {
  readonly dragging: boolean
  pause(): void
  resume(): void
  cancel(): void
}

/** Renderer contracts. Values never expose their DOM/native target. */
export type MotionReadableAdapter = Pick<MotionReadable, 'get' | 'dispose'>
export type MotionValueAdapter = Pick<MotionValue, 'get' | 'set' | 'dispose'>
export type MotionSpringAdapter = Pick<
  MotionSpring,
  'get' | 'getVelocity' | 'dispose' | 'moving' | 'paused' | 'pause' | 'resume' | 'stop' | 'jump'
>
export type MotionDragAdapter = Omit<MotionDrag, 'disposed'> & {
  /** Opaque recognizer owner and the renderer's relation factory, for `relateMotionGestures`. */
  gesture?: object
  relate?: MotionGestureRelate
}
export interface MotionSurfaceAdapter
  extends Partial<MotionVisualAdapter>, Partial<MotionGlyphAdapter> {
  sensor?(kind: MotionSensorKind, options?: MotionSensorOptions): MotionSensorAdapter
  haptic?(style: MotionHapticStyle): MotionHapticResult
  /** The renderer borrows its host runtime and owns only this child's resources. */
  use?(setup: (adapter: MotionSurfaceAdapter) => () => void): () => void
  pointerFollow?(region: MotionRegionAdapter, options: MotionPointerOptions): MotionPointerAdapter
  animate(values: MotionFrames, options?: MotionOptions): MotionPlayback
  set(values: MotionPoseValues): MotionPlayback
  animateValue?(
    value: MotionValueAdapter,
    frames: number | readonly (number | null)[],
    options?: MotionValueOptions,
  ): MotionPlayback
  stopValue?(value: MotionValueAdapter, options?: { layer?: string }): void
  playbackProgress?(playback: MotionPlayback): Pick<MotionReadable, 'get' | 'dispose'>
  decay?(velocity: { x?: number; y?: number }, options?: MotionDecayOptions): MotionPlayback
  motionValue?(initial: number): MotionValueAdapter
  springValue?(source: MotionReadableAdapter, options?: MotionSpringOptions): MotionSpringAdapter
  scalar?(
    source: MotionReadableAdapter,
    operation: MotionScalarOperation,
    operand?: MotionReadableAdapter | number,
    maximum?: number,
  ): MotionReadableAdapter
  readVelocity?(source: MotionReadableAdapter): number
  bind?(values: {
    [K in keyof MotionBindings]?: Pick<NonNullable<MotionBindings[K]>, 'get' | 'dispose'>
  }): {
    dispose(): void
  }
  drag?(options: MotionDragOptions): MotionDragAdapter
  refresh?(): void
  scrollLinked?(
    source: MotionScrollAdapter,
    frames: MotionScrollFrames,
    options: MotionScrollOptions,
  ): Omit<MotionScrollLink, 'disposed'>
  scrollSection?(
    source: MotionScrollAdapter,
    section: MotionRegionAdapter,
    frames: MotionScrollFrames,
    options: SectionScrollOptions,
  ): Omit<MotionScrollLink, 'disposed'>
  mapColor?(
    source: Pick<MotionReadable, 'get' | 'dispose'>,
    input: readonly number[],
    output: readonly string[],
  ): Pick<MotionColor, 'get' | 'dispose'>
  map?(
    source: Pick<MotionReadable, 'get' | 'dispose'>,
    input: readonly number[],
    output: readonly number[],
    options?: { clamp?: boolean },
  ): Pick<MotionReadable, 'get' | 'dispose'>
}

/** CSS pixels on Web, device-independent pixels on NativeScript. Numeric links use the selected source axis. */
export type MotionScrollFrames = Partial<Record<keyof MotionPlanarValues, readonly number[]>>
export interface MotionScrollOptions {
  axis?: 'x' | 'y'
  range: readonly [number, number]
  execution?: 'auto' | 'scheduler'
}
export interface MotionScrollLink extends MotionBinding {
  readonly execution: 'scroll-timeline' | 'scheduler' | 'native' | 'released'
  refresh(): void
}
export interface MotionScrollSource {
  readonly available: boolean
  onAvailable(setup: () => void | (() => void)): () => void
  /** Re-read deep overflow changes not reported by layout/font observers. */
  refresh(): void
}
/** Renderer identity only. The actual scrolling node stays in the renderer's WeakMap. */
export interface MotionScrollAdapter {
  readonly kind: 'web' | 'native'
}
type ScrollState = {
  adapter: MotionScrollAdapter
  links: Set<MotionScrollLink>
  cleanup: Set<() => void>
}
const scrollSources = new WeakMap<MotionScrollSource, ScrollState | undefined>()
const scrollSetups = new WeakMap<MotionScrollSource, Set<() => void | (() => void)>>()
export function motionScrollAdapter(source: MotionScrollSource): MotionScrollAdapter {
  const state = scrollSources.get(source)
  if (!state) throw new Error('Scroll source is unavailable.')
  return state.adapter
}

export function createMotionScrollSource(): MotionScrollSource {
  const source: MotionScrollSource = {
    get available() {
      return Boolean(scrollSources.get(source))
    },
    refresh() {
      const state = scrollSources.get(source)
      if (!state) throw new Error('Scroll source is unavailable. Mount a scrolling MScreen first.')
      for (const link of state.links) if (!link.disposed) link.refresh()
    },
    onAvailable(setup) {
      let cleanup: (() => void) | undefined
      const invoke = () => {
        const result = setup()
        let ended = false
        cleanup = () => {
          if (ended) return
          ended = true
          result?.()
        }
        return cleanup
      }
      scrollSetups.get(source)!.add(invoke)
      const state = scrollSources.get(source)
      if (state) {
        try {
          state.cleanup.add(invoke())
        } catch (error) {
          scrollSetups.get(source)!.delete(invoke)
          throw error
        }
      }
      return () => {
        scrollSetups.get(source)!.delete(invoke)
        cleanup?.()
      }
    },
  }
  scrollSources.set(source, undefined)
  scrollSetups.set(source, new Set())
  return source
}

export function bindMotionScrollSource(
  source: MotionScrollSource,
  adapter: MotionScrollAdapter,
): () => void {
  if (!scrollSources.has(source)) throw new TypeError('Use createMotionScrollSource().')
  const clear = (state: ScrollState) => {
    if (scrollSources.get(source) === state) scrollSources.set(source, undefined)
    for (const link of [...state.links]) link.dispose()
    for (const cleanup of state.cleanup) cleanup()
    state.links.clear()
    state.cleanup.clear()
  }
  const previous = scrollSources.get(source)
  if (previous) clear(previous)
  const state: ScrollState = { adapter, links: new Set(), cleanup: new Set() }
  scrollSources.set(source, state)
  try {
    for (const setup of scrollSetups.get(source)!) {
      const cleanup = setup()
      if (cleanup) state.cleanup.add(cleanup)
    }
  } catch (error) {
    clear(state)
    throw error
  }
  return () => clear(state)
}

function validateScroll(frames: MotionScrollFrames, options: MotionScrollOptions) {
  if (options?.axis !== undefined && !['x', 'y'].includes(options.axis))
    throw new TypeError('Scroll axis must be x or y.')
  const range = options?.range
  if (
    !Array.isArray(range) ||
    range.length !== 2 ||
    !range.every(Number.isFinite) ||
    range[0] < 0 ||
    range[1] <= range[0] ||
    range[1] > 1e9
  )
    throw new RangeError('Scroll range must increase between 0 and 1e9 pixels/DIPs.')
  if (options.execution !== undefined && !['auto', 'scheduler'].includes(options.execution))
    throw new TypeError('Unsupported scroll execution.')
  const entries = Object.entries(frames)
  if (
    !entries.length ||
    entries.some(
      ([key, output]) =>
        !['x', 'y', 'rotate', 'scale', 'scaleX', 'scaleY', 'opacity'].includes(key) ||
        !Array.isArray(output) ||
        output.length < 2 ||
        output.length > 1024 ||
        !output.every(Number.isFinite),
    )
  )
    throw new TypeError('Scroll frames need numeric transform/opacity ranges.')
}

type Resource = { dispose(): void }
type DecorationKind = 'particles' | 'confetti'
type Binding = {
  adapter: MotionSurfaceAdapter
  active: Set<MotionPlayback>
  resources: Set<Resource>
  decorations?: Partial<Record<DecorationKind, MotionBinding>>
  cleanup: Set<() => void>
  valid: boolean
  context: object
  children: Set<MotionSurface>
}
function glassAmount(amount: number) {
  if (!Number.isFinite(amount) || amount < 0 || amount > 1)
    throw new RangeError('Glass amount must be between 0 and 1.')
}
function glassOptions(options: import('./experimental-surfaces.js').MotionGlassOptions = {}) {
  for (const key of Object.keys(options))
    if (!['amount', 'radius', 'tint', 'fallbackColor'].includes(key))
      throw new TypeError(`Unknown glass option "${key}".`)
  if (options.amount !== undefined) glassAmount(options.amount)
  if (
    options.radius !== undefined &&
    (!Number.isFinite(options.radius) || options.radius < 1 || options.radius > 64)
  )
    throw new RangeError('Glass radius must be between 1 and 64.')
  for (const key of ['tint', 'fallbackColor'] as const)
    if (options[key] !== undefined && (typeof options[key] !== 'string' || !options[key]!.trim()))
      throw new TypeError(`Glass ${key} must be a CSS colour string.`)
}
const bindings = new WeakMap<MotionSurface, Binding | undefined>()
/** Renderer bridge; the identity has no platform object in it. */
export function motionSurfaceAdapter(surface: MotionSurface): MotionSurfaceAdapter {
  const binding = bindings.get(surface)
  if (!binding?.valid) throw new Error('Motion surface is unavailable.')
  return binding.adapter
}
const setups = new WeakMap<MotionSurface, Set<() => void | (() => void)>>()
type ValueState = {
  binding: Binding
  raw: Pick<MotionReadable, 'get' | 'dispose'> | Pick<MotionColor, 'get' | 'dispose'>
  input: boolean
  numeric: boolean
  depth: number
  dependents: Set<Resource>
}
const values = new WeakMap<MotionReadable | MotionColor, ValueState>()
/** Renderer bridge for a declared, live, writable numeric scene input. */
export function motionSceneInput(
  value: MotionValue,
): import('./experimental-scene.js').MotionSceneInput {
  const state = values.get(value)
  if (
    !state?.binding.valid ||
    !state.input ||
    !state.numeric ||
    value.disposed ||
    !('set' in state.raw)
  )
    throw new TypeError('A scene needs a live writable value from a mounted motion surface.')
  return { owner: state.binding.adapter, value: state.raw as MotionValueAdapter }
}
const dependencies = new WeakMap<Resource, Set<Set<Resource>>>()
const playbackOwners = new WeakMap<MotionPlayback, Binding>()
/** Renderer bridge for development tools. Never register playback from a stale presentation. */
export function motionPlaybackSurfaceAdapter(handle: MotionPlayback): MotionSurfaceAdapter {
  const owner = playbackOwners.get(handle)
  if (!owner?.valid) throw new TypeError('Use live application-owned surface playback.')
  return owner.adapter
}
const rawResources = new WeakMap<object, object>()
const disposeHooks = new WeakMap<object, Set<() => void>>()
/** Renderer side: the adapter object behind a public motion resource. */
export function motionResourceAdapter<T extends object>(handle: object): T | undefined {
  return rawResources.get(handle) as T | undefined
}
/** Runs once when the public resource is disposed, including with its presentation. */
export function onMotionResourceDispose(handle: object, release: () => void): () => void {
  let hooks = disposeHooks.get(handle)
  if (!hooks) disposeHooks.set(handle, (hooks = new Set()))
  hooks.add(release)
  return () => hooks!.delete(release)
}
function depend(parent: ValueState, resource: Resource) {
  parent.dependents.add(resource)
  let groups = dependencies.get(resource)
  if (!groups) dependencies.set(resource, (groups = new Set()))
  groups.add(parent.dependents)
}

function own<T extends Resource>(binding: Binding, raw: T): T & MotionBinding {
  let disposed = false
  const handle = new Proxy(raw, {
    get(target, key) {
      if (key === 'disposed') return disposed || !binding.valid
      if (key === 'dispose')
        return () => {
          if (disposed) return
          disposed = true
          binding.resources.delete(handle)
          for (const group of dependencies.get(handle) ?? []) group.delete(handle)
          dependencies.delete(handle)
          const state = values.get(handle as unknown as MotionReadable)
          const errors: unknown[] = []
          const hooks = disposeHooks.get(handle)
          disposeHooks.delete(handle)
          for (const release of hooks ?? []) {
            try {
              release()
            } catch (error) {
              errors.push(error)
            }
          }
          for (const dependent of state?.dependents ?? []) {
            try {
              dependent.dispose()
            } catch (error) {
              errors.push(error)
            }
          }
          state?.dependents.clear()
          try {
            target.dispose()
          } catch (error) {
            errors.push(error)
          }
          if (errors.length) throw motionCleanupError(errors, 'Motion resource cleanup failed.')
        }
      if (disposed || !binding.valid) throw new Error('This motion resource is disposed.')
      const value = Reflect.get(target, key, target)
      return typeof value === 'function'
        ? (...args: unknown[]) => {
            if (disposed || !binding.valid) throw new Error('This motion resource is disposed.')
            return value.apply(target, args)
          }
        : value
    },
  }) as T & MotionBinding
  rawResources.set(handle, raw)
  binding.resources.add(handle)
  return handle
}

/** Jolt replaces the emitter of the same kind on a presentation. Release its public handle too. */
function ownDecoration(
  binding: Binding,
  kind: DecorationKind,
  raw: { supported: boolean; dispose(): void },
) {
  const slots = (binding.decorations ??= {})
  const handle = own(binding, raw)
  try {
    slots[kind]?.dispose()
  } catch (error) {
    handle.dispose()
    throw error
  }
  slots[kind] = handle
  onMotionResourceDispose(handle, () => {
    if (slots[kind] === handle) delete slots[kind]
  })
  return handle
}

function ownValue<T extends Pick<MotionReadable, 'get' | 'dispose'>>(
  binding: Binding,
  raw: T,
  input: boolean,
  parents: readonly ValueState[] = [],
): T & MotionReadable {
  const scalar = (
    operation: MotionScalarOperation,
    operand?: MotionReadable | number,
    maximum?: number,
  ) => {
    const state = values.get(value)!
    const dependencies = [state]
    let other: MotionReadableAdapter | number | undefined
    if (typeof operand === 'number') {
      if (!Number.isFinite(operand)) throw new RangeError('A scalar operand must be finite.')
      other = operand
    } else if (operand !== undefined) {
      const candidate = values.get(operand)
      if (
        !candidate?.numeric ||
        !candidate.binding.valid ||
        candidate.binding.context !== binding.context ||
        operand.disposed
      )
        throw new TypeError('Use a live numeric value from this surface and presentation.')
      other = candidate.raw as MotionReadableAdapter
      dependencies.push(candidate)
    } else if (['add', 'sub', 'mul', 'div', 'min', 'max', 'clamp'].includes(operation)) {
      throw new TypeError('A scalar operation needs an operand.')
    }
    if (
      operation === 'clamp' &&
      (typeof operand !== 'number' || !Number.isFinite(maximum) || operand > maximum!)
    )
      throw new RangeError('Scalar bounds must be finite and ordered.')
    if (dependencies.some((parent) => parent.depth >= 32))
      throw new RangeError('Motion values support at most 32 derived levels.')
    if (!binding.adapter.scalar) throw new Error('Combined motion values are unavailable.')
    return ownValue(
      binding,
      binding.adapter.scalar(raw, operation, other, maximum),
      false,
      dependencies,
    )
  }
  const mapped = Object.assign({}, raw, {
    add: (operand: MotionReadable | number) => scalar('add', operand),
    sub: (operand: MotionReadable | number) => scalar('sub', operand),
    mul: (operand: MotionReadable | number) => scalar('mul', operand),
    div: (operand: MotionReadable | number) => scalar('div', operand),
    min: (operand: MotionReadable | number) => scalar('min', operand),
    max: (operand: MotionReadable | number) => scalar('max', operand),
    clamp: (minimum: number, maximum: number) => scalar('clamp', minimum, maximum),
    abs: () => scalar('abs'),
    sin: () => scalar('sin'),
    cos: () => scalar('cos'),
    velocity: () => scalar('velocity'),
    getVelocity() {
      if (binding.adapter.readVelocity) return binding.adapter.readVelocity(raw)
      if ('getVelocity' in raw && typeof raw.getVelocity === 'function')
        return raw.getVelocity() as number
      throw new Error('Motion velocity is unavailable.')
    },
    to(
      input: readonly number[],
      output: readonly (number | string)[],
      options?: { clamp?: boolean },
    ) {
      const state = values.get(value)!
      if (state.depth >= 32)
        throw new RangeError('Motion mappings support at most 32 derived levels.')
      if (
        !Array.isArray(input) ||
        !Array.isArray(output) ||
        input.length < 2 ||
        input.length > 1024 ||
        input.length !== output.length ||
        !input.every(Number.isFinite) ||
        !(
          output.every(Number.isFinite) ||
          output.every(
            (value) => typeof value === 'string' && /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(value),
          )
        )
      )
        throw new TypeError(
          'A map needs 2–1024 finite input/output pairs of numbers or hex colors.',
        )
      if (
        options &&
        (Object.keys(options).some((key) => key !== 'clamp') ||
          (options.clamp !== undefined && typeof options.clamp !== 'boolean'))
      )
        throw new TypeError('Mapping options support only a boolean clamp.')
      if (typeof output[0] === 'string') {
        if (options) throw new TypeError('Color maps use clamped ranges without options.')
        if (!binding.adapter.mapColor) throw new Error('Color mappings are unavailable.')
        const rawColor = binding.adapter.mapColor(raw, input, output as readonly string[])
        const color = own(binding, rawColor)
        values.set(color, {
          binding,
          raw: rawColor,
          input: false,
          numeric: false,
          depth: state.depth + 1,
          dependents: new Set(),
        })
        depend(state, color)
        return color
      }
      if (!binding.adapter.map) throw new Error('Numeric mappings are unavailable.')
      return ownValue(
        binding,
        binding.adapter.map(raw, input, output as readonly number[], options),
        false,
        [state],
      )
    },
  })
  // Preserve getters such as moving/paused; Object.assign would snapshot them.
  const descriptors = Object.getOwnPropertyDescriptors(raw)
  for (const key of [
    'to',
    'getVelocity',
    'add',
    'sub',
    'mul',
    'div',
    'min',
    'max',
    'clamp',
    'abs',
    'sin',
    'cos',
    'velocity',
  ])
    delete (descriptors as Record<string, PropertyDescriptor>)[key]
  Object.defineProperties(mapped, descriptors)
  const value = own(binding, mapped) as T & MotionReadable
  values.set(value, {
    binding,
    raw,
    input,
    numeric: true,
    depth: parents.length ? Math.max(...parents.map((parent) => parent.depth)) + 1 : 0,
    dependents: new Set(),
  })
  for (const parent of parents) depend(parent, value)
  return value as T & MotionReadable
}

export function createMotionSurface(options: MotionSurfaceOptions = {}): MotionSurface {
  if (
    Object.keys(options).some((key) => key !== 'lifetime') ||
    (options.lifetime !== undefined &&
      options.lifetime !== 'presentation' &&
      options.lifetime !== 'retained')
  )
    throw new TypeError("A surface lifetime is 'presentation' or 'retained'.")
  // Validate the portable gravity contract before a renderer relinquishes scroll ownership.
  // Trajectory compilation, velocity inheritance and playback remain entirely in Jolt.
  const gravityFrames = (frames: readonly unknown[], options?: MotionOptions) => {
    if (options?.type !== 'gravity') return
    if (
      frames.length < 1 ||
      frames.length > 2 ||
      frames.some(
        (value, index) =>
          !(index === 0 && frames.length === 2 && value === null) &&
          (typeof value !== 'number' || !Number.isFinite(value)),
      )
    )
      throw new TypeError('Gravity needs one fixed numeric landing position.')
    if (
      options.acceleration !== undefined &&
      (!Number.isFinite(options.acceleration) || options.acceleration <= 0)
    )
      throw new RangeError('Gravity acceleration must be finite and positive.')
    if (
      options.restitution !== undefined &&
      (!Number.isFinite(options.restitution) || options.restitution < 0 || options.restitution >= 1)
    )
      throw new RangeError('Gravity restitution must be in [0, 1).')
    if (options.velocity !== undefined && !Number.isFinite(options.velocity))
      throw new RangeError('Gravity velocity must be finite.')
    if (
      options.duration !== undefined ||
      options.ease !== undefined ||
      options.bounce !== undefined
    )
      throw new TypeError('Gravity timing comes from physics.')
  }
  const current = () => {
    const binding = bindings.get(surface)
    if (!binding?.valid)
      throw new Error('Motion surface is unavailable. Wait for the component to mount/load.')
    return binding
  }
  const source = (value: MotionReadable | MotionColor, binding: Binding, input = false) => {
    const state = values.get(value)
    if (
      !state ||
      state.binding.context !== binding.context ||
      value.disposed ||
      (input && !state.input)
    )
      throw new TypeError('Use a live value from this surface and presentation.')
    return state
  }
  const run = (
    invoke: (adapter: MotionSurfaceAdapter) => MotionPlayback,
  ): MotionControlledPlayback => {
    const binding = current()
    const playback = invoke(binding.adapter)
    binding.active.add(playback)
    const forget = () => {
      binding.active.delete(playback)
    }
    void playback.finished.then(forget, forget)
    const handle = controlledMotionPlayback(playback, () => binding.valid)
    playbackOwners.set(handle, binding)
    return handle
  }
  const surface: MotionSurface = {
    get available() {
      return Boolean(bindings.get(surface)?.valid)
    },
    animate(values, options) {
      checkMotionRepeat(options)
      if (options?.type === 'gravity') {
        const keys = Object.keys(values)
        if (!keys.length || keys.some((key) => key !== 'x' && key !== 'y'))
          throw new TypeError('Gravity applies only to x/y or a numeric motion value.')
        for (const value of Object.values(values))
          gravityFrames(Array.isArray(value) ? value : [value], options)
      }
      const binding = current()
      validateMotion(values, true, () => binding.adapter.supports?.('shadow') ?? false)
      return run((adapter) => adapter.animate(values, options))
    },
    set(values) {
      const binding = current()
      validateMotion(values, false, () => binding.adapter.supports?.('shadow') ?? false)
      return run((adapter) => adapter.set(values))
    },
    supports: (effect) => current().adapter.supports?.(effect) ?? false,
    particles(options) {
      const binding = current()
      if (!binding.adapter.particles) throw new Error('Particles are unavailable.')
      return ownDecoration(binding, 'particles', binding.adapter.particles(options))
    },
    confetti(options) {
      const binding = current()
      if (!binding.adapter.confetti) throw new Error('Confetti is unavailable.')
      return ownDecoration(binding, 'confetti', binding.adapter.confetti(options))
    },
    blur(options) {
      const binding = current()
      if (!binding.adapter.blur) throw new Error('Blur is unavailable.')
      const raw = binding.adapter.blur(options)
      return own(binding, {
        animate: (amount: number, timing?: MotionOptions) => run(() => raw.animate(amount, timing)),
        set: (amount: number) => raw.set(amount),
        stop: () => raw.stop(),
        snapshot: () => raw.snapshot(),
        dispose: () => raw.dispose(),
      })
    },
    glass(options) {
      glassOptions(options)
      const binding = current()
      if (!binding.adapter.glass) throw new Error('Glass is unavailable.')
      const raw = binding.adapter.glass(options)
      return own(binding, {
        animate: (amount: number, timing?: MotionOptions) => {
          glassAmount(amount)
          return run(() => raw.animate(amount, timing))
        },
        set: (amount: number) => {
          glassAmount(amount)
          raw.set(amount)
        },
        stop: () => raw.stop(),
        snapshot: () => raw.snapshot(),
        dispose: () => raw.dispose(),
      })
    },
    shape(options) {
      const binding = current()
      if (!binding.adapter.shape) throw new Error('Shapes are unavailable.')
      const raw = binding.adapter.shape(options)
      return own(binding, {
        animate: (
          values: import('./experimental-surfaces.js').MotionShapeValues,
          timing?: MotionOptions,
        ) => run(() => raw.animate(values, timing)),
        set: (values: import('./experimental-surfaces.js').MotionShapeValues) => raw.set(values),
        stop: () => raw.stop(),
        get suspended() {
          return raw.suspended
        },
        suspend: () => raw.suspend(),
        resume: () => raw.resume(),
        dispose: () => raw.dispose(),
      })
    },
    gradientText(options) {
      const binding = current()
      if (!binding.adapter.gradientText) throw new Error('Text gradients are unavailable.')
      if (
        !Array.isArray(options?.colors) ||
        options.colors.length < 2 ||
        options.colors.length > 8 ||
        options.colors.some((color) => typeof color !== 'string')
      )
        throw new TypeError('A text gradient needs two to eight colors.')
      const raw = binding.adapter.gradientText(options)
      return own<Omit<MotionTextGradient, 'disposed'>>(binding, {
        get supported() {
          return raw.supported
        },
        get suspended() {
          return raw.suspended
        },
        play: (timing) => run(() => raw.play(timing)),
        stop: () => raw.stop(),
        suspend: () => raw.suspend(),
        resume: () => raw.resume(),
        refresh: () => raw.refresh(),
        dispose: () => raw.dispose(),
      })
    },
    drawing(options) {
      const binding = current()
      if (!binding.adapter.drawing) throw new Error('Drawings are unavailable.')
      checkMotionDrawing(options)
      const raw = binding.adapter.drawing(options)
      return own(binding, {
        get suspended() {
          return raw.suspended
        },
        set(values: import('./experimental-drawing.js').MotionDrawingValues) {
          checkMotionDrawing(values)
          raw.set(values)
        },
        update(items: readonly import('./experimental-drawing.js').MotionDrawingItem[]) {
          checkMotionDrawing({ items })
          raw.update(items)
        },
        snapshot: () => raw.snapshot(),
        suspend: () => raw.suspend(),
        resume: () => raw.resume(),
        dispose: () => raw.dispose(),
      })
    },
    liquid(options) {
      const binding = current()
      if (!binding.adapter.liquid) throw new Error('Liquid images are unavailable.')
      return own(binding, binding.adapter.liquid(options))
    },
    async imageEffect(name, options) {
      const binding = current()
      if (!binding.adapter.imageEffect) throw new Error('Image effects are unavailable.')
      const raw = await binding.adapter.imageEffect(name, options, () => binding.valid)
      if (!binding.valid) {
        raw.stop()
        throw new Error('Image presentation changed while preparing the effect.')
      }
      const control = run(() => raw)
      // Keep the controlled playback accessors live while adding image-specific controls.
      return Object.defineProperties(control, {
        reverse: {
          value: () => {
            if (!binding.valid) throw new Error('Image presentation is disposed.')
            ;(raw as MotionPlayback & { reverse(): void }).reverse()
          },
        },
        finish: {
          value: () => {
            if (!binding.valid) throw new Error('Image presentation is disposed.')
            ;(raw as MotionPlayback & { finish(): void }).finish()
          },
        },
      }) as import('./experimental-surfaces.js').MotionImagePlayback
    },
    symbolEffect: (name, options) =>
      run((adapter) => {
        if (!adapter.symbolEffect) throw new Error('Icon effects are unavailable.')
        return adapter.symbolEffect(name, options)
      }),
    followKeyboard(options) {
      const binding = current()
      if (!binding.adapter.followKeyboard) throw new Error('Keyboard following is unavailable.')
      if (options?.offset !== undefined && (!Number.isFinite(options.offset) || options.offset < 0))
        throw new RangeError('Keyboard offset must be finite and nonnegative.')
      return own(binding, binding.adapter.followKeyboard(options))
    },
    gradient(options) {
      const binding = current()
      if (!binding.adapter.gradient) throw new Error('Gradients are unavailable.')
      const raw = binding.adapter.gradient(options)
      const children = new Set<MotionBinding>()
      return own<Omit<MotionGradient, 'disposed'>>(binding, {
        type: raw.type,
        get suspended() {
          return raw.suspended
        },
        animate: (values, options) => {
          checkMotionRepeat(options)
          return run(() => raw.animate(values, options))
        },
        set: (values) => raw.set(values),
        stop: () => raw.stop(),
        suspend: () => raw.suspend(),
        resume: () => raw.resume(),
        bind(input) {
          const parents = new Set<ValueState>()
          const unwrap = (value: MotionReadable | MotionColor) => {
            const state = source(value, binding)
            parents.add(state)
            return state.raw
          }
          const values = mapGradientBindings(
            input,
            (value) => unwrap(value) as Pick<MotionReadable, 'get' | 'dispose'>,
            (value) => unwrap(value) as Pick<MotionColor, 'get' | 'dispose'>,
          )
          const linked = raw.bind(values)
          const handle = own(binding, {
            dispose() {
              children.delete(handle)
              linked.dispose()
            },
          })
          children.add(handle)
          for (const parent of parents) depend(parent, handle)
          return handle
        },
        dispose() {
          for (const child of [...children]) child.dispose()
          raw.dispose()
        },
      })
    },
    shimmer(options) {
      const binding = current()
      if (!binding.adapter.shimmer) throw new Error('Shimmer is unavailable.')
      return own(binding, binding.adapter.shimmer(options))
    },
    loader(options) {
      const binding = current()
      if (!binding.adapter.loader) throw new Error('Loaders are unavailable.')
      return own(binding, binding.adapter.loader(options))
    },
    circular() {
      const binding = current()
      if (!binding.adapter.circular) throw new Error('Circular visibility is unavailable.')
      const raw = binding.adapter.circular()
      return own<Omit<MotionCircular, 'disposed'>>(binding, {
        supported: raw.supported,
        reveal: (options) => run(() => raw.reveal(options)),
        conceal: (options) => run(() => raw.conceal(options)),
        dispose: () => raw.dispose(),
      })
    },
    animateText: (options) =>
      run((adapter) => {
        if (!adapter.animateText) throw new Error('Text entrance is unavailable.')
        return adapter.animateText(options)
      }),
    rollTo: (value, options) =>
      run((adapter) => {
        if (!adapter.rollTo) throw new Error('Rolling text is unavailable.')
        return adapter.rollTo(value, options)
      }),
    use(setup) {
      return surface.onAvailable(() => {
        const binding = current()
        const start = (adapter: MotionSurfaceAdapter) => {
          const child = createMotionSurface()
          const unbind = bindMotionSurface(child, adapter, binding.context)
          binding.children.add(child)
          let cleanup: void | (() => void)
          try {
            cleanup = setup(child)
            if (cleanup !== undefined && typeof cleanup !== 'function')
              throw new TypeError('Motion setup must return a cleanup function, not a promise.')
          } catch (error) {
            binding.children.delete(child)
            unbind()
            throw error
          }
          return () => {
            binding.children.delete(child)
            try {
              cleanup?.()
            } finally {
              unbind()
            }
          }
        }
        return binding.adapter.use?.(start) ?? start(binding.adapter)
      })
    },
    haptic(style) {
      assertMotionHapticStyle(style)
      const binding = current()
      return binding.adapter.haptic?.(style) ?? { backend: 'none', status: 'unavailable' }
    },
    sensor(kind, options) {
      assertMotionSensorKind(kind)
      const binding = current()
      if (!binding.adapter.sensor) throw new Error('Sensor input is unavailable.')
      const replays = new Set<MotionSensorReplay>()
      let disposed = false,
        reported: MotionSensorStatus | undefined
      // A renderer can call a synthetic replay "active"; applications are told it is a replay.
      const shown = (status: MotionSensorStatus): MotionSensorStatus =>
        disposed ? 'disposed' : replays.size && status === 'active' ? 'replaying' : status
      const report = (status: MotionSensorStatus) => {
        const next = shown(status)
        if (next === reported) return
        reported = next
        options?.onStatus?.(next)
      }
      const raw = binding.adapter.sensor(kind, { ...options, onStatus: report })
      const values: MotionReadable[] = []
      const wrap = (value: Pick<MotionValueAdapter, 'get' | 'dispose'>) => {
        const result = ownValue(binding, value, false)
        values.push(result)
        return result
      }
      const x = wrap(raw.x),
        y = wrap(raw.y),
        z = wrap(raw.z)
      const quaternion = raw.quaternion && {
        x: wrap(raw.quaternion.x),
        y: wrap(raw.quaternion.y),
        z: wrap(raw.quaternion.z),
        w: wrap(raw.quaternion.w),
      }
      const assert = () => {
        if (disposed || !binding.valid) throw new Error('Sensor presentation is disposed.')
      }
      const control: Omit<MotionSensor, 'disposed'> = {
        kind: raw.kind,
        unit: motionSensorUnits[raw.kind],
        x,
        y,
        z,
        quaternion,
        get status() {
          return shown(raw.status)
        },
        get available() {
          return !disposed && raw.available
        },
        get paused() {
          return raw.paused
        },
        pause() {
          assert()
          raw.pause()
        },
        resume() {
          assert()
          raw.resume()
        },
        recenter() {
          assert()
          raw.recenter()
        },
        async requestPermission() {
          assert()
          const result = await raw.requestPermission()
          return disposed || !binding.valid ? ('unavailable' as const) : result
        },
        snapshot: () => {
          const snapshot = raw.snapshot()
          return {
            ...snapshot,
            status: shown(snapshot.status),
            unit: motionSensorUnits[raw.kind],
            sampleSource:
              snapshot.sampleSource ??
              (snapshot.backend === 'replay'
                ? ('replay' as const)
                : snapshot.samples > 0
                  ? ('device' as const)
                  : ('none' as const)),
          }
        },
        replay(samples, options) {
          assert()
          checkMotionSensorSamples(raw.kind, samples, options)
          const handle = raw.replay(samples, options)
          replays.add(handle)
          report(raw.status)
          const forget = () => {
            replays.delete(handle)
            if (!disposed) report(raw.status)
          }
          void handle.finished.then(forget, forget)
          return handle
        },
        dispose() {
          disposed = true
          for (const replay of replays) replay.stop()
          replays.clear()
          for (const value of values) value.dispose()
          raw.dispose()
        },
      }
      return own(binding, control)
    },
    pointerFollow(region, options = {}) {
      const binding = current()
      validatePointer(options)
      const state = regionState(region)
      if (!binding.adapter.pointerFollow) throw new Error('Pointer input is unavailable.')
      const raw = binding.adapter.pointerFollow(state.adapter, options)
      const x = ownValue(binding, raw.x, false)
      const y = ownValue(binding, raw.y, false)
      const presence = ownValue(binding, raw.presence, false)
      const control = own(binding, {
        x,
        y,
        presence,
        // Hover can become available after the native view loads.
        get execution() {
          return raw.execution
        },
        get available() {
          return raw.available
        },
        get active() {
          return raw.active
        },
        update: (state: { disabled: boolean }) => raw.update(state),
        refresh: () => raw.refresh(),
        dispose() {
          state.resources.delete(control)
          x.dispose()
          y.dispose()
          presence.dispose()
          raw.dispose()
        },
      })
      state.resources.add(control)
      return control
    },
    onAvailable(setup) {
      let cleanup: (() => void) | undefined
      const invoke = () => {
        const binding = current()
        const before = new Set(binding.resources)
        const active = new Set(binding.active)
        let release: void | (() => void)
        try {
          release = setup()
        } catch (error) {
          for (const resource of [...binding.resources].reverse())
            if (!before.has(resource)) resource.dispose()
          for (const handle of binding.active) if (!active.has(handle)) handle.stop()
          throw error
        }
        const resources = [...binding.resources].filter((resource) => !before.has(resource))
        const playback = [...binding.active].filter((handle) => !active.has(handle))
        let disposed = false
        cleanup = () => {
          if (disposed) return
          disposed = true
          binding.cleanup.delete(cleanup!)
          const errors: unknown[] = []
          for (const dispose of [
            () => release?.(),
            ...resources.reverse().map((resource) => () => resource.dispose()),
            ...playback.map((handle) => () => {
              if (binding.active.has(handle)) handle.stop()
            }),
          ]) {
            try {
              dispose()
            } catch (error) {
              errors.push(error)
            }
          }
          cleanup = undefined
          if (errors.length) throw motionCleanupError(errors, 'Motion setup cleanup failed.')
        }
        binding.cleanup.add(cleanup)
        return cleanup
      }
      setups.get(surface)!.add(invoke)
      if (surface.available) {
        try {
          invoke()
        } catch (error) {
          setups.get(surface)!.delete(invoke)
          throw error
        }
      }
      return () => {
        setups.get(surface)!.delete(invoke)
        cleanup?.()
        cleanup = undefined
      }
    },
    animateValue(value, frames, options) {
      checkMotionRepeat(options)
      gravityFrames(Array.isArray(frames) ? frames : [frames], options)
      const binding = current()
      const parent = source(value, binding, true)
      if (!binding.adapter.animateValue) throw new Error('Scalar playback is unavailable.')
      const handle = run((adapter) =>
        adapter.animateValue!(parent.raw as MotionValueAdapter, frames, options),
      )
      const dependent = { dispose: () => handle.stop() }
      depend(parent, dependent)
      const forget = () => {
        parent.dependents.delete(dependent)
        dependencies.delete(dependent)
      }
      void handle.finished.then(forget, forget)
      return handle
    },
    stopValue(value, options) {
      const binding = current()
      const parent = source(value, binding, true)
      if (!binding.adapter.stopValue) throw new Error('Scalar playback is unavailable.')
      binding.adapter.stopValue(parent.raw as MotionValueAdapter, options)
    },
    playbackProgress(playback) {
      const binding = current()
      const owner = playbackOwners.get(playback)
      if (!owner?.valid || owner.context !== binding.context)
        throw new TypeError('Use playback from this surface and presentation.')
      if (!binding.adapter.playbackProgress) throw new Error('Playback progress is unavailable.')
      return ownValue(
        binding,
        binding.adapter.playbackProgress(motionPlaybackAdapter(playback)),
        false,
      )
    },
    decay(velocity, options) {
      return run((adapter) => {
        if (!adapter.decay) throw new Error('Decay playback is unavailable.')
        return adapter.decay(velocity, options)
      })
    },
    motionValue(initial) {
      const binding = current()
      if (!binding.adapter.motionValue) throw new Error('Continuous motion is unavailable.')
      const raw = binding.adapter.motionValue(initial)
      return ownValue(binding, raw, true)
    },
    springValue(input, options) {
      const binding = current()
      const parent = source(input, binding)
      if (!parent.numeric) throw new TypeError('A spring needs a live numeric value.')
      if (!binding.adapter.springValue) throw new Error('Continuous motion is unavailable.')
      const raw = binding.adapter.springValue(parent.raw as MotionReadableAdapter, options)
      return ownValue(binding, raw, false, [parent]) as MotionSpring
    },
    bind(input) {
      const binding = current()
      const entries = Object.entries(input).map(
        ([key, value]) => [key, source(value, binding)] as const,
      )
      if (!binding.adapter.bind) throw new Error('Continuous motion is unavailable.')
      const handle = own(
        binding,
        binding.adapter.bind(Object.fromEntries(entries.map(([key, state]) => [key, state.raw]))),
      )
      for (const [, state] of entries) depend(state, handle)
      return handle
    },
    scrollSection(source, section, frames, options = {}) {
      const binding = current()
      const scroll = scrollSources.get(source)
      if (!scroll) throw new Error('Scroll source is unavailable.')
      const region = regionState(section)
      validateScroll(frames, { range: [0, 1] })
      validateSectionScroll(options)
      if (!binding.adapter.scrollSection) throw new Error('Section scroll motion is unavailable.')
      const raw = binding.adapter.scrollSection(scroll.adapter, region.adapter, frames, options)
      const resource = { dispose: () => link.dispose() }
      const link = own(binding, {
        get execution() {
          return raw.execution
        },
        refresh: () => raw.refresh(),
        dispose() {
          scroll.links.delete(link)
          region.resources.delete(resource)
          raw.dispose()
        },
      })
      scroll.links.add(link)
      region.resources.add(resource)
      return link
    },
    scrollLinked(source, frames, options) {
      const binding = current()
      const state = scrollSources.get(source)
      if (!state) throw new Error('Scroll source is unavailable.')
      validateScroll(frames, options)
      if (!binding.adapter.scrollLinked) throw new Error('Scroll motion is unavailable.')
      const raw = binding.adapter.scrollLinked(state.adapter, frames, options)
      const link = own(binding, {
        get execution() {
          return raw.execution
        },
        refresh: () => raw.refresh(),
        dispose() {
          state.links.delete(link)
          raw.dispose()
        },
      })
      state.links.add(link)
      return link
    },
    refresh() {
      current().adapter.refresh?.()
    },
    drag(options) {
      const binding = current()
      if (!binding.adapter.drag) throw new Error('Drag input is unavailable.')
      return own(binding, binding.adapter.drag(options))
    },
  }
  bindings.set(surface, undefined)
  setups.set(surface, new Set())
  lifetimes.set(surface, options.lifetime ?? 'presentation')
  replacements.set(surface, (effect) =>
    run((adapter) => {
      if (!adapter.symbolEffect) throw new Error('Icon effects are unavailable.')
      return adapter.symbolEffect(effect as never)
    }),
  )
  return surface
}

const lifetimes = new WeakMap<MotionSurface, MotionSurfaceLifetime>()
const replacements = new WeakMap<MotionSurface, (effect: object) => MotionControlledPlayback>()
/**
 * Renderer bridge for MIcon: plays a symbol replacement whose artwork the renderer built
 * (a detached icon element on Web, a `sys://` symbol on iOS). The icon name stays app-owned.
 */
export function replaceMotionSymbol(
  surface: MotionSurface,
  effect: { replace: unknown },
): MotionControlledPlayback {
  const replace = replacements.get(surface)
  if (!replace) throw new TypeError('Use createMotionSurface() to declare a surface.')
  return replace(effect)
}
/** Renderer bridge: whether a cached view keeps this surface's resources. */
export function motionSurfaceLifetime(surface: MotionSurface): MotionSurfaceLifetime {
  return lifetimes.get(surface) ?? 'presentation'
}
type Suspendable = { suspended: boolean; suspend(): void; resume(): void }
const held = new WeakMap<object, Set<Suspendable>>()
const suspendable = (resource: object): resource is Suspendable =>
  typeof (resource as Partial<Suspendable>).suspend === 'function' &&
  typeof (resource as Partial<Suspendable>).resume === 'function'
/**
 * Renderer bridge for a retained surface whose view left (KeepAlive, a covered page).
 * Pauses its live resources; one the application had already paused stays paused.
 */
export function suspendMotionSurface(surface: MotionSurface) {
  const binding = bindings.get(surface)
  if (!binding?.valid) return
  const paused = held.get(binding) ?? new Set<Suspendable>()
  held.set(binding, paused)
  for (const resource of binding.resources)
    if (suspendable(resource) && !resource.suspended) {
      resource.suspend()
      paused.add(resource)
    }
  for (const child of binding.children) suspendMotionSurface(child)
}
/** Resumes only what suspendMotionSurface paused, and only while it is still alive. */
export function resumeMotionSurface(surface: MotionSurface) {
  const binding = bindings.get(surface)
  if (!binding?.valid) return
  const paused = held.get(binding)
  held.delete(binding)
  for (const resource of paused ?? [])
    if (binding.resources.has(resource as never)) resource.resume()
  for (const child of binding.children) resumeMotionSurface(child)
}

/** Renderer-only binding. Replacement invalidates old handles before exposing the new surface. */
export function bindMotionSurface(
  surface: MotionSurface,
  adapter: MotionSurfaceAdapter,
  context: object = {},
): () => void {
  if (!bindings.has(surface)) throw new TypeError('Use createMotionSurface() to declare a surface.')
  const invalidate = (binding: Binding) => {
    binding.valid = false
    const errors: unknown[] = []
    for (const cleanup of [...binding.cleanup].reverse()) {
      try {
        cleanup()
      } catch (error) {
        errors.push(error)
      }
    }
    binding.cleanup.clear()
    for (const playback of binding.active) {
      try {
        playback.stop()
      } catch (error) {
        errors.push(error)
      }
    }
    binding.active.clear()
    for (const resource of [...binding.resources].reverse()) {
      try {
        resource.dispose()
      } catch (error) {
        errors.push(error)
      }
    }
    binding.resources.clear()
    if (errors.length) throw motionCleanupError(errors, 'Motion cleanup failed.')
  }
  const previous = bindings.get(surface)
  if (previous) invalidate(previous)
  const binding: Binding = {
    adapter,
    active: new Set(),
    resources: new Set(),
    cleanup: new Set(),
    valid: true,
    context,
    children: new Set(),
  }
  bindings.set(surface, binding)
  try {
    // A setup can register a child while the surface is already available. That
    // child starts immediately; a live Set iteration would run it a second time.
    for (const setup of [...setups.get(surface)!]) {
      setup()
    }
  } catch (error) {
    invalidate(binding)
    throw error
  }
  return () => {
    if (!binding.valid) return
    invalidate(binding)
    if (bindings.get(surface) === binding) bindings.set(surface, undefined)
  }
}
