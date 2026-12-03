import type {
  MotionPointerAdapter,
  MotionPointerOptions,
  MotionReadableAdapter,
  MotionScalarOperation,
  MotionSpringAdapter,
  MotionSurfaceAdapter,
  MotionValueAdapter,
} from '@getcortexlabs/mavis-core/experimental'
import type { DesktopHost } from './host.js'
import type { DesktopMotionValues, NativeNode } from './node.js'

/**
 * Continuous values without a continuous engine. The desktop drivers play finite movements only, so
 * a value holds where it is set, a follower takes its source at once, a mapping is read from its
 * source, and a binding places the view each time a source changes. Nothing moves on its own.
 */
interface Source<T = number> {
  get(): T
  watch(listener: () => void): () => void
  dispose(): void
}

const bindable = new Set(['opacity', 'x', 'y', 'scale', 'scaleX', 'scaleY', 'rotate'])
const sources = new WeakMap<object, Source<number | string>>()

function readable<T extends number | string>(
  read: () => T,
  parents: readonly Source<number | string>[],
): Source<T> & { notify(): void } {
  const listeners = new Set<() => void>()
  const notify = () => {
    for (const listener of [...listeners]) listener()
  }
  const stops = parents.map((parent) => parent.watch(notify))
  const source = {
    get: read,
    watch(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    notify,
    dispose() {
      listeners.clear()
      for (const stop of stops.splice(0)) stop()
    },
  }
  return source
}

function own<T extends object>(handle: T, source: Source<number | string>) {
  sources.set(handle, source)
  return handle
}

function numeric(handle: MotionReadableAdapter) {
  const source = sources.get(handle)
  return (source ?? { get: () => handle.get(), watch: () => () => {}, dispose() {} }) as Source
}

function interpolate(
  input: readonly number[],
  output: readonly number[],
  at: number,
  clamp = true,
) {
  let index = 1
  while (index < input.length - 1 && at > input[index]!) index++
  const from = input[index - 1]!
  const to = input[index]!
  let progress = to === from ? 1 : (at - from) / (to - from)
  if (clamp) progress = Math.min(1, Math.max(0, progress))
  return output[index - 1]! + (output[index]! - output[index - 1]!) * progress
}

function channels(hex: string) {
  const digits = hex.slice(1)
  return Array.from({ length: digits.length / 2 }, (_, index) =>
    parseInt(digits.slice(index * 2, index * 2 + 2), 16),
  )
}

function mixColor(input: readonly number[], output: readonly string[], at: number) {
  const colors = output.map(channels)
  const width = Math.max(...colors.map((color) => color.length))
  const parts = Array.from({ length: width }, (_, part) =>
    Math.round(
      interpolate(
        input,
        colors.map((color) => color[part] ?? 255),
        at,
      ),
    ),
  )
  return `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`
}

function operate(operation: MotionScalarOperation, value: number, other = 0, maximum = 0) {
  switch (operation) {
    case 'add':
      return value + other
    case 'sub':
      return value - other
    case 'mul':
      return value * other
    case 'div':
      return other === 0 ? value : value / other
    case 'min':
      return Math.min(value, other)
    case 'max':
      return Math.max(value, other)
    case 'clamp':
      return Math.min(maximum, Math.max(other, value))
    case 'abs':
      return Math.abs(value)
    case 'sin':
      return Math.sin(value)
    case 'cos':
      return Math.cos(value)
    case 'velocity':
      return 0
  }
}

/** The continuous part of a desktop surface adapter: values that rest, and bindings that place. */
export function restingValues(
  host: DesktopHost,
  node: NativeNode,
): Pick<
  MotionSurfaceAdapter,
  | 'motionValue'
  | 'springValue'
  | 'scalar'
  | 'readVelocity'
  | 'map'
  | 'mapColor'
  | 'bind'
  | 'animateValue'
  | 'stopValue'
  | 'pointerFollow'
> {
  return {
    motionValue(initial) {
      let current = initial
      const source = readable(() => current, [])
      const value: MotionValueAdapter = {
        get: () => current,
        set(next) {
          if (next === current) return
          current = next
          source.notify()
        },
        dispose: () => source.dispose(),
      }
      return own(value, source)
    },
    springValue(input) {
      const parent = numeric(input)
      let held: number | undefined
      let paused = false
      const read = () => held ?? parent.get()
      const source = readable(read, [parent])
      const spring: MotionSpringAdapter = {
        get: read,
        getVelocity: () => 0,
        get moving() {
          return false
        },
        get paused() {
          return paused
        },
        pause() {
          if (paused) return
          paused = true
          held = parent.get()
        },
        resume() {
          paused = false
          held = undefined
          source.notify()
        },
        stop() {
          held = read()
          paused = true
        },
        jump() {
          if (paused) return
          held = undefined
          source.notify()
        },
        dispose: () => source.dispose(),
      }
      return own(spring, source)
    },
    scalar(input, operation, operand, maximum) {
      const parent = numeric(input)
      const other = typeof operand === 'number' ? undefined : operand && numeric(operand)
      const read = () =>
        operate(
          operation,
          parent.get(),
          other ? other.get() : (operand as number | undefined),
          maximum,
        )
      const source = readable(read, other ? [parent, other] : [parent])
      return own({ get: read, dispose: () => source.dispose() }, source)
    },
    readVelocity: () => 0,
    map(input, from, to, options) {
      const parent = numeric(input)
      const read = () => interpolate(from, to, parent.get(), options?.clamp !== false)
      const source = readable(read, [parent])
      return own({ get: read, dispose: () => source.dispose() }, source)
    },
    mapColor(input, from, to) {
      const parent = numeric(input)
      const read = () => mixColor(from, to, parent.get())
      const source = readable(read, [parent])
      return own({ get: read, dispose: () => source.dispose() }, source)
    },
    bind(values) {
      const bound = Object.entries(values).filter(
        (entry): entry is [string, MotionReadableAdapter] => bindable.has(entry[0]) && !!entry[1],
      )
      // Each change places the view at once: there is no frame loop to carry it between values.
      const place = (entries: (readonly [string, MotionReadableAdapter])[]) => {
        if (host.closed || !host.nodes.has(node)) return
        const pose: DesktopMotionValues = {}
        for (const [key, value] of entries) {
          const next = value.get()
          if (Number.isFinite(next)) pose[key as keyof DesktopMotionValues] = next
        }
        if (Object.keys(pose).length) host.motion(node).animate(pose, { reducedMotion: true })
      }
      place(bound)
      const stops = bound.map((entry) => numeric(entry[1]).watch(() => place([entry])))
      return {
        dispose() {
          for (const stop of stops.splice(0)) stop()
        },
      }
    },
    animateValue(value, frames) {
      const list = typeof frames === 'number' ? [frames] : frames
      const end = list.at(-1)
      // Without a frame loop the value lands where the movement would end.
      if (typeof end === 'number') (value as MotionValueAdapter).set(end)
      return { finished: Promise.resolve(true), stop() {} }
    },
    stopValue() {},
    pointerFollow(_region, options: MotionPointerOptions) {
      // There is no pointer input on desktop yet: the values hold their rest, and presence is 0.
      const rest = (axis: 'x' | 'y') => readable(() => options.rest?.[axis] ?? 0, [])
      const x = rest('x')
      const y = rest('y')
      const presence = readable(() => 0, [])
      let disposed = false
      if (options.onAvailabilityChange)
        void Promise.resolve().then(() => {
          if (!disposed) options.onAvailabilityChange?.(false)
        })
      const pointer: MotionPointerAdapter = {
        x: own({ get: x.get, dispose: x.dispose }, x),
        y: own({ get: y.get, dispose: y.dispose }, y),
        presence: own({ get: presence.get, dispose: presence.dispose }, presence),
        available: false,
        active: false,
        execution: 'static',
        update() {},
        refresh() {},
        dispose() {
          disposed = true
        },
      }
      return pointer
    },
  }
}
