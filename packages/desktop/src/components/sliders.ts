import { computed, defineComponent, h } from 'vue'
import { moveRange, rangeValue, sliderScale, type RangeValue } from '@getcortexlabs/mavis-core'
import {
  rangeSliderProps,
  sliderEmits,
  sliderProps,
  useButtonAction,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import type { DragEvent, KeyEvent } from '../node.js'
import { hostAttrs, typography } from '../style.js'

const thumb = 20
const track = 6

/** The step a key moves to, from the current one: arrows by one, pages by a tenth. */
export function steppedTo(key: string, index: number, steps: number) {
  const page = Math.max(1, Math.round(steps / 10))
  const next = {
    ArrowRight: index + 1,
    ArrowUp: index + 1,
    ArrowLeft: index - 1,
    ArrowDown: index - 1,
    PageUp: index + page,
    PageDown: index - page,
    Home: 0,
    End: steps,
  }[key]
  return next === undefined ? undefined : Math.min(steps, Math.max(0, next))
}

/** The step under a point of a track whose thumb travels between its two ends. */
function stepAt(x: number, width: number, steps: number) {
  const ratio = (x - thumb / 2) / Math.max(1, width - thumb)
  return Math.round(Math.min(1, Math.max(0, ratio)) * steps)
}

/** The end of a range that a tap on its track moves: the nearer one, or the one it is beyond. */
export function nearerEnd(ends: readonly [number, number], step: number): 0 | 1 {
  if (step <= ends[0]) return 0
  if (step >= ends[1]) return 1
  return step - ends[0] <= ends[1] - step ? 0 : 1
}

const percent = (index: number, steps: number) => `${(index / steps) * 100}%` as const

/** A bar across the track: the whole of it, the chosen part, or the marks of its steps. */
function bar(key: string, from: number, to: number, steps: number, color: string) {
  return h('view', { key, direction: 'row', align: 'center', paddingX: thumb / 2, hollow: true }, [
    h('view', { width: percent(from, steps), height: track }),
    h('view', {
      width: percent(to - from, steps),
      height: track,
      radius: track / 2,
      backgroundColor: color,
    }),
  ])
}

function ticks(steps: number, passed: (step: number) => boolean, on: string, off: string) {
  return h(
    'view',
    {
      key: 'ticks',
      direction: 'row',
      justify: 'between',
      align: 'center',
      paddingX: thumb / 2 - 1,
      hollow: true,
      accessibilityHidden: true,
    },
    Array.from({ length: steps + 1 }, (_, step) =>
      h('view', {
        key: step,
        width: 2,
        height: 2,
        radius: 1,
        backgroundColor: passed(step) ? on : off,
      }),
    ),
  )
}

/** The value of one end, set back from the trailing edge so the thumb stays on the track. */
function rail(key: string, index: number, steps: number, content: ReturnType<typeof h>) {
  return h('view', { key, direction: 'row', align: 'center', paddingRight: thumb, hollow: true }, [
    h('view', { width: percent(index, steps), hollow: true }),
    content,
  ])
}

export const MSlider = defineComponent({
  name: 'MSlider',
  inheritAttrs: false,
  props: sliderProps,
  emits: sliderEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const node = useNode()
    const scale = computed(() => sliderScale(props.min, props.max, props.step))
    const index = computed(() => scale.value.toNative(props.modelValue))
    function set(next: number) {
      const value = scale.value.fromNative(next)
      if (!props.disabled && value !== scale.value.fromNative(index.value))
        emit('update:modelValue', value)
    }
    return () => {
      const { steps } = scale.value
      const value = scale.value.fromNative(index.value)
      const { colors } = theme.value
      return h(
        'press',
        {
          ref: node,
          layout: 'layers',
          height: 28,
          minWidth: 120,
          opacity: props.disabled ? 0.45 : 1,
          disabled: props.disabled || undefined,
          focusColor: colors.primary,
          tooltip: props.showValue ? (props.formatValue?.(value) ?? String(value)) : undefined,
          ...hostAttrs(
            'MSlider',
            { id: props.id, accessibilityHidden: props.accessibilityHidden },
            attrs,
          ),
          label: props.label,
          onKey: (event: KeyEvent) => {
            if (props.disabled || event.mod || event.alt) return false
            const next = steppedTo(event.key, index.value, steps)
            if (next === undefined) return false
            set(next)
            return true
          },
          onDrag: (event: DragEvent) => {
            const width = node.value?.frame?.width
            if (props.disabled || !width || event.phase === 'end' || event.phase === 'cancel')
              return
            set(stepAt(event.x, width, steps))
          },
          // A click on the track moves the thumb there, without a drag.
          onTap: (at: { x: number }) => {
            const width = node.value?.frame?.width
            if (!props.disabled && width) set(stepAt(at.x, width, steps))
          },
        },
        [
          bar('track', 0, steps, steps, colors.muted),
          bar('fill', 0, index.value, steps, colors.primary),
          props.ticks && steps <= 20
            ? ticks(steps, (step) => step < index.value, colors.onPrimary, colors.surface)
            : null,
          rail(
            'thumb',
            index.value,
            steps,
            h('view', {
              width: thumb,
              height: thumb,
              radius: thumb / 2,
              shrink: 0,
              backgroundColor: colors.primary,
            }),
          ),
        ],
      )
    }
  },
})

