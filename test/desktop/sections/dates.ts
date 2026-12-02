import { defineComponent, h, ref } from 'vue'
import {
  MCalendar,
  MColumn,
  MDatePicker,
  MDateRangePicker,
  MScheduler,
  MText,
  MTimePicker,
  calendarDayLabel,
  type CivilDate,
  type DateRange,
  type NativeNode,
  type SchedulerEvent,
} from '../../../packages/desktop/src/index'
import type { AppKitContext, XamlContext } from './context'

const start = Date.parse('2026-11-09T09:00:00Z')

/** The part of the gallery that shows the dates family. */
export const Section = defineComponent({
  name: 'DatesSection',
  setup() {
    const chosen = ref<CivilDate | null>(null)
    const arrival = ref<CivilDate | null>(null)
    const stay = ref<DateRange>({ start: null, end: null })
    const alarm = ref<string | null>('09:30')
    const events = ref<SchedulerEvent[]>([
      { id: 'standup', title: 'Standup', start, end: start + 90 * 60000, color: '#7A4FD0' },
    ])
    const status = () =>
      [
        chosen.value ?? '-',
        arrival.value ?? '-',
        alarm.value ?? '-',
        new Date(events.value[0]!.start).toISOString().slice(11, 16),
      ].join(' ')
    return () =>
      h(MColumn, { id: 'dates-section', gap: 'md' }, () => [
        h(MCalendar, {
          id: 'dates-calendar',
          label: 'Calendar',
          initialMonth: '2026-11',
          today: '2026-11-10',
          unavailableDates: ['2026-11-12'],
          modelValue: chosen.value,
          'onUpdate:modelValue': (value: CivilDate | DateRange | null) => {
            chosen.value = value as CivilDate
          },
        }),
        h(MDatePicker, {
          id: 'dates-arrival',
          label: 'Arrival',
          initialMonth: '2026-11',
          min: '2026-11-03',
          modelValue: arrival.value,
          'onUpdate:modelValue': (value: CivilDate | null) => {
            arrival.value = value
          },
        }),
        h(MDateRangePicker, {
          id: 'dates-stay',
          label: 'Estadia',
          locale: 'pt-BR',
          dateFormat: 'dd/MM/yyyy',
          initialMonth: '2026-11',
          modelValue: stay.value,
          'onUpdate:modelValue': (value: DateRange) => {
            stay.value = value
          },
        }),
        h(MTimePicker, {
          id: 'dates-alarm',
          label: 'Alarm',
          minuteStep: 15,
          modelValue: alarm.value,
          'onUpdate:modelValue': (value: string | null) => {
            alarm.value = value
          },
        }),
        h(MScheduler, {
          id: 'dates-week',
          label: 'Team week',
          date: '2026-11-09',
          timeZone: 'UTC',
          days: 1,
          startHour: 8,
          endHour: 12,
          modelValue: events.value,
          'onUpdate:modelValue': (value: SchedulerEvent[]) => {
            events.value = value
          },
        }),
        h(MText, { id: 'dates-status', text: status() }),
      ])
  },
})

