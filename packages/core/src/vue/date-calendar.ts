import { createMotionSurface } from '../experimental.js'
import { componentMotion, momentMotion } from '../motion.js'
import type { MotionPlayback } from '../experimental.js'
import type { MavisTheme } from '../theme/types.js'
import { useMavisTheme } from './theme.js'
import {
  computed,
  watch,
  markRaw,
  onScopeDispose,
  ref,
  type ExtractPropTypes,
} from '@vue/runtime-core'
import {
  addCivilDays,
  addCivilMonths,
  calendarMonth,
  civilDate,
  civilDaysBetween,
  civilWeekday,
  dateAvailability,
  dateLocales,
  parseCivilDate,
  type CivilDate,
} from '../date.js'
import { dateCalendarProps } from './date-props.js'

/** @internal Calendar arithmetic and live bounds shared by Web and native presentations. */
export function useDateCalendar(
  props: ExtractPropTypes<typeof dateCalendarProps>,
  change: (value: CivilDate) => void,
) {
  const words = computed(() => dateLocales[props.locale])
  const firstDay = computed(() => props.firstDayOfWeek ?? words.value.firstDayOfWeek)
  const cells = computed(() => calendarMonth(props.activeDate, firstDay.value))
  const title = computed(() => {
    const parts = parseCivilDate(props.activeDate)!
    return `${words.value.months[parts.month - 1]} ${String(parts.year).padStart(4, '0')}`
  })
  const weekdays = computed(() =>
    Array.from({ length: 7 }, (_, index) => (index + firstDay.value) % 7),
  )
  const available = (date: CivilDate) => dateAvailability(date, props) === null
  function clamp(value: CivilDate) {
    if (props.min && value < props.min) return props.min
    if (props.max && value > props.max) return props.max
    return value
  }
  function move(value: CivilDate) {
    change(clamp(value))
  }
  function canPage(amount: number) {
    const next = addCivilMonths(props.activeDate, amount)
    return (
      next.slice(0, 7) !== props.activeDate.slice(0, 7) &&
      (!props.min || next.slice(0, 7) >= props.min.slice(0, 7)) &&
      (!props.max || next.slice(0, 7) <= props.max.slice(0, 7))
    )
  }
  function page(amount: number) {
    if (canPage(amount)) move(addCivilMonths(props.activeDate, amount))
  }
  function key(key: string, shift = false, rtl = false): boolean {
    const active = props.activeDate
    if (key === 'ArrowLeft') move(addCivilDays(active, rtl ? 1 : -1))
    else if (key === 'ArrowRight') move(addCivilDays(active, rtl ? -1 : 1))
    else if (key === 'ArrowUp') move(addCivilDays(active, -7))
    else if (key === 'ArrowDown') move(addCivilDays(active, 7))
    else if (key === 'Home')
      move(addCivilDays(active, -((civilWeekday(active) - firstDay.value + 7) % 7)))
    else if (key === 'End')
      move(addCivilDays(active, 6 - ((civilWeekday(active) - firstDay.value + 7) % 7)))
    else if (key === 'PageUp') move(addCivilMonths(active, shift ? -12 : -1))
    else if (key === 'PageDown') move(addCivilMonths(active, shift ? 12 : 1))
    else return false
    return true
  }
  watch(
    () => [props.min, props.max, props.activeDate],
    () => {
      const value = clamp(props.activeDate)
      if (value !== props.activeDate) change(value)
    },
  )
  const inRange = (date: CivilDate) =>
    Boolean(
      props.rangeStart && props.rangeEnd && date >= props.rangeStart && date <= props.rangeEnd,
    )
  const today = computed(() => (props.today ? civilDate(props.today) : null))
  const { theme } = useMavisTheme()
  const anchor = ref<CivilDate | null>(null)
  watch(
    () => [props.rangeStart, props.rangeEnd] as const,
    ([start, end], [previousStart, previousEnd]) => {
      const kept = previousStart && !previousEnd ? previousStart : null
      anchor.value = start && end ? (kept === start || kept === end ? kept : start) : null
    },
  )
  const tone = (date: CivilDate, preview: CivilDate | null = null) =>
    calendarDayTone(date, props, props.previewRange ? preview : null)
  function delay(date: CivilDate) {
    const { rangeStart: start, rangeEnd: end } = props
    if (!anchor.value || !start || !end) return 0
    return calendarBandDelay(theme.value, date, anchor.value, civilDaysBetween(start, end))
  }
  return {
    words,
    title,
    firstDay,
    cells,
    weekdays,
    available,
    move,
    canPage,
    page,
    key,
    inRange,
    today,
    tone,
    delay,
  }
}

/** Which paint a day wears: an endpoint, part of the band, a previewed band, or nothing. */
export type CalendarDayTone = 'none' | 'preview' | 'band' | 'endpoint'

