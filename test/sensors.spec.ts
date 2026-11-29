import { expect, it, vi } from 'vitest'
import {
  bindMotionSurface,
  createMotionSurface,
  motionSensorKinds,
  motionSensorUnits,
  type MotionSensorAdapter,
} from '../packages/core/src/experimental.js'

it('rejects unsupported gravity before the renderer can interrupt its current presentation', () => {
  const surface = createMotionSurface(),
    animate = vi.fn(() => ({ finished: new Promise<boolean>(() => {}), stop: vi.fn() }))
  const release = bindMotionSurface(surface, { animate, set: animate })
  surface.animate({ y: 160 }, { type: 'gravity', velocity: -600 })
  for (const invalid of [{ opacity: 0 }, { y: [0, 10, 20] }, { y: Infinity }])
    expect(() => surface.animate(invalid, { type: 'gravity' })).toThrow()
  expect(() => surface.animate({ y: 160 }, { type: 'gravity', restitution: 1 })).toThrow()
  expect(animate).toHaveBeenCalledOnce()
  expect(animate.mock.results[0]!.value.stop).not.toHaveBeenCalled()
  release()
})

it('releases sensor-dependent bindings and ignores a permission result after scope disposal', async () => {
  const surface = createMotionSurface(),
    dispose = vi.fn(),
    unbind = vi.fn()
  let resolve!: (value: 'granted') => void
  const value = { get: () => 0, dispose() {} }
  const raw: MotionSensorAdapter = {
    kind: 'rotation',
    status: 'idle',
    available: false,
    paused: false,
    x: value,
    y: value,
    z: value,
    quaternion: { x: value, y: value, z: value, w: value },
    recenter() {},
    pause() {},
    resume() {},
    replay: vi.fn(),
    dispose,
    requestPermission: () =>
      new Promise((done) => {
        resolve = done
      }),
    snapshot: () => ({
      status: 'idle',
      available: false,
      timestamp: null,
      samples: 0,
      values: [],
      backend: 'none',
    }),
  }
  const release = bindMotionSurface(surface, {
    animate: () => ({ finished: Promise.resolve(true), stop() {} }),
    set: () => ({ finished: Promise.resolve(true), stop() {} }),
    sensor: () => raw,
    map: () => value,
    bind: () => ({ dispose: unbind }),
  })
  const input = surface.sensor('rotation')
  surface.bind({ rotate: input.z.to([-1, 1], [-90, 90]) })
  const permission = input.requestPermission()
  input.dispose()
  resolve('granted')
  await expect(permission).resolves.toBe('unavailable')
  expect(unbind).toHaveBeenCalledOnce()
  expect(dispose).toHaveBeenCalledOnce()
  expect(() => input.resume()).toThrow(/disposed/)
  release()
  expect(dispose).toHaveBeenCalledOnce()
})

const playback = () => ({ finished: Promise.resolve(true), stop() {} })

function rawSensor(kind: MotionSensorAdapter['kind'], replay = vi.fn()): MotionSensorAdapter {
  const value = { get: () => 0, dispose() {} }
  return {
    kind,
    status: 'idle',
    available: false,
    paused: false,
    x: value,
    y: value,
    z: value,
    quaternion: kind === 'rotation' ? { x: value, y: value, z: value, w: value } : undefined,
    recenter() {},
    pause() {},
    resume() {},
    dispose() {},
    replay,
    requestPermission: async () => 'unavailable',
    snapshot: () => ({
      status: 'replaying',
      available: false,
      timestamp: 12,
      samples: 3,
      values: [0, -9.80665, 0],
      backend: 'replay',
    }),
  }
}

it('names every canonical sensor kind with its unit and rejects unknown kinds before the renderer', () => {
  expect(motionSensorUnits).toEqual({
    rotation: 'rad',
    gravity: 'm/s²',
    acceleration: 'm/s²',
    linearAcceleration: 'm/s²',
    gyroscope: 'rad/s',
    magneticField: 'µT',
  })
  const surface = createMotionSurface(),
    sensor = vi.fn((kind: MotionSensorAdapter['kind']) => rawSensor(kind))
  const release = bindMotionSurface(surface, { animate: playback, set: playback, sensor })
  for (const kind of motionSensorKinds) {
    const input = surface.sensor(kind)
    expect(input.unit).toBe(motionSensorUnits[kind])
    expect(input.snapshot()).toMatchObject({
      unit: motionSensorUnits[kind],
      sampleSource: 'replay',
    })
    expect(Boolean(input.quaternion)).toBe(kind === 'rotation')
  }
  expect(() => surface.sensor('compass' as never)).toThrow(TypeError)
  expect(sensor).toHaveBeenCalledTimes(motionSensorKinds.length)
  release()
})

