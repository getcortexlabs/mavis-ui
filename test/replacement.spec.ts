import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { renderer, node } from './renderer.js'
import {
  bindMotionSurface,
  createMotionSurface,
  type MotionSurface,
  type MotionSurfaceAdapter,
} from '../packages/core/src/experimental.js'
import { createThemeContext, themeKey } from '../packages/core/src/vue/theme.js'
import { mavis, replacementMotion } from '../packages/core/src/index.js'
import {
  useFadeState,
  useFieldMessage,
  useHandover,
  useReplacement,
  useTextRoll,
} from '../packages/core/src/vue/replacement.js'

type Call = { kind: 'animate' | 'set' | 'roll'; values: unknown }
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
    rollTo: (value: unknown) => {
      calls.push({ kind: 'roll', values: value })
      return handle()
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
const recipe = (kind: Parameters<typeof replacementMotion>[1]) => replacementMotion(mavis, kind)

describe('replaced content', () => {
  it('rests a first value in place and crosses a changed one with the one before', async () => {
    const value = ref<string | null>('helper')
    const { result: copies, app } = host(() =>
      useReplacement(() => value.value, { motion: 'message' }),
    )
    const first = copies.value[0]!
    const outgoing = bind(first.surface)
    expect(outgoing.calls).toEqual([{ kind: 'set', values: recipe('message').rest }])

    value.value = 'error'
    await nextTick()
    // Both are there at once: the leaving one is marked, the new one is live.
    expect(copies.value.map((copy) => [copy.value, copy.leaving])).toEqual([
      ['helper', true],
      ['error', false],
    ])
    expect(outgoing.calls.at(-1)).toEqual({
      kind: 'animate',
      values: recipe('message').exit.keyframes,
    })
    const incoming = bind(copies.value[1]!.surface)
    expect(incoming.calls).toEqual([{ kind: 'animate', values: recipe('message').enter.keyframes }])
    outgoing.pending.at(-1)!(true)
    await settle()
    expect(copies.value.map((copy) => copy.value)).toEqual(['error'])

    // An empty value leaves without a successor.
    value.value = null
    await nextTick()
    expect(copies.value.map((copy) => copy.leaving)).toEqual([true])
    incoming.pending.at(-1)!(true)
    await settle()
    expect(copies.value).toEqual([])
    app.unmount()
  })

  it('replaces at once a copy that is not bound, as on a server', async () => {
    const value = ref('one')
    const { result: copies, app } = host(() =>
      useReplacement(() => value.value, { motion: 'fade' }),
    )
    value.value = 'two'
    await nextTick()
    expect(copies.value.map((copy) => [copy.value, copy.leaving])).toEqual([['two', false]])
    app.unmount()
  })

  it('keeps a field message in place when only its object changes', async () => {
    const props = ref({ text: 'Required', tone: 'danger' as const })
    const { result: copies, app } = host(() =>
      useFieldMessage({
        get text() {
          return props.value.text
        },
        get tone() {
          return props.value.tone
        },
      }),
    )
    const key = copies.value[0]!.key
    props.value = { text: 'Required', tone: 'danger' }
    await nextTick()
    expect(copies.value.map((copy) => copy.key)).toEqual([key])
    props.value = { text: '', tone: 'danger' }
    await nextTick()
    expect(copies.value).toEqual([])
    app.unmount()
  })

  it('fades a state layer between visible and hidden after its first state', async () => {
    const visible = ref(true)
    const { result: surface, app } = host(() => useFadeState(() => visible.value))
    const { calls } = bind(surface)
    expect(calls).toEqual([{ kind: 'set', values: { opacity: 1 } }])
    visible.value = false
    await settle()
    expect(calls.at(-1)).toEqual({ kind: 'animate', values: { opacity: 0 } })
    app.unmount()
  })

  it('fades out content that is handed over and lets it go when it has left', async () => {
    let left = 0
    const { result: surface, app } = host(() => useHandover(() => left++))
    const { calls, pending, release } = bind(surface)
    expect(calls).toEqual([{ kind: 'animate', values: recipe('fade').exit.keyframes }])
    pending[0]!(true)
    await settle()
    expect(left).toBe(1)
    // Unbound before it has gone, it is not let go by this surface.
    const again = bind(surface)
    again.release()
    again.pending[0]!(true)
    await settle()
    expect(left).toBe(1)
    release()
    app.unmount()
  })

  it('rolls a short count and leaves a long text to change at once', async () => {
    const value = ref<string | number>(3)
    const surface = createMotionSurface()
    const { app } = host(() =>
      useTextRoll(
        () => surface,
        () => value.value,
      ),
    )
    const { calls } = bind(surface)
    value.value = 4
    await settle()
    expect(calls).toEqual([{ kind: 'roll', values: 4 }])
    value.value = 'x'.repeat(400)
    await settle()
    expect(calls).toHaveLength(1)
    app.unmount()
  })
})
