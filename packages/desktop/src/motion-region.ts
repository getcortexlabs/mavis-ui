import { animateLayout, viewportEnter, type DesktopScrollSource } from '@rafaelaugusto/jolt/windows'
import { nextTick, onBeforeUnmount, watch, type ShallowRef } from 'vue'
import {
  bindMotionRegion,
  type MotionChannelFrames,
  type MotionLayoutOptions,
  type MotionOptions,
  type MotionPlayback,
  type MotionPosition,
  type MotionRegion,
  type MotionRegionAdapter,
  type MotionStatesAdapter,
  type MotionStep,
  type MotionSurfaceAdapter,
  type MotionTimelineStep,
  type MotionViewport,
} from '@getcortexlabs/mavis-core/experimental'
import type { DesktopHost } from './host.js'
import type { DesktopMotionValues, DesktopPlayback, DesktopPose, NativeNode } from './node.js'
import { useDesktopHost } from './context.js'
import { desktopScrollInput, nativeOwner } from './motion-scroll.js'
import { desktopTransition, surfaceNode } from './motion.js'

type Rect = { x: number; y: number; width: number; height: number }
type Pausable = MotionPlayback & { readonly paused?: boolean; pause?(): void; play?(): void }
type Step = MotionStep<MotionSurfaceAdapter> | MotionTimelineStep<MotionSurfaceAdapter>

// The observer consumes only target and animate. Mavis owns the playback so its
// shared handle can report pending/completed and settle interrupted entrances.
type Owner = Parameters<typeof viewportEnter>[1][number]
type Entrance = Pick<Owner, 'target' | 'animate'>
const observeEntrance = viewportEnter as (
  source: DesktopScrollSource,
  owners: readonly Entrance[],
  frames: DesktopMotionValues,
  options: Parameters<typeof viewportEnter>[3],
) => ReturnType<typeof viewportEnter>

const edge = 1e-6
const still = 0.5
const rest = { x: 0, y: 0, scaleX: 1, scaleY: 1 }

function contains(container: NativeNode, node: NativeNode | null) {
  for (let current = node; current; current = current.parent) if (current === container) return true
  return false
}

const placed = (node: NativeNode) => Boolean(node.native && node.frame && !node.props.hidden)

/** In the window and shown: every ancestor up to the root is there and none is hidden. */
function shown(host: DesktopHost, node: NativeNode) {
  if (!host.nodes.has(node) || !node.frame) return false
  for (let current: NativeNode | null = node; current; current = current.parent) {
    if (current === host.root) return true
    if (current.props.hidden) return false
  }
  return false
}

function intersect(a: Rect, b: Rect): Rect {
  const x = Math.max(a.x, b.x)
  const y = Math.max(a.y, b.y)
  return {
    x,
    y,
    width: Math.max(0, Math.min(a.x + a.width, b.x + b.width) - x),
    height: Math.max(0, Math.min(a.y + a.height, b.y + b.height) - y),
  }
}

/** The part of a node the window shows: its layout frame, cut by every scrolling ancestor. */
function seen(host: DesktopHost, node: NativeNode, margin: number) {
  const { width, height } = host.backend.viewport()
  let area: Rect = {
    x: -margin,
    y: -margin,
    width: width + 2 * margin,
    height: height + 2 * margin,
  }
  for (let parent = node.parent; parent && parent !== host.root; parent = parent.parent)
    if (parent.kind === 'scroll' && parent.native) {
      const port = host.frameInWindow(parent)
      area = intersect(area, {
        x: port.x - margin,
        y: port.y - margin,
        width: port.width + 2 * margin,
        height: port.height + 2 * margin,
      })
    }
  return area
}

const endOf = (frames: MotionChannelFrames) =>
  Object.fromEntries(
    Object.entries(frames).flatMap(([key, value]) => {
      const last = Array.isArray(value) ? value.at(-1) : value
      return typeof last === 'number' ? [[key, last]] : []
    }),
  )

const startOf = (frames: MotionChannelFrames) =>
  Object.fromEntries(
    Object.entries(frames).flatMap(([key, value]) =>
      Array.isArray(value) && typeof value[0] === 'number' ? [[key, value[0]]] : [],
    ),
  )

/** How long a step plays, when the transition says so: a spring without a duration does not. */
function lengthOf(options: MotionOptions | undefined) {
  const transition = desktopTransition(options ?? {}, false)
  if (transition.type === 'spring' && transition.duration === undefined) return undefined
  return (transition.duration ?? 240) + (options?.delay ?? 0)
}

