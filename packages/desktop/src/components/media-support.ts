import { defineComponent, h, onBeforeUnmount, shallowRef, type ShallowRef, type VNode } from 'vue'
import type { MotionEase } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DesktopHost } from '../host.js'
import type { DesktopPlayback, DragEvent, KeyEvent, NativeNode } from '../node.js'
import { hostAttrs } from '../style.js'

/** The size the layout gave a node, kept current, for content that is placed by points. */
export function useSize(node: ShallowRef<NativeNode | undefined>) {
  const host = useDesktopHost()
  const size = shallowRef({ width: 0, height: 0 })
  const stop = host.onLayout(() => {
    const frame = node.value?.frame
    if (frame && (frame.width !== size.value.width || frame.height !== size.value.height))
      size.value = { width: frame.width, height: frame.height }
  })
  onBeforeUnmount(stop)
  return size
}

/**
 * A box that cuts its content at its own edges. A XAML panel does not clip yet (#478), so on
 * Windows the box is a scroll viewer that never scrolls: it clips, with square corners.
 */
export function clipBox(
  host: DesktopHost,
  props: Record<string, unknown>,
  children?: (VNode | null)[],
) {
  if (host.backend.target !== 'windows') return h('view', { ...props, clip: true }, children)
  const { radius: _radius, borderWidth: _width, borderColor: _color, ...rest } = props
  return h('scroll', { ...rest, clip: true }, children)
}

/** What has just been given something to show fades in; with reduced motion it is simply there. */
export function fadeIn(
  host: DesktopHost,
  node: NativeNode,
  duration: number,
  ease: MotionEase,
): DesktopPlayback | undefined {
  if (host.reducedMotion()) return undefined
  const motion = host.motion(node)
  motion.animate('opacity', 0, { reducedMotion: true })
  return motion.animate('opacity', 1, { duration, ease })
}

const flag = (value: unknown) => value === '' || value === true

/**
 * Host attributes of a component whose published contract does not declare `id`,
 * `accessibilityLabel` or `accessibilityHidden`: they arrive as plain attributes.
 */
export function identityAttrs(component: string, attrs: Record<string, unknown>, id?: string) {
  const {
    id: given,
    accessibilityLabel,
    'accessibility-label': dashedLabel,
    accessibilityHidden,
    'accessibility-hidden': dashedHidden,
    ...rest
  } = attrs
  const label = accessibilityLabel ?? dashedLabel
  return hostAttrs(
    component,
    {
      id: id ?? (given === undefined ? undefined : String(given)),
      accessibilityLabel: label === undefined ? undefined : String(label),
      accessibilityHidden: flag(accessibilityHidden) || flag(dashedHidden),
    },
    rest,
  )
}

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

/** A value between two bounds, set by dragging along a track or with the arrow keys. */
export const Track = defineComponent({
  name: 'MavisTrack',
  props: {
    label: { type: String, required: true as const },
    modelValue: { type: Number, required: true as const },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 1 },
    step: { type: Number, default: 0.1 },
    disabled: Boolean,
    identifier: { type: String, default: undefined },
  },
  emits: { 'update:modelValue': (_value: number) => true },
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const node = useNode()
    function choose(value: number) {
      const stepped = props.min + Math.round((value - props.min) / props.step) * props.step
      const next = Number(clamp(stepped, props.min, props.max).toFixed(6))
      if (next !== props.modelValue) emit('update:modelValue', next)
    }
    function drag(event: DragEvent) {
      const width = node.value?.frame?.width ?? 0
      if (event.phase === 'cancel' || width <= 0) return
      choose(props.min + clamp(event.x / width, 0, 1) * (props.max - props.min))
    }
    function key(event: KeyEvent) {
      if (event.alt || event.mod) return false
      const steps: Record<string, number> = {
        ArrowLeft: -1,
        ArrowDown: -1,
        ArrowRight: 1,
        ArrowUp: 1,
        PageDown: -10,
        PageUp: 10,
      }
      if (event.key === 'Home') choose(props.min)
      else if (event.key === 'End') choose(props.max)
      else if (steps[event.key]) choose(props.modelValue + steps[event.key]! * props.step)
      else return false
      return true
    }
    return () => {
      const { colors } = theme.value
      const span = props.max - props.min
      const part = span > 0 ? clamp((props.modelValue - props.min) / span, 0, 1) : 0
      const spacer = (grow: number) => h('view', { width: 0, grow })
      return h(
        'press',
        {
          ref: node,
          identifier: props.identifier,
          layout: 'layers',
          height: 28,
          opacity: props.disabled ? 0.45 : 1,
          disabled: props.disabled || undefined,
          label: `${props.label}: ${Number(props.modelValue.toFixed(2))}`,
          focusColor: colors.primary,
          cursor: props.disabled ? undefined : 'pointer',
          onDrag: props.disabled ? undefined : drag,
          onKey: props.disabled ? undefined : key,
        },
        [
          h(
            'view',
            {
              direction: 'row',
              align: 'stretch',
              alignSelf: 'center',
              height: 4,
              radius: 2,
              backgroundColor: colors.border,
            },
            [
              h('view', { width: 0, grow: part, radius: 2, backgroundColor: colors.primary }),
              spacer(1 - part),
            ],
          ),
          h('view', { direction: 'row', align: 'center' }, [
            spacer(part),
            h('view', {
              width: 16,
              height: 16,
              radius: 8,
              shrink: 0,
              backgroundColor: colors.primary,
            }),
            spacer(1 - part),
          ]),
        ],
      )
    }
  },
})
