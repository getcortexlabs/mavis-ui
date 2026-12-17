import { useWebPages } from '../pages.js'
import {
  calendarMonth,
  addCivilMonths,
  type CivilDate as MonthDate,
} from '@getcortexlabs/mavis-core'
import { useMotionSurface } from '../use-motion-surface.js'
import {
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
} from 'vue'
import { calendarDayLabel, fontFamily, type CivilDate } from '@getcortexlabs/mavis-core'
import {
  dateCalendarProps,
  dateCalendarEmits,
  useCalendarDayMotion,
  useDateCalendar,
  useMavisTheme,
  useCalendarMotion,
  type CalendarDayTone,
} from '@getcortexlabs/mavis-core/vue'
import { MButton } from './MButton.js'
import { MRow, MColumn } from './layout.js'

const CalendarDay = defineComponent({
  inheritAttrs: false,
  props: {
    tone: { type: String as PropType<CalendarDayTone>, default: 'none' },
    delay: { type: Number, default: 0 },
    today: Boolean,
  },
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme()
    const surface = useCalendarDayMotion(() => ({ tone: props.tone, delay: props.delay }))
    const fill = useMotionSurface(() => surface)
    // Jolt owns the fill once attached; the server snapshot paints its first state from CSS.
    const initial = props.tone === 'none' ? undefined : 'painted'
    return () =>
      h(
        'button',
        {
          ...attrs,
          style: [attrs.style, { position: 'relative', backgroundColor: 'transparent' }],
        },
        [
          h('span', {
            ...fill,
            class: 'm-date-day-fill',
            'data-initial': initial,
            'aria-hidden': 'true',
            style: { '--m-date-fill': theme.value.colors.primarySoft },
          }),
          h('span', { style: { position: 'relative' } }, slots.default?.()),
          props.today
            ? h('span', {
                class: 'm-date-today',
                'aria-hidden': 'true',
                style: {
                  position: 'absolute',
                  left: '50%',
                  bottom: '5px',
                  width: '5px',
                  height: '5px',
                  marginLeft: '-2.5px',
                  borderRadius: '50%',
                  backgroundColor: theme.value.colors.primary,
                  pointerEvents: 'none',
                },
              })
            : null,
        ],
      )
  },
})