/** A step starts from the start of the group, or from a moment that is not known in advance. */
type Anchor = { after?: Promise<unknown>; at: number }

function positionOf(at: MotionPosition | undefined, start: Anchor, arrival: Anchor): Anchor {
  if (at === undefined) return arrival
  if (at === '<') return start
  if (typeof at === 'number') return { at: Math.max(0, at) }
  const offset = Number(at)
  return { after: arrival.after, at: arrival.at + offset }
}

/**
 * One step after another, with `at` to overlap, share a start or place a step in time. Steps whose
 * start is known are handed to the drivers at once with that delay; a step after one of unknown
 * length starts when it arrives.
 */
function orchestrate(steps: readonly Step[], check: (adapter: MotionSurfaceAdapter) => void) {
  for (const step of steps) if (Array.isArray(step)) check(step[0] as MotionSurfaceAdapter)
  let stopped = false
  let paused = false
  const live: Pausable[] = []
  const held: (() => void)[] = []
  const results: Promise<boolean>[] = []
  let start: Anchor = { at: 0 }
  let arrival: Anchor = { at: 0 }
  let known = true
  let total = 0
  const resumed = () =>
    paused ? new Promise<void>((resolve) => held.push(resolve)) : Promise.resolve()
  for (const step of steps) {
    const tuple = Array.isArray(step)
      ? (step as readonly [
          MotionSurfaceAdapter,
          MotionChannelFrames,
          (MotionOptions & { at?: MotionPosition })?,
        ])
      : undefined
    const at = tuple ? tuple[2]?.at : typeof step === 'function' ? undefined : (step as any).at
    const begin = positionOf(at, start, arrival)
    const launch = (delay: number): Promise<boolean> => {
      if (stopped) return Promise.resolve(false)
      let playback: Pausable
      if (tuple) {
        const { at: _, ...options } = tuple[2] ?? {}
        playback = tuple[0].animate(tuple[1], {
          ...options,
          delay: (options.delay ?? 0) + delay,
        } as MotionOptions)
      } else playback = (typeof step === 'function' ? step : (step as any).run)() as Pausable
      live.push(playback)
      if (paused) playback.pause?.()
      return playback.finished
    }
    let finished: Promise<boolean>
    if (!begin.after) finished = launch(Math.max(0, begin.at))
    else {
      // A later view takes its first keyframe right away, so it does not show before its turn.
      if (tuple && Object.keys(startOf(tuple[1])).length) tuple[0].set(startOf(tuple[1]))
      finished = begin.after.then(resumed).then(() => launch(Math.max(0, begin.at)))
    }
    results.push(finished)
    const length = tuple ? lengthOf(tuple[2]) : undefined
    if (length === undefined || begin.after) known = false
    else total = Math.max(total, begin.at + length)
    start = begin
    arrival =
      length === undefined
        ? { after: finished, at: 0 }
        : { after: begin.after, at: begin.at + length }
  }
  return {
    finished: Promise.all(results).then((all) => all.every(Boolean)),
    get duration() {
      return known ? total : undefined
    },
    get paused() {
      return paused
    },
    pause() {
      if (paused || stopped) return
      paused = true
      for (const playback of live) playback.pause?.()
    },
    play() {
      if (!paused) return
      paused = false
      for (const playback of live) playback.play?.()
      for (const release of held.splice(0)) release()
    },
    stop() {
      if (stopped) return
      stopped = true
      for (const playback of live) playback.stop()
      for (const release of held.splice(0)) release()
    },
  }
}

/** Which layout pass moves a child: a pass that is stopped settles only what is still its own. */
const owners = new WeakMap<NativeNode, object>()

function exitValues(
  exit: Exclude<MotionLayoutOptions['exit'], false | undefined>,
): DesktopMotionValues {
  const { opacity = 0, x = 0, y = 0, scale = 1 } = exit === 'fadeOut' ? {} : exit
  return { opacity, ...(x ? { x } : {}), ...(y ? { y } : {}), ...(scale !== 1 ? { scale } : {}) }
}

