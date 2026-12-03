import {
  defineComponent,
  h,
  inject,
  onBeforeUnmount,
  provide,
  ref,
  shallowRef,
  type Component,
  type InjectionKey,
  type ShallowRef,
} from 'vue'
import {
  calendarDayLabel,
  localTime,
  resolveRadius,
  timeMinutes,
  timeOptions,
  type CivilDate,
  type InputActionHandle,
  type InputHandle,
  type LocalTime,
} from '@getcortexlabs/mavis-core'
import {
  createDatePickers,
  createDiscoveryControls,
  createTimePicker,
  dateCalendarEmits,
  dateCalendarProps,
  timePickerProps,
  useCalendarMotion,
  useDateCalendar,
  useMavisTheme,
} from '@getcortexlabs/mavis-core/vue'
import { useDesktopHost, useNode } from '../context.js'
import { useMotionSurface } from '../motion.js'
import type { KeyEvent, NativeNode } from '../node.js'
import { shadowValue, typography } from '../style.js'
import { Anchored } from './anchored.js'
import { MButton } from './actions.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MInput } from './MInput.js'
import { MIcon, MText } from './text.js'

/** What a field shares with the layer it opens: where to place it and what takes the keyboard. */
interface PickerContext {
  field: ShallowRef<NativeNode | undefined>
  initial: ShallowRef<(() => NativeNode | undefined) | undefined>
}
const pickerKey: InjectionKey<PickerContext> = Symbol('mavis.desktop-picker')

const day = 40
const gap = 2

function firstPress(node: NativeNode | undefined): NativeNode | undefined {
  if (!node) return undefined
  if (node.kind === 'press') return node
  for (const child of node.children) {
    const found = firstPress(child)
    if (found) return found
  }
  return undefined
}

/** The column of a picker. It owns the place its layer opens from. */
const PickerColumn = defineComponent({
  name: 'MavisPickerColumn',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    provide(pickerKey, { field: shallowRef(), initial: shallowRef() })
    return () => {
      // A mobile view reports leaving the screen; a desktop one is unmounted instead.
      const { onUnloaded: _unloaded, ...rest } = attrs
      return h(MColumn, rest, slots)
    }
  },
})

/** The field of a picker: an input whose trailing action opens the layer beside it. */
const PickerField = defineComponent({
  name: 'MavisPickerField',
  inheritAttrs: false,
  setup(_, { attrs, expose }) {
    const host = useDesktopHost()
    const picker = inject(pickerKey, undefined)
    const input = shallowRef<(InputHandle & { $el?: NativeNode }) | null>(null)
    expose({
      focus: () => input.value?.focus(),
      blur: () => input.value?.blur(),
      focusAction() {
        const root = input.value?.$el
        const action = firstPress(root)
        if (picker) picker.field.value = action?.parent ?? root
        if (action) host.backend.focus(action)
      },
    } satisfies InputActionHandle)
    return () => h(MInput as Component, { ...attrs, ref: input })
  },
})

/** What a picker opens: a layer beside its field, with a title and a way to close it. */
const PickerLayer = defineComponent({
  name: 'MavisPickerLayer',
  props: {
    open: Boolean,
    title: { type: String, default: '' },
    closeLabel: { type: String, default: 'Close' },
  },
  emits: { 'update:open': (value: boolean) => typeof value === 'boolean' },
  setup(props, { emit, slots }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const picker = inject(pickerKey, undefined)
    const content = useNode()
    const close = () => emit('update:open', false)
    return () => {
      const { colors, space } = theme.value
      return h(
        Anchored,
        {
          open: props.open,
          anchor: picker ? () => picker.field.value : undefined,
          placement: 'bottom-start',
          label: props.title,
          role: 'dialog',
          initial: () =>
            picker?.initial.value?.() ??
            (content.value ? host.tabStops(content.value)[0] : undefined),
          onDismiss: close,
        },
        () =>
          h(
            'view',
            {
              direction: 'column',
              align: 'stretch',
              gap: space.sm,
              paddingX: space.md,
              paddingY: space.md,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              radius: resolveRadius(theme.value, 'lg'),
              shadow: shadowValue(theme.value.elevation.lg),
            },
            [
              h('view', { direction: 'row', align: 'center', gap: space.sm }, [
                h(MText, { text: props.title, variant: 'heading', grow: 1, shrink: 1 }),
                h(MButton, {
                  icon: 'x',
                  variant: 'ghost',
                  size: 'sm',
                  accessibilityLabel: props.closeLabel,
                  onClick: close,
                }),
              ]),
              h(
                'view',
                { ref: content, direction: 'column', align: 'stretch', gap: space.sm },
                slots.default?.(),
              ),
            ],
          ),
      )
    }
  },
})

