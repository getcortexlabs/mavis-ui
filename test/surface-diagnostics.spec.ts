import { describe, expect, it } from 'vitest'
import {
  explainSurfaceConflict,
  explainSurfaceConflicts,
  isSurfaceConflict,
} from '../packages/web/src/surface-diagnostics.js'
import { motionCleanupError } from '../packages/core/src/motion-errors.js'

const conflict = (changes: { property: string; previous: string; current: string }[]) =>
  Object.assign(new Error('External style changes on div#card: … runtime.release(element) …'), {
    name: 'WebSurfaceConflictError',
    element: 'div#card',
    changes,
  })

describe('surface conflict diagnostics', () => {
  it('restates an ownership conflict in Mavis terms and keeps Jolt’s details and error', () => {
    const original = conflict([{ property: 'opacity', previous: '1', current: '0.5' }])
    const explained = explainSurfaceConflict(original) as Error & {
      element: string
      changes: unknown[]
    }
    expect(isSurfaceConflict(explained)).toBe(true)
    expect(explained.name).toBe('WebSurfaceConflictError')
    expect(explained.element).toBe('div#card')
    expect(explained.changes).toEqual([{ property: 'opacity', previous: '1', current: '0.5' }])
    expect(Object.isFrozen(explained.changes[0])).toBe(true)
    expect(explained.cause).toBe(original)
    expect(explained.message).toContain('div#card: opacity: "1" → "0.5"')
    expect(explained.message).toContain('Mavis motion surface')
    expect(explained.message).not.toContain('runtime.release')
  })

  it('points geometry changes to surface.refresh()', () => {
    const explained = explainSurfaceConflict(
      conflict([{ property: 'width', previous: '200px', current: '260px' }]),
    ) as Error
    expect(explained.message).toContain('surface.refresh()')
  })

  it('passes other errors and already explained conflicts through untouched', () => {
    const other = new TypeError('Something else')
    expect(explainSurfaceConflict(other)).toBe(other)
    const explained = explainSurfaceConflict(
      conflict([{ property: 'opacity', previous: '1', current: '0' }]),
    )
    expect(explainSurfaceConflict(explained)).toBe(explained)
  })

  it('shortens long values like Jolt does and never retains an element', () => {
    const long = 'x'.repeat(400)
    const explained = explainSurfaceConflict(
      conflict([{ property: 'transform', previous: 'none', current: long }]),
    ) as Error & Record<string, unknown>
    expect(explained.message).toContain('x'.repeat(180) + '…')
    expect(
      Object.values(explained).some(
        (value) => typeof value === 'object' && value && 'nodeType' in value,
      ),
    ).toBe(false)
  })

  it('wraps only the listed adapter methods', () => {
    const target = {
      animate() {
        throw conflict([{ property: 'opacity', previous: '1', current: '0' }])
      },
      set() {
        throw new RangeError('plain')
      },
      value: 1,
    }
    explainSurfaceConflicts(target, ['animate', 'value'])
    expect(() => target.animate()).toThrow(/Mavis motion surface/)
    expect(() => target.set()).toThrow(RangeError)
    expect(target.value).toBe(1)
  })
})

describe('motion cleanup errors', () => {
  it('names every failure in the message while keeping them as errors', () => {
    const first = Object.assign(new Error('Target is gone'), { name: 'WebSurfaceConflictError' })
    const error = motionCleanupError([first, 'late'], 'Motion cleanup failed.')
    expect(error).toBeInstanceOf(AggregateError)
    expect(error.errors).toEqual([first, 'late'])
    expect(error.message).toBe(
      'Motion cleanup failed. WebSurfaceConflictError: Target is gone | late',
    )
  })
})
