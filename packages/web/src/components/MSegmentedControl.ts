import { fontFamily } from '@getcortexlabs/mavis-core'
import {
  defineComponent,
  h,
  mergeProps,
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  watch,
} from 'vue'
import {
  canChoose,
  choiceKey,
  segmentGap,
  segmentedColumns,
  segmentedFocusTarget,
  segmentedMotion,
  segmentedTracks,
  validateSegments,
  type SegmentedOption,
} from '@getcortexlabs/mavis-core'
import {
  useButtonAction,
  segmentedProps,
  segmentedEmits,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useElasticIndicator } from '../selection-indicator.js'
import { MColumn } from './layout.js'

export const MSegmentedControl = defineComponent({
  name: 'MSegmentedControl',
  inheritAttrs: false,
  props: segmentedProps,
  emits: segmentedEmits,
  setup(props, { attrs, emit }) {
    useButtonAction()
    const { theme } = useMavisTheme()
    const controls = new Map<string, HTMLButtonElement>()
    const preview = ref<string>()
    const indicator = useElasticIndicator(
      () => controls.get(preview.value ?? choiceKey(props.modelValue ?? '')),
      { rows: true },
    )
    const track = ref<HTMLElement>()
    const sizers = ref<HTMLElement>()
    /** Segments per row once measured; until then, every segment shares one row. */
    const columns = ref(0)
    let alive = true
    let drag: { pointer: number; x: number; y: number; active: boolean } | undefined
    let settled = true
    let fitter: ResizeObserver | undefined
    let frame: number | undefined
    function fit() {
      const element = track.value
      if (!props.wrap || !element?.clientWidth || !sizers.value) return
      let widest = 0
      for (const sizer of sizers.value.children)
        widest = Math.max(widest, (sizer as HTMLElement).offsetWidth)
      const next = segmentedColumns(props.options.length, element.clientWidth, widest)
      if (next !== columns.value) columns.value = next
    }
    // A resize reported by the observer is applied in the next frame: rows change the height of
    // what is observed, and the observer would deliver that change within the same frame.
    function scheduleFit() {
      if (frame !== undefined) return
      frame = requestAnimationFrame(() => {
        frame = undefined
        if (alive) fit()
      })
    }
    function stopFit() {
      fitter?.disconnect()
      fitter = undefined
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
    }
    function startFit() {
      stopFit()
      if (!props.wrap) {
        columns.value = 0
        return
      }
      if (!sizers.value || typeof ResizeObserver === 'undefined') return
      fitter = new ResizeObserver(scheduleFit)
      fitter.observe(sizers.value)
      for (const sizer of sizers.value.children) fitter.observe(sizer)
      fit()
    }
    watch(
      () => [props.wrap, props.options.map((option) => option.label).join('\n')],
      () => void nextTick(() => alive && startFit()),
      { flush: 'post' },
    )
    onMounted(startFit)
    onActivated(startFit)
    onDeactivated(stopFit)
    onBeforeUnmount(() => {
      alive = false
      drag = undefined
      controls.clear()
      stopFit()
    })
    function nearest(x: number, y: number) {
      let found: SegmentedOption | undefined
      let distance = Infinity
      for (const option of props.options) {
        const element = controls.get(choiceKey(option.value))
        if (option.disabled || !element) continue
        const bounds = element.getBoundingClientRect()
        const across = x < bounds.left ? bounds.left - x : x > bounds.right ? x - bounds.right : 0
        const down = y < bounds.top ? bounds.top - y : y > bounds.bottom ? y - bounds.bottom : 0
        const gap = Math.hypot(across, down)
        if (gap < distance) {
          found = option
          distance = gap
        }
      }
      return found
    }
    const rows = () => {
      const count = props.options.length
      return props.wrap && columns.value && count > 1
        ? Math.ceil(count / Math.min(columns.value, count))
        : 1
    }
    function release() {
      drag = undefined
      preview.value = undefined
    }
    function pointerdown(event: PointerEvent) {
      const origin = (event.target as Element | null)?.closest<HTMLButtonElement>(
        '.m-segmented-option',
      )
      if (props.disabled || !event.isPrimary || event.button !== 0 || !origin || origin.disabled)
        return
      drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, active: false }
    }
    function pointermove(event: PointerEvent) {
      if (!drag || drag.pointer !== event.pointerId) return
      if (!drag.active) {
        // On one row only a sideways move is a drag; across rows, a move in any direction.
        const moved =
          rows() > 1
            ? Math.hypot(event.clientX - drag.x, event.clientY - drag.y)
            : Math.abs(event.clientX - drag.x)
        if (moved < 6) return
        drag.active = true
        ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
      }
      const option = nearest(event.clientX, event.clientY)
      preview.value = option && choiceKey(option.value)
    }
    function pointerup(event: PointerEvent) {
      if (!drag || drag.pointer !== event.pointerId) return
      const { active } = drag
      const key = preview.value
      drag = undefined
      if (!active) return
      settled = false
      setTimeout(() => {
        settled = true
      })
      const option = props.options.find((option) => choiceKey(option.value) === key)
      const owned = [...controls.values()].includes(document.activeElement as HTMLButtonElement)
      if (option) {
        request(option)
        if (owned) controls.get(key!)?.focus({ preventScroll: true })
      }
      void nextTick(() => {
        if (!drag) preview.value = undefined
      })
    }
    watch(
      () => [props.options, props.disabled],
      () => {
        if (typeof document === 'undefined') return
        const focused = [...controls].find(([, element]) => element === document.activeElement)
        if (!focused) return
        const option = props.options.find((option) => choiceKey(option.value) === focused[0])
        if (option && !option.disabled && !props.disabled) return
        void nextTick(() => {
          if (!alive || props.disabled) return
          const enabled = props.options.filter((option) => !option.disabled)
          const next = enabled.find((option) => option.value === props.modelValue) ?? enabled[0]
          if (next) controls.get(choiceKey(next.value))?.focus({ preventScroll: true })
        })
      },
      { deep: true, flush: 'pre' },
    )
    function request(option: SegmentedOption) {
      if (canChoose(option, props.modelValue, props.disabled))
        emit('update:modelValue', option.value)
    }
    function keydown(event: KeyboardEvent, option: SegmentedOption) {
      if (props.disabled || option.disabled || event.altKey || event.ctrlKey || event.metaKey)
        return
      const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl'
      const next = segmentedFocusTarget(props.options, option.value, event.key, rtl)
      if (!next) return
      event.preventDefault()
      controls.get(choiceKey(next.value))?.focus({ preventScroll: true })
      request(next)
    }
    return () => {
      validateSegments(props.options, props.modelValue, props.label)
      const { colors, radius, typography } = theme.value
      const enabled = props.options.filter((option) => !option.disabled)
      const tabValue =
        enabled.find((option) => option.value === props.modelValue)?.value ?? enabled[0]?.value
      const index = props.options.findIndex((option) => option.value === props.modelValue)
      const count = props.options.length
      const lines = rows()
      const { tracks, spans } = segmentedTracks(count, Math.ceil(count / lines))
      const font = {
        fontFamily: fontFamily(theme.value.typography.body.fontFamily, 'web'),
        fontSize: `${typography.body.fontSize}px`,
      }
      return h(
        MColumn,
        mergeProps(attrs, {
          id: props.id,
          width: props.width,
          grow: props.grow,
          shrink: props.shrink,
          accessibilityHidden: props.accessibilityHidden,
          class: 'm-segmented',
          role: 'radiogroup',
          'aria-label': props.label,
          'aria-disabled': props.disabled || undefined,
          style: {
            padding: '4px',
            border: `1px solid ${colors.border}`,
            borderRadius: `${radius.md}px`,
            background: colors.elevated,
            opacity: props.disabled ? 0.45 : 1,
            '--m-focus': colors.primary,
            '--m-segment-radius': `${Math.max(0, radius.md - 4)}px`,
            '--m-segment-duration': `${segmentedMotion.duration}ms`,
            '--m-segment-ease': segmentedMotion.cssEase,
          },
        }),
        {
          default: () =>
            h(
              'div',
              {
                ref: track,
                class: 'm-segmented-track',
                'data-dragging': preview.value === undefined ? undefined : '',
                'data-rows': lines > 1 ? lines : undefined,
                style: {
                  gridTemplateColumns: `repeat(${Math.max(1, tracks)}, minmax(0, 1fr))`,
                  // Rows as tall as each other give the marker one height on any row.
                  gridAutoRows: lines > 1 ? '1fr' : undefined,
                },
                onPointerdown: pointerdown,
                onPointermove: pointermove,
                onPointerup: pointerup,
                onPointercancel: release,
              },
              [
                props.wrap
                  ? h(
                      'span',
                      { ref: sizers, class: 'm-segmented-sizers', 'aria-hidden': 'true' },
                      props.options.map((option) =>
                        h(
                          'span',
                          { key: choiceKey(option.value), class: 'm-segmented-sizer', style: font },
                          option.label,
                        ),
                      ),
                    )
                  : null,
                h(
                  'span',
                  {
                    class: 'm-segmented-marker',
                    ref: indicator,
                    'aria-hidden': 'true',
                    style: {
                      visibility: index < 0 && preview.value === undefined ? 'hidden' : 'visible',
                      width: '100px',
                      height:
                        lines > 1
                          ? `calc((100% - ${(lines - 1) * segmentGap}px) / ${lines})`
                          : undefined,
                      transformOrigin: '0px 0px',
                      transition: 'none',
                    },
                  },
                  h('span', {
                    class: 'm-segmented-fill',
                    style: { background: colors.primarySoft },
                  }),
                ),
                ...props.options.map((option, position) => {
                  const key = choiceKey(option.value),
                    selected = option.value === props.modelValue
                  const marked = preview.value === undefined ? selected : preview.value === key
                  const disabled = props.disabled || option.disabled
                  return h(
                    'button',
                    {
                      key,
                      type: 'button',
                      role: 'radio',
                      class: 'm-segmented-option',
                      ref: (element: unknown) => {
                        if (element) controls.set(key, element as HTMLButtonElement)
                        else controls.delete(key)
                      },
                      disabled,
                      tabindex: !disabled && option.value === tabValue ? 0 : -1,
                      'aria-checked': selected,
                      style: {
                        color: marked ? colors.primary : colors.text,
                        ...font,
                        gridColumn: spans[position]! > 1 ? `span ${spans[position]}` : undefined,
                        opacity: option.disabled && !props.disabled ? 0.45 : 1,
                      },
                      onClick: () => {
                        if (settled) request(option)
                      },
                      onKeydown: (event: KeyboardEvent) => keydown(event, option),
                    },
                    option.label,
                  )
                }),
              ],
            ),
        },
      )
    }
  },
})
