import { defineComponent, h } from 'vue'
import { civilDate, type SchedulerClock } from '@getcortexlabs/mavis-core'
import {
  advancedCanvasProps,
  advancedCellProps,
  advancedGestureProps,
  createScheduler,
  useMavisTheme,
  type AdvancedGesture,
  type AdvancedUI,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DragEvent, KeyEvent, NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'
import { MButton, MCard } from './actions.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MText } from './text.js'

const formats = new Map<string, Intl.DateTimeFormat>()

/** Wall time in a zone through Intl, as on the Web: the desktop hosts run on Node. */
export const schedulerClock: SchedulerClock = {
  parts(instant, timeZone) {
    let format = formats.get(timeZone)
    if (!format) {
      format = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
      if (formats.size >= 32) formats.clear()
      formats.set(timeZone, format)
    }
    const parts = Object.fromEntries(format.formatToParts(instant).map((p) => [p.type, p.value]))
    return {
      date: civilDate(`${parts.year!.padStart(4, '0')}-${parts.month}-${parts.day}`),
      minute: Number(parts.hour) * 60 + Number(parts.minute),
    }
  },
}

/** The named group around the scheduler; it can hand the keyboard to one of its controls. */
const Host = defineComponent({
  name: 'MavisSchedulerHost',
  inheritAttrs: false,
  props: { label: String },
  setup(props, { attrs, slots, expose }) {
    const host = useDesktopHost()
    const node = useNode()
    const inside = (target: NativeNode | undefined) => {
      for (let current = target; current; current = current.parent ?? undefined)
        if (current === node.value) return true
      return false
    }
    expose({
      focus(id?: string) {
        const target = id ? host.find(id) : node.value
        if (target && inside(target)) host.backend.focus(target)
      },
    })
    return () => {
      const { id, ...rest } = attrs
      return h(
        'view',
        {
          ref: node,
          direction: 'column',
          align: 'stretch',
          ...hostAttrs('MScheduler', { id: id as string | undefined }, rest),
          label: props.label,
          role: 'group',
        },
        slots.default?.(),
      )
    }
  },
})

/** A box that clips its content when the shared scheduler asks it to. */
const Box = defineComponent({
  name: 'MavisSchedulerBox',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { clipToBounds, ...rest } = attrs
      return h(MBox, clipToBounds ? { ...rest, native: { clip: true } } : rest, slots)
    }
  },
}) as unknown as typeof MBox

/** A button the shared scheduler may give an exact height, for a short event. */
const Button = defineComponent({
  name: 'MavisSchedulerButton',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { height, ...rest } = attrs
      return h(
        MButton,
        height === undefined ? rest : { ...rest, native: { height, minHeight: 0, paddingY: 0 } },
        slots,
      )
    }
  },
}) as unknown as typeof MButton

/** Text the shared scheduler may give a width, for the hours down the side. */
const Text = defineComponent({
  name: 'MavisSchedulerText',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { width, ...rest } = attrs
      return h(MText, width === undefined ? rest : { ...rest, native: { width } }, slots)
    }
  },
}) as unknown as typeof MText

/** The buttons under a selected event, in a row that wraps. */
const Stack = defineComponent({
  name: 'MavisSchedulerStack',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { direction: _direction, responsive: _responsive, ...rest } = attrs
      return h(MRow, { ...rest, wrap: true }, slots)
    }
  },
})

const Scroll = defineComponent({
  name: 'MavisSchedulerScroll',
  setup(_, { slots }) {
    return () =>
      h('scroll', { scroll: 'x', direction: 'column', align: 'start' }, slots.default?.())
  },
})

/** The area the hours, days and events are placed on. */
const Canvas = defineComponent({
  name: 'MavisSchedulerCanvas',
  props: advancedCanvasProps,
  setup(props, { slots }) {
    return () =>
      h('view', { layout: 'layers', width: props.width, height: props.height }, slots.default?.())
  },
})

/** One thing placed on the canvas at a point, with a size. */
const Cell = defineComponent({
  name: 'MavisSchedulerCell',
  inheritAttrs: false,
  props: advancedCellProps,
  emits: ['height'],
  setup(props, { attrs, slots }) {
    return () =>
      h(
        'view',
        {
          layout: 'layers',
          justifySelf: 'start',
          alignSelf: 'start',
          offsetX: props.x,
          offsetY: props.y,
          width: props.width,
          height: props.height,
          // The current time is drawn over the events and lets the pointer through to them.
          passthrough: attrs.isUserInteractionEnabled === false || undefined,
        },
        slots.default?.(),
      )
  },
})

/** A handle an event is dragged by, or stepped with the arrow keys. */
const Gesture = defineComponent({
  name: 'MavisSchedulerGesture',
  inheritAttrs: false,
  props: advancedGestureProps,
  emits: {
    gesture: (_value: AdvancedGesture) => true,
    step: (_value: { x: number; y: number }) => true,
  },
  setup(props, { emit, slots }) {
    const { theme } = useMavisTheme()
    let dragging = false
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }
    return () =>
      h(
        'press',
        {
          label: props.label,
          role: 'button',
          disabled: props.disabled || undefined,
          cursor: props.disabled ? undefined : 'grab',
          focusColor: theme.value.colors.primary,
          onDrag: (event: DragEvent) => {
            if (props.disabled && event.phase === 'start') return
            if (event.phase === 'start') dragging = true
            else if (!dragging) return
            if (event.phase === 'end' || event.phase === 'cancel') dragging = false
            emit('gesture', { phase: event.phase, x: event.dx, y: event.dy, scale: 1 })
          },
          onKey: (event: KeyEvent) => {
            if (event.key === 'Escape' && dragging) {
              dragging = false
              emit('gesture', { phase: 'cancel', x: 0, y: 0, scale: 1 })
              return true
            }
            const step = steps[event.key]
            if (!step || props.disabled || event.mod || event.alt) return false
            emit('step', { x: step[0], y: step[1] })
            return true
          },
        },
        slots.default?.(),
      )
  },
})

/** Parts of the shared collections that the scheduler never opens. */
const unused = defineComponent({
  name: 'MavisSchedulerUnused',
  setup() {
    throw new Error('The desktop scheduler does not use this part.')
  },
})

const ui: AdvancedUI = {
  Box,
  Column: MColumn,
  Row: MRow,
  Stack,
  Card: MCard,
  Text,
  Button,
  Input: unused,
  Checkbox: unused,
  Slider: unused,
  Popover: unused,
  Segmented: unused,
  Image: unused,
  Host,
  Measure: unused,
  Canvas,
  Cell,
  Scroll,
  Gesture,
  Sight: unused,
}

// The native branch clips events and lets the pointer through the current time by property,
// which the boxes and cells above translate for the hosts.
export const MScheduler = createScheduler(ui, 'native', schedulerClock)
