import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { createSSRApp } from 'vue'
import { renderer, node } from './renderer.js'
import {
  bindMotionSurface,
  type MotionSurface,
  type MotionSurfaceAdapter,
} from '../packages/core/src/experimental.js'
import { createThemeContext, themeKey } from '../packages/core/src/vue/theme.js'
import { imageProps } from '../packages/core/src/vue/configurator-props.js'
import { imageCompareProps } from '../packages/core/src/vue/interactive-props.js'
import { mavis } from '../packages/core/src/index.js'
import {
  compareHintFrames,
  imageRevealMotion,
  slideEntrance,
  useCompareHandle,
  useCropGrid,
  useImageReveal,
} from '../packages/core/src/vue/media-motion.js'
import { createMavis } from '../packages/web/src/index.js'
import { MImage } from '../packages/web/src/components/MImage.js'

type Call = { kind: 'animate' | 'set' | 'blur' | 'blur-animate'; values: unknown }
function bind(surface: MotionSurface, blur = false) {
  const calls: Call[] = []
  const handle = () => ({ finished: new Promise<boolean>(() => {}), stop: () => {} })
  const adapter = {
    animate: (values: Record<string, unknown>) => {
      calls.push({ kind: 'animate', values })
      return handle()
    },
    set: (values: Record<string, unknown>) => {
      calls.push({ kind: 'set', values })
      return { finished: Promise.resolve(true), stop: () => {} }
    },
    supports: (effect: string) => blur && effect === 'blur',
    blur: (options: Record<string, unknown>) => {
      calls.push({ kind: 'blur', values: options })
      return {
        animate: (amount: number) => {
          calls.push({ kind: 'blur-animate', values: amount })
          return handle()
        },
        set: () => {},
        stop: () => {},
        snapshot: () => ({ amount: 0, appliedAmount: 0, backend: 'css-filter', attached: true }),
        dispose: () => {},
      }
    },
  } as unknown as MotionSurfaceAdapter
  return { calls, release: bindMotionSurface(surface, adapter) }
}
function host<T>(setup: () => T) {
  let result!: T
  const app = renderer.createApp(
    defineComponent({
      setup() {
        result = setup()
        return () => null
      },
    }),
  )
  app.provide(themeKey, createThemeContext(mavis))
  app.mount(node('root'))
  return { result, app }
}
const settle = async () => {
  for (let i = 0; i < 4; i++) await nextTick()
}

describe('media motion', () => {
  it('keeps fade as the default image reveal and validates the new prop', () => {
    expect(imageProps.reveal.default).toBe('fade')
    expect(imageProps.reveal.validator('settle')).toBe(true)
    expect(imageProps.reveal.validator('bounce')).toBe(false)
    expect(imageRevealMotion(mavis, 'fade')!.keyframes).toEqual({ opacity: [0, 1] })
    expect(imageRevealMotion(mavis, 'settle')!.keyframes).toEqual({
      opacity: [0, 1],
      scale: [1.06, 1],
    })
    expect(imageRevealMotion(mavis, 'none')).toBeUndefined()
    expect(imageCompareProps.hint).toBe(Boolean)
  })

  it('reveals a decoded photo once per binding and sharpens it only where content blur is used', () => {
    const reveal = ref<'fade' | 'settle' | 'none'>('settle')
    const web = host(() => useImageReveal(() => reveal.value, true))
    const bound = bind(web.result, true)
    expect(bound.calls.map((call) => call.kind)).toEqual(['animate', 'blur', 'blur-animate'])
    expect(bound.calls[1]!.values).toMatchObject({ amount: 1 })
    expect(bound.calls[2]!.values).toBe(0)
    bound.release()
    const native = host(() => useImageReveal(() => reveal.value, false))
    expect(bind(native.result, true).calls.map((call) => call.kind)).toEqual(['animate'])
    reveal.value = 'none'
    const still = host(() => useImageReveal(() => reveal.value, true))
    expect(bind(still.result, true).calls).toEqual([
      { kind: 'set', values: { opacity: 1, scale: 1 } },
    ])
    for (const app of [web.app, native.app, still.app]) app.unmount()
  })

  it('stretches a held compare handle along its divider and nudges a keyboard step', async () => {
    const held = ref(false),
      vertical = ref(false)
    const { result, app } = host(() =>
      useCompareHandle(
        () => held.value,
        () => vertical.value,
      ),
    )
    const { calls } = bind(result.surface)
    expect(calls[0]).toEqual({ kind: 'set', values: { scaleX: 1, scaleY: 1, x: 0, y: 0 } })
    held.value = true
    await settle()
    expect(calls.at(-1)).toEqual({ kind: 'animate', values: { scaleX: 0.9, scaleY: 1.2 } })
    vertical.value = true
    await settle()
    expect(calls.at(-1)).toEqual({ kind: 'animate', values: { scaleX: 1.2, scaleY: 0.9 } })
    result.nudge(-3)
    expect(calls.at(-1)!.values).toEqual({ y: [0, -mavis.motion.enterOffset * 0.6, 0] })
    const count = calls.length
    result.nudge(0)
    expect(calls).toHaveLength(count)
    app.unmount()
  })

  it('returns the hint and the crop guides to rest', async () => {
    const frames = compareHintFrames()
    expect(frames[0]).toBe(0)
    expect(frames.at(-1)).toBe(0)
    expect(Math.max(...frames.map(Math.abs))).toBeLessThanOrEqual(10)
    const active = ref(false),
      animated = ref(true)
    const { result, app } = host(() =>
      useCropGrid(
        () => active.value,
        () => animated.value,
      ),
    )
    const { calls } = bind(result)
    expect(calls[0]).toEqual({ kind: 'set', values: { opacity: 0.35 } })
    active.value = true
    await settle()
    expect(calls.at(-1)).toEqual({ kind: 'animate', values: { opacity: 1 } })
    animated.value = false
    active.value = false
    await settle()
    expect(calls.at(-1)).toEqual({ kind: 'set', values: { opacity: 0.35 } })
    app.unmount()
  })

  it('brings a flicked slide in from further away, with depth', () => {
    const calm = slideEntrance(mavis, 1, 0).keyframes
    const flicked = slideEntrance(mavis, -1, 1600).keyframes
    expect(calm.scale).toEqual([0.94, 1])
    expect(calm.x![0]).toBe(48)
    expect(flicked.x![0]).toBeLessThan(-48)
    expect(flicked.x![0]).toBeGreaterThanOrEqual(-140)
    expect(slideEntrance(mavis, 1, 99999).keyframes.x![0]).toBe(140)
  })

  it('renders a settled image placeholder with a shimmer on the server only while loading', async () => {
    const render = (reveal: 'fade' | 'settle') => {
      const app = createSSRApp({
        render: () => h(MImage, { src: '/photo.png', alt: 'A photo', reveal }),
      })
      app.use(createMavis())
      return renderToString(app)
    }
    expect(await render('settle')).toContain('m-image-shimmer')
    expect(await render('fade')).not.toContain('m-image-shimmer')
    expect(await render('settle')).toContain('A photo: Loading image')
  })
})
