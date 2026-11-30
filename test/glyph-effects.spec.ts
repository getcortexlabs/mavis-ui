import { describe, expect, it, vi } from 'vitest'
import {
  bindMotionSurface,
  createMotionSurface,
  motionDrawingLimits,
  motionSurfaceLifetime,
  replaceMotionSymbol,
  resumeMotionSurface,
  suspendMotionSurface,
  type MotionDrawingAdapter,
  type MotionDrawingItem,
  type MotionDrawingOptions,
  type MotionSurfaceAdapter,
} from '../packages/core/src/experimental.js'

const complete = () => ({ finished: Promise.resolve(true), stop: vi.fn() })
const dot = (id: string, cx = 1): MotionDrawingItem => ({
  id,
  style: 'dot',
  kind: 'circle',
  cx,
  cy: 1,
  radius: 1,
})
const options = (items: MotionDrawingItem[] = [dot('a'), dot('b')]): MotionDrawingOptions => ({
  viewBox: [0, 0, 10, 10],
  items,
  styles: { dot: { fill: '#000000' } },
})

function suspendable() {
  const state = { suspended: false, attached: true, disposed: false }
  return {
    state,
    get suspended() {
      return state.suspended
    },
    suspend: vi.fn(() => {
      state.suspended = true
    }),
    resume: vi.fn(() => {
      state.suspended = false
    }),
    dispose: vi.fn(() => {
      state.disposed = true
      state.attached = false
    }),
  }
}

function backend() {
  const drawings: (ReturnType<typeof suspendable> & {
    created: MotionDrawingOptions
    set: ReturnType<typeof vi.fn>
    update: ReturnType<typeof vi.fn>
  })[] = []
  const shapes: ReturnType<typeof suspendable>[] = []
  const paints: (ReturnType<typeof suspendable> & { supported: boolean })[] = []
  const symbol = vi.fn(complete)
  const adapter: MotionSurfaceAdapter = {
    animate: complete,
    set: complete,
    supports: () => true,
    symbolEffect: symbol,
    shape() {
      const shape = suspendable()
      shapes.push(shape)
      return Object.assign(shape, { animate: complete, set() {}, stop() {} })
    },
    gradientText() {
      const paint = Object.assign(suspendable(), { supported: true })
      paints.push(paint)
      return Object.assign(paint, {
        supported: true,
        play: complete,
        stop() {},
        refresh() {},
      })
    },
    drawing(created) {
      const drawing = Object.assign(suspendable(), {
        created,
        set: vi.fn(),
        update: vi.fn(),
      })
      drawings.push(drawing)
      const adapted: MotionDrawingAdapter = {
        get suspended() {
          return drawing.state.suspended
        },
        set: drawing.set,
        update: drawing.update,
        snapshot: () => ({
          items: created.items.length,
          styles: 1,
          attached: drawing.state.attached,
        }),
        suspend: drawing.suspend,
        resume: drawing.resume,
        dispose: drawing.dispose,
      }
      return adapted
    },
  }
  return { adapter, drawings, shapes, paints, symbol }
}

describe('surface lifetime', () => {
  it('declares a presentation or retained lifetime and rejects anything else', () => {
    expect(motionSurfaceLifetime(createMotionSurface())).toBe('presentation')
    expect(motionSurfaceLifetime(createMotionSurface({ lifetime: 'retained' }))).toBe('retained')
    expect(() => createMotionSurface({ lifetime: 'forever' as never })).toThrow(TypeError)
    expect(() => createMotionSurface({ keep: true } as never)).toThrow(TypeError)
  })

  it('pauses live resources while away and resumes only what it paused', () => {
    const { adapter, shapes, paints } = backend()
    const surface = createMotionSurface({ lifetime: 'retained' })
    bindMotionSurface(surface, adapter)
    const kept = surface.shape({ d: 'M0 0 L1 1', viewBox: [0, 0, 1, 1] })
    const held = surface.gradientText({ colors: ['#000000', '#ffffff'] })
    held.suspend()
    suspendMotionSurface(surface)
    expect(kept.suspended).toBe(true)
    expect(shapes[0]!.suspend).toHaveBeenCalledTimes(1)
    resumeMotionSurface(surface)
    expect(kept.suspended).toBe(false)
    expect(held.suspended).toBe(true)
    expect(paints[0]!.resume).not.toHaveBeenCalled()
  })

  it('reaches resources of child surfaces created with use()', () => {
    const { adapter, drawings } = backend()
    const surface = createMotionSurface({ lifetime: 'retained' })
    surface.use((motion) => {
      motion.drawing(options())
    })
    bindMotionSurface(surface, adapter)
    suspendMotionSurface(surface)
    expect(drawings[0]!.suspend).toHaveBeenCalledTimes(1)
    resumeMotionSurface(surface)
    expect(drawings[0]!.resume).toHaveBeenCalledTimes(1)
  })

  it('a resource disposed while away is not resumed, and unbinding disposes once', () => {
    const { adapter, shapes } = backend()
    const surface = createMotionSurface({ lifetime: 'retained' })
    const unbind = bindMotionSurface(surface, adapter)
    const shape = surface.shape({ d: 'M0 0 L1 1', viewBox: [0, 0, 1, 1] })
    suspendMotionSurface(surface)
    shape.dispose()
    resumeMotionSurface(surface)
    expect(shapes[0]!.resume).not.toHaveBeenCalled()
    unbind()
    expect(shapes[0]!.dispose).toHaveBeenCalledTimes(1)
  })
})

