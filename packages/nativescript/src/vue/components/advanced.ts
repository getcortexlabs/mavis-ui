import { GestureSurface, gestures, type GestureEvent } from '@rafaelaugusto/jolt/gestures'
import { attachMotionGesture } from '@getcortexlabs/mavis-core/experimental'
import { relateNativeGestures } from '../../native/gesture-relate'
import {
  defineComponent,
  registerElement,
  h,
  mergeProps,
  onBeforeUnmount,
  onDeactivated,
  onActivated,
  watch,
  type PropType,
} from 'nativescript-vue'
import { reducedMotion } from '@rafaelaugusto/jolt'
import { MIcon } from './MIcon.js'
import { type View, type EventData, Application } from '@nativescript/core'
import {
  createTreeSelect,
  createMasonry,
  createHeatmap,
  createNotificationCenter,
  createImageCropper,
  createScheduler,
  advancedCanvasProps,
  advancedCellProps,
  advancedGestureProps,
} from '@getcortexlabs/mavis-core/vue'
import type { CropSource } from '@getcortexlabs/mavis-core'
import type { MotionSurface } from '@getcortexlabs/mavis-core/experimental'
import { loadCropImage } from '../../native/image-crop'
import { schedulerParts } from '../../native/date-format'
import { notifyAccessibilityLayout } from '../../native/accessibility-layout'
import { MBox, MColumn, MRow } from './layout.js'
import { MStack } from './MStack.js'
import { MCard } from './MCard.js'
import { MText } from './MText.js'
import { useMotionRegion } from '../use-motion-region.js'
import { MButton } from './MButton.js'
import { MInput } from './MInput.js'
import { MImage } from './MImage.js'
import { MCheckbox } from './MCheckbox.js'
import { MSlider } from './MSlider.js'
import { MPopover } from './MPopover.js'
import { ChartSight } from './ChartSight.js'