/** A month of days. One of them takes the keyboard; arrows, Home, End and pages move it. */
const DateCalendar = defineComponent({
  name: 'MavisDateCalendar',
  props: dateCalendarProps,
  emits: dateCalendarEmits,
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const picker = inject(pickerKey, undefined)
    const calendar = useDateCalendar(props, (value) => emit('update:activeDate', value))
    const presentation = useCalendarMotion(() => props.activeDate)
    const grid = useNode()
    useMotionSurface(() => presentation.grid, grid)
    const days = new Map<CivilDate, NativeNode>()
    const hovered = ref<CivilDate | null>(null)
    const active = () => days.get(props.activeDate)
    let alive = true
    if (picker && props.autofocus) picker.initial.value = active
    onBeforeUnmount(() => {
      alive = false
      if (picker?.initial.value === active) picker.initial.value = undefined
    })
    function focusDay() {
      host.afterLayout(() => {
        const node = active()
        if (alive && node) host.backend.focus(node)
      })
    }
    function choose(date: CivilDate) {
      if (date !== props.activeDate) emit('update:activeDate', date)
      if (!props.disabled && !props.readonly && calendar.available(date)) emit('select', date)
    }
    function key(event: KeyEvent) {
      if (props.disabled || event.mod || event.alt) return false
      if (event.key === 'Enter') {
        choose(props.activeDate)
        return true
      }
      if (!calendar.key(event.key, event.shift)) return false
      focusDay()
      return true
    }
    return () => {
      const { colors } = theme.value
      const target = host.backend.target
      const words = calendar.words.value
      const preview = props.disabled || props.readonly ? null : (hovered.value ?? props.activeDate)
      const cell = (date: CivilDate | null, index: number) => {
        if (!date) return h('view', { key: `blank-${index}`, minHeight: 36 })
        const tone = calendar.tone(date, preview)
        const selected =
          date === props.selected || date === props.rangeStart || date === props.rangeEnd
        const available = !props.disabled && !props.readonly && calendar.available(date)
        const today = date === calendar.today.value
        const filled = tone === 'endpoint'
        return h(
          'press',
          {
            key: date,
            ref: (node: unknown) => {
              if (node) days.set(date, node as NativeNode)
              else days.delete(date)
            },
            layout: 'layers',
            minHeight: 36,
            radius: resolveRadius(theme.value, 'sm'),
            backgroundColor: filled
              ? colors.primary
              : tone === 'band'
                ? colors.primarySoft
                : undefined,
            borderWidth: tone === 'preview' ? 1 : undefined,
            borderColor: tone === 'preview' ? colors.primary : undefined,
            opacity: available ? 1 : 0.55,
            focusable: date === props.activeDate,
            focusColor: colors.primary,
            role: 'button',
            label: calendarDayLabel(date, props.locale),
            state: selected ? 'selected' : available ? undefined : 'unavailable',
            onHover: (inside: boolean) => {
              if (inside) hovered.value = available ? date : null
              else if (hovered.value === date) hovered.value = null
            },
            onPress: () => choose(date),
            onKey: key,
          },
          [
            h('text', {
              text: String(Number(date.slice(8))),
              ...typography(theme.value, target, 'body', selected ? '700' : undefined),
              color: filled ? colors.onPrimary : available ? colors.text : colors.muted,
              textAlign: 'center',
              maxLines: 1,
              justifySelf: 'center',
              alignSelf: 'center',
              accessibilityHidden: true,
            }),
            today
              ? h('view', {
                  width: 5,
                  height: 5,
                  radius: 2.5,
                  backgroundColor: filled ? colors.onPrimary : colors.primary,
                  justifySelf: 'center',
                  alignSelf: 'end',
                  offsetY: -4,
                  accessibilityHidden: true,
                })
              : null,
          ],
        )
      }
      return h(
        'view',
        { direction: 'column', align: 'stretch', gap: 6, minWidth: day * 7 + gap * 6 },
        [
          h('view', { direction: 'row', align: 'center', gap: 4 }, [
            h(MButton, {
              icon: 'chevron-left',
              variant: 'ghost',
              size: 'sm',
              accessibilityLabel: words.previous,
              disabled: props.disabled || !calendar.canPage(-1),
              onClick: () => calendar.page(-1),
            }),
            h(MText, {
              text: calendar.title.value,
              as: 'h3',
              weight: '600',
              align: 'center',
              grow: 1,
              shrink: 1,
              motionSurface: presentation.title,
            }),
            h(MButton, {
              icon: 'chevron-right',
              variant: 'ghost',
              size: 'sm',
              accessibilityLabel: words.next,
              disabled: props.disabled || !calendar.canPage(1),
              onClick: () => calendar.page(1),
            }),
          ]),
          h(
            'view',
            { layout: 'grid', columns: 7, gap, accessibilityHidden: true },
            calendar.weekdays.value.map((weekday) =>
              h('text', {
                key: weekday,
                text: words.shortWeekdays[weekday],
                ...typography(theme.value, target, 'caption', '500'),
                color: colors.muted,
                textAlign: 'center',
                maxLines: 1,
              }),
            ),
          ),
          h(
            'view',
            {
              ref: grid,
              layout: 'grid',
              columns: 7,
              gap,
              role: 'group',
              label: calendar.title.value,
            },
            calendar.cells.value.map(cell),
          ),
        ],
      )
    }
  },
})

