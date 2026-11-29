import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick, ref, type Ref } from 'vue'
import { renderer, node } from './renderer.js'
import {
  bindMotionSurface,
  type MotionSurface,
  type MotionSurfaceAdapter,
} from '../packages/core/src/experimental.js'
import { createThemeContext, themeKey } from '../packages/core/src/vue/theme.js'
import { mavis } from '../packages/core/src/index.js'
import { useAvatarPhoto, useChipMark, useItemState } from '../packages/core/src/vue/item-motion.js'

type Call = { kind: 'animate' | 'set'; values: Record<string, unknown> }
function bind(surface: MotionSurface) {
  const calls: Call[] = []
  const pending: ((done: boolean) => void)[] = []
  const handle = () => {
    let finish!: (done: boolean) => void
    const finished = new Promise<boolean>((resolve) => (finish = resolve))
    pending.push(finish)
    return { finished, stop: () => finish(false) }
  }
  const adapter = {
    animate: (values: Record<string, unknown>) => {
      calls.push({ kind: 'animate', values })
      return handle()
    },
    set: (values: Record<string, unknown>) => {
      calls.push({ kind: 'set', values })
      return { finished: Promise.resolve(true), stop: () => {} }
    },
    supports: () => false,
  } as unknown as MotionSurfaceAdapter
  return { calls, pending, release: bindMotionSurface(surface, adapter) }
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

describe('item motion', () => {
  it('follows a state after the flush and never animates an unbound surface', async () => {
    const lean = ref(0)
    const { result: surface, app } = host(() => useItemState(() => ({ x: lean.value })))
    lean.value = 3
    await settle()
    const { calls, release } = bind(surface)
    expect(calls).toEqual([{ kind: 'set', values: { x: 3 } }])
    lean.value = 6
    await settle()
    expect(calls.at(-1)).toEqual({ kind: 'animate', values: { x: 6 } })
    release()
    lean.value = 0
    await settle()
    expect(calls).toHaveLength(2)
    app.unmount()
  })

  it('pops a selected chip mark and keeps a cleared check visible until it has left', async () => {
    const selected = ref(false),
      icon = ref(false)
    const { result, app } = host(() =>
      useChipMark(
        () => selected.value,
        () => icon.value,
      ),
    )
    const { calls, pending } = bind(result.surface)
    selected.value = true
    await settle()
    expect(calls.at(-1)?.values).toMatchObject({ scale: [0.4, 1] })
    expect(result.leaving.value).toBe(false)
    selected.value = false
    await settle()
    expect(result.leaving.value).toBe(true)
    expect(calls.at(-1)?.values).toMatchObject({ opacity: [1, 0] })
    pending.at(-1)!(true)
    await settle()
    expect(result.leaving.value).toBe(false)
    expect(calls.at(-1)).toEqual({ kind: 'set', values: { opacity: 1, scale: 1 } })
    icon.value = true
    selected.value = true
    await settle()
    selected.value = false
    await settle()
    expect(result.leaving.value).toBe(false)
    expect(calls.at(-1)?.values).toMatchObject({ scale: [0.4, 1] })
    app.unmount()
  })

  it('hides a cleared check at once when the mark has no presentation', async () => {
    const selected = ref(true)
    const { result, app } = host(() =>
      useChipMark(
        () => selected.value,
        () => false,
      ),
    )
    selected.value = false
    await settle()
    expect(result.leaving.value).toBe(false)
    app.unmount()
  })

  it('reveals a decoded photo and hides a replaced one without motion', async () => {
    const ready: Ref<boolean> = ref(false)
    const { result: surface, app } = host(() => useAvatarPhoto(() => ready.value))
    const { calls } = bind(surface)
    expect(calls).toEqual([{ kind: 'set', values: { opacity: 0, scale: 1 } }])
    ready.value = true
    await settle()
    expect(calls.at(-1)).toEqual({
      kind: 'animate',
      values: { opacity: [0, 1], scale: [1.06, 1] },
    })
    ready.value = false
    await settle()
    expect(calls.at(-1)).toEqual({ kind: 'set', values: { opacity: 0, scale: 1 } })
    app.unmount()
    const appearing = host(() => useAvatarPhoto(() => true, true))
    const second = bind(appearing.result)
    expect(second.calls[0]?.kind).toBe('animate')
    appearing.app.unmount()
  })
})
