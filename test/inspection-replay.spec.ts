import { describe, expect, it, vi } from 'vitest'
import { replayInteraction } from '@rafaelaugusto/jolt/web/testing'
import { createMotionSurface, bindMotionSurface } from '../packages/core/src/experimental.js'
import { replayCatalogDrag } from '../examples/catalog/shared/field/inspection.js'

describe('catalog semantic drag replay', () => {
  it('reports an unsupported command and releases its binding and numeric source', async () => {
    const motion = createMotionSurface()
    const off = vi.fn(),
      releaseSource = vi.fn()
    const release = bindMotionSurface(motion, {
      animate: () => ({ finished: Promise.resolve(true), stop() {} }),
      set: () => ({ finished: Promise.resolve(true), stop() {} }),
      motionValue: (initial) => ({ get: () => initial, set() {}, dispose: releaseSource }),
      bind: () => ({ dispose: off }),
    })
    const recorded = await replayCatalogDrag(motion, async (trace, options) => {
      const input = typeof trace === 'string' ? JSON.parse(trace) : trace
      return replayInteraction(
        {
          ...input,
          entries: [
            {
              at: 0,
              id: 'drag',
              expected: { position: 0, velocity: 0, settled: true },
              tolerance: { position: 0, velocity: 0 },
            },
            { at: 0, input: { type: 'keyboard', inset: 80 } },
          ],
        },
        options,
      )
    })
    expect(recorded.passed).toBe(false)
    expect(recorded.errors.join(' ')).toContain('Expected a horizontal drag')
    expect(recorded.remainingResources).toBe(0)
    expect(off).toHaveBeenCalledOnce()
    expect(releaseSource).toHaveBeenCalledOnce()
    release()
  })
})
