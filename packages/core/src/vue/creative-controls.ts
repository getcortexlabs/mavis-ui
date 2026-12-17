import { componentHaptic } from '../surface-binding.js'
import { useReducedMotion, type MotionPreference } from './reduced-motion.js'
import {
  computed,
  defineComponent,
  h,
  markRaw,
  mergeProps,
  nextTick,
  onScopeDispose,
  ref,
  watch,
  type Component,
  type ComponentPublicInstance,
  type PropType,
} from '@vue/runtime-core'
import {
  colorHex,
  colorHsv,
  hsvColor,
  parseColor,
  readableInk,
  gaugeGeometry,
  transferValues,
  type HsvColor,
} from '../creative-controls.js'
import { createMotionSurface, type MotionGradient, type MotionShape } from '../experimental.js'
import {
  gaugeBands,
  gaugeEscalates,
  gaugeZone,
  settleMotion,
  validateGaugeZones,
  type GaugeTone,
} from '../chart-motion.js'
import { useChartEntrance } from './chart-motion.js'
import { useMomentSurface } from './feedback-motion.js'
import { colorPickerProps, gaugeProps, transferListProps } from './creative-props.js'
import {
  layoutKeys,
  useComponentLayout,
  useComponentMoment,
  useRemovalLayout,
} from './component-motion.js'
import { useCellMoment, useSettled } from './collection-motion.js'
import { useMavisTheme } from './theme.js'
import { componentMotion } from '../motion.js'
import { choiceKey, validateChoices, type ChoiceValue } from '../choice.js'
import { pill } from './pill.js'