/** @internal Presentation only: tones never decide what is selected or announced. */
export function calendarDayTone(
  date: CivilDate,
  props: { selected: CivilDate | null; rangeStart: CivilDate | null; rangeEnd: CivilDate | null },
  preview: CivilDate | null,
): CalendarDayTone {
  if (date === props.selected || date === props.rangeStart || date === props.rangeEnd)
    return 'endpoint'
  const { rangeStart: start, rangeEnd: end } = props
  if (start && end && date > start && date < end) return 'band'
  if (start && !end && preview && preview !== start) {
    const [low, high] = preview < start ? [preview, start] : [start, preview]
    if (date >= low && date <= high) return 'preview'
  }
  return 'none'
}

/**
 * @internal Delay for a band day so a new range fills from the endpoint that was already
 * chosen toward the new one. The whole sweep stays short however long the range is.
 */
export function calendarBandDelay(
  theme: Readonly<MavisTheme>,
  date: CivilDate,
  anchor: CivilDate,
  length: number,
) {
  const step = Math.min(
    theme.motion.enterDuration / 5,
    (theme.motion.enterDuration * 3) / Math.max(1, length),
  )
  return Math.round(Math.abs(civilDaysBetween(anchor, date)) * step)
}

const dayFill: Record<CalendarDayTone, { opacity: number; scale: number }> = {
  none: { opacity: 0, scale: 0.8 },
  preview: { opacity: 0.5, scale: 1 },
  band: { opacity: 1, scale: 1 },
  endpoint: { opacity: 1, scale: 1 },
}

/** @internal The private fill behind one day: endpoints pop, a new band sweeps, previews fade. */
export function useCalendarDayMotion(read: () => { tone: CalendarDayTone; delay: number }) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let active: MotionPlayback | undefined
  onScopeDispose(
    surface.use((owner) => {
      owner.set(dayFill[read().tone])
      return () => active?.stop()
    }),
  )
  watch(
    () => read().tone,
    (tone, previous) => {
      if (!surface.available) return
      const values = dayFill[tone]
      const motion = theme.value.motion
      if (tone === 'endpoint' && previous !== 'endpoint') {
        const { transition } = momentMotion(theme.value, 'pop')
        active = surface.animate({ opacity: 1, scale: [0.5, 1] }, transition)
      } else if (tone === 'band' && previous !== 'band') {
        const delay = read().delay
        active = surface.animate(values, {
          ...componentMotion(theme.value, 'selection'),
          ...(delay ? { delay } : {}),
        })
      } else if (tone === 'preview' || previous === 'preview') {
        active = surface.animate(values, {
          type: 'tween',
          duration: motion.pressDuration,
          ease: 'easeOut',
        })
      } else active = surface.animate(values, componentMotion(theme.value, 'selection'))
    },
    { flush: 'post' },
  )
  return surface
}

/**
 * @internal A value that rolls in from the side it came from: forward from below, backward
 * from above. Text, value and announcements change at once; only the paint travels.
 */
export function useRollingMotion<T>(read: () => T, forward: (value: T, previous: T) => boolean) {
  const { theme } = useMavisTheme()
  const surface = markRaw(createMotionSurface())
  let active: MotionPlayback | undefined
  onScopeDispose(
    surface.use((owner) => {
      owner.set({ y: 0, opacity: 1 })
      return () => active?.stop()
    }),
  )
  watch(
    read,
    (value, previous) => {
      if (!surface.available || value === previous) return
      const motion = theme.value.motion
      const travel = motion.enterOffset * 1.5 * (forward(value, previous) ? 1 : -1)
      active = surface.animate(
        { y: [travel, 0], opacity: [0, 1] },
        {
          type: 'spring',
          duration: motion.enterDuration * 2,
          bounce: Math.min(0.3, motion.releaseBounce),
        },
      )
    },
    { flush: 'post' },
  )
  return surface
}

/**
 * Month presentation never delays canonical dates or keyboard focus. The grid slides in from
 * the side it travels from (mirrored in right-to-left layouts) and the title rolls.
 */
export function useCalendarMotion(read: () => string, rtl: () => boolean = () => false) {
  const { theme } = useMavisTheme()
  const grid = markRaw(createMotionSurface())
  let active: MotionPlayback | undefined
  onScopeDispose(
    grid.use((owner) => {
      owner.set({ x: 0, opacity: 1 })
      return () => active?.stop()
    }),
  )
  watch(
    () => read().slice(0, 7),
    (month, previous) => {
      if (!grid.available) return
      const side = (month > previous ? 1 : -1) * (rtl() ? -1 : 1)
      active = grid.animate(
        { x: [side * theme.value.motion.enterOffset * 3, 0], opacity: [0.35, 1] },
        componentMotion(theme.value, 'overlay'),
      )
    },
    { flush: 'post' },
  )
  const title = useRollingMotion(
    () => read().slice(0, 7),
    (month, previous) => month > previous,
  )
  return { grid, title }
}
