import { expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, onMounted, type PropType } from 'vue'
import { createScrollComponents } from '../packages/core/src/vue/scroll-frame.js'
import {
  bindMotionScrollSource,
  bindMotionSurface,
  type MotionScrollSource,
  type MotionSurface,
} from '../packages/core/src/experimental.js'
import {
  bindMotionRegion,
  type MotionRegion,
  type MotionRegionAdapter,
} from '../packages/core/src/experimental-regions.js'
import { node, renderer } from './renderer.js'

const passthrough = defineComponent({
  setup:
    (_, { slots }) =>
    () =>
      h('view', slots.default?.()),
})

it('hides Jolt’s native ring under its own refresh mark and announces each outcome', async () => {
  const scrollHeader = vi.fn(() => ({
    ready: true,
    state: { offset: 0, refreshing: false },
    refresh: async () => true,
    cancelRefresh() {},
    remeasure: async () => {},
    preserveAnchor: async () => {},
    scrollToItem: () => true,
    scrollToTop() {},
    pause() {},
    play() {},
    dispose() {},
  }))
  const Frame = defineComponent({
    props: {
      region: { type: Object as PropType<MotionRegion>, required: true },
      source: { type: Object as PropType<MotionScrollSource>, required: true },
    },
    setup(props, { slots }) {
      onMounted(() => {
        bindMotionRegion(props.region, {
          kind: 'native',
          scrollHeader,
        } as unknown as MotionRegionAdapter)
        bindMotionScrollSource(props.source, {} as never)
      })
      return () => h('frame', [slots.default?.(), slots.overlay?.()])
    },
  })
  const Box = defineComponent({
    props: { motionSurface: Object as PropType<MotionSurface> },
    setup(props, { slots }) {
      onMounted(() => {
        if (props.motionSurface)
          bindMotionSurface(props.motionSurface, {
            animate: () => ({ finished: Promise.resolve(true), stop() {} }),
            set: () => ({ finished: Promise.resolve(true), stop() {} }),
          })
      })
      return () => h('box', slots.default?.())
    },
  })
  const { MRefreshControl } = createScrollComponents(
    {
      Frame,
      Box,
      Row: passthrough,
      Column: passthrough,
      Text: Box,
      Image: passthrough,
      Button: passthrough,
      Icon: passthrough,
    },
    'native',
  )
  const props = {
    label: 'Inbox',
    height: 600,
    refresh: async () => {},
    refreshingLabel: 'Refreshing',
    successLabel: 'Up to date',
    errorLabel: 'Could not refresh',
  }
  renderer.createApp({ render: () => h(MRefreshControl, props) }).mount(node('root'))
  await nextTick()
  await nextTick()
  expect(scrollHeader).toHaveBeenCalledOnce()
  const options = (scrollHeader.mock.calls[0] as unknown as [unknown, Record<string, unknown>])[1]
  expect(options.refreshIndicator).toBe(false)
  expect({ ...(options.refreshAnnouncements as object) }).toEqual({
    started: 'Refreshing',
    succeeded: 'Up to date',
    failed: 'Could not refresh',
  })
})
