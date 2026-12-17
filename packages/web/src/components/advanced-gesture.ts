import { attachMotionGesture } from '@getcortexlabs/mavis-core/experimental'
import { relateWebGestures } from '../gesture-relate.js'
import { computed, defineComponent, h, mergeProps, ref, watch } from 'vue'
import { advancedGestureProps } from '@getcortexlabs/mavis-core/vue'
import { useConnectedMotion } from '../connected-motion.js'
import { useMotionContext } from '../motion-context.js'

export const Gesture = defineComponent({
  inheritAttrs: false,
  props: advancedGestureProps,
  emits: ['gesture', 'step'],
  setup(props, { attrs, slots, emit }) {
    const root = ref<HTMLElement>()
    let cancel: (() => void) | undefined
    const enabled = computed(() => (props.disabled ? undefined : root.value))
    useConnectedMotion(enabled, useMotionContext(), (runtime, target) => {
      let disposed = false
      let stop: (() => void) | undefined
      void import('./contact-driver.js').then(
        ({ gestures, bind }) => {
          if (disposed) return
          stop = watch(
            () => [props.frame, props.gesture] as const,
            ([frame, slot], _, cleanup) => {
              const view = target.ownerDocument.defaultView!
              const reset = () => input.jumpTo({ x: 0, y: 0, scale: 1 })
              const abort = () => input.cancel()
              const detach = () => {
                view.removeEventListener('scroll', abort, true)
                view.removeEventListener('resize', abort)
                view.removeEventListener('blur', abort)
              }
              const input = gestures(runtime, target, {
                pan: frame
                  ? {
                      bounds: ({ scale }) => {
                        const dx = (frame.width * (scale - 1)) / 2,
                          dy = (frame.height * (scale - 1)) / 2
                        return {
                          left: -frame.right * scale - dx,
                          right: frame.left * scale + dx,
                          top: -frame.bottom * scale - dy,
                          bottom: frame.top * scale + dy,
                        }
                      },
                    }
                  : true,
                ...(frame && {
                  pinch: { min: Math.min(1, frame.min), max: frame.max },
                  wheel: 'ctrl' as const,
                }),
                onStart() {
                  view.addEventListener('scroll', abort, true)
                  view.addEventListener('resize', abort)
                  view.addEventListener('blur', abort)
                  emit('gesture', { phase: 'start' })
                },
                // The crop layer follows Jolt directly. Only calendar slots need live proposals.
                onMove: frame ? undefined : (event) => emit('gesture', { ...event, phase: 'move' }),
                onEnd(event) {
                  detach()
                  if (frame) emit('gesture', { ...event, phase: 'move' })
                  emit('gesture', { phase: 'end' })
                  reset()
                },
                onCancel() {
                  detach()
                  emit('gesture', { phase: 'cancel' })
                  reset()
                },
              })
              const detachGesture =
                slot && attachMotionGesture(slot, { gesture: input, relate: relateWebGestures })
              const layer = frame && target.querySelector<HTMLElement>('[data-m-crop-layer]')
              const binding =
                layer && bind(runtime, layer, { x: input.x, y: input.y, scale: input.scale })
              const geometry = layer && runtime.observeGeometry(layer)
              target.dataset.mGesture = 'ready'
              cancel = abort
              cleanup(() => {
                delete target.dataset.mGesture
                cancel = undefined
                detach()
                input.cancel()
                geometry?.dispose()
                binding?.dispose()
                detachGesture?.()
                input.dispose()
              })
            },
            { immediate: true, flush: 'post' },
          )
        },
        (error) => {
          if (!disposed) target.ownerDocument.defaultView?.reportError(error)
        },
      )
      return () => {
        disposed = true
        stop?.()
      }
    })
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
          onPointerdown: () => {
            if (!props.disabled) root.value?.focus({ preventScroll: true })
          },
          onKeydown: (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              cancel?.()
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
