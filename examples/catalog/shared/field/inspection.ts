import type {
  MotionControlledPlayback,
  MotionRegion,
  MotionSurface,
} from '@getcortexlabs/mavis-core/experimental'
import type { InteractionTrace, replayInteraction } from '@rafaelaugusto/jolt/web/testing'

export type InspectSession = {
  read(): unknown
  watch(id: string, surface: MotionSurface): () => void
  track(id: string, playback: MotionControlledPlayback): () => void
  control(id: string, command: 'play' | 'pause' | 'seek' | 'stop', progress?: number): void
  tune(
    spring: { duration: number; bounce: number },
    apply: (spring: { type: 'spring'; duration?: number; bounce?: number }) => void,
  ): unknown
  observe(expected: number | null, marker: 'seek' | 'stop'): string
}

export type InspectTools = {
  inspect(region: MotionRegion, setup: (session: InspectSession) => void | (() => void)): () => void
  copyCode: (code: string) => void | Promise<void>
  replay: typeof replayInteraction
}

// The application snaps this horizontal control to the nearest end on release.
const dragTrace: InteractionTrace = {
  version: 1,
  seed: 42,
  settings: { timeScale: 1, reducedMotion: false },
  metadata: {
    platform: 'test',
    os: 'fixture',
    model: 'Shared drag',
    refreshRate: 60,
    density: 1,
    width: 160,
    height: 48,
  },
  motions: [
    {
      id: 'drag',
      kind: 'drag',
      axis: 'x',
      initial: 0,
      stiffness: 100,
      damping: 10,
      mass: 1,
      min: 0,
      max: 120,
      snap: [0, 120],
    },
  ],
  entries: [],
}
for (const [at, phase, x, velocityX, expected] of [
  [0, 'begin', 0, 0, 0],
  [25, 'move', 80, 320, 80],
  [100, 'end', 80, 0, 120],
] as const) {
  dragTrace.entries.push({
    at,
    input: {
      type: 'gesture',
      id: 'drag',
      phase,
      x,
      y: 0,
      velocityX,
      velocityY: 0,
      pointers: phase === 'end' ? [] : [0],
    },
  })
  dragTrace.entries.push({
    at,
    id: 'drag',
    expected: { position: expected, velocity: velocityX, settled: phase === 'end' },
    tolerance: { position: 0, velocity: 0 },
  })
}
export async function replayCatalogDrag(
  surface: MotionSurface,
  replay: typeof replayInteraction,
  trace = dragTrace,
) {
  let time = 0
  return replay(trace, {
    advanceTo(at) {
      if (at < time) throw new RangeError('Replay clock cannot run backward.')
      time = at
    },
    create() {
      const position = surface.motionValue(0)
      let binding
      try {
        binding = surface.bind({ x: position })
      } catch (error) {
        position.dispose()
        throw error
      }
      let velocity = 0,
        dragging = false
      return {
        input(event) {
          if (event.type !== 'gesture' || event.id !== 'drag')
            throw new TypeError('Expected a horizontal drag.')
          if (event.phase === 'begin') dragging = true
          else if (!dragging) throw new Error('Begin the drag first.')
          const x = Math.min(120, Math.max(0, event.x))
          if (event.phase === 'end' || event.phase === 'cancel') {
            position.set(event.phase === 'cancel' || x < 60 ? 0 : 120)
            dragging = false
            velocity = 0
          } else {
            position.set(x)
            velocity = event.velocityX
          }
        },
        read(id) {
          if (id !== 'drag') throw new TypeError('Unknown replay target.')
          return { position: position.get(), velocity, settled: !dragging }
        },
        dispose() {
          binding.dispose()
          position.dispose()
        },
        resources() {
          return Number(!binding.disposed) + Number(!position.disposed)
        },
      }
    },
  })
}
