import { useNativePages } from '../pages.js'
import {
  calendarMonth,
  addCivilMonths,
  type CivilDate as MonthDate,
} from '@getcortexlabs/mavis-core'
import { useMotionSurface } from '../use-motion-surface.js'
import { defineComponent, h, type PropType } from 'nativescript-vue'
import { calendarDayLabel } from '@getcortexlabs/mavis-core'
import {
  dateCalendarProps,
  dateCalendarEmits,
  useDateCalendar,
  useMavisTheme,
  useCalendarMotion,
  useCalendarDayMotion,
  type CalendarDayTone,
} from '@getcortexlabs/mavis-core/vue'
import { MButton } from './MButton.js'
import { MText } from './MText.js'
import { MColumn, MRow, MBox } from './layout.js'

const CalendarDay = defineComponent({
  inheritAttrs: false,
  props: {
    tone: { type: String as PropType<CalendarDayTone>, default: 'none' },
    delay: { type: Number, default: 0 },
    today: Boolean,
  },
  setup(props, { attrs }) {
    const { theme } = useMavisTheme()
    const fill = useCalendarDayMotion(() => ({ tone: props.tone, delay: props.delay }))
    return () =>
      h(MBox, { row: attrs.row, col: attrs.col }, () => [
        h(MBox, {
          width: '100%',
          height: '100%',
          radius: props.tone === 'band' || props.tone === 'preview' ? 'none' : 'sm',
          backgroundColor: theme.value.colors.primarySoft,
          motionSurface: fill,
          accessibilityHidden: true,
          isUserInteractionEnabled: false,
        }),
        h(MButton, {
          ...attrs,
          row: undefined,
          col: undefined,
          style: [attrs.style, { backgroundColor: 'transparent' }],
        }),
        props.today
          ? h(MBox, {
              width: 5,
              height: 5,
              radius: 'full',
              backgroundColor: theme.value.colors.primary,
              verticalAlignment: 'bottom',
              horizontalAlignment: 'center',
              marginBottom: 7,
              accessibilityHidden: true,
              isUserInteractionEnabled: false,
            })
          : null,
      ])
  },
})

/** @internal Natural-size native buttons; horizontal scrolling preserves large text and targets. */
export const DateCalendar = defineComponent({
  name: 'DateCalendar',
  props: dateCalendarProps,
  emits: dateCalendarEmits,
  setup(props, { emit }) {
    const { theme } = useMavisTheme()
    const calendar = useDateCalendar(props, (value) => emit('update:activeDate', value))
    const pages = useNativePages<string>({
      current: () => props.activeDate.slice(0, 7),
      enabled: () => !props.disabled,
      neighbour: (direction) =>
        calendar.canPage(direction)
          ? addCivilMonths(props.activeDate, direction).slice(0, 7)
          : undefined,
      order: (a, b) => a.localeCompare(b),
      select: (month) => calendar.page(month > props.activeDate.slice(0, 7) ? 1 : -1),
    })
    const presentation = useCalendarMotion(() => props.activeDate)
    const motion = useMotionSurface(() => presentation.grid)
    return () => {
      const { colors, radius } = theme.value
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
                  h(MText, {
                    text: calendar.title.value,
                    weight: '600',
                    shrink: 1,
                    motionSurface: presentation.title,
                    accessibilityLiveRegion: 'polite',
                  }),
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
              h('ScrollView', { orientation: 'horizontal' }, [
                h(
                  'GridLayout',
                  {
                    ...motion,
                    columns: 'auto,auto,auto,auto,auto,auto,auto',
                    rows: Array.from(
                      { length: calendar.cells.value.length / 7 + 1 },
                      () => 'auto',
                    ).join(','),
                  },
                  [
                    ...calendar.weekdays.value.map((weekday, column) =>
                      h(MText, {
                        key: `weekday-${weekday}`,
                        row: 0,
                        col: column,
                        text: calendar.words.value.shortWeekdays[weekday],
                        variant: 'caption',
                        tone: 'muted',
                        accessibilityLabel: calendar.words.value.weekdays[weekday],
                        style: { minWidth: 44, textAlignment: 'center', padding: 8 },
                      }),
                    ),
                    ...calendar.cells.value.map((date, index) => {
                      if (!date) return null
                      const selected =
                        date === props.selected ||
                        date === props.rangeStart ||
                        date === props.rangeEnd
                      const tone = calendar.tone(date)
                      const today = date === calendar.today.value
                      return h(CalendarDay, {
                        tone,
                        delay: tone === 'band' ? calendar.delay(date) : 0,
                        today,
                        key: date,
                        row: Math.floor(index / 7) + 1,
                        col: index % 7,
                        text: String(Number(date.slice(8))),
                        variant: 'ghost',
                        accessibilityLabel: calendarDayLabel(date, props.locale),
                        accessibilityValue: [
                          selected ? calendar.words.value.selected : '',
                          today ? calendar.words.value.today : '',
                        ]
                          .filter(Boolean)
                          .join(', '),
                        disabled: props.disabled || props.readonly || !calendar.available(date),
                        style: {
                          minWidth: 44,
                          minHeight: 48,
                          margin: 1,
                          paddingLeft: 6,
                          paddingRight: 6,
                          borderWidth: 2,
                          borderColor: selected ? colors.primary : 'transparent',
                          borderRadius: radius.sm,
                          color: colors.text,
                        },
                        onClick: () => {
                          if (
                            pages.acceptTap() &&
                            !props.disabled &&
                            !props.readonly &&
                            calendar.available(date)
                          )
                            emit('select', date)
                        },
                      })
                    }),
                  ],
                ),
              ]),
              (month) => {
                const labels = [
                  ...calendar.weekdays.value.map((day) => calendar.words.value.shortWeekdays[day]),
                  ...calendarMonth((month + '-01') as MonthDate, calendar.firstDay.value).map(
                    (date) => (date ? String(Number(date.slice(8))) : ''),
                  ),
                ]
                return h(
                  'GridLayout',
                  {
                    columns: '*,*,*,*,*,*,*',
                    rows: Array(labels.length / 7)
                      .fill(44)
                      .join(','),
                  },
                  labels.map((text, i) =>
                    h('Label', {
                      text,
                      row: Math.floor(i / 7),
                      col: i % 7,
                      textAlignment: 'center',
                      color: colors.text,
                    }),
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
