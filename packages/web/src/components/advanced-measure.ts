import {
  defineComponent,
  h,
  mergeProps,
  onMounted,
  onBeforeUnmount,
  onActivated,
  onDeactivated,
  ref,
} from 'vue'
import { advancedCellProps } from '@getcortexlabs/mavis-core/vue'
import { MBox } from './layout.js'

function measured(cell: boolean) {
  return defineComponent({
    inheritAttrs: false,
    props: { ...advancedCellProps, width: { type: Number, default: 0 } },
    emits: ['width', 'height'],
    setup(props, { attrs, slots, emit }) {
      const root = ref<HTMLElement>()
      let observer: ResizeObserver | undefined,
        last = -1,
        frame = 0
      function measure() {
        const el = root.value
        if (!el) return
        if (cell && !props.measure) return
        const v = cell ? el.offsetHeight : el.clientWidth
        if (Math.abs(v - last) > 0.5) {
          last = v
          emit(cell ? 'height' : 'width', v)
        }
      }
      function detach() {
        cancelAnimationFrame(frame)
        frame = 0
        observer?.disconnect()
        observer = undefined
      }
      function schedule() {
        if (!frame)
          frame = requestAnimationFrame(() => {
            frame = 0
            measure()
          })
      }
      function attach() {
        detach()
        if (!root.value) return
        if (cell && !props.measure) return
        observer = new ResizeObserver(schedule)
        observer.observe(root.value)
        schedule()
      }
      onMounted(attach)
      onActivated(attach)
      onDeactivated(detach)
      onBeforeUnmount(detach)
      return () =>
        cell
          ? h(
              'div',
              mergeProps(attrs, {
                style: {
                  position: 'absolute',
                  left: `${props.x}px`,
                  top: `${props.y}px`,
                  width: `${props.width}px`,
                  height: props.height === undefined ? undefined : `${props.height}px`,
                },
              }),
              h(
                MBox,
                { width: '100%', height: props.height === undefined ? undefined : '100%' },
                () =>
                  h(
                    'div',
                    {
                      ref: root,
                      style: {
                        display: 'flow-root',
                        height: props.height === undefined ? undefined : '100%',
                        minWidth: 0,
                      },
                    },
                    slots.default?.(),
                  ),
              ),
            )
          : h(
              'div',
              mergeProps(attrs, { ref: root, style: { minWidth: 0, width: '100%' } }),
              slots.default?.(),
            )
    },
  })
}
export const Measure = measured(false),
  Cell = measured(true)
