import { defineComponent, h, ref, type PropType } from 'vue'
import { useFormController, useFormField } from '@getcortexlabs/mavis-core/vue'
import {
  MCheckbox,
  MColumn,
  MFormErrors,
  MFormGroup,
  MInput,
  MNumberInput,
  MPinInput,
  MRadioGroup,
  MRangeSlider,
  MRating,
  MSegmentedControl,
  MSlider,
  MSwitch,
  MText,
  mavis,
  type FormController,
  type InputHandle,
  type NativeNode,
} from '../../../packages/desktop/src/index'
import type { AppKitContext, XamlContext } from './context'

const NameField = defineComponent({
  props: { form: { type: Object as PropType<FormController>, required: true } },
  setup(props) {
    const name = ref('')
    const field = ref<InputHandle>()
    useFormField(props.form, { name: 'name', label: 'Gallery name', target: () => field.value })
    return () =>
      h(MInput, {
        ref: field,
        id: 'choice-name',
        label: 'Gallery name',
        modelValue: name.value,
        'onUpdate:modelValue': (value: string) => (name.value = value),
      })
  },
})

/** The part of the gallery that shows the choices family. */
export const Section = defineComponent({
  name: 'ChoicesSection',
  setup() {
    const agree = ref(false)
    const all = ref(false)
    const some = ref(true)
    const wifi = ref(false)
    const plan = ref<string | number | null>('free')
    const period = ref<string | number | null>('day')
    const filter = ref<string | number | null>('all')
    const volume = ref(40)
    const price = ref<readonly [number, number]>([20, 60])
    const amount = ref<number | null>(2)
    const stars = ref(3)
    const code = ref('')
    const codeLeft = ref(0)
    const form = useFormController([{ field: 'name', message: 'Enter a name' }])
    const bind = <T>(value: { value: T }) => ({
      modelValue: value.value,
      'onUpdate:modelValue': (next: T) => (value.value = next),
    })
    return () =>
      h(MColumn, { id: 'choices-section', gap: 'md' }, () => [
        h(MText, { id: 'choices-title', text: 'Choices', variant: 'heading', as: 'h2' }),
        h(MCheckbox, {
          id: 'choice-agree',
          label: 'Gallery terms',
          helperText: 'Read them before you agree',
          ...bind(agree),
        }),
        h(MCheckbox, {
          id: 'choice-all',
          label: 'Gallery all',
          ...bind(all),
          indeterminate: some.value,
          'onUpdate:indeterminate': (next: boolean) => (some.value = next),
        }),
        h(MSwitch, { id: 'choice-wifi', label: 'Gallery Wi-Fi', ...bind(wifi) }),
        h(MRadioGroup, {
          id: 'choice-plan',
          label: 'Gallery plan',
          options: [
            { value: 'free', label: 'Gallery free' },
            { value: 'team', label: 'Gallery team', disabled: true },
            { value: 'pro', label: 'Gallery pro', helperText: 'For agencies' },
          ],
          ...bind(plan),
        }),
        h(MSegmentedControl, {
          id: 'choice-period',
          label: 'Gallery period',
          options: [
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
          ],
          ...bind(period),
        }),
        h(MSegmentedControl, {
          id: 'choice-filter',
          label: 'Gallery filter',
          wrap: true,
          width: 300,
          options: [
            { value: 'all', label: 'All · 1' },
            { value: 'running', label: 'In progress · 0' },
            { value: 'failed', label: 'Failed · 0' },
            { value: 'closed', label: 'Closed · 1' },
          ],
          ...bind(filter),
        }),
        h(MSlider, {
          id: 'choice-volume',
          label: 'Gallery volume',
          step: 10,
          ticks: true,
          formatValue: (value: number) => `${value}%`,
          ...bind(volume),
        }),
        h(MRangeSlider, {
          id: 'choice-price',
          label: 'Gallery price',
          step: 5,
          lowerLabel: 'From',
          upperLabel: 'To',
          ...bind(price),
        }),
        h(MNumberInput, {
          id: 'choice-amount',
          label: 'Gallery amount',
          step: 0.5,
          min: 0,
          max: 10,
          ...bind(amount),
        }),
        h(MRating, { id: 'choice-stars', label: 'Gallery rating', ...bind(stars) }),
        h(MPinInput, {
          id: 'choice-code',
          label: 'Gallery code',
          length: 4,
          ...bind(code),
          onBlur: () => codeLeft.value++,
        }),
        h(MFormErrors, { id: 'choice-errors', form, title: 'Gallery review' }),
        h(
          MFormGroup,
          { id: 'choice-group', label: 'Gallery contact', description: 'How we reach you' },
          () => h(NameField, { form }),
        ),
        h(MText, {
          id: 'choices-state',
          text: [
            `agree:${agree.value}`,
            `all:${all.value}`,
            `wifi:${wifi.value}`,
            `plan:${plan.value}`,
            `period:${period.value}`,
            `filter:${filter.value}`,
            `volume:${volume.value}`,
            `price:${price.value.join('-')}`,
            `amount:${amount.value}`,
            `stars:${stars.value}`,
            `code:${code.value}`,
            `left:${codeLeft.value}`,
          ].join(' '),
        }),
      ])
  },
})

