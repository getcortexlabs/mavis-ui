import { computed, defineComponent, h, provide, watch, type SlotsType, type VNode } from 'vue'
import { panelValue, positiveSize, resolveSpace } from '@getcortexlabs/mavis-core'
import {
  layoutDirection,
  resizablePanelsProps,
  useMavisTheme,
  usePartition,
} from '@getcortexlabs/mavis-core/vue'
import { useNode } from '../context.js'
import type { DragEvent, KeyEvent } from '../node.js'
import { hostAttrs } from '../style.js'
import { MButton } from './actions.js'

const divider = 44

/**
 * Two scrolling panels and a divider between them. The divider is dragged, or moved with the
 * arrow keys while it has the focus; the value is the share of the first panel, in percent.
 */
export const MResizablePanels = defineComponent({
  name: 'MResizablePanels',
  inheritAttrs: false,
  props: resizablePanelsProps,
  emits: { 'update:modelValue': (_value: number) => true, resize: (_value: number) => true },
  slots: Object as SlotsType<{ primary?: () => VNode[]; secondary?: () => VNode[] }>,
  setup(props, { attrs, slots, emit }) {
    const { theme } = useMavisTheme()
    const track = useNode()
    provide(layoutDirection, 'column')
    const value = computed(() =>
      panelValue(props.modelValue, props.min, props.max, props.collapsible),
    )
    let remembered = Math.max(props.min, 40)
    let origin = 0
    let travel = 0
    // What the drag last asked for: the end of a drag can arrive before the owner re-renders.
    let asked: number | undefined
    const state = usePartition(
      () => value.value,
      () => ({
        min: props.collapsible ? 0 : props.min,
        max: props.max,
        step: props.step,
        disabled: props.disabled,
      }),
      (next) => {
        asked = next === 0 && props.collapsible ? 0 : Math.max(props.min, next)
        emit('update:modelValue', asked)
      },
    )
    const vertical = () => props.orientation === 'vertical'
    const flipped = () => !vertical() && props.direction === 'rtl'
    function finish() {
      state.end()
      const current = asked ?? value.value
      const closest = props.snap
        .filter((point) => Number.isFinite(point) && point >= props.min && point <= props.max)
        .sort((a, b) => Math.abs(a - current) - Math.abs(b - current))[0]
      const snapped = closest !== undefined && Math.abs(closest - current) <= 3
      if (snapped) emit('update:modelValue', closest)
      emit('resize', snapped ? closest : current)
    }
    function toggle() {
      if (!props.collapsible || props.disabled) return
      if (value.value) {
        remembered = value.value
        emit('update:modelValue', 0)
      } else emit('update:modelValue', Math.max(props.min, Math.min(props.max, remembered)))
    }
    function drag(event: DragEvent) {
      if (event.phase === 'start') {
        const frame = track.value?.frame
        travel = (frame ? (vertical() ? frame.height : frame.width) : 0) - divider - 2
        asked = undefined
        if (travel > 0 && state.begin()) origin = value.value
        return
      }
      if (!state.dragging.value) return
      if (event.phase === 'cancel') return state.cancel()
      state.update(
        origin + ((vertical() ? event.dy : event.dx * (flipped() ? -1 : 1)) / travel) * 100,
      )
      if (event.phase === 'end') finish()
    }
    function key(event: KeyEvent) {
      if (props.disabled || event.alt || event.mod) return false
      if (event.key === 'Enter' && props.collapsible) toggle()
      else if (event.key === 'Escape' && state.dragging.value) state.cancel()
      else if (event.key === 'Home') state.update(props.min)
      else if (event.key === 'End') state.update(props.max)
      else {
        const delta = vertical()
          ? event.key === 'ArrowDown'
            ? 1
            : event.key === 'ArrowUp'
              ? -1
              : 0
          : (event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0) *
            (flipped() ? -1 : 1)
        if (!delta) return false
        state.update(value.value + delta * props.step * (event.shift ? 5 : 1))
      }
      return true
    }
    watch(
      () => [props.orientation, props.direction],
      () => state.cancel(),
    )
    return () => {
      const { colors } = theme.value
      const ratio = Math.max(0, Math.min(100, value.value))
      const along = vertical() ? 'height' : 'width'
      const panel = (name: 'primary' | 'secondary', label: string, share: number) =>
        h(
          'scroll',
          {
            key: name,
            scroll: 'y',
            direction: 'column',
            align: 'stretch',
            alignSelf: 'stretch',
            [along]: 0,
            grow: share,
            hidden: share <= 0 || undefined,
            role: 'group',
            label,
          },
          slots[name]?.(),
        )
      const handle = h(
        'press',
        {
          key: 'divider',
          direction: 'row',
          justify: 'center',
          align: 'center',
          alignSelf: 'stretch',
          [along]: divider,
          shrink: 0,
          backgroundColor: colors.elevated,
          focusColor: colors.primary,
          cursor: props.disabled ? undefined : vertical() ? 'resize-y' : 'resize-x',
          disabled: props.disabled || undefined,
          opacity: props.disabled ? 0.45 : 1,
          role: 'button',
          label: `${props.label}: ${Math.round(value.value)}%`,
          onDrag: props.disabled ? undefined : drag,
          onKey: key,
        },
        [
          h('view', {
            width: vertical() ? 28 : 4,
            height: vertical() ? 4 : 28,
            radius: 4,
            shrink: 0,
            backgroundColor: state.dragging.value ? colors.primary : colors.muted,
          }),
        ],
      )
      const panels = [
        panel('primary', props.primaryLabel, ratio),
        handle,
        panel('secondary', props.secondaryLabel, 100 - ratio),
      ]
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: resolveSpace(theme.value, 'sm'),
          role: 'group',
          ...hostAttrs('MResizablePanels', { id: props.id }, attrs),
          label: props.label,
        },
        [
          h(
            'view',
            {
              ref: track,
              direction: vertical() ? 'column' : 'row',
              align: 'stretch',
              height: positiveSize(props.height, 'height'),
              paddingX: 1,
              paddingY: 1,
              borderWidth: 1,
              borderColor: colors.border,
              radius: 16,
              clip: true,
            },
            flipped() ? panels.reverse() : panels,
          ),
          props.collapsible
            ? h(MButton, {
                text: value.value ? props.collapseLabel : props.expandLabel,
                variant: 'ghost',
                disabled: props.disabled,
                onClick: toggle,
              })
            : null,
        ],
      )
    }
  },
})
