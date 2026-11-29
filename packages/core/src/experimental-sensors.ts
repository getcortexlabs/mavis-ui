import type { MotionBinding, MotionReadable, MotionValueAdapter } from './experimental.js'

/**
 * rotation: relative radians plus a Hamilton quaternion. gravity: downward m/s².
 * acceleration: proper acceleration (a resting, face-up phone reads z ≈ +9.81 m/s²).
 * linearAcceleration: acceleration without gravity. gyroscope: angular velocity in rad/s.
 * magneticField: field vector in µT, not a compass heading.
 */
export const motionSensorKinds = Object.freeze([
  'rotation',
  'gravity',
  'acceleration',
  'linearAcceleration',
  'gyroscope',
  'magneticField',
] as const)
export type MotionSensorKind = (typeof motionSensorKinds)[number]
export type MotionSensorUnit = 'rad' | 'm/s²' | 'rad/s' | 'µT'
export const motionSensorUnits: Readonly<Record<MotionSensorKind, MotionSensorUnit>> =
  Object.freeze({
    rotation: 'rad',
    gravity: 'm/s²',
    acceleration: 'm/s²',
    linearAcceleration: 'm/s²',
    gyroscope: 'rad/s',
    magneticField: 'µT',
  })
export type MotionSensorStatus =
  | 'idle'
  | 'permission-required'
  | 'starting'
  | 'active'
  | 'paused'
  | 'unavailable'
  | 'denied'
  | 'error'
  | 'replaying'
  | 'disposed'
export interface MotionSensorOptions {
  interval?: number | 'auto'
  coordinates?: 'device' | 'interface'
  reducedMotion?: 'pause' | 'continue'
  onStatus?: (status: MotionSensorStatus) => void
}
export interface MotionSensorSnapshot {
  status: MotionSensorStatus
  available: boolean
  timestamp: number | null
  samples: number
  values: number[]
  /** `replay` means Jolt is playing synthetic samples; it never proves hardware availability. */
  backend: 'native' | 'device-orientation' | 'device-motion' | 'replay' | 'none'
  unit: MotionSensorUnit
  /** Where the retained values came from. A replay is never reported as a device reading. */
  sampleSource: 'device' | 'replay' | 'none'
  reason?: string
}
/** Canonical, explicitly synthetic input: 2 to 10000 samples, relative milliseconds, ascending. */
export interface MotionSensorSample {
  time: number
  /** Quaternion xyzw for rotation; device-coordinate xyz for the vector kinds. */
  values: readonly number[]
  /** Interface rotation in degrees when the sample was taken. */
  orientation?: 0 | 90 | 180 | 270
}
export interface MotionSensorReplayOptions {
  /** Web only: nothing plays until `advanceTo`. NativeScript replays on its own clock. */
  manual?: boolean
}
export interface MotionSensorReplay {
  readonly finished: Promise<boolean>
  readonly paused: boolean
  readonly time: number
  readonly duration: number
  advanceTo(milliseconds: number): void
  pause(): void
  play(): void
  stop(): void
}
export interface MotionSensor<T = MotionReadable> extends MotionBinding {
  readonly kind: MotionSensorKind
  readonly unit: MotionSensorUnit
  readonly status: MotionSensorStatus
  readonly available: boolean
  readonly paused: boolean
  readonly x: T
  readonly y: T
  readonly z: T
  /** Only rotation provides a Hamilton quaternion (xyzw) and recenter. */
  readonly quaternion?: Readonly<{ x: T; y: T; z: T; w: T }>
  recenter(): void
  /** Web may prompt. Native returns not-required, which is not availability. */
  requestPermission(): Promise<'granted' | 'denied' | 'unavailable' | 'not-required'>
  snapshot(): MotionSensorSnapshot
  pause(): void
  resume(): void
  /**
   * Plays synthetic samples through this sensor only; other sensors keep their device input.
   * It grants no permission and never makes the sensor report hardware availability.
   */
  replay(
    samples: readonly MotionSensorSample[],
    options?: MotionSensorReplayOptions,
  ): MotionSensorReplay
}
export type MotionSensorAdapter = Omit<
  MotionSensor<Pick<MotionValueAdapter, 'get' | 'dispose'>>,
  'disposed' | 'unit' | 'snapshot'
> & {
  snapshot(): Omit<MotionSensorSnapshot, 'unit' | 'sampleSource'> &
    Partial<Pick<MotionSensorSnapshot, 'sampleSource'>>
}

export function assertMotionSensorKind(kind: unknown): asserts kind is MotionSensorKind {
  if (!motionSensorKinds.includes(kind as MotionSensorKind))
    throw new TypeError(`Unknown sensor kind. Use ${motionSensorKinds.join(', ')}.`)
}

export function checkMotionSensorSamples(
  kind: MotionSensorKind,
  samples: readonly MotionSensorSample[],
  options: MotionSensorReplayOptions = {},
) {
  if (options.manual !== undefined && typeof options.manual !== 'boolean')
    throw new TypeError('manual must be boolean.')
  if (!Array.isArray(samples) || samples.length < 2 || samples.length > 10000)
    throw new RangeError('A sensor replay needs 2 to 10000 samples.')
  const size = kind === 'rotation' ? 4 : 3
  let previous = -Infinity
  for (const sample of samples) {
    if (!Number.isFinite(sample?.time) || sample.time < 0 || sample.time < previous)
      throw new RangeError('Replay times must be finite, non-negative and ascending.')
    previous = sample.time
    if (
      !Array.isArray(sample.values) ||
      sample.values.length !== size ||
      sample.values.some((value: number) => !Number.isFinite(value))
    )
      throw new TypeError(
        kind === 'rotation'
          ? 'A rotation sample is a finite quaternion [x, y, z, w].'
          : 'A vector sample is three finite values [x, y, z].',
      )
    if (kind === 'rotation' && Math.hypot(...sample.values) < 1e-6)
      throw new RangeError('A rotation quaternion cannot be zero.')
    if (sample.orientation !== undefined && ![0, 90, 180, 270].includes(sample.orientation))
      throw new RangeError('orientation must be 0, 90, 180 or 270.')
  }
}
