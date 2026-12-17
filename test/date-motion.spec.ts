import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { inputProps, buttonProps } from '../packages/core/src/vue/props.js'
import { mavis } from '../packages/core/src/index.js'
import { civilDaysBetween, type CivilDate } from '../packages/core/src/date.js'
import { calendarBandDelay, calendarDayTone } from '../packages/core/src/vue/date-calendar.js'
import {
  bindMotionSurface,
  type MotionSurface,
  type MotionSurfaceAdapter,
} from '../packages/core/src/experimental.js'
import { MDatePicker } from '../packages/nativescript/src/vue/components/MDatePicker.js'
import { MTimePicker } from '../packages/nativescript/src/vue/components/MTimePicker.js'
import { DateCalendar } from '../packages/nativescript/src/vue/components/DateCalendar.js'
import { node, renderer, fire, type TestNode } from './renderer.js'

vi.mock('../packages/nativescript/src/vue/use-motion-surface.js', () => ({
  useMotionSurface: () => ({}),
}))
vi.mock('@nativescript/core', () => ({
  Utils: { dismissKeyboard: () => {} },
  isAndroid: false,
  isIOS: true,
}))
vi.mock('../packages/nativescript/src/vue/components/MInput.js', () => ({
  MInput: defineComponent({
    props: inputProps,
    emits: ['update:modelValue', 'focus', 'blur', 'submit', 'action'],
    setup(props, { emit, expose }) {
      expose({ focus: () => {}, blur: () => {}, focusAction: () => {} })
      return () =>
        h('NativeInput', {}, [
          h('TextField', {
            ...props,
            text: props.modelValue,
            onTextChange: (text: string) => emit('update:modelValue', text),
            onBlur: () => emit('blur'),
          }),
          props.trailingAction
            ? h('NativeButton', {
                accessibilityLabel: props.trailingAction.label,
                onTap: () => emit('action'),
              })
            : null,
        ])
    },
  }),
}))
vi.mock('../packages/nativescript/src/vue/components/MButton.js', () => ({
  MButton: defineComponent({
    props: buttonProps,
    emits: ['click'],
    setup(props, { emit, attrs }) {
      return () => h('NativeButton', { ...attrs, ...props, onTap: () => emit('click') })
    },
  }),
}))
vi.mock('../packages/nativescript/src/vue/components/MText.js', () => ({
  MText: defineComponent({
    setup(_props, { attrs }) {
      return () => h('Label', attrs)
    },
  }),
}))
vi.mock('../packages/nativescript/src/vue/components/layout.js', () => {
  const layout = (name: string) =>
    defineComponent({
      setup(_props, { attrs, slots }) {
        return () => h(name, attrs, slots.default?.())
      },
    })
  return { MColumn: layout('NativeColumn'), MRow: layout('NativeRow'), MBox: layout('NativeBox') }
})
vi.mock('../packages/nativescript/src/vue/components/MSheet.js', () => ({
  MSheet: defineComponent({
    props: { open: Boolean },
    setup(props, { slots }) {
      return () => (props.open ? h('Sheet', {}, slots.default?.()) : null)
    },
  }),
}))

function all(root: TestNode, tag: string): TestNode[] {
  return [...(root.tag === tag ? [root] : []), ...root.children.flatMap((child) => all(child, tag))]
}
function watchSurface(surface: MotionSurface) {
  const calls: { keyframes: Record<string, unknown>; options: Record<string, unknown> }[] = []
  const done = () => ({ finished: Promise.resolve(true), stop: () => {} })
  const adapter = {
    animate: (keyframes: Record<string, unknown>, options: Record<string, unknown>) => {
      calls.push({ keyframes, options })
      return done()
    },
    set: done,
    supports: () => false,
  } as unknown as MotionSurfaceAdapter
  return { calls, release: bindMotionSurface(surface, adapter) }
}
const settle = async () => {
  for (let index = 0; index < 4; index++) await nextTick()
}
const shaken = (calls: { keyframes: Record<string, unknown> }[]) =>
  calls.some((call) => Array.isArray(call.keyframes.x))

describe('calendar presentation rules', () => {
  it('derives tones from endpoints, the band and a preview anchored at the start', () => {
    const range = {
      selected: null,
      rangeStart: '2026-11-10' as CivilDate,
      rangeEnd: '2026-11-13' as CivilDate,
    }
    expect(calendarDayTone('2026-11-10', range, null)).toBe('endpoint')
    expect(calendarDayTone('2026-11-12', range, null)).toBe('band')
    expect(calendarDayTone('2026-11-14', range, '2026-11-20')).toBe('none')
    const open = { selected: null, rangeStart: '2026-11-10' as CivilDate, rangeEnd: null }
    expect(calendarDayTone('2026-11-12', open, '2026-11-14')).toBe('preview')
    expect(calendarDayTone('2026-11-08', open, '2026-11-07')).toBe('preview')
    expect(calendarDayTone('2026-11-15', open, '2026-11-14')).toBe('none')
    expect(calendarDayTone('2026-11-12', open, '2026-11-10')).toBe('none')
  })

  it('sweeps a band from its anchor in a short, bounded time', () => {
    expect(civilDaysBetween('2026-11-10', '2026-11-13')).toBe(3)
    expect(civilDaysBetween('2026-12-31', '2026-01-01')).toBe(-364)
    const short = [11, 12, 13].map((day) =>
      calendarBandDelay(mavis, `2026-11-${day}`, '2026-11-10', 4),
    )
    expect(short).toEqual([...short].sort((a, b) => a - b))
    expect(short[0]).toBeGreaterThan(0)
    const backwards = calendarBandDelay(mavis, '2026-11-11', '2026-11-14', 4)
    expect(backwards).toBe(calendarBandDelay(mavis, '2026-11-17', '2026-11-14', 4))
    const long = calendarBandDelay(mavis, '2027-02-28', '2026-11-01', 119)
    expect(long).toBeLessThanOrEqual(mavis.motion.enterDuration * 3)
  })
})