/** @internal Month grid with one Tab stop; unavailable days remain readable and cannot commit. */
export const DateCalendar = defineComponent({
  name: 'DateCalendar',
  props: dateCalendarProps,
  emits: dateCalendarEmits,
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const calendar = useDateCalendar(props, (value) => emit('update:activeDate', value))
    const root = ref<HTMLElement>()
    const days = new Map<CivilDate, HTMLButtonElement>()
    let alive = true
    function focusDay() {
      void nextTick(() => {
        if (alive) days.get(props.activeDate)?.focus({ preventScroll: true })
      })
    }
    onMounted(() => {
      if (props.autofocus) focusDay()
    })
    onBeforeUnmount(() => {
      alive = false
      days.clear()
    })
    watch(
      () => props.activeDate,
      () => {
        // Header navigation keeps focus on its button. Grid movement keeps focus in the grid.
        if (root.value?.querySelector('table')?.contains(document.activeElement)) focusDay()
      },
    )
    const pages = useWebPages<string>({
      current: () => props.activeDate.slice(0, 7),
      enabled: () => !props.disabled,
      neighbour: (direction) =>
        calendar.canPage(direction)
          ? addCivilMonths(props.activeDate, direction).slice(0, 7)
          : undefined,
      order: (a, b) => a.localeCompare(b),
      select: (month) => calendar.page(month > props.activeDate.slice(0, 7) ? 1 : -1),
    })
    const presentation = useCalendarMotion(
      () => props.activeDate,
      () => !!root.value && getComputedStyle(root.value).direction === 'rtl',
    )
    const motion = useMotionSurface(() => presentation.grid)
    const heading = useMotionSurface(() => presentation.title)
    const hovered = ref<CivilDate | null>(null)
    const inGrid = ref(false)
    const preview = () =>
      props.disabled || props.readonly
        ? null
        : (hovered.value ?? (inGrid.value ? props.activeDate : null))
    return () => {
      const { colors, typography, radius } = theme.value
      const cells = calendar.cells.value
      const weeks = Array.from({ length: cells.length / 7 }, (_, index) =>
        cells.slice(index * 7, index * 7 + 7),
      )
      return h(
        MColumn,
        { gap: 'sm' },
        {
          default: () => [
            h(
              MRow,
              { justify: 'between', gap: 'sm', wrap: true },
              {
                default: () => [
                  h(MButton, {
                    icon: 'chevron-left',
                    variant: 'ghost',
                    accessibilityLabel: calendar.words.value.previous,
                    disabled: props.disabled || !calendar.canPage(-1),
                    onClick: () => calendar.page(-1),
                  }),
                  h(
                    'h3',
                    {
                      ...heading,
                      'aria-live': 'polite',
                      style: {
                        margin: 0,
                        color: colors.text,
                        fontSize: `${typography.body.fontSize}px`,
                        lineHeight: 1.5,
                      },
                    },
                    calendar.title.value,
                  ),
                  h(MButton, {
                    icon: 'chevron-right',
                    variant: 'ghost',
                    accessibilityLabel: calendar.words.value.next,
                    disabled: props.disabled || !calendar.canPage(1),
                    onClick: () => calendar.page(1),
                  }),
                ],
              },
            ),
            pages.render(
              h(
                'div',
                {
                  ref: root,
                  class: 'm-date-calendar',
                  style: { overflowX: 'auto', maxWidth: '100%' },
                },
                [
                  h(
                    'table',
                    {
                      ...motion,
                      role: 'grid',
                      'aria-label': calendar.title.value,
                      style: {
                        borderCollapse: 'separate',
                        borderSpacing: 0,
                        tableLayout: 'fixed',
                        width: '100%',
                        minWidth: 'max(308px, 17.5em)',
                        fontFamily: fontFamily(typography.body.fontFamily, 'web'),
                        fontSize: `${typography.body.fontSize}px`,
                      },
                      onPointerleave: () => {
                        hovered.value = null
                      },
                      onFocusin: () => {
                        inGrid.value = true
                      },
                      onFocusout: (event: FocusEvent) => {
                        const next = event.relatedTarget as Node | null
                        if (!next || !(event.currentTarget as HTMLElement).contains(next))
                          inGrid.value = false
                      },
                      onKeydown: (event: KeyboardEvent) => {
                        if (
                          props.disabled ||
                          event.altKey ||
                          event.ctrlKey ||
                          event.metaKey ||
                          event.isComposing
                        )
                          return
                        if (
                          calendar.key(
                            event.key,
                            event.shiftKey,
                            getComputedStyle(root.value!).direction === 'rtl',
                          )
                        ) {
                          event.preventDefault()
                          focusDay()
                        }
                      },
                    },
                    [
                      h('thead', [
                        h(
                          'tr',
                          calendar.weekdays.value.map((weekday) =>
                            h(
                              'th',
                              {
                                scope: 'col',
                                abbr: calendar.words.value.weekdays[weekday],
                                style: { padding: '8px 0', color: colors.muted, fontWeight: 500 },
                              },
                              calendar.words.value.shortWeekdays[weekday],
                            ),
                          ),
                        ),
                      ]),
                      h(
                        'tbody',
                        weeks.map((week, index) =>
                          h(
                            'tr',
                            { key: index },
                            week.map((date, column) => {
                              if (!date) return h('td', { key: column })
                              const selected =
                                date === props.selected ||
                                date === props.rangeStart ||
                                date === props.rangeEnd
                              const available =
                                !props.disabled && !props.readonly && calendar.available(date)
                              const active = date === props.activeDate
                              const tone = calendar.tone(date, preview())
                              const today = date === calendar.today.value
                              return h(
                                'td',
                                { key: date, 'aria-selected': selected, style: { padding: '2px' } },
                                [
                                  h(
                                    CalendarDay,
                                    {
                                      tone,
                                      delay: tone === 'band' ? calendar.delay(date) : 0,
                                      today,
                                      ref: (element: unknown) => {
                                        if (element)
                                          days.set(
                                            date,
                                            ((element as { $el?: HTMLButtonElement }).$el ??
                                              element) as HTMLButtonElement,
                                          )
                                        else days.delete(date)
                                      },
                                      type: 'button',
                                      tabindex: active ? 0 : -1,
                                      class: 'm-date-day',
                                      'aria-label': calendarDayLabel(date, props.locale),
                                      'aria-disabled': !available || undefined,
                                      'aria-current': today ? 'date' : undefined,
                                      'data-tone': tone,
                                      'data-edge':
                                        props.rangeStart &&
                                        props.rangeEnd &&
                                        props.rangeStart !== props.rangeEnd
                                          ? date === props.rangeStart
                                            ? 'start'
                                            : date === props.rangeEnd
                                              ? 'end'
                                              : undefined
                                          : undefined,
                                      'data-date': date,
                                      'data-selected': selected,
                                      style: {
                                        display: 'block',
                                        boxSizing: 'border-box',
                                        width: '100%',
                                        minHeight: '44px',
                                        padding: '8px 2px',
                                        border: `2px solid ${selected ? colors.primary : 'transparent'}`,
                                        borderRadius: `${radius.sm}px`,
                                        color: available ? colors.text : colors.muted,
                                        opacity: available ? 1 : 0.55,
                                        font: 'inherit',
                                        fontWeight: selected ? 700 : 400,
                                        cursor: available ? 'pointer' : 'default',
                                        outlineColor: colors.primary,
                                        outlineOffset: '-2px',
                                      },
                                      onPointerenter: () => {
                                        hovered.value = available ? date : null
                                      },
                                      onFocus: () => {
                                        if (props.activeDate !== date)
                                          emit('update:activeDate', date)
                                      },
                                      onClick: () => {
                                        if (available) emit('select', date)
                                      },
                                    },
                                    () => String(Number(date.slice(8))),
                                  ),
                                ],
                              )
                            }),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              (month) => {
                const labels = [
                  ...calendar.weekdays.value.map((day) => calendar.words.value.shortWeekdays[day]),
                  ...calendarMonth((month + '-01') as MonthDate, calendar.firstDay.value).map(
                    (date) => (date ? String(Number(date.slice(8))) : ''),
                  ),
                ]
                return h(
                  'div',
                  {
                    style: {
                      display: 'grid',
                      gridTemplateColumns: 'repeat(7,1fr)',
                      color: colors.text,
                    },
                  },
                  labels.map((text) =>
                    h('span', { style: { textAlign: 'center', lineHeight: '44px' } }, text),
                  ),
                )
              },
            ),
          ],
        },
      )
    }
  },
})