const label = (date: string) => calendarDayLabel(date as CivilDate, 'en-US')
const within = (root: NativeNode, label: string): NativeNode | undefined => {
  if (root.props.label === label && root.kind !== 'text') return root
  for (const child of root.children) {
    const found = within(child, label)
    if (found) return found
  }
  return undefined
}
const dialog = (overlay: NativeNode, label: string) => {
  const found = within(overlay, label)
  return found?.props.role === 'dialog' ? found : undefined
}
const listed = (nodes: Iterable<NativeNode>) =>
  [...nodes].find(
    (node) => node.kind === 'press' && String(node.props.label).startsWith('Standup · '),
  )!

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const assert: AppKitContext['assert'] = context.assert
  const { api, host, find, labelled, textOf, settle, delay, pass } = context
  const status = () => textOf(find('dates-status')).split(' ')
  const day = (root: NativeNode, date: string) => {
    const node = within(root, label(date))
    if (!node) throw new Error(`Missing the day ${date}`)
    return node
  }
  const calendar = find('dates-calendar')
  assert.equal(day(calendar, '2026-11-14').native.refusesFirstResponder, true)
  assert.equal(day(calendar, '2026-11-01').native.refusesFirstResponder, false)
  day(calendar, '2026-11-12').native.performClick(null)
  day(calendar, '2026-11-14').native.performClick(null)
  await settle()
  assert.equal(status()[0], '2026-11-14', 'An unavailable day is not chosen; another one is')
  const active = day(calendar, '2026-11-14')
  assert.equal(active.native.refusesFirstResponder, false)
  active.native.keyDown(
    api.NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
      api.NSEventType.KeyDown,
      { x: 0, y: 0 },
      0,
      0,
      host.window.windowNumber,
      null,
      String.fromCharCode(0xf701),
      String.fromCharCode(0xf701),
      false,
      125,
    ),
  )
  await settle()
  assert.equal(host.backend.focused(), day(calendar, '2026-11-21'))
  pass('A calendar day is a native button that chooses it, and arrows move the keyboard')

  const action = labelled('Choose date: Arrival')
  // The gallery is long: the field is brought near the top so the calendar has room below it.
  let scroll = action.parent
  while (scroll && scroll.kind !== 'scroll') scroll = scroll.parent
  if (scroll) {
    const offset = host.backend.scrollOffset(scroll)
    host.backend.scrollTo(scroll, 0, Math.max(0, offset.y + host.frameInWindow(action).y - 120))
    await settle()
  }
  action.native.performClick(null)
  await settle()
  await settle()
  const layer = dialog(host.overlay, 'Arrival')
  if (!layer) throw new Error('The calendar opens above the screen')
  const field = host.frameInWindow(action.parent!)
  assert.equal(host.frameInWindow(layer).y, field.y + field.height + 8)
  day(layer, '2026-11-02').native.performClick(null)
  await settle()
  assert.equal(status()[1], '-', 'A day before the minimum is not chosen')
  day(layer, '2026-11-09').native.performClick(null)
  await settle()
  assert.equal(status()[1], '2026-11-09')
  assert.equal(dialog(host.overlay, 'Arrival'), undefined)
  assert.equal(String(find('dates-arrival').state.editor.stringValue), '2026-11-09')
  pass('A date field opens the calendar beside it and a native click picks the day')

  labelled('Choose time').native.performClick(null)
  await settle()
  await settle()
  assert.equal(host.backend.focused(), labelled('Hour: 9'))
  labelled('Hour +').native.performClick(null)
  await settle()
  labelled('Apply').native.performClick(null)
  await settle()
  assert.equal(status()[2], '10:30')
  assert.equal(String(find('dates-alarm').state.editor.stringValue), '10:30 AM')
  pass('The time picker steps the hour with native buttons and applies it to its field')

  const handle = labelled('Move event: Standup')
  assert.equal(handle.native.gestureRecognizers.count, 1)
  for (const [state, y] of [
    [1, 0],
    [2, 80],
    [3, 80],
  ] as const)
    handle.state.pan.target.activate({
      state,
      locationInView: () => ({ x: 4, y: 4 + y }),
      translationInView: () => ({ x: 0, y }),
    })
  await settle()
  assert.equal(status()[3], '10:00')
  listed(host.nodes).native.performClick(null)
  await settle()
  labelled('Earlier').native.performClick(null)
  await settle()
  assert.equal(status()[3], '09:45')
  pass('A scheduler event drags by its handle and moves from its native buttons')
  // The event bumps when it moves; the picture of the gallery is taken once it rests.
  await delay(600)
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const assert: XamlContext['assert'] = context.assert
  const { Xaml, host, find, labelled, click, check } = context
  const status = () => String(find('dates-status').native.Text).split(' ')
  await check('A calendar day is a button that chooses it and keeps one tab stop', async () => {
    const calendar = find('dates-calendar')
    const day = (date: string) => within(calendar, label(date))!
    assert.equal(day('2026-11-14').native.IsTabStop, false)
    await click(day('2026-11-14'))
    assert.equal(status()[0], '2026-11-14')
    assert.equal(day('2026-11-14').native.IsTabStop, true)
  })
  await check('A date field opens the calendar above the screen and picks a day', async () => {
    await click(labelled('Choose date: Arrival'))
    const layer = dialog(host.overlay, 'Arrival')
    if (!layer) throw new Error('The calendar opens above the screen')
    await click(within(layer, label('2026-11-09'))!)
    assert.equal(status()[1], '2026-11-09')
    assert.equal(dialog(host.overlay, 'Arrival'), undefined)
  })
  await check('The time picker steps the hour and applies it', async () => {
    await click(labelled('Choose time'))
    await click(labelled('Hour +'))
    await click(labelled('Apply'))
    assert.equal(status()[2], '10:30')
  })
  await check('A scheduler event has a drag handle and moves from its buttons', async () => {
    const modes = Xaml.Input.ManipulationModes
    assert.equal(
      Number(labelled('Move event: Standup').native.ManipulationMode),
      modes.TranslateX | modes.TranslateY,
    )
    await click(listed(host.nodes))
    await click(labelled('Later'))
    assert.equal(status()[3], '09:15')
  })
}