/** Neither the calendar nor the time picker opens a slider; MRating, which does, is elsewhere. */
const NoSlider = defineComponent({
  name: 'MavisNoSlider',
  setup() {
    throw new Error('The date family has no slider on desktop.')
  },
})

export const { MCalendar } = createDiscoveryControls(
  {
    Column: MColumn,
    Row: MRow,
    Box: MBox,
    Text: MText,
    Button: MButton,
    Icon: MIcon,
    Slider: NoSlider,
    Calendar: DateCalendar,
  },
  // The Web branch names the group and its alert by role, which the desktop hosts read.
  'web',
)

export const { MDatePicker, MDateRangePicker } = createDatePickers({
  Input: PickerField,
  Button: MButton,
  Column: PickerColumn,
  Row: MRow,
  Box: MBox,
  Sheet: PickerLayer,
  Calendar: DateCalendar,
  beforeOpen: (opener) => (opener as InputActionHandle | undefined)?.focusAction(),
  // The layer gives the keyboard back to the action that opened it.
  afterClose: () => {},
})

/** Hours, minutes and the period, each a control that arrows and its buttons step. */
const TimeParts = defineComponent({
  name: 'MavisTimeParts',
  props: timePickerProps,
  emits: { 'update:modelValue': (value: LocalTime) => typeof value === 'string' },
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const host = useDesktopHost()
    const picker = inject(pickerKey, undefined)
    const hours = useNode()
    const initial = () => hours.value
    if (picker) picker.initial.value = initial
    onBeforeUnmount(() => {
      if (picker?.initial.value === initial) picker.initial.value = undefined
    })
    return () => {
      const { colors, space } = theme.value
      const { cycle, step } = timeOptions(props)
      const minutes = timeMinutes(props.modelValue ?? '00:00')
      const hour = Math.floor(minutes / 60)
      const minute = minutes % 60
      const twelve = cycle === 'h12'
      const pm = hour >= 12
      const set = (hours: number, mins: number) =>
        emit('update:modelValue', localTime(hours * 60 + mins))
      const wrap = (value: number, size: number) => ((value % size) + size) % size
      const stepHour = (amount: number) =>
        set(
          twelve ? wrap((hour % 12) + amount, 12) + (pm ? 12 : 0) : wrap(hour + amount, 24),
          minute,
        )
      const stepMinute = (amount: number) =>
        set(hour, wrap(Math.round((minute + amount * step) / step) * step, 60))
      const togglePeriod = () => set(wrap(hour + 12, 24), minute)
      const value = (
        label: string,
        text: string,
        change: (amount: number) => void,
        node?: typeof hours,
      ) =>
        h(
          'press',
          {
            ref: node,
            label: `${label}: ${text}`,
            role: 'button',
            minWidth: 56,
            minHeight: 40,
            paddingX: space.sm,
            justify: 'center',
            align: 'center',
            radius: resolveRadius(theme.value, 'sm'),
            backgroundColor: colors.elevated,
            focusColor: colors.primary,
            onPress: () => change(1),
            onKey: (event: KeyEvent) => {
              if (event.mod || event.alt) return false
              const amounts: Record<string, number> = {
                ArrowUp: 1,
                ArrowRight: 1,
                ArrowDown: -1,
                ArrowLeft: -1,
                PageUp: 5,
                PageDown: -5,
              }
              const amount = amounts[event.key]
              if (amount === undefined) return false
              change(amount)
              return true
            },
          },
          [
            h('text', {
              text,
              ...typography(theme.value, host.backend.target, 'heading', '700'),
              color: colors.text,
              textAlign: 'center',
              maxLines: 1,
              accessibilityHidden: true,
            }),
          ],
        )
      const part = (
        label: string,
        text: string,
        change: (amount: number) => void,
        node?: typeof hours,
      ) =>
        h(MColumn, { gap: 'xs', align: 'center' }, () => [
          h(MText, { text: label, variant: 'caption', weight: '600' }),
          h(MRow, { gap: 'xs', align: 'center' }, () => [
            h(MButton, {
              icon: 'minus',
              variant: 'ghost',
              size: 'sm',
              accessibilityLabel: `${label} −`,
              onClick: () => change(-1),
            }),
            value(label, text, change, node),
            h(MButton, {
              icon: 'plus',
              variant: 'ghost',
              size: 'sm',
              accessibilityLabel: `${label} +`,
              onClick: () => change(1),
            }),
          ]),
        ])
      return h(MRow, { gap: 'md', wrap: true, justify: 'center' }, () => [
        part(
          props.hourLabel,
          twelve ? String(hour % 12 || 12) : String(hour).padStart(2, '0'),
          stepHour,
          hours,
        ),
        part(props.minuteLabel, String(minute).padStart(2, '0'), stepMinute),
        twelve
          ? h(MColumn, { gap: 'xs', align: 'center' }, () => [
              h(MText, { text: props.periodLabel, variant: 'caption', weight: '600' }),
              value(props.periodLabel, pm ? 'PM' : 'AM', togglePeriod),
            ])
          : null,
      ])
    }
  },
})

export const MTimePicker = createTimePicker(
  {
    Input: PickerField,
    Column: PickerColumn,
    Row: MRow,
    Button: MButton,
    Text: MText,
    Sheet: PickerLayer,
    Picker: TimeParts,
    Box: MBox,
    Icon: MIcon,
  },
  // The native branch has no HTML of its own and returns the keyboard to the clock action.
  'native',
)
