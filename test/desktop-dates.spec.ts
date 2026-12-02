import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import {
  MCalendar,
  MDatePicker,
  MDateRangePicker,
  MScheduler,
  MScreen,
  MTimePicker,
  calendarDayLabel,
  type CivilDate,
  type DateRange,
  type NativeNode,
  type SchedulerChange,
  type SchedulerEvent,
} from '../packages/desktop/src/index'
import { schedulerClock } from '../packages/desktop/src/components/scheduler'
import { schedulerClock as webClock } from '../packages/web/src/components/advanced'
import { harness } from './desktop-harness'

type View = ReturnType<typeof harness>
const key = (name: string, shift = false) => ({ key: name, shift, mod: false, alt: false })
const labelled = (view: View, label: string) => {
  const node = view.all().find((entry) => entry.kind !== 'text' && entry.props.label === label)
  if (!node) throw new Error(`Nothing is labelled ${label}`)
  return node
}
const day = (view: View, date: string, locale: 'en-US' | 'pt-BR' = 'en-US') =>
  labelled(view, calendarDayLabel(date as CivilDate, locale))
const inside = (node: NativeNode, ancestor: NativeNode) => {
  for (let current: NativeNode | null = node; current; current = current.parent)
    if (current === ancestor) return true
  return false
}
const editor = (view: View, identifier: string) => view.find(identifier)
const dialog = (view: View, label: string) =>
  view.all().find((node) => node.props.role === 'dialog' && node.props.label === label)