/** The pose a moved child starts from, so it seems to stay where it was and then glides. */
function inverse(
  was: { frame: Rect; pose: DesktopPose },
  now: Rect,
  size: MotionLayoutOptions['size'],
): DesktopMotionValues {
  const { frame, pose } = was
  const values: DesktopMotionValues = {}
  const scaled = size !== false && now.width > 0 && now.height > 0
  const scaleX = scaled ? (frame.width * pose.scaleX) / now.width : 1
  const scaleY = scaled ? (frame.height * pose.scaleY) / now.height : 1
  // Scale pivots on the centre: a scaled child keeps its centre, one that snaps keeps its edges.
  const x = scaled
    ? frame.x + frame.width / 2 + pose.x - (now.x + now.width / 2)
    : frame.x + pose.x + (frame.width * (1 - pose.scaleX)) / 2 - now.x
  const y = scaled
    ? frame.y + frame.height / 2 + pose.y - (now.y + now.height / 2)
    : frame.y + pose.y + (frame.height * (1 - pose.scaleY)) / 2 - now.y
  if (Math.abs(x) > still) values.x = [x, 0]
  if (Math.abs(y) > still) values.y = [y, 0]
  if (scaled) {
    if (Math.abs(scaleX - 1) > edge) values.scaleX = [scaleX, 1]
    if (Math.abs(scaleY - 1) > edge) values.scaleY = [scaleY, 1]
  } else if (pose.scaleX !== 1 || pose.scaleY !== 1) {
    values.scaleX = [1, 1]
    values.scaleY = [1, 1]
  }
  return values
}

/**
 * The region of a layout node on desktop. Mavis lays the window out, so it knows where every
 * child was and is. Jolt owns translation and viewport entry. Mavis retains outgoing nodes
 * and handles centre-pivot size changes while the native driver plays their tracks.
 */
export const regionNodes = new WeakMap<MotionRegionAdapter, NativeNode>()