export interface CreativeUI {
  Box: Component
  Column: Component
  Row: Component
  Stack: Component
  Card: Component
  Text: Component
  Button: Component
  Input: Component
  Slider: Component
  Checkbox: Component
  NumberFlow: Component
  Image: Component
  GaugeFallback: Component
  Sight: Component
}
export function createColorPicker(
  ui: Pick<CreativeUI, 'Box' | 'Column' | 'Row' | 'Text' | 'Button' | 'Input' | 'Slider'>,
  platform: 'web' | 'native',
) {
  const Swatch = defineComponent({
    name: 'MColorSwatch',
    props: { color: { type: String, required: true }, selected: Boolean, border: String },
    setup(props) {
      const moment = useComponentMoment(
        () => props.selected,
        (selected, previous) => (selected && previous === false ? 'pop' : false),
      )
      return () =>
        h(ui.Box, {
          motionSurface: moment.surface,
          width: 18,
          height: 18,
          radius: 'full',
          backgroundColor: props.color,
          borderColor: props.border,
          borderWidth: 1,
        })
    },
  })
  return defineComponent({
    name: 'MColorPicker',
    inheritAttrs: false,
    props: colorPickerProps,
    emits: { 'update:modelValue': (_color: string) => true },
    setup(props, { attrs, emit }) {
      const { theme } = useMavisTheme()
      const color = computed(() => {
        const parsed = parseColor(props.modelValue)
        if (!parsed) throw new TypeError('MColorPicker modelValue must be HEX or RGB(A).')
        return parsed
      })
      const hue = ref(colorHsv(color.value).h)
      const hsv = computed(() => {
        const value = colorHsv(color.value)
        return { ...value, h: value.s && value.v ? value.h : hue.value }
      })
      const draft = ref(props.modelValue),
        invalid = ref(false)
      const surface = markRaw(createMotionSurface())
      const deep = () => hsvColor({ ...hsv.value, v: Math.max(15, hsv.value.v * 0.65), a: 1 })
      const colors = () => [colorHex({ ...color.value, a: 1 }), colorHex(deep())]
      const ink = computed(() => readableInk({ ...color.value, a: 1 }, deep()))
      const angle = () => 130 + (hsv.value.h - 180) / 6
      const flood = useMomentSurface()
      let gradient: MotionGradient | undefined
      onScopeDispose(
        surface.use((owner) => {
          if (!owner.supports('gradient')) return
          gradient = owner.gradient({ type: 'linear', colors: colors(), angle: angle() })
          return () => {
            gradient?.dispose()
            gradient = undefined
          }
        }),
      )
      watch(
        () => props.modelValue,
        () => {
          draft.value = props.modelValue
          invalid.value = false
          if (hsv.value.s && hsv.value.v) hue.value = hsv.value.h
          if (props.animated)
            gradient?.animate(
              { colors: colors(), angle: angle() },
              componentMotion(theme.value, 'data'),
            )
          else gradient?.set({ colors: colors(), angle: angle() })
        },
      )
      watch(
        () => props.animated,
        (animated) => {
          if (!animated) {
            gradient?.stop()
            gradient?.set({ colors: colors(), angle: angle() })
          }
        },
      )
      function choose(value: string, picked = false) {
        if (props.disabled || props.readonly) return
        const parsed = parseColor(value)
        invalid.value = !parsed
        if (parsed) {
          if (picked && props.animated) {
            const motion = theme.value.motion
            flood.animate(
              { scale: [1, 1 + (1 - motion.pressScale) * 0.8, 1] },
              { type: 'tween', duration: motion.releaseDuration, ease: 'easeOut' },
            )
          }
          emit('update:modelValue', colorHex(parsed, props.alpha))
          void nextTick(() => {
            draft.value = props.modelValue
          })
        }
      }
      function channel(key: keyof HsvColor, value: number) {
        if (props.disabled || props.readonly) return
        if (key === 'h') hue.value = value
        choose(
          colorHex(
            hsvColor({ ...hsv.value, [key]: key === 'a' ? value / 100 : value }),
            props.alpha,
          ),
        )
      }
      return () =>
        h(
          ui.Column,
          mergeProps(attrs, {
            id: props.id,
            gap: 'md',
            ...(platform === 'web'
              ? { role: 'group', 'aria-label': props.label, class: 'm-color-picker' }
              : { accessibilityLabel: props.label }),
          }),
          {
            default: () => [
              h(ui.Text, { text: props.label, variant: 'heading' }),
              h(ui.Box, { motionSurface: flood.surface, accessibilityHidden: true }, () =>
                h(
                  ui.Box,
                  {
                    motionSurface: surface,
                    backgroundColor: colorHex(color.value),
                    height: 112,
                    radius: 'lg',
                    padding: 'lg',
                    ...(platform === 'web' ? { class: 'm-color-preview' } : {}),
                  },
                  () =>
                    h(ui.Column, { justify: 'between', height: '100%', gap: 'xs' }, () => [
                      h(ui.Text, {
                        text: 'Aa',
                        variant: 'title',
                        weight: '700',
                        style: { color: ink.value },
                      }),
                      h(ui.Text, {
                        text: colorHex(color.value, props.alpha),
                        variant: 'caption',
                        weight: '600',
                        style: {
                          color: ink.value,
                          ...(platform === 'web' ? { fontVariantNumeric: 'tabular-nums' } : {}),
                        },
                      }),
                    ]),
                ),
              ),
              h(ui.Input, {
                label: props.colorLabel,
                modelValue: draft.value,
                disabled: props.disabled,
                readonly: props.readonly,
                error: invalid.value ? props.invalidLabel : undefined,
                'onUpdate:modelValue': (value: string) => {
                  draft.value = value
                  const parsed = parseColor(value)
                  invalid.value = !parsed
                  if (parsed && !props.disabled && !props.readonly)
                    emit('update:modelValue', colorHex(parsed, props.alpha))
                },
                onBlur: () => {
                  if (!invalid.value) draft.value = props.modelValue
                },
              }),
              ...(
                [
                  ['h', props.hueLabel, 360],
                  ['s', props.saturationLabel, 100],
                  ['v', props.brightnessLabel, 100],
                  ...(props.alpha ? [['a', props.alphaLabel, 100]] : []),
                ] as [keyof HsvColor, string, number][]
              ).map(([key, label, max]) => {
                const value =
                  key === 'a' ? Math.round(hsv.value.a * 100) : Math.round(hsv.value[key])
                return h(
                  ui.Column,
                  { key, gap: 'xs' },
                  {
                    default: () => [
                      h(
                        ui.Row,
                        { justify: 'between', gap: 'sm' },
                        {
                          default: () => [
                            h(ui.Text, { text: label, variant: 'caption' }),
                            h(ui.Text, {
                              text: `${value}${key === 'h' ? '°' : '%'}`,
                              variant: 'caption',
                              tone: 'muted',
                            }),
                          ],
                        },
                      ),
                      h(ui.Slider, {
                        label,
                        modelValue: value,
                        max,
                        disabled: props.disabled || props.readonly,
                        'onUpdate:modelValue': (value: number) => channel(key, value),
                      }),
                    ],
                  },
                )
              }),
              h(ui.Text, { text: props.paletteLabel, variant: 'caption' }),
              h(
                ui.Row,
                { gap: 'xs', wrap: true },
                {
                  default: () =>
                    props.palette.map((value, index) => {
                      const parsed = parseColor(value)
                      if (!parsed) throw new TypeError('Invalid palette color.')
                      const hex = colorHex(parsed, props.alpha)
                      return h(
                        ui.Button,
                        {
                          key: `${index}:${value}`,
                          text: hex,
                          size: 'sm',
                          variant:
                            hex === colorHex(color.value, props.alpha) ? 'primary' : 'secondary',
                          disabled: props.disabled || props.readonly,
                          ...(platform === 'web'
                            ? { 'aria-pressed': hex === colorHex(color.value, props.alpha) }
                            : {}),
                          onClick: () => choose(value, true),
                        },
                        {
                          leading: () =>
                            h(Swatch, {
                              color: hex,
                              selected: hex === colorHex(color.value, props.alpha),
                              border: theme.value.colors.border,
                            }),
                        },
                      )
                    }),
                },
              ),
            ],
          },
        )
    },
  })
}
export function createGauge(
  ui: Pick<CreativeUI, 'Box' | 'Column' | 'Text' | 'GaugeFallback' | 'NumberFlow' | 'Sight'>,
  platform: 'web' | 'native',
) {
  const tones = ['success', 'warning', 'danger'] as const
  type Arc = 'base' | (typeof tones)[number]
  return defineComponent({
    name: 'MGauge',
    inheritAttrs: false,
    props: gaugeProps,
    setup(props, { attrs }) {
      const { theme } = useMavisTheme()
      const geometry = computed(() => gaugeGeometry(props.value, props.min, props.max, props.semi))
      const zones = computed(() => validateGaugeZones(props.zones, props.min, props.max))
      const zone = computed(() =>
        gaugeZone(geometry.value.value, props.min, props.max, zones.value),
      )
      const active = computed<Arc>(() => zone.value?.tone ?? 'base')
      const entrance = useChartEntrance(() => props.animated)
      const dial = useMomentSurface()
      const ready = ref(false)
      const color = (arc: Arc) =>
        arc === 'base' ? (props.color ?? theme.value.colors.primary) : theme.value.colors[arc]
      const tint = (tone: GaugeTone) => {
        const base = parseColor(theme.value.colors.border),
          ink = parseColor(theme.value.colors[tone])
        if (!base || !ink) return theme.value.colors.border
        const mix = (a: number, b: number) => a + (b - a) * 0.4
        return colorHex({
          r: mix(base.r, ink.r),
          g: mix(base.g, ink.g),
          b: mix(base.b, ink.b),
          a: 1,
        })
      }
      const bands = computed(() =>
        gaugeBands(props.min, props.max, zones.value).map((band) => ({
          start: band.start,
          end: band.end,
          color: tint(band.tone),
        })),
      )
      const used = computed<Arc[]>(() => [
        'base',
        ...tones.filter((tone) => zones.value.some((zone) => zone.tone === tone)),
      ])
      function ring(read: () => { start: number; end: number; color: string } | undefined) {
        const surface = markRaw(createMotionSurface())
        onScopeDispose(
          surface.use((owner) => {
            let shape: MotionShape | undefined
            const stop = watch(
              () => {
                const band = read()
                return band
                  ? [props.semi, props.strokeWidth, band.start, band.end, band.color].join('|')
                  : ''
              },
              () => {
                shape?.dispose()
                shape = undefined
                const band = read()
                if (!band || !owner.supports('shape')) return
                const g = geometry.value
                shape = owner.shape({
                  d: g.path,
                  viewBox: g.viewBox,
                  fill: 'transparent',
                  stroke: band.color,
                  strokeWidth: props.strokeWidth,
                  lineCap: band.start === 0 && band.end === 1 ? 'round' : 'butt',
                  strokeStart: band.start,
                  strokeEnd: band.end,
                })
              },
              { immediate: true },
            )
            return () => {
              stop()
              shape?.dispose()
            }
          }),
        )
        return surface
      }
      // Every tone keeps its own arc at the same reading; crossing a zone crossfades them.
      function arc(key: Arc) {
        const surface = markRaw(createMotionSurface())
        onScopeDispose(
          surface.use((owner) => {
            let shape: MotionShape | undefined
            owner.set({ opacity: active.value === key ? 1 : 0 })
            const stop = watch(
              () => [props.semi, props.strokeWidth, color(key)].join('|'),
              () => {
                shape?.dispose()
                shape = undefined
                if (key === 'base') ready.value = false
                if (!owner.supports('shape')) return
                const g = geometry.value
                shape = owner.shape({
                  d: g.path,
                  viewBox: g.viewBox,
                  fill: 'transparent',
                  stroke: color(key),
                  strokeWidth: props.strokeWidth,
                  lineCap: 'round',
                  strokeEnd: entrance.revealed.value ? g.ratio : 0,
                })
                if (key === 'base') ready.value = true
              },
              { immediate: true },
            )
            const follow = watch(
              () => [geometry.value.ratio, entrance.revealed.value] as const,
              ([ratio, revealed], previous) => {
                if (!shape) return
                const entering = revealed && previous?.[1] === false
                if (props.animated && revealed && (!entering || entrance.play)) {
                  const settle = settleMotion(theme.value)
                  shape.animate(
                    { strokeEnd: ratio },
                    entering ? { ...settle, duration: settle.duration * 1.4 } : settle,
                  )
                } else {
                  shape.stop()
                  shape.set({ strokeEnd: revealed ? ratio : 0 })
                }
              },
            )
            const fade = watch(active, (next) => {
              const opacity = next === key ? 1 : 0
              if (props.animated)
                owner.animate({ opacity }, componentMotion(theme.value, 'selection'))
              else owner.set({ opacity })
            })
            return () => {
              stop()
              follow()
              fade()
              shape?.dispose()
              if (key === 'base') ready.value = false
            }
          }),
        )
        return surface
      }
      const track = ring(() => ({ start: 0, end: 1, color: theme.value.colors.border }))
      const bandSurfaces = Array.from({ length: 6 }, (_, index) => ring(() => bands.value[index]))
      const arcs = {
        base: arc('base'),
        success: arc('success'),
        warning: arc('warning'),
        danger: arc('danger'),
      }
      // Moving into a more serious zone is a moment once; the value and its label say the rest.
      watch(
        () => zone.value?.tone,
        (next, previous) => {
          if (!props.animated || !entrance.revealed.value || !gaugeEscalates(next, previous)) return
          if (next === 'danger') dial.play('shake', componentHaptic(dial.surface, 'light'))
          else dial.play('bump')
        },
      )
      return () => {
        if (
          !Number.isFinite(props.size) ||
          props.size < 80 ||
          !Number.isFinite(props.strokeWidth) ||
          props.strokeWidth <= 0 ||
          props.strokeWidth > 18
        )
          throw new RangeError('Gauge size must be at least 80 and strokeWidth in (0, 18].')
        const value = geometry.value.value,
          display = (props.formatValue?.(value) ?? String(value)) + props.suffix,
          spoken = zone.value?.label ? `${display} · ${zone.value.label}` : display
        const height = props.size * (props.semi ? 0.58 : 1)
        const layers = [
          track,
          ...bandSurfaces.slice(0, bands.value.length),
          ...used.value.map((key) => arcs[key]),
        ]
        return h(
          ui.Column,
          mergeProps(attrs, {
            id: props.id,
            gap: 'sm',
            align: 'center',
            ...(platform === 'web'
              ? {
                  class: 'm-gauge',
                  role: 'meter',
                  'aria-label': props.label,
                  'aria-valuemin': props.min,
                  'aria-valuemax': props.max,
                  'aria-valuenow': value,
                  'aria-valuetext': spoken,
                }
              : { accessibilityLabel: `${props.label}: ${spoken}`, accessible: true }),
          }),
          {
            default: () => [
              h(ui.Sight, { onSight: entrance.sight }, () =>
                h(
                  ui.Box,
                  {
                    width: props.size,
                    height,
                    motionSurface: dial.surface,
                    accessibilityHidden: true,
                    ...(platform === 'web'
                      ? { 'data-gauge-dial': '', style: { display: 'grid', maxWidth: '100%' } }
                      : {}),
                  },
                  {
                    default: () => [
                      h(ui.GaugeFallback, {
                        geometry: geometry.value,
                        size: props.size,
                        strokeWidth: props.strokeWidth,
                        color: color(active.value),
                        track: theme.value.colors.border,
                        bands: bands.value,
                        hidden: ready.value,
                      }),
                      ...layers.map((motionSurface, i) =>
                        h(ui.Box, {
                          key: i,
                          motionSurface,
                          width: '100%',
                          height: '100%',
                          ...(platform === 'web'
                            ? { style: { gridArea: '1 / 1', pointerEvents: 'none' } }
                            : {}),
                        }),
                      ),
                    ],
                  },
                ),
              ),
              h(ui.NumberFlow, {
                value,
                animated: props.animateNumber && props.animated,
                formatValue: (n: number) =>
                  (props.formatValue?.(n) ?? String(Math.round(n * 100) / 100)) + props.suffix,
                accessibilityHidden: true,
                variant: 'display',
              }),
              h(ui.Text, {
                text: zone.value?.label ? `${props.label} · ${zone.value.label}` : props.label,
                variant: 'caption',
                accessibilityHidden: true,
              }),
            ],
          },
        )
      }
    },
  })
}
/** A point in window coordinates: CSS pixels on the Web, DIPs on native. */
export interface PlacedPoint {
  x: number
  y: number
}
export interface TransferPlacement {
  /** Where a mounted node sits now, or nothing when it has no layout yet. */
  locate(node: unknown): PlacedPoint | undefined
  /** Calls back once the node has its laid-out position; returns a cancel. */
  place(node: unknown, done: (point: PlacedPoint) => void): () => void
}
type Departure = { from: PlacedPoint; base: PlacedPoint }
const nodeOf = (instance: unknown) => (instance as ComponentPublicInstance | null)?.$el as unknown
export function createTransferList(
  ui: Pick<
    CreativeUI,
    'Box' | 'Column' | 'Row' | 'Text' | 'Button' | 'Card' | 'Checkbox' | 'Input' | 'Stack'
  > &
    Partial<TransferPlacement> & {
      /** The renderer's reduced-motion reading; moved items skip their arrival under it. */
      reduced?: MotionPreference
    },
  platform: 'web' | 'native',
) {
  /**
   * One option. A moved option starts where it left the other list and travels to its place in
   * this one, so the move reads as one movement; otherwise it arrives as usual.
   */
  const Option = defineComponent({
    name: 'MTransferListOption',
    props: {
      appear: Boolean,
      index: { type: Number, default: 0 },
      departure: Object as PropType<Departure>,
      list: { type: Function as PropType<() => unknown>, required: true as const },
    },
    setup(props, { slots, expose }) {
      const { theme } = useMavisTheme()
      const node = ref<unknown>()
      let flight = props.departure
      const moment = useCellMoment(
        () => (props.appear && !flight ? 'arrive' : false),
        () => props.index,
        () => 0,
        () => 'arrive',
      )
      const surface = moment.surface
      let cancel: (() => void) | undefined
      onScopeDispose(
        surface.use((owner) => {
          const departure = flight
          flight = undefined
          if (!departure || !ui.place || !ui.locate || !node.value) return
          // Hidden until the native layout places it, so it never shows at rest first.
          owner.set({ opacity: 0 })
          cancel = ui.place(node.value, (to) => {
            cancel = undefined
            const now = ui.locate!(props.list())
            const x = now ? departure.from.x - departure.base.x - (to.x - now.x) : 0,
              y = now ? departure.from.y - departure.base.y - (to.y - now.y) : 0
            owner.set({ x, y, opacity: 1 })
            if (x || y) owner.animate({ x: 0, y: 0 }, componentMotion(theme.value, 'layout'))
          })
          return () => {
            cancel?.()
            cancel = undefined
          }
        }),
      )
      expose({ node: () => node.value })
      return () =>
        h(
          ui.Box,
          {
            motionSurface: surface,
            ref: (instance: unknown) => {
              node.value = nodeOf(instance)
            },
          },
          slots,
        )
    },
  })
  return defineComponent({
    name: 'MTransferList',
    inheritAttrs: false,
    props: transferListProps,
    emits: { 'update:modelValue': (_values: ChoiceValue[]) => true },
    setup(props, { attrs, emit }) {
      const reduced = useReducedMotion(ui.reduced)
      const checked = ref<ChoiceValue[]>([]),
        search = ref(['', ''])
      watch(
        () => [props.options, props.modelValue],
        () => {
          checked.value = checked.value.filter((value) =>
            props.options.some((option) => option.value === value && !option.disabled),
          )
        },
        { deep: true },
      )
      const side = (selected: boolean) =>
        props.options.filter((option) => props.modelValue.includes(option.value) === selected)
      const visibleSide = (selected: boolean) =>
        side(selected).filter((option) =>
          option.label.toLowerCase().includes(search.value[Number(selected)]!.trim().toLowerCase()),
        )
      const keys = (selected: boolean) => visibleSide(selected).map((option) => option.value)
      const region = useComponentLayout(
        () => [keys(false), keys(true)],
        true,
        () => props.animated,
      )
      // The children of one list, in order: tally, search, options, empty message, move button.
      const children = (selected: boolean) => {
        const shown = keys(selected).map(choiceKey)
        return [':tally', ':search', ...shown, ...(shown.length ? [] : [':empty']), ':move']
      }
      // A list closes the gap a moved option leaves while the option travels to the other list,
      // and that list's count bumps to confirm where it went. An option that leaves both lists, by
      // a search or by the data, fades out instead.
      const lists = [false, true].map((selected) =>
        useRemovalLayout(() => children(selected), {
          enabled: () => props.animated,
          focus: true,
          exit: (next, previous) => {
            const other = new Set<unknown>(children(!selected))
            return previous.some((key) => !next.includes(key) && !other.has(key))
          },
        }),
      )
      const options = new Map<string, unknown>(),
        anchors: unknown[] = [undefined, undefined],
        departures = new Map<string, Departure>()
      // Read where every moving option is before either list renders without it.
      watch(
        layoutKeys(() => [children(false), children(true)]),
        (next, previous) => {
          departures.clear()
          if (!previous || !props.animated || reduced() || !ui.locate) return
          const [was, now] = [previous as string[][], next as string[][]]
          for (const index of [0, 1]) {
            const base = ui.locate(anchors[index])
            if (!base) continue
            for (const key of now[index]!)
              if (!key.startsWith(':') && was[1 - index]!.includes(key)) {
                const from = ui.locate(options.get(`${1 - index}|${key}`))
                if (from) departures.set(key, { from, base })
              }
          }
        },
        { flush: 'pre' },
      )
      const tallies = [false, true].map(
        (selected) => useComponentMoment(() => side(selected).length, 'bump').surface,
      )
      const settled = useSettled()
      const { theme } = useMavisTheme()
      const shown = [new Set<string>(), new Set<string>()]
      function move(selected: boolean) {
        if (props.disabled) return
        const values = side(selected)
          .filter((option) => checked.value.includes(option.value) && !option.disabled)
          .map((option) => option.value)
        emit(
          'update:modelValue',
          transferValues(props.options, props.modelValue, values, selected ? 'remove' : 'add'),
        )
        void nextTick(() => {
          checked.value = checked.value.filter(
            (value) => !values.includes(value) || props.modelValue.includes(value) === selected,
          )
        })
      }
      return () => {
        validateChoices(props.options, null)
        // Only an option that came over from the other list arrives; both lists are read
        // before either is recorded.
        const arrives = settled.value && props.animated && !reduced()
        const current = [false, true].map(
          (selected) => new Set(side(selected).map((option) => choiceKey(option.value))),
        )
        const arrivals = current.map((keys, index) => {
          const order = new Map<string, number>()
          if (arrives)
            for (const key of keys)
              if (!shown[index]!.has(key) && shown[1 - index]!.has(key)) order.set(key, order.size)
          return order
        })
        shown.splice(0, 2, ...current)
        return h(
          ui.Column,
          mergeProps(attrs, {
            id: props.id,
            gap: 'md',
            ...(platform === 'web'
              ? { role: 'group', 'aria-label': props.label, class: 'm-transfer-list' }
              : { accessibilityLabel: props.label }),
          }),
          {
            default: () => [
              h(ui.Text, { text: props.label, variant: 'heading' }),
              h(
                ui.Stack,
                {
                  direction: 'column',
                  responsive: { at: 620, direction: 'row' },
                  gap: 'md',
                  align: 'stretch',
                  motionRegion: region,
                },
                {
                  default: () =>
                    [false, true].map((selected, index) => {
                      const label = selected ? props.selectedLabel : props.availableLabel
                      const visible = visibleSide(selected)
                      const arrival = arrivals[index]!
                      return h(
                        ui.Card,
                        { key: index, padding: 'md', grow: 1, shrink: 1 },
                        {
                          default: () =>
                            h(
                              ui.Column,
                              {
                                gap: 'sm',
                                motionRegion: lists[index],
                                ref: (instance: unknown) => {
                                  anchors[index] = nodeOf(instance)
                                },
                                ...(platform === 'web'
                                  ? { role: 'group', 'aria-label': label }
                                  : {}),
                              },
                              {
                                default: () => [
                                  h(
                                    ui.Row,
                                    { key: 'tally', gap: 'sm', align: 'center', wrap: true },
                                    () => [
                                      h(ui.Text, { text: label, variant: 'heading' }),
                                      pill(ui, platform === 'native', theme.value, {
                                        text: String(side(selected).length),
                                        surface: tallies[index],
                                        weight: '700',
                                      }),
                                    ],
                                  ),
                                  h(ui.Input, {
                                    key: 'search',
                                    label: `${props.searchLabel}: ${label}`,
                                    disabled: props.disabled,
                                    modelValue: search.value[index],
                                    'onUpdate:modelValue': (value: string) => {
                                      search.value[index] = value
                                    },
                                  }),
                                  ...visible.map((option) =>
                                    h(
                                      Option,
                                      {
                                        key: choiceKey(option.value),
                                        appear: arrival.has(choiceKey(option.value)),
                                        index: arrival.get(choiceKey(option.value)) ?? 0,
                                        departure: departures.get(choiceKey(option.value)),
                                        list: () => anchors[index],
                                        ref: (instance: unknown) => {
                                          const id = `${index}|${choiceKey(option.value)}`
                                          const node = (
                                            instance as { node?: () => unknown } | null
                                          )?.node?.()
                                          if (node) options.set(id, node)
                                          else options.delete(id)
                                        },
                                      },
                                      () =>
                                        h(ui.Checkbox, {
                                          label: option.label,
                                          disabled: props.disabled || option.disabled,
                                          modelValue: checked.value.includes(option.value),
                                          'onUpdate:modelValue': (value: boolean) => {
                                            if (props.disabled || option.disabled) return
                                            checked.value = value
                                              ? [...new Set([...checked.value, option.value])]
                                              : checked.value.filter((id) => id !== option.value)
                                          },
                                        }),
                                    ),
                                  ),
                                  !visible.length
                                    ? h(ui.Text, {
                                        key: 'empty',
                                        text: props.emptyLabel,
                                        tone: 'muted',
                                      })
                                    : null,
                                  h(ui.Button, {
                                    key: 'move',
                                    text: selected ? props.removeLabel : props.addLabel,
                                    variant: 'secondary',
                                    disabled:
                                      props.disabled ||
                                      !side(selected).some(
                                        (option) =>
                                          !option.disabled && checked.value.includes(option.value),
                                      ),
                                    onClick: () => move(selected),
                                  }),
                                ],
                              },
                            ),
                        },
                      )
                    }),
                },
              ),
            ],
          },
        )
      }
    },
  })
}