describe('desktop date and time components', () => {
  it('chooses a day of a calendar and moves the day that takes the keyboard', async () => {
    const view = harness()
    const value = ref<CivilDate | null>(null)
    await view.mount(() =>
      h(MScreen, () =>
        h(MCalendar, {
          id: 'calendar',
          label: 'Your next escape',
          initialMonth: '2026-11',
          unavailableDates: ['2026-11-12'],
          today: '2026-11-10',
          modelValue: value.value,
          'onUpdate:modelValue': (next: CivilDate | DateRange | null) => {
            value.value = next as CivilDate
          },
        }),
      ),
    )
    expect(view.find('calendar').props).toMatchObject({ role: 'group', label: 'Your next escape' })
    expect(view.texts()).toContain('November 2026')
    expect(view.texts().slice(2, 9)).toEqual(['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'])
    // One day of the month takes the keyboard; the others are skipped by Tab.
    const first = day(view, '2026-11-01')
    expect(first.props).toMatchObject({ focusable: true, role: 'button' })
    expect(day(view, '2026-11-02').props.focusable).toBe(false)
    expect(day(view, '2026-11-10').children.some((child) => child.kind === 'view')).toBe(true)

    day(view, '2026-11-12').props.onPress()
    await view.settle()
    expect(value.value).toBeNull()
    expect(day(view, '2026-11-12').props.state).toBe('unavailable')
    day(view, '2026-11-14').props.onPress()
    await view.settle()
    expect(value.value).toBe('2026-11-14')
    expect(day(view, '2026-11-14').props.state).toBe('selected')

    const active = () => view.all().find((node) => node.kind === 'press' && node.props.focusable)!
    expect(active().props.onKey(key('ArrowRight'))).toBe(true)
    await view.settle()
    expect(active()).toBe(day(view, '2026-11-15'))
    expect(view.log.focused).toBe(active())
    active().props.onKey(key('ArrowUp'))
    await view.settle()
    expect(active()).toBe(day(view, '2026-11-08'))
    active().props.onKey(key('End'))
    await view.settle()
    expect(active()).toBe(day(view, '2026-11-14'))
    active().props.onKey(key('PageDown'))
    await view.settle()
    expect(view.texts()).toContain('December 2026')
    expect(active()).toBe(day(view, '2026-12-14'))
    expect(view.log.focused).toBe(active())
    active().props.onKey(key('Enter'))
    await view.settle()
    expect(value.value).toBe('2026-12-14')
    expect(active().props.onKey(key('a'))).toBe(false)
  })

  it('selects a range in Portuguese with the week starting on Monday', async () => {
    const view = harness()
    const range = ref<DateRange>({ start: null, end: null })
    await view.mount(() =>
      h(MScreen, () =>
        h(MCalendar, {
          label: 'Período',
          mode: 'range' as const,
          locale: 'pt-BR',
          firstDayOfWeek: 1,
          initialMonth: '2026-11',
          modelValue: range.value,
          'onUpdate:modelValue': (next: CivilDate | DateRange | null) => {
            range.value = next as DateRange
          },
        }),
      ),
    )
    expect(view.texts()).toContain('novembro 2026')
    expect(view.texts().slice(2, 9)).toEqual(['Se', 'Te', 'Qu', 'Qu', 'Se', 'Sá', 'Do'])
    day(view, '2026-11-20', 'pt-BR').props.onPress()
    await view.settle()
    day(view, '2026-11-16', 'pt-BR').props.onPress()
    await view.settle()
    expect(range.value).toEqual({ start: '2026-11-16', end: '2026-11-20' })
    expect(day(view, '2026-11-18', 'pt-BR').props.backgroundColor).toBeDefined()
  })

  it('opens the calendar beside a date field and gives the keyboard back', async () => {
    const view = harness()
    const value = ref<CivilDate | null>('2026-11-05')
    const draft: string[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MDatePicker, {
          id: 'arrival',
          label: 'Check-in',
          modelValue: value.value,
          min: '2026-11-03',
          max: '2026-11-25',
          'onUpdate:modelValue': (next: CivilDate | null) => {
            value.value = next
          },
          'onUpdate:draft': (next: string) => draft.push(next),
        }),
      ),
    )
    expect(editor(view, 'arrival').props.value).toBe('2026-11-05')
    const action = labelled(view, 'Choose date: Check-in')
    action.props.onPress()
    await view.settle()
    await view.settle()
    const layer = dialog(view, 'Check-in')!
    expect(layer).toBeDefined()
    expect(inside(layer, view.host.overlay)).toBe(true)
    // Under the bordered field, not under its label.
    const field = view.host.frameInWindow(action.parent!)
    expect(view.host.frameInWindow(layer).y).toBe(field.y + field.height + 8)
    expect(view.log.focused).toBe(day(view, '2026-11-05'))
    expect(day(view, '2026-11-02').props.state).toBe('unavailable')
    expect(labelled(view, 'Previous month').props.disabled).toBe(true)

    day(view, '2026-11-09').props.onPress()
    await view.settle()
    expect(value.value).toBe('2026-11-09')
    expect(editor(view, 'arrival').props.value).toBe('2026-11-09')
    expect(dialog(view, 'Check-in')).toBeUndefined()
    expect(view.log.focused).toBe(action)

    editor(view, 'arrival').props.onInput('2026-11-30')
    await view.settle()
    expect(draft.at(-1)).toBe('2026-11-30')
    expect(value.value).toBe('2026-11-09')
    editor(view, 'arrival').props.onInput('2026-11-20')
    await view.settle()
    expect(value.value).toBe('2026-11-20')

    action.props.onPress()
    await view.settle()
    await view.settle()
    expect(view.key('Escape')).toBe(true)
    await view.settle()
    expect(view.all().some((node) => node.props.role === 'dialog')).toBe(false)
  })

  it('picks both ends of a range from fields that each open the calendar', async () => {
    const view = harness()
    const range = ref<DateRange>({ start: null, end: null })
    await view.mount(() =>
      h(MScreen, () =>
        h(MDateRangePicker, {
          id: 'stay',
          label: 'Stay',
          initialMonth: '2026-11',
          modelValue: range.value,
          'onUpdate:modelValue': (next: DateRange) => {
            range.value = next
          },
        }),
      ),
    )
    labelled(view, 'Choose date: Stay · Start').props.onPress()
    await view.settle()
    day(view, '2026-11-10').props.onPress()
    await view.settle()
    labelled(view, 'Choose date: Stay · End').props.onPress()
    await view.settle()
    await view.settle()
    expect(dialog(view, 'Stay · End')).toBeDefined()
    day(view, '2026-11-13').props.onPress()
    await view.settle()
    expect(range.value).toEqual({ start: '2026-11-10', end: '2026-11-13' })
    expect(editor(view, 'stay-end').props.value).toBe('2026-11-13')
    labelled(view, 'Clear dates: Stay').props.onPress()
    await view.settle()
    expect(range.value).toEqual({ start: null, end: null })
  })

  it('steps hours and minutes on the clock of the locale and applies the time', async () => {
    const view = harness()
    const time = ref<string | null>('09:30')
    await view.mount(() =>
      h(MScreen, () =>
        h(MTimePicker, {
          id: 'alarm',
          label: 'Alarm',
          minuteStep: 15,
          modelValue: time.value,
          'onUpdate:modelValue': (next: string | null) => {
            time.value = next
          },
        }),
      ),
    )
    expect(editor(view, 'alarm').props.value).toBe('9:30 AM')
    const action = labelled(view, 'Choose time')
    action.props.onPress()
    await view.settle()
    await view.settle()
    expect(dialog(view, 'Alarm')).toBeDefined()
    expect(view.log.focused).toBe(labelled(view, 'Hour: 9'))
    labelled(view, 'Hour +').props.onPress()
    await view.settle()
    expect(labelled(view, 'Hour: 10')).toBeDefined()
    labelled(view, 'Minute: 30').props.onKey(key('ArrowDown'))
    await view.settle()
    labelled(view, 'Period: AM').props.onKey(key('ArrowUp'))
    await view.settle()
    labelled(view, 'Apply').props.onPress()
    await view.settle()
    expect(time.value).toBe('22:15')
    expect(editor(view, 'alarm').props.value).toBe('10:15 PM')
    expect(view.log.focused).toBe(action)
    expect(view.all().some((node) => node.props.role === 'dialog')).toBe(false)
  })

  it('uses a 24 hour clock in Portuguese', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, () =>
        h(MTimePicker, {
          id: 'hora',
          label: 'Hora',
          locale: 'pt-BR',
          modelValue: '18:05',
          chooseLabel: 'Escolher horário',
          hourLabel: 'Hora',
        }),
      ),
    )
    expect(editor(view, 'hora').props.value).toBe('18:05')
    labelled(view, 'Escolher horário').props.onPress()
    await view.settle()
    await view.settle()
    expect(labelled(view, 'Hora: 18')).toBeDefined()
    expect(view.all().some((node) => String(node.props.label).startsWith('Period'))).toBe(false)
  })

  it('moves an event of the scheduler by a drag, by the arrow keys and by its buttons', async () => {
    const view = harness({ width: 900, height: 800 })
    const start = Date.parse('2026-11-09T09:00:00Z')
    const events = ref<SchedulerEvent[]>([
      { id: 'standup', title: 'Standup', start, end: start + 90 * 60000 },
    ])
    const changes: SchedulerChange[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MScheduler, {
          id: 'week',
          label: 'Team week',
          date: '2026-11-09',
          timeZone: 'UTC',
          days: 1,
          modelValue: events.value,
          'onUpdate:modelValue': (next: SchedulerEvent[]) => {
            events.value = next
          },
          onChange: (change: SchedulerChange) => changes.push(change),
        }),
      ),
    )
    expect(view.find('week').props).toMatchObject({ role: 'group', label: 'Team week' })
    const handle = () => labelled(view, 'Move event: Standup')
    expect(handle().props.cursor).toBe('grab')
    handle().props.onDrag({ phase: 'start', x: 0, y: 0, dx: 0, dy: 0 })
    handle().props.onDrag({ phase: 'move', x: 0, y: 80, dx: 0, dy: 80 })
    await view.settle()
    handle().props.onDrag({ phase: 'end', x: 0, y: 80, dx: 0, dy: 80 })
    await view.settle()
    expect(changes.at(-1)).toMatchObject({ kind: 'move', start: start + 3600000 })
    expect(events.value[0]!.start).toBe(start + 3600000)

    expect(handle().props.onKey(key('ArrowUp'))).toBe(true)
    await view.settle()
    expect(events.value[0]!.start).toBe(start + 45 * 60000)
    labelled(view, 'Resize event: Standup').props.onKey(key('ArrowDown'))
    await view.settle()
    expect(changes.at(-1)).toMatchObject({ kind: 'resize' })
    expect(events.value[0]!.end - events.value[0]!.start).toBe(105 * 60000)

    const listed = view
      .all()
      .find((node) => node.kind === 'press' && String(node.props.label).startsWith('Standup · '))!
    listed.props.onPress()
    await view.settle()
    await view.settle()
    expect(view.log.focused).toBe(labelled(view, 'Earlier'))
    labelled(view, 'Later').props.onPress()
    await view.settle()
    expect(events.value[0]!.start).toBe(start + 60 * 60000)
    labelled(view, 'Next day').props.onPress()
    await view.settle()
    expect(events.value[0]!.start).toBe(start + 60 * 60000 + 86400000)
    expect(view.texts()).toContain('No events')
  })

  it('renders the same family on Windows and refuses an attribute outside the contract', async () => {
    const view = harness({ width: 800, height: 600 }, 'windows')
    const value = ref<CivilDate | null>(null)
    await view.mount(() =>
      h(MScreen, () => [
        h(MCalendar, { label: 'Calendar', initialMonth: '2026-11' }),
        h(MDatePicker, {
          id: 'due',
          label: 'Due',
          modelValue: value.value,
          initialMonth: '2026-11',
          'onUpdate:modelValue': (next: CivilDate | null) => {
            value.value = next
          },
        }),
      ]),
    )
    labelled(view, 'Choose date: Due').props.onPress()
    await view.settle()
    await view.settle()
    const days = view
      .all()
      .filter((node) => node.props.label === calendarDayLabel('2026-11-03' as CivilDate, 'en-US'))
    days.at(-1)!.props.onPress()
    await view.settle()
    expect(value.value).toBe('2026-11-03')

    const broken = harness()
    const Broken = defineComponent(() => () => h(MTimePicker, { label: 'Time', tooltip: 'Now' }))
    await expect(broken.mount(() => h(MScreen, () => h(Broken)))).rejects.toThrow(
      'MInput does not take tooltip on desktop.',
    )
  })

  it('reads wall time in a zone exactly as the Web renderer does', () => {
    const instants = [
      Date.parse('2026-03-08T06:59:00Z'),
      Date.parse('2026-03-08T07:00:00Z'),
      Date.parse('2026-11-01T05:30:00Z'),
      Date.parse('2026-11-01T06:30:00Z'),
      Date.parse('2026-11-07T04:30:00Z'),
      Date.parse('1970-01-01T00:00:00Z'),
    ]
    for (const zone of ['America/New_York', 'Asia/Kolkata', 'America/Sao_Paulo', 'UTC'])
      for (const instant of instants)
        expect(schedulerClock.parts(instant, zone)).toEqual(webClock.parts(instant, zone))
    expect(schedulerClock.parts(Date.parse('2026-11-01T06:30:00Z'), 'America/New_York')).toEqual({
      date: '2026-11-01',
      minute: 90,
    })
  })
})
