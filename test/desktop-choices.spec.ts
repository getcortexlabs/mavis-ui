import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref, type Ref } from 'vue'
import {
  MCheckbox,
  MFormErrors,
  MFormGroup,
  MInput,
  MNumberInput,
  MPinInput,
  MRadioGroup,
  MRangeSlider,
  MRating,
  MScreen,
  MSegmentedControl,
  MSlider,
  MSwitch,
  createFormController,
  mavis,
  type InputHandle,
  type NativeNode,
} from '../packages/desktop/src/index'
import { useFormField } from '../packages/core/src/vue/index'
import { harness } from './desktop-harness'

const key = (name: string, modifiers: { shift?: boolean; mod?: boolean; alt?: boolean } = {}) => ({
  key: name,
  shift: false,
  mod: false,
  alt: false,
  ...modifiers,
})
/** A v-model bound to a ref, as a template writes it. */
const model = <T>(value: Ref<T>, name = 'modelValue') => ({
  [name]: value.value,
  [`onUpdate:${name}`]: (next: T) => {
    value.value = next
  },
})
const presses = (node: NativeNode): NativeNode[] =>
  node.children.flatMap((child) => [...(child.kind === 'press' ? [child] : []), ...presses(child)])
const inputs = (node: NativeNode): NativeNode[] =>
  node.children.flatMap((child) => [...(child.kind === 'input' ? [child] : []), ...inputs(child)])

