import type {
  MotionPointerAdapter,
  MotionPointerOptions,
  MotionReadableAdapter,
  MotionScalarOperation,
  MotionSpringAdapter,
  MotionSurfaceAdapter,
  MotionValueAdapter,
} from '@getcortexlabs/mavis-core/experimental'
import { regionNodes } from './motion-region.js'
import type { DesktopHost } from './host.js'
import type { DesktopMotionValues, NativeNode } from './node.js'

/**
 * All hosts propagate value changes to bindings. AppKit also supplies a window-owned
 * scalar clock for finite animations and spring followers.
 */
interface Source<T = number> {
  get(): T
  watch(listener: () => void): () => void
  velocity?(): number
  dispose(): void
}

type NativeValue = ReturnType<NonNullable<DesktopHost['backend']['motionValue']>>
const nativeValues = new WeakMap<MotionValueAdapter, NativeValue>()
function nativeSource(value: NativeValue): Source {
  return {
    get: value.get,
    watch: value.subscribe,
    velocity: value.getVelocity,
    dispose: value.dispose,
  }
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

/** Numeric values and pointer signals owned by one desktop surface. */
export function desktopValues(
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
      const native = host.backend.motionValue?.(node, initial)
      if (native) {
        const handle = { get: native.get, set: native.set, dispose: native.dispose }
        nativeValues.set(handle, native)
        return own(handle, nativeSource(native))
      }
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
    springValue(input, options) {
      const parent = numeric(input)
      const native = host.backend.motionValue?.(node, options?.initial ?? parent.get())
      if (native) {
        let paused = false
        let active: ReturnType<NativeValue['springTo']> | undefined
        const jump = () => {
          active = undefined
          native.set(parent.get())
        }
        const follow = () => {
          if (paused) return
          if (host.reducedMotion()) return jump()
          if (parent.get() === native.get() && !active) return
          const handle = native.springTo(parent.get(), options)
          active = handle
          void handle.finished.then(() => {
            if (active === handle) active = undefined
          })
        }
        const off = parent.watch(follow)
        const offPreference = host.onReducedMotion(follow)
        follow()
        const handle: MotionSpringAdapter = {
          get: native.get,
          getVelocity: native.getVelocity,
          get moving() {
            return !paused && Boolean(active)
          },
          get paused() {
            return paused
          },
          pause() {
            paused = true
            native.suspend()
          },
          stop() {
            paused = true
            active = undefined
            native.stop()
          },
          resume() {
            if (!paused) return
            paused = false
            native.resume()
            follow()
          },
          jump,
          dispose() {
            off()
            offPreference()
            native.dispose()
          },
        }
        return own(handle, nativeSource(native))
      }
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
        operation === 'velocity'
          ? (parent.velocity?.() ?? 0)
          : operate(
              operation,
              parent.get(),
              other ? other.get() : (operand as number | undefined),
              maximum,
            )
      const source = readable(read, other ? [parent, other] : [parent])
      return own({ get: read, dispose: () => source.dispose() }, source)
    },
    readVelocity: (input) => numeric(input).velocity?.() ?? 0,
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
    animateValue(value, frames, options) {
      const list = typeof frames === 'number' ? [frames] : frames
      const end = list.at(-1)
      const native = nativeValues.get(value)
      if (
        native &&
        typeof end === 'number' &&
        list.length <= 2 &&
        options?.repeat !== Infinity &&
        !host.reducedMotion()
      ) {
        if (list.length === 2 && typeof list[0] === 'number') native.set(list[0])
        return native.animateTo(end, options)
      }
      if (typeof end === 'number') value.set(end)
      return { finished: Promise.resolve(true), stop() {} }
    },
    stopValue(value) {
      nativeValues.get(value)?.stop()
    },
    pointerFollow(region, options: MotionPointerOptions) {
      const root = regionNodes.get(region)
      let ancestor = node.parent
      while (ancestor && ancestor !== root) ancestor = ancestor.parent
      if (!root || !ancestor)
        throw new TypeError('Use a separate enclosing motion region for pointer input.')
      const input = host.backend.pointerSource?.(root)
      const rest = { x: options.rest?.x ?? 0, y: options.rest?.y ?? 0 }
      const values = { ...rest, presence: 0 }
      const signal = (key: keyof typeof values) => {
        const follower =
          key !== 'presence' && options.spring !== false
            ? host.backend.motionValue?.(node, values[key])
            : undefined
        const source = readable(() => follower?.get() ?? values[key], [])
        const off = follower?.subscribe(source.notify)
        return {
          value: own({ get: source.get, dispose() {} }, source),
          update(immediate: boolean) {
            if (!follower) source.notify()
            else if (immediate || options.spring === false) follower.set(values[key])
            else follower.springTo(values[key], options.spring)
          },
          dispose() {
            off?.()
            follower?.dispose()
            source.dispose()
          },
        }
      }
      const x = signal('x'),
        y = signal('y'),
        presence = signal('presence')
      let disabled = options.disabled ?? false
      let available = false
      let disposed = false
      let unsubscribe: (() => void) | undefined
      function coordinate(axis: 'x' | 'y', point: number) {
        if (options.axis && options.axis !== 'both' && options.axis !== axis) return rest[axis]
        const bounds = options.range?.[axis]
        if (options.coordinates === 'pixels') {
          const span = axis === 'x' ? root?.frame?.width : root?.frame?.height
          const value = (point * (span ?? 0)) / 2
          return bounds ? Math.max(bounds[0], Math.min(bounds[1], value)) : value
        }
        return bounds ? bounds[0] + ((point + 1) * (bounds[1] - bounds[0])) / 2 : point
      }
      function move(point: { x: number; y: number } | null) {
        const next = point
          ? { x: coordinate('x', point.x), y: coordinate('y', point.y), presence: 1 }
          : { ...rest, presence: 0 }
        const previous = { ...values }
        Object.assign(values, next)
        if (previous.x !== next.x) x.update(!point)
        if (previous.y !== next.y) y.update(!point)
        if (previous.presence !== next.presence) presence.update(true)
      }
      const refresh = () => {
        if (disposed) return
        const enabled = Boolean(input && !disabled && !host.reducedMotion() && host.visible())
        if (enabled === available) return
        available = enabled
        if (enabled) unsubscribe = input!.subscribe(move)
        else {
          unsubscribe?.()
          unsubscribe = undefined
          move(null)
        }
        options.onAvailabilityChange?.(available)
      }
      const offReduced = host.onReducedMotion(refresh),
        offVisibility = host.onVisibility(refresh)
      refresh()
      if (!available && options.onAvailabilityChange)
        void Promise.resolve().then(() => {
          if (!disposed && !available) options.onAvailabilityChange?.(false)
        })
      const pointer: MotionPointerAdapter = {
        x: x.value,
        y: y.value,
        presence: presence.value,
        get available() {
          return available
        },
        get active() {
          return Boolean(values.presence)
        },
        get execution() {
          return available ? 'hover' : 'static'
        },
        update(state) {
          disabled = state.disabled
          refresh()
        },
        refresh,
        dispose() {
          disposed = true
          unsubscribe?.()
          offReduced()
          offVisibility()
          x.dispose()
          y.dispose()
          presence.dispose()
        },
      }
      return pointer
    },
  }
}