const Host = defineComponent({
  inheritAttrs: false,
  props: { label: String },
  setup(props, { attrs, slots, expose }) {
    let view: View | undefined
    expose({
      focus(id?: string) {
        const target = (id ? view?.getViewById(id) : view) as View | undefined
        if (target) {
          target.focus()
          notifyAccessibilityLayout(target)
        }
      },
    })
    return () =>
      h(
        'GridLayout',
        mergeProps(attrs, {
          width: '100%',
          accessibilityLabel: props.label,
          onLoaded: (e: EventData) => (view = e.object as View),
          onUnloaded: () => (view = undefined),
        }),
        slots.default?.(),
      )
  },
})
const Measure = defineComponent({
  emits: ['width'],
  setup(_, { slots, emit }) {
    let last = -1
    const measure = (e: EventData) => {
      const width = (e.object as View).getActualSize().width
      if (Number.isFinite(width) && width > 0 && Math.abs(width - last) > 0.5) {
        last = width
        emit('width', width)
      }
    }
    return () => h('GridLayout', { width: '100%', onLayoutChanged: measure }, slots.default?.())
  },
})
const Canvas = defineComponent({
  props: advancedCanvasProps,
  setup(props, { slots }) {
    const region = useMotionRegion(() => props.motionRegion)
    return () =>
      h(
        'AbsoluteLayout',
        { ...region, width: props.width ?? '100%', height: props.height },
        slots.default?.(),
      )
  },
})
const Cell = defineComponent({
  inheritAttrs: false,
  props: advancedCellProps,
  emits: ['height'],
  setup(props, { attrs, slots, emit }) {
    let last = -1
    const measure = (e: EventData) => {
      if (!props.measure) return
      const height = (e.object as View).getActualSize().height
      if (Number.isFinite(height) && height >= 0 && Math.abs(height - last) > 0.5) {
        last = height
        emit('height', height)
      }
    }
    return () =>
      h(
        'GridLayout',
        mergeProps(attrs, {
          left: props.x,
          top: props.y,
          width: props.width,
          height: props.height,
          verticalAlignment: 'top',
        }),
        [h(MBox, { width: '100%', height: props.height, onLayoutChanged: measure }, slots)],
      )
  },
})
const Scroll = defineComponent({
  setup(_, { slots }) {
    return () =>
      h(
        'ScrollView',
        { orientation: 'horizontal', width: '100%', scrollBarIndicatorVisible: true },
        [h('StackLayout', { orientation: 'horizontal' }, slots.default?.())],
      )
  },
})
registerElement('MavisContact', () => GestureSurface, { viewFlags: 4 })
const Gesture = defineComponent({
  inheritAttrs: false,
  props: advancedGestureProps,
  emits: ['gesture', 'step'],
  setup(props, { attrs, slots, emit }) {
    let view: GestureSurface | undefined
    let input: ReturnType<typeof gestures> | undefined
    let detach: (() => void) | undefined
    const cancel = () => input?.cancel()
    function release() {
      Application.off(Application.suspendEvent, cancel)
      detach?.()
      detach = undefined
      input?.dispose()
      input = undefined
    }
    function connect() {
      release()
      if (!view?.isLoaded || props.disabled) return
      const frame = props.frame
      function bounds(scale: number) {
        if (!frame) return
        const dx = (frame.width * (scale - 1)) / 2,
          dy = (frame.height * (scale - 1)) / 2
        return {
          left: Math.min(0, -frame.right * scale - dx),
          right: Math.max(0, frame.left * scale + dx),
          top: Math.min(0, -frame.bottom * scale - dy),
          bottom: Math.max(0, frame.top * scale + dy),
        }
      }
      let previousScale = 1
      function move(event: GestureEvent) {
        if (frame && previousScale !== event.scale) {
          previousScale = event.scale
          input?.updateBounds(bounds(event.scale)!)
        }
        emit('gesture', { ...event, phase: 'move' })
      }
      function reset() {
        previousScale = 1
        if (frame) input?.updateBounds(bounds(1)!)
        input?.jumpTo({ x: 0, y: 0, scale: 1 })
      }
      input = gestures(view, {
        pan: frame ? { bounds: bounds(1) } : true,
        ...(frame && { pinch: { min: Math.min(1, frame.min), max: frame.max } }),
        onStart() {
          emit('gesture', { phase: 'start' })
        },
        onMove: move,
        onEnd(event) {
          move(event)
          emit('gesture', { phase: 'end' })
          reset()
        },
        onCancel() {
          emit('gesture', { phase: 'cancel' })
          reset()
        },
      })
      if (props.gesture)
        detach = attachMotionGesture(props.gesture, {
          gesture: input,
          relate: relateNativeGestures,
        })
      Application.on(Application.suspendEvent, cancel)
    }
    onBeforeUnmount(release)
    onDeactivated(release)
    onActivated(connect)
    watch(() => [props.disabled, props.gesture, props.frame], connect)
    return () =>
      h(
        'MavisContact',
        mergeProps(attrs, {
          accessibilityLabel: props.label,
          accessible: true,
          isEnabled: !props.disabled,
          onLoaded: (e: EventData) => {
            view = e.object as GestureSurface
            connect()
          },
          onUnloaded: () => {
            release()
            view = undefined
          },
        }),
        slots.default?.(),
      )
  },
})
const CropPreview = defineComponent({
  props: {
    source: { type: Object as PropType<CropSource>, required: true },
    width: Number,
    height: Number,
    motionSurface: Object as PropType<MotionSurface>,
  },
  setup(props) {
    return () =>
      h('AbsoluteLayout', { width: '100%', height: '100%', isUserInteractionEnabled: false }, [
        h(
          MBox,
          {
            left: 0,
            top: 0,
            width: props.width,
            height: props.height,
            motionSurface: props.motionSurface,
          },
          () =>
            h('Image', {
              src: props.source!.preview,
              width: props.width,
              height: props.height,
              stretch: 'fill',
              accessible: false,
            }),
        ),
      ])
  },
})
const ui = {
  Box: MBox,
  Column: MColumn,
  Row: MRow,
  Stack: MStack,
  Card: MCard,
  Text: MText,
  Button: MButton,
  Input: MInput,
  Image: MImage,
  Checkbox: MCheckbox,
  Slider: MSlider,
  Popover: MPopover,
  Segmented: MBox,
  Host,
  Measure,
  Cell,
  Canvas,
  Scroll,
  Gesture,
  CropPreview,
  Sight: ChartSight,
}
export const MTreeSelect = createTreeSelect(
  { ...ui, Icon: MIcon, reduced: () => reducedMotion() },
  'native',
)
export const MMasonry = createMasonry(ui, 'native')
export const MHeatmap = createHeatmap(ui, 'native')
export const MNotificationCenter = createNotificationCenter({ ...ui, Icon: MIcon }, 'native')
export const MImageCropper = createImageCropper(ui, 'native', loadCropImage)
export const MScheduler = createScheduler(ui, 'native', {
  parts: (instant, timeZone) => schedulerParts(instant, { timeZone }),
})