export const MRangeSlider = defineComponent({
  name: 'MRangeSlider',
  inheritAttrs: false,
  props: rangeSliderProps,
  emits: { 'update:modelValue': (_value: RangeValue) => true },
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const { target } = useDesktopHost().backend
    const area = useNode()
    const scale = computed(() => sliderScale(props.min, props.max, props.step))
    const pair = computed(() => rangeValue(props.modelValue, props.min, props.max, props.step))
    const format = (value: number) => props.formatValue?.(value) ?? String(value)
    let origin = 0
    function set(thumb: 0 | 1, index: number) {
      if (props.disabled || props.readonly) return
      const next = moveRange(
        pair.value,
        thumb,
        scale.value.fromNative(index),
        props.min,
        props.max,
        props.step,
      )
      if (next[thumb] !== pair.value[thumb]) emit('update:modelValue', next)
    }
    return () => {
      const { steps } = scale.value
      const { colors, space } = theme.value
      const ends = pair.value.map((value) => scale.value.toNative(value)) as [number, number]
      const handle = (end: 0 | 1) =>
        rail(
          `end:${end}`,
          ends[end],
          steps,
          h('press', {
            width: thumb,
            height: thumb,
            radius: thumb / 2,
            shrink: 0,
            backgroundColor: colors.primary,
            disabled: props.disabled || undefined,
            focusColor: colors.primary,
            tooltip: props.showValue ? format(pair.value[end]) : undefined,
            label: `${props.label}: ${end === 0 ? props.lowerLabel : props.upperLabel}`,
            onKey: (event: KeyEvent) => {
              if (props.disabled || event.mod || event.alt) return false
              const next = steppedTo(event.key, ends[end], steps)
              if (next === undefined) return false
              set(end, next)
              return true
            },
            onDrag: (event: DragEvent) => {
              const width = area.value?.frame?.width
              if (!width) return
              if (event.phase === 'start') origin = ends[end]
              if (event.phase === 'end' || event.phase === 'cancel') return
              set(end, Math.round(origin + (event.dx / Math.max(1, width - thumb)) * steps))
            },
          }),
        )
      // The lower thumb stays reachable when both ends meet at the top of the range.
      const order: (0 | 1)[] = ends[0] === steps ? [1, 0] : [0, 1]
      return h(
        'view',
        {
          direction: 'column',
          align: 'stretch',
          gap: space.sm,
          minWidth: 120,
          role: 'group',
          ...hostAttrs(
            'MRangeSlider',
            { id: props.id, accessibilityHidden: props.accessibilityHidden },
            attrs,
          ),
          label: props.label,
        },
        [
          h(
            'view',
            { direction: 'row', justify: 'between', align: 'center', gap: space.md, wrap: true },
            [
              h('text', {
                text: props.label,
                ...typography(theme.value, target, 'body', '600'),
                color: colors.text,
                accessibilityHidden: true,
              }),
              h('text', {
                text: `${format(pair.value[0])} – ${format(pair.value[1])}`,
                ...typography(theme.value, target, 'body'),
                color: colors.muted,
                accessibilityHidden: true,
              }),
            ],
          ),
          h(
            'view',
            {
              ref: area,
              layout: 'layers',
              height: 28,
              opacity: props.disabled ? 0.45 : 1,
              // A click on the track moves the nearer end there; a click on a thumb stays its own.
              onTap: (at: { x: number }) => {
                const width = area.value?.frame?.width
                if (!width) return
                const step = stepAt(at.x, width, steps)
                set(nearerEnd(ends, step), step)
              },
            },
            [
              bar('track', 0, steps, steps, colors.border),
              bar('band', ends[0], ends[1], steps, colors.primary),
              props.ticks && steps <= 20
                ? ticks(
                    steps,
                    (step) => step > ends[0] && step < ends[1],
                    colors.onPrimary,
                    colors.surface,
                  )
                : null,
              ...order.map(handle),
            ],
          ),
        ],
      )
    }
  },
})
