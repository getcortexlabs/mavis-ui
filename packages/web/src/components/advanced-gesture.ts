import {
  defineComponent,
  h,
  mergeProps,
  onMounted,
  onBeforeUnmount,
  onActivated,
  onDeactivated,
  ref,
  watch,
} from 'vue'
import { advancedGestureProps, type AdvancedGesture } from '@getcortexlabs/mavis-core/vue'

export const Gesture = defineComponent({
  inheritAttrs: false,
  props: advancedGestureProps,
  emits: ['gesture', 'step'],
  setup(props, { attrs, slots, emit }) {
    const root = ref<HTMLElement>()
    const points = new Map<number, { x: number; y: number }>()
    let origin = { x: 0, y: 0 },
      distance = 0,
      last = { x: 0, y: 0, scale: 1 },
      active = false
    function metrics() {
      const values = [...points.values()]
      return {
        x: values.reduce((a, p) => a + p.x, 0) / values.length,
        y: values.reduce((a, p) => a + p.y, 0) / values.length,
        distance:
          values.length === 2
            ? Math.hypot(values[0]!.x - values[1]!.x, values[0]!.y - values[1]!.y)
            : 0,
      }
    }
    function send(phase: AdvancedGesture['phase']) {
      emit('gesture', { phase, ...last })
    }
    function clear(cancel = true) {
      if (active) {
        active = false
        send(cancel ? 'cancel' : 'end')
      }
      for (const id of points.keys()) {
        if (root.value?.hasPointerCapture(id)) root.value.releasePointerCapture(id)
      }
      points.clear()
      distance = 0
      last = { x: 0, y: 0, scale: 1 }
    }
    function down(e: PointerEvent) {
      if (props.disabled || e.button !== 0 || points.size >= 2) return
      e.preventDefault()
      root.value?.focus({ preventScroll: true })
      points.set(e.pointerId, { x: e.clientX, y: e.clientY })
      root.value?.setPointerCapture(e.pointerId)
      const m = metrics()
      origin = { x: m.x - last.x, y: m.y - last.y }
      distance = m.distance / last.scale
      if (!active) {
        active = true
        send('start')
      }
    }
    function move(e: PointerEvent) {
      if (!points.has(e.pointerId)) return
      points.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const m = metrics()
      last = {
        x: m.x - origin.x,
        y: m.y - origin.y,
        scale: distance && m.distance ? m.distance / distance : last.scale,
      }
      send('move')
    }
    function up(e: PointerEvent) {
      if (!points.has(e.pointerId)) return
      if (points.size === 1) {
        clear(false)
        return
      }
      points.delete(e.pointerId)
      if (root.value?.hasPointerCapture(e.pointerId)) root.value.releasePointerCapture(e.pointerId)
      const m = metrics()
      origin = { x: m.x - last.x, y: m.y - last.y }
      distance = 0
    }
    function cancel() {
      clear()
    }
    function attach() {
      window.addEventListener('resize', cancel)
      window.addEventListener('blur', cancel)
      window.addEventListener('scroll', cancel, true)
    }
    function detach() {
      cancel()
      window.removeEventListener('resize', cancel)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('scroll', cancel, true)
    }
    onMounted(attach)
    onActivated(attach)
    onDeactivated(detach)
    onBeforeUnmount(detach)
    watch(() => props.disabled, cancel)
    return () =>
      h(
        'div',
        mergeProps(attrs, {
          ref: root,
          role: 'group',
          'aria-label': props.label,
          'aria-disabled': props.disabled || undefined,
          tabindex: props.disabled ? -1 : 0,
          style: {
            touchAction: props.disabled ? 'auto' : 'none',
            cursor: props.disabled ? 'default' : 'grab',
            userSelect: 'none',
          },
          onPointerdown: down,
          onPointermove: move,
          onPointerup: up,
          onPointercancel: cancel,
          onLostpointercapture: (e: PointerEvent) => {
            if (points.has(e.pointerId)) cancel()
          },
          onKeydown: (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              cancel()
            }
            if (props.disabled) return
            const d: Record<string, [number, number]> = {
              ArrowLeft: [-1, 0],
              ArrowRight: [1, 0],
              ArrowUp: [0, -1],
              ArrowDown: [0, 1],
            }
            if (d[e.key]) {
              e.preventDefault()
              emit('step', { x: d[e.key]![0], y: d[e.key]![1] })
            }
          },
        }),
        slots.default?.(),
      )
  },
})