it('validates synthetic samples before replay and stops an unfinished replay with its sensor', () => {
  const stop = vi.fn()
  const replay = vi.fn(() => ({
    finished: new Promise<boolean>(() => {}),
    paused: false,
    time: 0,
    duration: 32,
    advanceTo() {},
    pause() {},
    play() {},
    stop,
  }))
  const surface = createMotionSurface()
  const release = bindMotionSurface(surface, {
    animate: playback,
    set: playback,
    sensor: (kind) => rawSensor(kind, replay),
  })
  const rotation = surface.sensor('rotation'),
    gravity = surface.sensor('gravity')
  const turn = [
    { time: 0, values: [0, 0, 0, 1] },
    { time: 16, values: [0, 0, Math.SQRT1_2, Math.SQRT1_2], orientation: 90 as const },
  ]
  for (const invalid of [
    [],
    [{ time: 0, values: [0, 0, 0, 1] }],
    [
      { time: 0, values: [0, 0, 1] },
      { time: 1, values: [0, 0, 1] },
    ],
    [
      { time: 0, values: [0, 0, 0, 0] },
      { time: 1, values: [0, 0, 0, 1] },
    ],
    [
      { time: 16, values: [0, 0, 0, 1] },
      { time: 0, values: [0, 0, 0, 1] },
    ],
    [
      { time: 0, values: [0, 0, 0, 1], orientation: 45 },
      { time: 1, values: [0, 0, 0, 1] },
    ],
    [
      { time: Number.NaN, values: [0, 0, 0, 1] },
      { time: 1, values: [0, 0, 0, 1] },
    ],
  ])
    expect(() => rotation.replay(invalid as never)).toThrow()
  expect(() =>
    gravity.replay([
      { time: 0, values: [0, 0, 0, 1] },
      { time: 1, values: [0, 0, 0, 1] },
    ]),
  ).toThrow(/three finite/)
  expect(() => rotation.replay(turn, { manual: 'yes' as never })).toThrow(/manual/)
  expect(replay).not.toHaveBeenCalled()
  rotation.replay(turn, { manual: true })
  expect(replay).toHaveBeenCalledWith(turn, { manual: true })
  rotation.dispose()
  expect(stop).toHaveBeenCalledOnce()
  expect(() => rotation.replay(turn)).toThrow(/disposed/)
  gravity.replay([
    { time: 0, values: [0, -9.80665, 0] },
    { time: 1, values: [0, -9.80665, 0] },
  ])
  expect(stop).toHaveBeenCalledOnce()
  release()
})

it('requests haptics through the renderer and reports a missing backend honestly', () => {
  const haptic = vi.fn(() => ({ backend: 'vibration' as const, status: 'blocked' as const }))
  const surface = createMotionSurface()
  expect(() => surface.haptic('light')).toThrow(/mount/)
  const release = bindMotionSurface(surface, { animate: playback, set: playback, haptic })
  expect(surface.haptic('medium')).toEqual({ backend: 'vibration', status: 'blocked' })
  expect(() => surface.haptic('loud' as never)).toThrow(TypeError)
  expect(haptic).toHaveBeenCalledOnce()
  release()
  const plain = createMotionSurface()
  const stop = bindMotionSurface(plain, { animate: playback, set: playback })
  expect(plain.haptic('heavy')).toEqual({ backend: 'none', status: 'unavailable' })
  stop()
})

it('checks gravity on a numeric value before the renderer plays it', () => {
  const surface = createMotionSurface(),
    animateValue = vi.fn((..._args: unknown[]) => playback())
  const release = bindMotionSurface(surface, {
    animate: playback,
    set: playback,
    motionValue: (initial: number) => {
      let current = initial
      return { get: () => current, set: (next: number) => void (current = next), dispose() {} }
    },
    animateValue,
  })
  const height = surface.motionValue(0)
  for (const frames of [[0, 1, 2], Number.POSITIVE_INFINITY])
    expect(() => surface.animateValue(height, frames as never, { type: 'gravity' })).toThrow()
  expect(() =>
    surface.animateValue(height, 1, { type: 'gravity', duration: 300 } as never),
  ).toThrow(/physics/)
  surface.animateValue(height, [null, 1], { type: 'gravity', restitution: 0.4, haptic: 'light' })
  expect(animateValue).toHaveBeenCalledOnce()
  expect(animateValue.mock.calls[0]![2]).toMatchObject({ type: 'gravity', haptic: 'light' })
  release()
})

it('tells the application a renderer-reported active state is a replay while one runs', async () => {
  let notify: ((status: 'active') => void) | undefined
  let finish!: (completed: boolean) => void
  const statuses: string[] = []
  const surface = createMotionSurface()
  const release = bindMotionSurface(surface, {
    animate: playback,
    set: playback,
    sensor: (kind, options) => {
      notify = options?.onStatus as typeof notify
      return {
        ...rawSensor(kind),
        status: 'active',
        replay: () => ({
          finished: new Promise<boolean>((done) => (finish = done)),
          paused: false,
          time: 0,
          duration: 0,
          advanceTo() {},
          pause() {},
          play() {},
          stop() {},
        }),
      }
    },
  })
  const input = surface.sensor('gravity', { onStatus: (status) => statuses.push(status) })
  notify!('active')
  expect(input.status).toBe('active')
  input.replay([
    { time: 0, values: [0, -9.80665, 0] },
    { time: 1, values: [0, -9.80665, 0] },
  ])
  expect(input.status).toBe('replaying')
  expect(input.snapshot().status).toBe('replaying')
  finish(true)
  await Promise.resolve()
  await Promise.resolve()
  expect(input.status).toBe('active')
  expect(statuses).toEqual(['active', 'replaying', 'active'])
  release()
})
