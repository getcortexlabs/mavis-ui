import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, onBeforeUnmount, onMounted, ref, type PropType } from 'vue'
import { createMotionCell, createSortIcon } from '../packages/core/src/vue/collection-motion.js'
import { createEditorControls } from '../packages/core/src/vue/editor-controls.js'
import {
  bindMotionSurface,
  type MotionFrames,
  type MotionOptions,
  type MotionSurface,
  type MotionValues,
} from '../packages/core/src/experimental.js'
import { fire, node, renderer, type TestNode } from './renderer.js'

interface Played {
  owner: string
  frames: MotionFrames
  options?: MotionOptions
  stop: ReturnType<typeof vi.fn>
}

/** A primitive that binds its motion surface like a renderer would, and records every frame. */
function recorder(
  tag: string,
  played: Played[],
  writes: { owner: string; values: MotionValues }[],
) {
  return defineComponent({
    props: {
      motionSurface: Object as PropType<MotionSurface>,
      name: String,
      label: String,
      text: String,
    },
    setup(props, { slots }) {
      let release: (() => void) | undefined
      const owner = () => props.name ?? props.label ?? props.text ?? tag
      onMounted(() => {
        if (props.motionSurface)
          release = bindMotionSurface(props.motionSurface, {
            animate(frames, options) {
              const stop = vi.fn()
              played.push({ owner: owner(), frames, options, stop })
              return { finished: new Promise<boolean>(() => {}), stop }
            },
            set(values) {
              writes.push({ owner: owner(), values })
              return { finished: Promise.resolve(true), stop() {} }
            },
          })
      })
      onBeforeUnmount(() => release?.())
      return () => h(tag, { label: props.label ?? props.text }, slots.default?.())
    },
  })
}

function flush() {
  return new Promise((resolve) => setTimeout(resolve))
}

describe('collection motion', () => {
  it('flips a sort arrow with a spring and pops it in when a column becomes the key', async () => {
    const played: Played[] = []
    const writes: { owner: string; values: MotionValues }[] = []
    const SortIcon = createSortIcon({ Icon: recorder('icon', played, writes) })
    const direction = ref<'ascending' | 'descending' | undefined>()
    const app = renderer.createApp({ render: () => h(SortIcon, { direction: direction.value }) })
    app.mount(node('root'))
    expect(writes.at(-1)!.values).toEqual({ rotate: 0, scale: 1 })
    direction.value = 'ascending'
    await flush()
    expect(played.at(-1)!.frames).toEqual({ scale: [0.55, 1] })
    direction.value = 'descending'
    await flush()
    expect(played.at(-1)!.frames).toEqual({ rotate: 180, scale: 1 })
    expect(played.at(-1)!.options).toMatchObject({ type: 'spring' })
    app.unmount()
  })

  it('plays an arrival once, answers each signal and settles at rest', async () => {
    const played: Played[] = []
    const writes: { owner: string; values: MotionValues }[] = []
    const Cell = createMotionCell({ Box: recorder('box', played, writes) })
    const signal = ref(0)
    const shown = ref(true)
    const app = renderer.createApp({
      render: () =>
        shown.value ? h(Cell, { appear: 'pop', index: 2, signal: signal.value }) : null,
    })
    app.mount(node('root'))
    expect(played).toHaveLength(1)
    expect(played[0]!.frames).toMatchObject({ scale: [0.4, 1] })
    expect(played[0]!.options).toMatchObject({ delay: 90 })
    signal.value++
    await flush()
    expect(played).toHaveLength(2)
    expect(played[1]!.frames).toHaveProperty('x')
    signal.value++
    await flush()
    expect(played).toHaveLength(3)
    app.unmount()
    expect(played[2]!.stop).toHaveBeenCalled()
  })

  it('shakes the tag that is already there when it is typed again, without moving the editor', async () => {
    const played: Played[] = []
    const writes: { owner: string; values: MotionValues }[] = []
    const Box = recorder('box', played, writes)
    const Plain = defineComponent({
      props: { text: String, label: String },
      setup:
        (props, { slots }) =>
        () =>
          h('plain', { label: props.label }, slots.default?.()),
    })
    const Input = defineComponent({
      props: { modelValue: String, label: String },
      emits: ['update:modelValue', 'submit', 'action'],
      setup:
        (props, { emit }) =>
        () =>
          h('input', {
            value: props.modelValue,
            label: props.label,
            onType: (text: string) => emit('update:modelValue', text),
          }),
    })
    const Chip = defineComponent({
      props: { label: String },
      emits: ['remove'],
      setup:
        (props, { emit }) =>
        () =>
          h('chip', { label: props.label, onClick: () => emit('remove') }),
    })
    const { MTagInput } = createEditorControls(
      { Row: Plain, Column: Plain, Input, Chip, Button: Plain, Avatar: Plain, Box },
      'native',
    )
    const tags = ref(['35mm', 'Coast'])
    const root = node('root')
    const app = renderer.createApp({
      render: () =>
        h(MTagInput, {
          label: 'Tags',
          modelValue: tags.value,
          'onUpdate:modelValue': (value: string[]) => {
            tags.value = value
          },
        }),
    })
    app.mount(root)
    await flush()
    const all = (parent: TestNode): TestNode[] => [parent, ...parent.children.flatMap(all)]
    const editor = all(root).find((item) => item.tag === 'input')!
    fire(editor, 'onType', 'Sunset,')
    await flush()
    expect(tags.value).toEqual(['35mm', 'Coast', 'Sunset'])
    const arrivals = played.filter((entry) => 'scale' in entry.frames)
    expect(arrivals).toHaveLength(1)
    fire(editor, 'onType', '35MM,')
    await flush()
    expect(tags.value).toEqual(['35mm', 'Coast', 'Sunset'])
    const shakes = played.filter((entry) => 'x' in entry.frames)
    expect(shakes).toHaveLength(1)
    app.unmount()
  })
})