describe('native date and time motion', () => {
  it('fills a new band from the first chosen endpoint and pops the new endpoint', async () => {
    const start = ref<CivilDate>('2026-11-14')
    const end = ref<CivilDate | null>(null)
    const root = node('root')
    const app = renderer.createApp({
      render: () =>
        h(DateCalendar, {
          activeDate: '2026-11-10',
          rangeStart: start.value,
          rangeEnd: end.value,
          today: '2026-11-06',
        }),
    })
    app.mount(root)
    try {
      const fills = new Map<string, ReturnType<typeof watchSurface>>()
      for (const button of all(root, 'NativeButton')) {
        const label = String(button.props.accessibilityLabel)
        const day = /(\d+) November 2026/.exec(label)?.[1]
        if (!day || !button.parent) continue
        const fill = button.parent.children.find((child) => child.props.motionSurface)
        if (fill) fills.set(day, watchSurface(fill.props.motionSurface as MotionSurface))
      }
      expect(
        all(root, 'NativeButton').find((button) =>
          String(button.props.accessibilityLabel).includes('6 November'),
        )!.props.accessibilityValue,
      ).toBe('Today')
      start.value = '2026-11-10'
      end.value = '2026-11-14'
      await settle()
      const pop = fills.get('10')!.calls.at(-1)!
      expect(pop.keyframes.scale).toEqual([0.5, 1])
      const delays = [13, 12, 11].map((day) => fills.get(String(day))!.calls.at(-1)!.options.delay)
      expect(delays).toEqual([...delays].sort((a, b) => Number(a) - Number(b)))
      expect(fills.get('14')!.calls).toHaveLength(0)
      for (const fill of fills.values()) fill.release()
    } finally {
      app.unmount()
    }
  })

  it('shakes the date field once for a refused proposal or a newly visible error only', async () => {
    const root = node('root')
    const app = renderer.createApp({
      render: () => h(MDatePicker, { label: 'Trip', modelValue: '2026-11-10' }),
    })
    app.mount(root)
    try {
      const box = all(root, 'NativeBox').find((child) => all(child, 'TextField').length)!
      const watched = watchSurface(box.props.motionSurface as MotionSurface)
      const field = () => all(root, 'TextField')[0]!
      fire(field(), 'onTextChange', '2026-11-')
      await settle()
      expect(shaken(watched.calls)).toBe(false)
      fire(field(), 'onTextChange', '2026-11-12')
      await settle()
      expect(watched.calls.filter((call) => Array.isArray(call.keyframes.x))).toHaveLength(1)
      expect(field().props.text).toBe('2026-11-10')
      fire(field(), 'onTextChange', '2026-13-01')
      await settle()
      expect(watched.calls.filter((call) => Array.isArray(call.keyframes.x))).toHaveLength(2)
      watched.release()
    } finally {
      app.unmount()
    }
  })

  it('rolls the time readout in the direction of travel and shakes a refused time', async () => {
    const root = node('root')
    const app = renderer.createApp({
      render: () =>
        h(MTimePicker, { label: 'Meeting', locale: 'pt-BR', modelValue: '09:30', minuteStep: 15 }),
    })
    app.mount(root)
    try {
      const box = all(root, 'NativeBox').find((child) => all(child, 'TextField').length)!
      const watched = watchSurface(box.props.motionSurface as MotionSurface)
      const field = () => all(root, 'TextField')[0]!
      fire(field(), 'onTextChange', '10:00')
      await settle()
      expect(shaken(watched.calls)).toBe(true)
      expect(field().props.text).toBe('09:30')
      watched.release()
      const choose = all(root, 'NativeButton').find(
        (button) => button.props.accessibilityLabel === 'Choose time',
      )!
      fire(choose, 'onTap')
      await settle()
      const hour = all(root, 'Label').find((label) => label.props.text === '09')!
      expect(all(root, 'NativeRow').some((row) => row.props.accessibilityHidden)).toBe(true)
      const rolled = watchSurface(hour.props.motionSurface as MotionSurface)
      const wheel = all(root, 'TimePicker')[0]!
      const turn = async (hours: number) => {
        fire(wheel, 'onTimeChange', { object: { isLoaded: true, hour: hours, minute: 30 } })
        await settle()
        return rolled.calls.at(-1)!.keyframes.y as number[]
      }
      expect((await turn(11))[0]).toBeGreaterThan(0)
      expect((await turn(8))[0]).toBeLessThan(0)
      expect((await turn(23))[0]).toBeLessThan(0)
      expect((await turn(0))[0]).toBeGreaterThan(0)
      rolled.release()
    } finally {
      app.unmount()
    }
  })
})

vi.mock('@rafaelaugusto/jolt/gestures', () => ({ GestureSurface: class {} }))
vi.mock('@rafaelaugusto/jolt', () => ({ reducedMotion: () => true, set: vi.fn() }))
