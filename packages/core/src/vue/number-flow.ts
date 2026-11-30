import { withinTextMotionBudget } from './text-motion-budget.js'
import {
  computed,
  defineComponent,
  h,
  markRaw,
  mergeProps,
  onScopeDispose,
  ref,
  watch,
  type Component,
  type PropType,
} from '@vue/runtime-core'
import { createMotionSurface, type MotionPlayback } from '../experimental.js'
import { resolveNumberFlowFormat, type NumberFlowFormat } from '../number-flow-format.js'
import { numberFlowProps } from './interactive-props.js'
import { useComponentMoment } from './component-motion.js'

export interface NumberFlowParts {
  Row: Component
  Icon: Component
}

const directions = ['auto', 'up', 'down']

function createTrendMark(parts: NumberFlowParts) {
  return defineComponent({
    name: 'MNumberFlowTrend',
    props: {
      trend: { type: String as PropType<'up' | 'down'>, required: true },
      revision: { type: Number, required: true },
    },
    setup(props) {
      const moment = useComponentMoment(() => props.revision, 'pop', { appear: 'pop' })
      return () =>
        h(parts.Icon, {
          name: props.trend === 'up' ? 'trending-up' : 'trending-down',
          size: 20,
          tone: props.trend === 'up' ? 'success' : 'danger',
          motionSurface: moment.surface,
        })
    },
  })
}

export function createNumberFlow(
  Text: Component,
  platform: 'web' | 'native',
  formatter: (locale: string, options: NumberFlowFormat) => (value: number) => string = (
    locale,
    options,
  ) => new Intl.NumberFormat(locale, options).format,
  parts?: NumberFlowParts,
) {
  const TrendMark = parts ? createTrendMark(parts) : undefined
  return defineComponent({
    name: 'MNumberFlow',
    inheritAttrs: false,
    props: numberFlowProps,
    setup(props, { attrs }) {
      const surface = markRaw(createMotionSurface())
      const format = computed(
        () => props.formatValue ?? formatter(props.locale, resolveNumberFlowFormat(props.format)),
      )
      const text = computed(() => {
        if (!Number.isFinite(props.duration) || props.duration <= 0)
          throw new RangeError('MNumberFlow duration must be positive.')
        if (!Number.isFinite(props.value)) throw new RangeError('MNumberFlow value must be finite.')
        if (!directions.includes(props.direction))
          throw new RangeError('MNumberFlow direction must be auto, up or down.')
        if (
          props.bounce !== undefined &&
          (!Number.isFinite(props.bounce) || props.bounce < 0 || props.bounce > 1)
        )
          throw new RangeError('MNumberFlow bounce must be between 0 and 1.')
        return format.value(props.value)
      })
      const trend = ref<'up' | 'down'>()
      const revision = ref(0)
      let playback: MotionPlayback | undefined
      watch(
        () => [props.value, format.value, text.value] as const,
        ([value, , nextText], [previous, , previousText]) => {
          if (value !== previous) {
            trend.value = value > previous ? 'up' : 'down'
            revision.value++
          }
          const animated =
            props.animated &&
            withinTextMotionBudget(nextText) &&
            withinTextMotionBudget(previousText)
          if (!animated) playback?.stop()
          if (surface.available && animated)
            playback = surface.rollTo(props.value, {
              format: format.value,
              duration: props.duration,
              stagger: 24,
              tabular: true,
              direction: props.direction,
              ...(props.bounce === undefined ? {} : { bounce: props.bounce }),
            })
        },
        { flush: 'pre' },
      )
      watch(
        () => props.animated,
        () => {
          if (!props.animated) playback?.stop()
        },
      )
      onScopeDispose(() => playback?.stop())
      return () => {
        const number = h(
          Text,
          mergeProps(attrs, {
            id: props.id,
            text: text.value,
            variant: props.variant,
            tone: props.tone,
            motionSurface: surface,
            accessibilityLabel: props.label ? `${props.label}: ${text.value}` : text.value,
            ...(platform === 'web'
              ? {
                  class: 'm-number-flow',
                  role: props.announce ? 'status' : undefined,
                  'aria-live': props.announce ? 'polite' : 'off',
                  'aria-atomic': 'true',
                  style: { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' },
                }
              : { accessibilityLiveRegion: props.announce ? 'polite' : 'none' }),
          }),
        )
        if (!props.trend || !parts || !TrendMark) return number
        return h(
          parts.Row,
          {
            gap: 'xs',
            align: 'center',
            ...(platform === 'web' ? { class: 'm-number-flow-trend' } : {}),
          },
          () => [
            number,
            trend.value
              ? h(TrendMark, { key: trend.value, trend: trend.value, revision: revision.value })
              : null,
          ],
        )
      }
    },
  })
}