const rgb = (color: string) => [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16))
const inputs = (node: NativeNode): NativeNode[] =>
  node.children.flatMap((child) => [...(child.kind === 'input' ? [child] : []), ...inputs(child)])

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const assert: AppKitContext['assert'] = context.assert
  const { api, host, find, labelled, frame, textOf, settle, delay, pass } = context
  const state = () => textOf(find('choices-state')).split(' ')
  const waitFor = async (part: string) => {
    for (let attempt = 0; attempt < 40 && !state().includes(part); attempt++) await delay(50)
    assert.ok(state().includes(part), `${part} is not in ${state().join(' ')}`)
  }
  const fill = (node: NativeNode) => {
    const color = api.NSColor.colorWithCGColor(node.native.layer.backgroundColor)
    return [color.redComponent, color.greenComponent, color.blueComponent].map((part: number) =>
      Math.round(part * 255),
    )
  }
  const keyEvent = (code: number, characters: string) =>
    api.NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
      api.NSEventType.KeyDown,
      { x: 0, y: 0 },
      0,
      0,
      host.window.windowNumber,
      null,
      characters,
      characters,
      false,
      code,
    )
  const press = (node: NativeNode, code: number, characters = '') =>
    node.native.keyDown(keyEvent(code, characters))
  const drag = (node: NativeNode, phase: number, x: number, dx: number) =>
    node.state.pan.target.activate({
      state: phase,
      locationInView: () => ({ x, y: 10 }),
      translationInView: () => ({ x: dx, y: 0 }),
    })

  const value = (node: NativeNode) => Number(node.native.accessibilityValue)
  const agree = find('choice-agree')
  assert.equal(String(agree.native.accessibilityRole), 'AXCheckBox')
  assert.equal(String(agree.native.accessibilityLabel), 'Gallery terms')
  assert.equal(value(agree), 0)
  agree.native.performClick(null)
  await waitFor('agree:true')
  assert.equal(value(agree), 1, 'A checked box reports its value')
  assert.deepEqual(fill(agree.children[0]!), rgb(mavis.colors.primary))
  const mixed = find('choice-all')
  assert.equal(String(mixed.native.accessibilityLabel), 'Gallery all')
  assert.equal(value(mixed), 2, 'A mixed box reports it as its value')
  host.backend.focus(mixed)
  assert.equal(host.backend.focused(), mixed)
  host.sendEvent(keyEvent(49, ' '))
  await waitFor('all:true')
  assert.equal(value(mixed), 1)
  const wifi = find('choice-wifi')
  const track = wifi.children[1]!
  assert.equal(String(wifi.native.accessibilitySubrole), 'AXSwitch')
  assert.equal(value(wifi), 0)
  assert.deepEqual(fill(track), rgb(mavis.colors.muted))
  wifi.native.performClick(null)
  await waitFor('wifi:true')
  assert.equal(value(wifi), 1, 'A switch that is on reports it')
  await delay(400)
  assert.deepEqual(fill(track), rgb(mavis.colors.primary))
  assert.equal(frame(track.children[0]!).x, 24, 'The thumb rests at the end of its track')
  pass('Checkboxes and switches toggle on a click and on Space and report their state')

  const free = labelled('Gallery free')
  const team = labelled('Gallery team')
  const pro = labelled('Gallery pro')
  assert.equal(String(free.native.accessibilityRole), 'AXRadioButton')
  assert.deepEqual(
    [free, team, pro].map((option) => Boolean(option.native.refusesFirstResponder)),
    [false, true, true],
    'The group is one tab stop',
  )
  host.backend.focus(free)
  press(free, 125)
  await waitFor('plan:pro')
  await settle()
  assert.deepEqual([free, team, pro].map(value), [0, 0, 1], 'The chosen option reports it')
  assert.equal(host.backend.focused(), pro, 'The keyboard follows the choice')
  assert.equal(Boolean(pro.native.refusesFirstResponder), false)
  assert.equal(Boolean(free.native.refusesFirstResponder), true)
  press(pro, 115)
  await waitFor('plan:free')
  press(labelled('Day'), 119)
  await waitFor('period:month')
  await settle()
  assert.deepEqual(fill(labelled('Month')), rgb(mavis.colors.primarySoft))
  assert.deepEqual([value(labelled('Day')), value(labelled('Month'))], [0, 1])
  const segments = find('choice-period').children.map((child) => frame(child).width)
  assert.ok(
    Math.max(...segments) - Math.min(...segments) <= 1,
    `Segments are as wide as each other: ${segments}`,
  )
  host.backend.focus(null)
  pass('A radio group and segments are one tab stop that arrow keys move and select')

  const filters = ['All · 1', 'In progress · 0', 'Failed · 0', 'Closed · 1'].map(labelled)
  const placed = filters.map(frame)
  assert.deepEqual(
    placed.map((cell) => cell.y),
    [placed[0]!.y, placed[0]!.y, placed[2]!.y, placed[2]!.y],
    'Four segments that do not fit one row become two rows of two',
  )
  assert.ok(placed[2]!.y > placed[0]!.y)
  assert.ok(
    placed.every((cell) => Math.abs(cell.width - placed[0]!.width) <= 1),
    `Segments on rows are as wide as each other: ${placed.map((cell) => cell.width)}`,
  )
  assert.ok(placed[1]!.x > placed[0]!.x && placed[3]!.x > placed[2]!.x)
  host.backend.focus(filters[1]!)
  press(filters[1]!, 124)
  await waitFor('filter:failed')
  await settle()
  assert.equal(host.backend.focused(), filters[2], 'The arrow keys go on to the next row')
  assert.deepEqual(fill(filters[2]!), rgb(mavis.colors.primarySoft))
  press(filters[2]!, 115)
  await waitFor('filter:all')
  host.backend.focus(null)
  pass('Segments that do not fit one row flow onto even rows, in reading order')

  const volume = find('choice-volume')
  assert.equal(String(volume.native.toolTip), '40%')
  press(volume, 124)
  await waitFor('volume:50')
  press(volume, 115)
  await waitFor('volume:0')
  const wide = frame(volume).width
  drag(volume, 1, 10 + (wide - 20) * 0.7, 0)
  await waitFor('volume:70')
  drag(volume, 2, wide + 40, 200)
  await waitFor('volume:100')
  drag(volume, 3, 0, 0)
  await settle()
  assert.equal(String(volume.native.toolTip), '100%')
  press(labelled('Gallery price: To'), 121)
  await waitFor('price:20-50')
  const lower = labelled('Gallery price: From')
  const area = frame(lower.parent!.parent!).width
  drag(lower, 1, 10, 0)
  drag(lower, 2, 10, (area - 20) * 0.5)
  await waitFor('price:50-50')
  drag(lower, 3, 10, 0)
  pass('Sliders move by keys and by dragging, on their steps and inside their limits')

  const { mouse } = context
  // The centre of the thumb travels ten points in from each end of its track.
  const along = (node: NativeNode, ratio: number) => ({
    x: 10 + (frame(node).width - 20) * ratio,
    y: frame(node).height / 2,
  })
  mouse(volume, 'down', along(volume, 0.3))
  mouse(volume, 'up', along(volume, 0.3))
  await waitFor('volume:30')
  mouse(volume, 'down', along(volume, 0.3))
  drag(volume, 1, along(volume, 0.6).x, 30)
  drag(volume, 3, along(volume, 0.6).x, 30)
  mouse(volume, 'up', along(volume, 0.3))
  await waitFor('volume:60')
  await delay(100)
  assert.ok(state().includes('volume:60'), 'A drag that ends is not also a click')
  const rail = lower.parent!.parent!
  for (const [ratio, part] of [
    [0.2, 'price:20-50'],
    [0.9, 'price:20-90'],
    [0.4, 'price:40-90'],
    [0.8, 'price:40-80'],
  ] as const) {
    mouse(rail, 'down', along(rail, ratio))
    mouse(rail, 'up', along(rail, ratio))
    await waitFor(part)
  }
  pass('A click on the track of a slider or a range moves the nearer thumb there')

  const amount = find('choice-amount')
  amount.state.editor.stringValue = '3.5'
  amount.state.delegate.controlTextDidChange(null)
  await waitFor('amount:3.5')
  host.backend.focus(amount)
  await settle()
  host.sendEvent(keyEvent(126, String.fromCharCode(0xf700)))
  await waitFor('amount:4')
  labelled('Increase: Gallery amount').native.performClick(null)
  await waitFor('amount:4.5')
  host.backend.focus(null)
  pass('A number takes its steppers and the arrow keys of its editor')

  labelled('Gallery rating: 5 / 5').native.performClick(null)
  await waitFor('stars:5')
  pass('A rating is one button per star')

  const cells = inputs(find('choice-code'))
  assert.deepEqual(
    cells.map((cell) => Boolean(cell.state.editor.enabled)),
    [true, false, false, false],
  )
  host.backend.focus(cells[0]!)
  await settle()
  assert.equal(host.backend.focused(), cells[0])
  host.backend.focus(null)
  await waitFor('left:1')
  cells[0]!.state.editor.stringValue = '12 34'
  cells[0]!.state.delegate.controlTextDidChange(null)
  await waitFor('code:1234')
  await settle()
  assert.deepEqual(
    cells.map((cell) => String(cell.state.editor.stringValue)),
    ['1', '2', '3', '4'],
  )
  assert.equal(host.backend.focused(), cells[3], 'A pasted code leaves the keyboard at its end')
  assert.equal(
    cells[3]!.state.delegate.controlTextViewDoCommandBySelector(null, null, 'moveLeft:'),
    true,
  )
  await settle()
  assert.equal(host.backend.focused(), cells[2])
  host.backend.focus(null)
  await waitFor('left:2')
  pass('A code takes one digit per editor, a pasted code fills them and leaving it is a blur')

  assert.equal(String(find('choice-errors').native.accessibilityRole), 'AXGroup')
  labelled('Gallery name: Enter a name').native.performClick(null)
  await settle()
  assert.equal(host.backend.focused(), find('choice-name'), 'The summary moves the keyboard')
  assert.equal(String(find('choice-group').native.accessibilityLabel), 'Gallery contact')
  host.backend.focus(null)
  pass('An error summary takes the keyboard to the field it names, inside a named group')
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const assert: XamlContext['assert'] = context.assert
  const { Xaml, host, find, labelled, click, settle, check } = context
  const state = () => String(find('choices-state').native.Text).split(' ')
  const has = (part: string) => assert.ok(state().includes(part), `${part}: ${state().join(' ')}`)
  const fill = (node: NativeNode) => {
    const color = node.state.decoration.Background.Color
    return [Number(color.R), Number(color.G), Number(color.B)]
  }
  await check(
    'Checkboxes and switches toggle on a click, in the colours of the theme',
    async () => {
      const peers = Xaml.Automation.Peers
      const toggle = new peers.CheckBoxAutomationPeer(find('choice-agree').native).GetPattern(
        peers.PatternInterface.Toggle,
      )
      assert.equal(Number(toggle.ToggleState), 0)
      await click(find('choice-agree'))
      assert.equal(Number(toggle.ToggleState), 1)
      has('agree:true')
      assert.deepEqual(fill(find('choice-agree').children[0]!), rgb(mavis.colors.primary))
      await click(find('choice-wifi'))
      has('wifi:true')
      assert.deepEqual(fill(find('choice-wifi').children[1]!), rgb(mavis.colors.primary))
    },
  )
  await check('A radio group is one tab stop and a click selects', async () => {
    const options = ['Gallery free', 'Gallery team', 'Gallery pro'].map(labelled)
    assert.deepEqual(
      options.map((option) => option.native.IsTabStop !== false),
      [true, false, false],
    )
    assert.equal(Boolean(options[1]!.native.IsEnabled), false)
    await click(options[2]!)
    has('plan:pro')
    const peers = Xaml.Automation.Peers
    assert.equal(
      new peers.RadioButtonAutomationPeer(options[2]!.native).GetPattern(
        peers.PatternInterface.SelectionItem,
      ).IsSelected,
      true,
    )
    assert.notEqual(options[2]!.native.IsTabStop, false)
    assert.equal(options[0]!.native.IsTabStop, false)
    await click(labelled('Week'))
    has('period:week')
  })
  await check('Segments that do not fit one row flow onto even rows', async () => {
    const filters = ['All · 1', 'In progress · 0', 'Failed · 0', 'Closed · 1'].map(labelled)
    const cells = filters.map((node) => node.frame!)
    assert.deepEqual(
      cells.map((cell) => cell.y),
      [cells[0]!.y, cells[0]!.y, cells[2]!.y, cells[2]!.y],
    )
    assert.ok(cells[2]!.y > cells[0]!.y)
    await click(filters[3]!)
    has('filter:closed')
  })
  await check('Sliders listen for a drag and take the keyboard', () => {
    const modes = Xaml.Input.ManipulationModes
    for (const node of [
      find('choice-volume'),
      labelled('Gallery price: From'),
      labelled('Gallery price: To'),
    ]) {
      assert.equal(Number(node.native.ManipulationMode), modes.TranslateX | modes.TranslateY)
      assert.notEqual(node.native.IsTabStop, false)
    }
    assert.equal(
      String(Xaml.Controls.ToolTipService.GetToolTip(find('choice-volume').native)),
      '40%',
    )
  })
  await check(
    'A click on the track of a slider or a range moves the nearer thumb there',
    async () => {
      // Pointer arguments as XAML passes them: the point of the press, relative to an element.
      const at = (x: number, y = 14) => ({ GetCurrentPoint: () => ({ Position: { X: x, Y: y } }) })
      const along = (node: NativeNode, ratio: number) => 10 + (node.frame!.width - 20) * ratio
      const volume = find('choice-volume')
      volume.state.grid.PointerPressed(null, at(along(volume, 0.3)))
      await click(volume)
      volume.native.PointerCaptureLost(null, {})
      has('volume:30')
      // A press released away from the button is no click; a later key press does not jump.
      volume.state.grid.PointerPressed(null, at(along(volume, 0.8)))
      volume.native.PointerCaptureLost(null, {})
      await settle()
      await click(volume)
      has('volume:30')
      // A press that turned into a drag is no tap either.
      volume.state.grid.PointerPressed(null, at(along(volume, 0.8)))
      volume.native.ManipulationStarted(null, {
        Position: { X: along(volume, 0.6), Y: 14 },
        Cumulative: undefined,
      })
      volume.native.ManipulationCompleted(null, {
        Position: { X: along(volume, 0.6), Y: 14 },
        Cumulative: { Translation: { X: 0, Y: 0 } },
      })
      await click(volume)
      volume.native.PointerCaptureLost(null, {})
      has('volume:60')
      const track = labelled('Gallery price: From').parent!.parent!
      for (const [ratio, part] of [
        [0.1, 'price:10-60'],
        [0.9, 'price:10-90'],
        [0.4, 'price:40-90'],
      ] as const) {
        track.native.PointerPressed(null, at(along(track, ratio)))
        track.native.PointerReleased(null, at(along(track, ratio)))
        await settle()
        has(part)
      }
      track.native.PointerPressed(null, at(along(track, 0.6)))
      track.native.PointerReleased(null, at(along(track, 0.6) + 30))
      await settle()
      has('price:40-90')
    },
  )
  await check('A number and a code edit through their editors', async () => {
    find('choice-amount').state.editor.Text = '3.5'
    await settle()
    has('amount:3.5')
    await click(labelled('Increase: Gallery amount'))
    has('amount:4')
    const cells = inputs(find('choice-code'))
    cells[0]!.state.editor.Text = '1234'
    await settle()
    await settle()
    has('code:1234')
    assert.deepEqual(
      cells.map((cell) => String(cell.state.editor.Text)),
      ['1', '2', '3', '4'],
    )
  })
  await check('An error summary takes the keyboard to the field it names', async () => {
    await click(labelled('Gallery name: Enter a name'))
    assert.equal(host.backend.focused(), find('choice-name'))
    host.backend.focus(null)
  })
}