describe('drawing batch', () => {
  it('refuses an over-budget drawing instead of dropping items', () => {
    const { adapter } = backend()
    const surface = createMotionSurface()
    bindMotionSurface(surface, adapter)
    const many = Array.from({ length: motionDrawingLimits.items + 1 }, (_, index) =>
      dot(`d${index}`),
    )
    expect(() => surface.drawing(options(many))).toThrow(/at most 1024 items/)
    const drawing = surface.drawing(options())
    expect(() => drawing.set({ items: many })).toThrow(RangeError)
    expect(() => drawing.update([dot('x'), dot('x')])).toThrow(/unique/)
    const styles = Object.fromEntries(
      Array.from({ length: 65 }, (_, index) => [`s${index}`, { fill: '#000000' }]),
    )
    expect(() => drawing.set({ styles })).toThrow(/at most 64 styles/)
  })

  it('keeps the same renderer drawing through a retained pause', () => {
    const { adapter, drawings } = backend()
    const surface = createMotionSurface({ lifetime: 'retained' })
    bindMotionSurface(surface, adapter)
    const drawing = surface.drawing(options())
    suspendMotionSurface(surface)
    expect(drawing.suspended).toBe(true)
    drawing.update([dot('b', 7)])
    expect(drawings[0]!.update).toHaveBeenCalledWith([dot('b', 7)])
    resumeMotionSurface(surface)
    expect(drawings).toHaveLength(1)
    expect(drawing.suspended).toBe(false)
    expect(drawing.snapshot().attached).toBe(true)
  })
})

describe('text gradient', () => {
  it('needs two to eight colors and belongs to the presentation', () => {
    const { adapter, paints } = backend()
    const surface = createMotionSurface()
    const unbind = bindMotionSurface(surface, adapter)
    expect(() => surface.gradientText({ colors: ['#000000'] })).toThrow(TypeError)
    expect(() => surface.gradientText({ colors: Array(9).fill('#000000') })).toThrow(TypeError)
    const paint = surface.gradientText({ colors: ['#000000', '#ffffff'], sheen: {} })
    expect(paint.supported).toBe(true)
    paints[0]!.supported = false
    expect(paint.supported).toBe(false)
    unbind()
    expect(paints[0]!.dispose).toHaveBeenCalledTimes(1)
    expect(paint.disposed).toBe(true)
  })
})

describe('icon replacement bridge', () => {
  it('plays the renderer-built replacement through the surface and stops it on unbind', () => {
    const { adapter, symbol } = backend()
    const stop = vi.fn()
    symbol.mockImplementationOnce(() => ({ finished: new Promise<boolean>(() => {}), stop }))
    const surface = createMotionSurface()
    const unbind = bindMotionSurface(surface, adapter)
    const artwork = { replace: 'sys://bell.slash' }
    replaceMotionSymbol(surface, artwork)
    expect(symbol).toHaveBeenCalledWith(artwork)
    unbind()
    expect(stop).toHaveBeenCalled()
    expect(() => replaceMotionSymbol(surface, artwork)).toThrow(/unavailable/)
  })
})

describe('component entry points on the server', () => {
  const render = async (component: unknown, props: Record<string, unknown>) => {
    const { createSSRApp, h } = await import('vue')
    const { renderToString } = await import('@vue/server-renderer')
    const web = await import('../packages/web/src/index.js')
    const app = createSSRApp({ render: () => h(component as never, props) })
    app.use(web.createMavis())
    return renderToString(app)
  }

  it('renders a gradient headline as its own plain text and rejects a one-color gradient', async () => {
    const { MAnimatedText } = await import('../packages/web/src/index.js')
    const html = await render(MAnimatedText, {
      text: 'Light finds the letters.',
      gradient: { colors: ['#B83670', '#4262C4'], sheen: { width: 0.3 } },
    })
    expect(html).toContain('>Light finds the letters.<')
    expect(html).not.toContain('background-clip')
    await expect(
      render(MAnimatedText, { text: 'Hello', gradient: { colors: ['#B83670'] } }),
    ).rejects.toThrow(/gradient colors/)
  })

  it('renders a replaceable icon with one decorative layer and the app-owned label', async () => {
    const { MIcon } = await import('../packages/web/src/index.js')
    const { iconGlyph } = await import('../packages/core/src/icon.js')
    const html = await render(MIcon, {
      name: 'bell',
      replace: true,
      label: 'Notifications on',
      motionSurface: createMotionSurface(),
    })
    expect(html).toContain('aria-label="Notifications on"')
    expect(html.match(/data-jolt-symbol-layer/g)).toHaveLength(1)
    expect(html).toContain(iconGlyph('bell'))
  })
})