describe('desktop choices', () => {
  it('names a mixed checkbox with its state on Windows, which does not report it', async () => {
    const view = harness({ width: 800, height: 600 }, 'windows')
    await view.mount(() =>
      h(MScreen, () =>
        h(MCheckbox, {
          id: 'terms',
          label: 'Accept',
          indeterminateLabel: 'Some selected',
          modelValue: false,
          indeterminate: true,
        }),
      ),
    )
    expect(view.find('terms').props).toMatchObject({
      state: 'mixed',
      label: 'Accept, Some selected',
    })
  })

  it('toggles a checkbox through v-model and clears its mixed state first', async () => {
    const view = harness()
    const checked = ref(false)
    const mixed = ref(true)
    const events: string[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MCheckbox, {
          id: 'terms',
          label: 'Accept',
          helperText: 'You can change it later',
          indeterminateLabel: 'Some selected',
          ...model(checked),
          indeterminate: mixed.value,
          'onUpdate:indeterminate': (next: boolean) => {
            events.push(`indeterminate:${next}`)
            mixed.value = next
          },
        }),
      ),
    )
    const box = view.find('terms')
    expect(box.kind).toBe('press')
    // The Mac reads the mixed state from the control, so the name stays the label.
    expect(box.props).toMatchObject({
      role: 'checkbox',
      state: 'mixed',
      label: 'Accept',
      focusColor: mavis.colors.primary,
    })
    expect(view.texts()).toEqual(['Accept', 'You can change it later'])
    box.props.onPress()
    await view.settle()
    expect(events).toEqual(['indeterminate:false'])
    expect(checked.value).toBe(true)
    expect(box.props).toMatchObject({ state: 'checked', label: 'Accept' })
    expect(box.children[0]!.props).toMatchObject({
      backgroundColor: mavis.colors.primary,
      borderColor: mavis.colors.primary,
    })
    box.props.onPress()
    await view.settle()
    expect(checked.value).toBe(false)
    expect(box.children[0]!.props.backgroundColor).toBe(mavis.colors.surface)
    const mark = box.children[0]!.children[0]!
    expect(
      view.log.animations.some((entry) => entry.node === mark && entry.property === 'opacity'),
    ).toBe(true)
  })

  it('leaves a disabled checkbox and switch alone and slides the thumb of a switch', async () => {
    const view = harness()
    const on = ref(false)
    const blocked = ref(false)
    await view.mount(() =>
      h(MScreen, () => [
        h(MSwitch, { id: 'wifi', label: 'Wi-Fi', ...model(on) }),
        h(MSwitch, { id: 'locked', label: 'Locked', disabled: true, ...model(blocked) }),
        h(MCheckbox, { id: 'off', label: 'Off', disabled: true, ...model(blocked) }),
      ]),
    )
    const toggle = view.find('wifi')
    expect(toggle.props).toMatchObject({ role: 'switch', state: 'unchecked', label: 'Wi-Fi' })
    const thumb = toggle.children[1]!.children[0]!
    expect(thumb.props.offsetX).toBe(4)
    toggle.props.onPress()
    await view.settle()
    expect(on.value).toBe(true)
    expect(thumb.props.offsetX).toBe(24)
    expect(toggle.children[1]!.props.backgroundColor).toBe(mavis.colors.primary)
    const slides = view.log.animations.filter((entry) => entry.node === thumb)
    expect(slides.map((entry) => [entry.property, entry.to])).toEqual([
      ['x', -20],
      ['x', 0],
    ])
    for (const id of ['locked', 'off']) {
      const node = view.find(id)
      expect(node.props).toMatchObject({ disabled: true, opacity: 0.45 })
      node.props.onPress()
    }
    await view.settle()
    expect(blocked.value).toBe(false)
  })

  it('keeps a radio group to one tab stop that arrow keys move and select', async () => {
    const view = harness()
    const plan = ref<string | number | null>('free')
    await view.mount(() =>
      h(MScreen, () =>
        h(MRadioGroup, {
          id: 'plan',
          label: 'Plan',
          helperText: 'Billed monthly',
          options: [
            { value: 'free', label: 'Free' },
            { value: 'team', label: 'Team', disabled: true },
            { value: 3, label: 'Three', helperText: 'For agencies' },
          ],
          ...model(plan),
        }),
      ),
    )
    const group = view.find('plan')
    expect(group.props).toMatchObject({ role: 'group', label: 'Plan' })
    const options = presses(group)
    expect(options.map((option) => option.props.label)).toEqual(['Free', 'Team', 'Three'])
    expect(options.map((option) => option.props.focusable)).toEqual([undefined, false, false])
    expect(options[1]!.props.disabled).toBe(true)
    expect(view.texts()).toContain('For agencies')
    expect(options[0]!.props.onKey(key('ArrowDown'))).toBe(true)
    await view.settle()
    expect(plan.value).toBe(3)
    expect(view.log.focused).toBe(options[2])
    expect(options.map((option) => option.props.focusable)).toEqual([false, false, undefined])
    expect(options[2]!.props.state).toBe('checked')
    expect(options[2]!.props.onKey(key('ArrowDown'))).toBe(true)
    await view.settle()
    expect(plan.value).toBe('free')
    expect(options[0]!.props.onKey(key('a'))).toBe(false)
    expect(options[0]!.props.onKey(key('ArrowDown', { mod: true }))).toBe(false)
    options[2]!.props.onPress()
    await view.settle()
    expect(plan.value).toBe(3)
    await expect(
      harness().mount(() =>
        h(MRadioGroup, {
          label: 'Twice',
          options: [
            { value: 1, label: 'One' },
            { value: 1, label: 'Again' },
          ],
        }),
      ),
    ).rejects.toThrow('Duplicate choice value')
  })

  it('lays segments out as wide as each other and lets the application keep the choice', async () => {
    const view = harness({ width: 400, height: 300 })
    const period = ref<string | number | null>('day')
    const asked: (string | number)[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MSegmentedControl, {
          id: 'period',
          label: 'Period',
          options: [
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'A whole month' },
          ],
          modelValue: period.value,
          'onUpdate:modelValue': (value: string | number) => asked.push(value),
        }),
      ),
    )
    const control = view.find('period')
    expect(control.props).toMatchObject({ layout: 'grid', columns: 3, label: 'Period' })
    const segments = presses(control)
    const widths = segments.map((segment) => segment.frame!.width)
    expect(new Set(widths).size).toBe(1)
    expect(segments[0]!.props.backgroundColor).toBe(mavis.colors.primarySoft)
    expect(segments[1]!.props.backgroundColor).toBeUndefined()
    expect(segments[0]!.props.onKey(key('End'))).toBe(true)
    await view.settle()
    expect(asked).toEqual(['month'])
    // The application did not take the choice: the segment it had stays selected.
    expect(segments[0]!.props.state).toBe('checked')
    segments[1]!.props.onPress()
    segments[0]!.props.onPress()
    expect(asked).toEqual(['month', 'week'])
    period.value = 'week'
    await view.settle()
    expect(segments.map((segment) => segment.props.focusable)).toEqual([false, undefined, false])
    await expect(
      harness().mount(() => h(MSegmentedControl, { label: ' ', options: [] })),
    ).rejects.toThrow('non-empty label')
  })

  it('flows segments that do not fit one row onto even rows, measuring the words of the labels', async () => {
    const view = harness({ width: 300, height: 400 })
    const filter = ref<string | number | null>('all')
    const wrap = ref(true)
    const options = ref([
      { value: 'all', label: 'All · 1' },
      { value: 'running', label: 'In progress · 0' },
      { value: 'failed', label: 'Failed · 0' },
      { value: 'closed', label: 'Closed · 1' },
    ])
    await view.mount(() =>
      h(MScreen, () =>
        h(MSegmentedControl, {
          id: 'filter',
          label: 'Filter',
          wrap: wrap.value,
          options: options.value,
          ...model(filter),
        }),
      ),
    )
    await view.settle()
    const control = view.find('filter')
    // The harness draws a character half as wide as the font: "progress" needs 64 + 16 points,
    // so four segments of 70 points cannot hold it and three of 94 can: two rows of two.
    expect(control.props).toMatchObject({ layout: 'grid', columns: 2 })
    const rows = () => presses(control).map((segment) => segment.frame!.y)
    expect(new Set(rows()).size).toBe(2)
    const widths = presses(control).map((segment) => segment.frame!.width)
    expect(new Set(widths).size).toBe(1)
    const words = control.children.find((child) => child.props.absolute)!
    expect(words.props).toMatchObject({ passthrough: true, opacity: 0, accessibilityHidden: true })
    expect(words.children.map((word) => word.props.text)).toEqual([
      'All',
      '·',
      '1',
      'In',
      'progress',
      '0',
      'Failed',
      'Closed',
    ])
    // Five segments become a row of three and a row of two that shares the whole width.
    options.value = [...options.value, { value: 'paused', label: 'Paused · 2' }]
    await view.settle()
    await view.settle()
    expect(control.props.columns).toBe(6)
    expect(presses(control).map((segment) => segment.props.span)).toEqual([2, 2, 2, 3, 3])
    const [first, , , fourth] = presses(control)
    expect(fourth!.frame!.width).toBeGreaterThan(first!.frame!.width)
    // Segments that fit share one row; without wrap, they keep one row whatever they hold.
    options.value = options.value.slice(0, 2).map((option) => ({ ...option, label: 'Go' }))
    await view.settle()
    await view.settle()
    expect(control.props.columns).toBe(2)
    expect(new Set(rows()).size).toBe(1)
    options.value = [
      { value: 'all', label: 'All · 1' },
      { value: 'running', label: 'In progress · 0' },
      { value: 'failed', label: 'Failed · 0' },
      { value: 'closed', label: 'Closed · 1' },
    ]
    wrap.value = false
    await view.settle()
    await view.settle()
    expect(control.props.columns).toBe(4)
    expect(control.children.some((child) => child.props.absolute)).toBe(false)
  })

  it('moves a slider by keys and by dragging, on its steps and inside its limits', async () => {
    const view = harness()
    const volume = ref(40)
    await view.mount(() =>
      h(MScreen, () =>
        h(MSlider, {
          id: 'volume',
          label: 'Volume',
          step: 10,
          ticks: true,
          formatValue: (value: number) => `${value}%`,
          ...model(volume),
        }),
      ),
    )
    const slider = view.find('volume')
    expect(slider.props).toMatchObject({ label: 'Volume', tooltip: '40%', layout: 'layers' })
    expect(slider.frame!.width).toBe(800)
    const press = (name: string) => slider.props.onKey(key(name))
    expect(press('ArrowRight')).toBe(true)
    await view.settle()
    expect(volume.value).toBe(50)
    press('PageDown')
    await view.settle()
    expect(volume.value).toBe(40)
    press('End')
    await view.settle()
    expect(volume.value).toBe(100)
    expect(press('ArrowUp')).toBe(true)
    press('Home')
    await view.settle()
    expect(volume.value).toBe(0)
    expect(press('Tab')).toBe(false)
    // The thumb travels between the two ends of the track: its centre is ten points in.
    slider.props.onDrag({ phase: 'start', x: 10 + (800 - 20) * 0.62, y: 10, dx: 0, dy: 0 })
    await view.settle()
    expect(volume.value).toBe(60)
    slider.props.onDrag({ phase: 'move', x: 2000, y: 10, dx: 900, dy: 0 })
    await view.settle()
    expect(volume.value).toBe(100)
    slider.props.onDrag({ phase: 'end', x: -50, y: 10, dx: -900, dy: 0 })
    await view.settle()
    expect(volume.value).toBe(100)
    const [track, fill, marks, rail] = slider.children
    expect(track!.children[1]!.props.backgroundColor).toBe(mavis.colors.muted)
    expect(fill!.children[1]!.props).toMatchObject({
      width: '100%',
      backgroundColor: mavis.colors.primary,
    })
    expect(marks!.children).toHaveLength(11)
    expect(rail!.children[0]!.props.width).toBe('100%')
    expect(rail!.children[1]!.frame).toMatchObject({ x: 780, width: 20 })
    // A click on the track moves the thumb there, without a drag.
    slider.props.onTap({ x: 10 + (800 - 20) * 0.29, y: 14 })
    await view.settle()
    expect(volume.value).toBe(30)
  })

  it('keeps the ends of a range in order and refuses changes when read only', async () => {
    const view = harness()
    const price = ref<readonly [number, number]>([20, 60])
    const locked = ref(false)
    await view.mount(() =>
      h(MScreen, () =>
        h(MRangeSlider, {
          id: 'price',
          label: 'Price',
          step: 5,
          lowerLabel: 'From',
          upperLabel: 'To',
          readonly: locked.value,
          formatValue: (value: number) => `$${value}`,
          ...model(price),
        }),
      ),
    )
    const range = view.find('price')
    expect(view.texts()).toEqual(['Price', '$20 – $60'])
    const [lower, upper] = presses(range)
    expect([lower!.props.label, upper!.props.label]).toEqual(['Price: From', 'Price: To'])
    expect(lower!.props.tooltip).toBe('$20')
    lower!.props.onKey(key('End'))
    await view.settle()
    expect(price.value).toEqual([60, 60])
    upper!.props.onKey(key('PageDown'))
    await view.settle()
    expect(price.value).toEqual([60, 60])
    upper!.props.onKey(key('ArrowRight'))
    await view.settle()
    expect(price.value).toEqual([60, 65])
    const width = range.children[1]!.frame!.width
    upper!.props.onDrag({ phase: 'start', x: 10, y: 10, dx: 0, dy: 0 })
    upper!.props.onDrag({ phase: 'move', x: 10, y: 10, dx: (width - 20) * 0.2, dy: 0 })
    await view.settle()
    expect(price.value).toEqual([60, 85])
    upper!.props.onDrag({ phase: 'move', x: 10, y: 10, dx: -(width - 20), dy: 0 })
    await view.settle()
    expect(price.value).toEqual([60, 60])
    // A click on the track moves the nearer end there: below both ends, the lower one; above,
    // the upper; between them, the closer.
    const tap = (ratio: number) =>
      range.children[1]!.props.onTap({ x: 10 + (width - 20) * ratio, y: 14 })
    tap(0.2)
    await view.settle()
    expect(price.value).toEqual([20, 60])
    tap(0.9)
    await view.settle()
    expect(price.value).toEqual([20, 90])
    tap(0.7)
    await view.settle()
    expect(price.value).toEqual([20, 70])
    tap(0.3)
    await view.settle()
    expect(price.value).toEqual([30, 70])
    locked.value = true
    await view.settle()
    expect(lower!.props.onKey(key('Home'))).toBe(true)
    tap(0.5)
    await view.settle()
    expect(price.value).toEqual([30, 70])
    await expect(
      harness().mount(() => h(MRangeSlider, { label: 'Bad', modelValue: [5, 1] })),
    ).rejects.toThrow('ordered pair')
  })

  it('edits a number with its steppers, limits, locale and the arrow keys of its editor', async () => {
    const view = harness()
    const amount = ref<number | null>(1.5)
    const field = ref<InputHandle>()
    const events: string[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MNumberInput, {
          ref: field,
          id: 'amount',
          label: 'Amount',
          locale: 'pt-BR',
          step: 0.5,
          min: 0,
          max: 3,
          incrementLabel: 'Mais',
          decrementLabel: 'Menos',
          ...model(amount),
          'onUpdate:draft': (draft: string) => events.push(`draft:${draft}`),
          onFocus: () => events.push('focus'),
        }),
      ),
    )
    const editor = view.find('amount')
    expect(editor.kind).toBe('input')
    expect(editor.props.value).toBe('1,5')
    editor.props.onInput('2,5')
    await view.settle()
    expect(amount.value).toBe(2.5)
    view.find('amount')
    const steppers = presses(view.host.root).filter((node) => node.props.role === 'button')
    expect(steppers.map((node) => node.props.label)).toEqual(['Menos: Amount', 'Mais: Amount'])
    steppers[1]!.props.onPress()
    await view.settle()
    expect(amount.value).toBe(3)
    expect(editor.props.value).toBe('3')
    expect(steppers[1]!.props.disabled).toBe(true)
    // The editor takes ArrowUp and ArrowDown while it has the keyboard, and gives them back after.
    view.host.backend.focus(editor)
    editor.props.onFocus()
    expect(view.key('ArrowDown')).toBe(true)
    await view.settle()
    expect(amount.value).toBe(2.5)
    expect(view.key('ArrowLeft')).toBe(false)
    editor.props.onBlur()
    expect(view.key('ArrowDown')).toBe(false)
    expect(amount.value).toBe(2.5)
    // Nor does it keep them when the keyboard left without the editor saying so.
    editor.props.onFocus()
    view.host.backend.focus(null)
    expect(view.key('ArrowDown')).toBe(false)
    expect(amount.value).toBe(2.5)
    editor.props.onInput('9')
    await view.settle()
    expect(amount.value).toBe(2.5)
    expect(view.texts()).toContain('Informe um número dentro dos limites.')
    field.value!.focus()
    expect(view.log.focused).toBe(editor)
    expect(events).toContain('focus')
    expect(events).toContain('draft:2,5')
  })

  it('rates with one button per star and clears the rating', async () => {
    const view = harness()
    const stars = ref(2)
    await view.mount(() =>
      h(MScreen, () => [
        h(MRating, {
          id: 'stars',
          label: 'Quality',
          formatValue: (value: number, max: number) => `${value} of ${max}`,
          clearLabel: 'Clear',
          ...model(stars),
        }),
        h(MRating, { id: 'halves', label: 'Halves', step: 0.5, modelValue: 2.5 }),
        h(MRating, { id: 'fixed', label: 'Fixed', readonly: true, modelValue: 4 }),
      ]),
    )
    const group = view.find('stars')
    expect(group.props).toMatchObject({ role: 'group', label: 'Quality' })
    const buttons = presses(group)
    expect(buttons.map((node) => node.props.label)).toEqual([
      'Quality: 1 of 5',
      'Quality: 2 of 5',
      'Quality: 3 of 5',
      'Quality: 4 of 5',
      'Quality: 5 of 5',
      'Clear',
    ])
    expect(view.texts()).toContain('2 of 5')
    buttons[3]!.props.onPress()
    await view.settle()
    expect(stars.value).toBe(4)
    buttons[5]!.props.onPress()
    await view.settle()
    expect(stars.value).toBe(0)
    expect(presses(view.find('halves')).some((node) => node.props.label === 'Halves')).toBe(true)
    expect(presses(view.find('fixed'))).toEqual([])
    // The shared star motion reaches the drivers, which turn and scale around the centre.
    const drawn = view.all(group)
    expect(view.log.animations.some((entry) => drawn.includes(entry.node))).toBe(true)
  })

  it('types a code one digit per editor, goes back with Backspace and takes a pasted code', async () => {
    const view = harness()
    const code = ref('')
    const field = ref<InputHandle>()
    const events: string[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MPinInput, {
          ref: field,
          id: 'code',
          label: 'Code',
          length: 4,
          required: true,
          name: 'otp',
          helperText: 'Sent by text message',
          ...model(code),
          onComplete: (value: string) => events.push(`complete:${value}`),
          onFocus: () => events.push('focus'),
          onBlur: () => events.push('blur'),
        }),
      ),
    )
    const cells = () => inputs(view.find('code'))
    expect(cells().map((cell) => cell.props.label)).toEqual([
      'Code 1/4',
      'Code 2/4',
      'Code 3/4',
      'Code 4/4',
    ])
    expect(cells().map((cell) => Boolean(cell.props.disabled))).toEqual([false, true, true, true])
    expect(cells()[0]!.props).toMatchObject({
      required: true,
      contentType: 'one-time-code',
      help: 'Sent by text message',
      identifier: 'code-1',
    })
    cells()[0]!.props.onFocus()
    cells()[0]!.props.onInput('7')
    await view.settle()
    expect(code.value).toBe('7')
    expect(view.log.focused).toBe(cells()[1])
    cells()[0]!.props.onBlur()
    cells()[1]!.props.onFocus()
    cells()[1]!.props.onInput('x')
    await view.settle()
    expect(code.value).toBe('7')
    expect(cells()[1]!.props.value).toBe('')
    expect(cells()[1]!.props.onKey(key('Backspace'))).toBe(true)
    await view.settle()
    expect(code.value).toBe('')
    expect(view.log.focused).toBe(cells()[0])
    cells()[0]!.props.onInput('12 34')
    await view.settle()
    expect(code.value).toBe('1234')
    expect(events).toContain('complete:1234')
    expect(view.log.focused).toBe(cells()[3])
    cells()[1]!.props.onInput('29')
    await view.settle()
    expect(code.value).toBe('1934')
    expect(cells()[1]!.props.value).toBe('9')
    expect(cells()[2]!.props.onKey(key('ArrowLeft'))).toBe(true)
    await view.settle()
    expect(view.log.focused).toBe(cells()[1])
    expect(cells()[2]!.props.onKey(key('Backspace'))).toBe(false)
    cells()[1]!.props.onBlur()
    await new Promise((resolve) => setTimeout(resolve, 5))
    expect(events.filter((event) => event === 'focus' || event === 'blur')).toEqual([
      'focus',
      'blur',
    ])
    view.log.focused = null
    field.value!.focus()
    await view.settle()
    expect(view.log.focused).toBe(cells()[3])
  })

  it('groups fields under a heading and moves the keyboard to the field an error names', async () => {
    const view = harness()
    const form = createFormController()
    const name = ref('')
    const focused: [string, boolean][] = []
    const Field = defineComponent(() => {
      const input = ref<InputHandle>()
      useFormField(form, { name: 'name', label: 'Name', target: () => input.value })
      return () => h(MInput, { ref: input, id: 'name', label: 'Name', ...model(name) })
    })
    await view.mount(() =>
      h(MScreen, () => [
        h(MFormErrors, {
          id: 'summary',
          form,
          title: 'Fix these',
          announce: true,
          onFocus: (field: string, moved: boolean) => focused.push([field, moved]),
        }),
        h(MFormGroup, { id: 'contact', label: 'Contact', description: 'How we reach you' }, () =>
          h(Field),
        ),
      ]),
    )
    const group = view.find('contact')
    expect(group.props).toMatchObject({ role: 'group', label: 'Contact' })
    expect(view.texts()).toEqual(['Contact', 'How we reach you', 'Name'])
    expect(view.find('contact-label').props.heading).toBe(2)
    expect(view.host.find('summary')).toBeUndefined()
    form.setErrors([
      { field: 'name', message: 'Enter your name' },
      { field: 'email', message: 'Unknown field' },
    ])
    await view.settle()
    expect(view.log.announcements).toEqual(['Fix these. Name: Enter your name. Unknown field'])
    const summary = view.find('summary')
    expect(summary.props.role).toBe('alert')
    const [first, second] = presses(summary)
    expect(first!.props.label).toBe('Name: Enter your name')
    expect(second!.props.disabled).toBe(true)
    first!.props.onPress()
    await view.settle()
    expect(view.log.focused).toBe(view.find('name'))
    expect(focused).toEqual([['name', true]])
    form.setErrors([
      { field: 'name', message: 'Enter your name' },
      { field: 'email', message: 'Unknown field' },
    ])
    await view.settle()
    expect(view.log.announcements).toHaveLength(1)
  })

  it('runs the same controls on Windows and refuses a property outside the contract', async () => {
    const view = harness({ width: 600, height: 800 }, 'windows')
    const on = ref(true)
    await view.mount(() =>
      h(MScreen, () => [
        h(MCheckbox, { id: 'a', label: 'A', ...model(on) }),
        h(MSwitch, { id: 'b', label: 'B', ...model(on) }),
        h(MSlider, { id: 'c', label: 'C', modelValue: 10 }),
        h(MPinInput, { id: 'd', label: 'D', length: 3 }),
      ]),
    )
    view.find('a').props.onPress()
    await view.settle()
    expect(on.value).toBe(false)
    expect(view.find('b').props.state).toBe('unchecked')
    expect(inputs(view.find('d'))).toHaveLength(3)
    const components = [
      [MCheckbox, { label: 'A' }],
      [MSwitch, { label: 'A' }],
      [MRadioGroup, { label: 'A', options: [] }],
      [MSegmentedControl, { label: 'A', options: [] }],
      [MSlider, { label: 'A' }],
      [MRangeSlider, { label: 'A' }],
      [MNumberInput, { label: 'A' }],
      [MRating, { label: 'A' }],
      [MPinInput, { label: 'A' }],
      [MFormGroup, { label: 'A' }],
    ] as const
    for (const [component, props] of components)
      await expect(
        harness().mount(() => h(MScreen, () => h(component as never, { ...props, bogus: 1 }))),
      ).rejects.toThrow('does not take bogus on desktop')
  })
})