export function desktopRegion(host: DesktopHost, container: NativeNode): MotionRegionAdapter {
  const check = (adapter: MotionSurfaceAdapter) => {
    const node = surfaceNode(adapter)
    if (!node || !host.nodes.has(node)) throw new Error('Use a mounted desktop motion surface.')
    if (node === container || !contains(container, node))
      throw new TypeError('Declare each surface inside this motion region.')
    return node
  }
  const subtree = (node: NativeNode): NativeNode[] => [
    node,
    ...node.children.flatMap((child) => subtree(child)),
  ]
  /** A child that has left the layout: nothing in it acts, is read aloud or keeps the keyboard. */
  function inert(node: NativeNode) {
    for (const each of subtree(node)) {
      for (const key of Object.keys(each.props)) if (/^on[A-Z]/.test(key)) delete each.props[key]
      if (each.native) host.backend.apply(each, 'accessibilityHidden', true, undefined)
    }
    host.backend.apply(node, 'passthrough', true, undefined)
    if (contains(node, host.backend.focused())) host.backend.focus(null)
  }
  const adapter: MotionRegionAdapter = {
    kind: 'desktop',
    handoffFocus(leaving, count) {
      const rows = container.children.filter(placed)
      const focused = host.backend.focused()
      const current = rows.findIndex((row) => contains(row, focused))
      if (rows.length !== count || !leaving.includes(current)) return
      const removed = new Set(leaving)
      const candidates = [...rows.slice(current + 1), ...rows.slice(0, current).reverse()]
      for (const candidate of candidates) {
        if (removed.has(rows.indexOf(candidate))) continue
        const target = host.tabStops(candidate)[0]
        if (target) {
          host.backend.focus(target)
          return
        }
      }
      host.backend.focus(null)
    },
    animateLayout(change, options) {
      const { transition, size = 'scale', enter = true, exit, maxSnapshotPixels } = options
      const reduced = host.reducedMotion()
      const timing = desktopTransition(transition ?? {}, reduced)
      // The shared 'still' collection recipe places x and y immediately while exits fade.
      const axes = transition as
        { x?: { duration?: number }; y?: { duration?: number } } | undefined
      const stillRows = axes?.x?.duration === 0 && axes.y?.duration === 0
      const pass = {}
      const moved: NativeNode[] = []
      const playing: DesktopPlayback[] = []
      const departing: { finish(): void }[] = []
      let settled = false
      let resolve!: (completed: boolean) => void
      const finished = new Promise<boolean>((done) => (resolve = done))
      type Measurement = { frame: Rect; pose: DesktopPose; translate?: () => DesktopPlayback }
      const before = new Map<NativeNode, Measurement>()
      if (placed(container) && shown(host, container))
        for (const child of container.children)
          if (placed(child)) {
            const previous: Measurement = {
              frame: host.frameInWindow(child),
              pose: host.presented(child),
            }
            const owner = !reduced && !stillRows && nativeOwner(host, child)
            if (owner) {
              const commit = animateLayout([owner], () => host.frameInWindow(child))
              previous.translate = () => commit([owner], { transition: timing })
            }
            before.set(child, previous)
          }
      const leaving: { node: NativeNode; finish: () => void }[] = []
      const watching =
        exit && !reduced
          ? host.onLeave(container, (node, finish) => {
              if (settled || !before.has(node)) return false
              let done = false
              leaving.push({
                node,
                finish() {
                  if (done) return
                  done = true
                  if (!host.closed) finish()
                },
              })
              return true
            })
          : () => {}
      const complete = (completed: boolean) => {
        if (settled) return
        settled = true
        watching()
        resolve(completed)
      }
      const depart = () => {
        for (const item of [...leaving.splice(0), ...departing.splice(0)]) item.finish()
      }
      function run() {
        watching()
        if (settled) return depart()
        if (host.closed || !shown(host, container)) {
          depart()
          return complete(false)
        }
        const tracks: Promise<boolean>[] = []
        for (const child of container.children) {
          if (!placed(child)) continue
          const was = before.get(child)
          const values = was
            ? inverse(was, host.frameInWindow(child), size)
            : enter
              ? { opacity: [0, Number(child.props.opacity ?? 1)] }
              : undefined
          if (!values || !Object.keys(values).length || (was && stillRows)) continue
          // Reduced motion places a child at once; only one a driver moves has a pose to undo.
          if (reduced) {
            if (host.moved(child))
              host.motion(child).animate(
                { ...rest, opacity: Number(child.props.opacity ?? 1) },
                {
                  reducedMotion: true,
                },
              )
            continue
          }
          const playback =
            was?.translate && !values.scaleX && !values.scaleY
              ? was.translate()
              : host.motion(child).animate(values, timing)
          owners.set(child, pass)
          moved.push(child)
          playing.push(playback)
          tracks.push(playback.finished)
        }
        let budget = maxSnapshotPixels ?? 8_000_000
        for (const item of leaving.splice(0)) {
          const frame = item.node.applied ?? item.node.frame
          const area = frame ? frame.width * frame.height : 0
          if (!host.nodes.has(item.node) || !item.node.native || area > budget) {
            item.finish()
            continue
          }
          budget -= area
          inert(item.node)
          const playback = host.motion(item.node).animate(exitValues(exit || 'fadeOut'), timing)
          playing.push(playback)
          departing.push(item)
          tracks.push(
            playback.finished.then((completed) => {
              item.finish()
              return completed
            }),
          )
        }
        void Promise.all(tracks).then((results) => complete(results.every(Boolean)))
      }
      try {
        change()
      } catch (error) {
        watching()
        throw error
      }
      void nextTick(() => host.afterLayout(run))
      return {
        finished,
        stop() {
          if (settled) return
          for (const playback of playing) playback.cancel()
          for (const node of moved)
            if (owners.get(node) === pass && host.nodes.has(node))
              host
                .motion(node)
                .animate(
                  { ...rest, opacity: Number(node.props.opacity ?? 1) },
                  { reducedMotion: true },
                )
          depart()
          complete(false)
        },
      }
    },
    viewportEnter(surfaces, options) {
      const nodes = surfaces.map(check)
      const root = options.root && desktopScrollInput(options.root, host).node
      if (root && nodes.some((node) => !contains(root, node)))
        throw new TypeError('Declare each viewport surface inside its scroll source.')
      const frames = options.frames ?? { opacity: [0, 1], y: [20, 0] }
      const ends = endOf(frames)
      const transition: MotionOptions =
        options.transition?.type === 'gravity'
          ? options.transition
          : { duration: 450, ...options.transition }
      const stagger = options.stagger ?? 70
      const once = options.once ?? true
      const threshold = options.threshold ?? 0
      const margin = options.margin ?? 0
      let disabled = options.disabled ?? false
      let disposed = false
      // Both Jolt desktop entries export the same viewport observer. Each node supplies its
      // clipped viewport; all observers refresh in group order from one host subscription.
      let evaluating = false
      let arrival = 0
      const hidden = { x: 0, y: 0, width: 0, height: 0 }
      const states = surfaces.map((adapter, index) => {
        const node = nodes[index]!
        const state = { done: false, playing: undefined as MotionPlayback | undefined }
        const source: DesktopScrollSource = {
          viewport: () => seen(host, node, margin),
          frame: () =>
            evaluating &&
            !disabled &&
            !host.reducedMotion() &&
            shown(host, node) &&
            !(once && state.done && !state.playing)
              ? host.frameInWindow(node)
              : hidden,
          subscribe: () => () => {},
        }
        const enter = () => {
          const playback = adapter.animate(frames, {
            ...transition,
            delay: (transition.delay ?? 0) + arrival++ * stagger,
          } as MotionOptions)
          state.playing = playback
          void playback.finished.then((completed) => {
            if (state.playing !== playback) return
            state.playing = undefined
            if (completed) state.done = true
          })
          const stop = () => {
            if (state.playing !== playback) return
            state.playing = undefined
            playback.stop()
            if (host.nodes.has(node)) adapter.set(ends)
          }
          const handle: Pausable = playback
          return {
            finished: playback.finished,
            stop,
            cancel: stop,
            get paused() {
              return Boolean(handle.paused)
            },
            pause: () => handle.pause?.(),
            play: () => handle.play?.(),
            resume: () => handle.play?.(),
          }
        }
        const observer = observeEntrance(
          source,
          [{ target: node, animate: enter }],
          {},
          { once: false, amount: threshold },
        )
        return { state, observer }
      })
      function evaluate() {
        if (disposed) return
        evaluating = true
        arrival = 0
        for (const { state, observer } of states) {
          if ((disabled || host.reducedMotion()) && state.playing) state.done = true
          observer.refresh()
        }
        evaluating = false
      }
      const offLayout = host.onLayout(evaluate)
      const offScroll = host.onScroll(evaluate)
      const offPreference = host.onReducedMotion(evaluate)
      host.afterLayout(evaluate)
      const control: Omit<MotionViewport, 'disposed'> = {
        execution: 'native-layout',
        get pending() {
          return states.filter(({ state }) => state.playing).length
        },
        get completed() {
          return states.filter(({ state }) => state.done).length
        },
        update(state) {
          if (disabled === state.disabled) return
          disabled = state.disabled
          evaluate()
        },
        refresh: () => evaluate(),
        dispose() {
          if (disposed) return
          disposed = true
          offLayout()
          offScroll()
          offPreference()
          for (const { observer } of states) observer.dispose()
        },
      }
      return control
    },
    sequence: (steps) => orchestrate(steps, check),
    timeline: (steps) => orchestrate(steps, check),
    states(targets, definitions, options) {
      const surfaces = new Map(Object.entries(targets))
      for (const adapter of surfaces.values()) if (adapter) check(adapter)
      let current: string | undefined
      let settled: string | undefined
      let paused = false
      let running: Pausable[] = []
      const timing = (name: string, transition = options?.transition) => {
        const { targets: own, ...base } = transition ?? {}
        return { ...base, ...own?.[name] } as MotionOptions
      }
      const control: MotionStatesAdapter = {
        get current() {
          return current
        },
        get settled() {
          return settled
        },
        get paused() {
          return paused
        },
        to(name, transition) {
          const definition = definitions[name]
          if (!definition) throw new RangeError(`There is no motion state named "${name}".`)
          const previous = running
          current = name
          running = Object.entries(definition).flatMap(([target, values]) => {
            const adapter = surfaces.get(target)
            return adapter && values ? [adapter.animate(values, timing(target, transition))] : []
          })
          // Properties the new state leaves out hold where the previous one had them.
          for (const playback of previous) playback.stop()
          if (paused) for (const playback of running) playback.pause?.()
          const own = running
          return {
            finished: Promise.all(own.map((playback) => playback.finished)).then((results) => {
              const completed = results.every(Boolean)
              if (completed && current === name) settled = name
              return completed
            }),
            stop() {
              for (const playback of own) playback.stop()
            },
          }
        },
        attach(name, adapter) {
          if (adapter) check(adapter)
          surfaces.set(name, adapter)
          const values = current === undefined ? undefined : definitions[current]?.[name]
          if (adapter && values) adapter.set(values)
        },
        pause() {
          paused = true
          for (const playback of running) playback.pause?.()
        },
        play() {
          paused = false
          for (const playback of running) playback.play?.()
        },
        stop() {
          for (const playback of running) playback.stop()
        },
        dispose() {
          for (const playback of running) playback.stop()
          running = []
          surfaces.clear()
        },
      }
      return control
    },
    seekableTimeline(steps) {
      // Seeking needs the clock of a continuous engine: every track rests at its last keyframe.
      const visit = (group: readonly any[]) => {
        for (const step of group) {
          if ('steps' in step) visit(step.steps)
          else if ('target' in step) {
            const adapter = step.target as MotionSurfaceAdapter
            check(adapter)
            adapter.set(endOf(step.keyframes))
          }
        }
      }
      visit(steps)
      return {
        finished: Promise.resolve(true),
        stop() {},
        pause() {},
        play() {},
        paused: true,
        duration: 0,
        get progress() {
          return 1
        },
        set progress(_: number) {},
      } as MotionPlayback
    },
    sharedLayout() {
      return {
        active: false,
        attach: () => () => {},
        transition(change) {
          change()
          return {
            finished: Promise.resolve({ status: 'unavailable', reason: 'unsupported-target' }),
            cancel() {},
            stop() {},
          }
        },
        cancel() {},
        dispose() {},
      }
    },
    onKeyboard(callback) {
      const state = {
        visible: false,
        height: 0,
        duration: 0,
        backend: 'none',
        accuracy: 'unavailable',
      } as const
      callback(state)
      return { snapshot: () => state, dispose() {} }
    },
    async physicsWorld(bodies) {
      for (const body of bodies) check(body.target)
      return {
        paused: true,
        pause() {},
        resume() {},
        reset() {},
        impulse() {},
        attach() {},
        spring() {},
        snapTo() {},
        snapshot: () => ({
          status: 'paused',
          frames: 0,
          steps: 0,
          contacts: 0,
          droppedMs: 0,
          bodies: bodies.map((body) => ({
            id: body.id,
            x: body.x,
            y: body.y,
            vx: 0,
            vy: 0,
            radius: body.radius,
            held: false,
          })),
        }),
        dispose() {},
      }
    },
    scrollHeader(_, options) {
      let refreshing: Promise<boolean> | undefined
      let cancelled = false
      const state = { offset: 0, refreshing: false }
      return {
        ready: false,
        state,
        refresh() {
          if (!options.onRefresh) return Promise.resolve(false)
          if (refreshing) return refreshing
          cancelled = false
          state.refreshing = true
          const context = {
            get cancelled() {
              return cancelled
            },
            async commit(change: () => void | Promise<void>) {
              if (cancelled) return false
              await change()
              return !cancelled
            },
          }
          refreshing = Promise.resolve()
            .then(() => options.onRefresh!(context))
            .then(
              () => !cancelled,
              (error) => {
                options.onRefreshError?.(error)
                return false
              },
            )
            .finally(() => {
              state.refreshing = false
              refreshing = undefined
            })
          return refreshing
        },
        cancelRefresh() {
          cancelled = true
        },
        remeasure: () => Promise.resolve(),
        async preserveAnchor(change) {
          await change()
        },
        scrollToItem: () => false,
        scrollToTop() {},
        pause() {},
        play() {},
        dispose() {
          cancelled = true
        },
      }
    },
    reorder(options) {
      const keys = () => options.items().map((item) => item.key)
      const move = (key: string, beforeKey: string | null) => {
        const order = keys()
        const fromIndex = order.indexOf(key)
        if (fromIndex < 0 || key === beforeKey) return false
        const others = order.filter((entry) => entry !== key)
        const toIndex = beforeKey === null ? others.length : others.indexOf(beforeKey)
        if (toIndex < 0 || toIndex === fromIndex) return false
        // Without a driver the move is committed at once: the keyboard still reorders.
        options.onCommit({ key, beforeKey, fromIndex, toIndex })
        return true
      }
      return {
        activeKey: undefined,
        move,
        moveUp(key) {
          const order = keys()
          const index = order.indexOf(key)
          return index > 0 && move(key, order[index - 1]!)
        },
        moveDown(key) {
          const order = keys()
          const index = order.indexOf(key)
          return index >= 0 && index < order.length - 1 && move(key, order[index + 2] ?? null)
        },
        refresh() {},
        cancel() {},
        pause() {},
        play() {},
        dispose() {},
      }
    },
  }
  regionNodes.set(adapter, container)
  return adapter
}

/**
 * Binds a declared region to the host node of a layout component for as long as both exist.
 */
export function useMotionRegion(
  reference: () => MotionRegion | undefined,
  node: ShallowRef<NativeNode | undefined>,
) {
  const host = useDesktopHost()
  let release: (() => void) | undefined
  const clear = () => {
    const done = release
    release = undefined
    done?.()
  }
  watch(
    [reference, node],
    ([region, target]) => {
      clear()
      if (!region || !target) return
      release = bindMotionRegion(region, desktopRegion(host, target))
    },
    { immediate: true, flush: 'post' },
  )
  onBeforeUnmount(clear)
}
