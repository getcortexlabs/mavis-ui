import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import { renderer, node } from './renderer.js'
import { buttonIconPose, iconGesture } from '../packages/core/src/index.js'
import { useActionOutcome } from '../packages/core/src/vue/button-motion.js'
import { createThemeContext, themeKey } from '../packages/core/src/vue/theme.js'
import { mavis } from '../packages/core/src/index.js'

describe('button icon gestures', () => {
  it('moves directional icons the way they point and turns or swells the others', () => {
    expect(iconGesture('arrow-right')).toEqual({ x: 3 })
    expect(iconGesture('chevron-left')).toEqual({ x: -3 })
    expect(iconGesture('arrow-down-right')).toEqual({ x: 3, y: 3 })
    expect(iconGesture('arrow-up')).toEqual({ y: -3 })
    expect(iconGesture('send')).toEqual({ x: 2, y: -2 })
    expect(iconGesture('download')).toEqual({ y: 3 })
    expect(iconGesture('plus')).toEqual({ rotate: 90 })
    expect(iconGesture('heart')).toEqual({ scale: 1.15 })
    expect(iconGesture(undefined)).toEqual({})
  })

  it('rests at identity, carries the hover gesture further on press and presses others in', () => {
    const rest = { x: 0, y: 0, rotate: 0, scale: 1 }
    expect(buttonIconPose('arrow-right', 'rest')).toEqual(rest)
    expect(buttonIconPose(undefined, 'press')).toEqual(rest)
    expect(buttonIconPose('arrow-right', 'hover')).toEqual({ ...rest, x: 3 })
    expect(buttonIconPose('arrow-right', 'press')).toEqual({ ...rest, x: 6 })
    expect(buttonIconPose('plus', 'press')).toEqual({ ...rest, rotate: 180 })
    expect(buttonIconPose('heart', 'hover')).toEqual({ ...rest, scale: 1.15 })
    expect(buttonIconPose('heart', 'press')).toEqual({ ...rest, scale: 0.86 })
  })
})

describe('action outcome', () => {
  it('plays only while its surface is presented and is released with its owner', async () => {
    let outcome!: ReturnType<typeof useActionOutcome>
    const app = renderer.createApp({
      setup() {
        outcome = useActionOutcome()
        return () => h('div')
      },
    })
    app.provide(themeKey, createThemeContext(mavis))
    app.mount(node('root'))
    await nextTick()
    expect(outcome.surface.available).toBe(false)
    expect(outcome.confirm()).toBe(false)
    expect(outcome.refuse()).toBe(false)
    app.unmount()
  })
})
