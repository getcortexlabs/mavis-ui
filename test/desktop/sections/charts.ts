import { defineComponent, h, ref } from 'vue'
import {
  MChart,
  MColumn,
  MDonutChart,
  MGauge,
  MHeatmap,
  MRow,
  MSparkline,
  type ChartSelection,
  type ChoiceValue,
  type CivilDate,
} from '../../../packages/desktop/src/index'
import type { AppKitContext, XamlContext } from './context'

const categories = [
  { key: 'mon', label: 'Mon' },
  { key: 'tue', label: 'Tue' },
  { key: 'wed', label: 'Wed' },
  { key: 'thu', label: 'Thu' },
]
const series = [
  { key: 'runs', label: 'Runs', values: [2, 5, null, 4] },
  { key: 'walks', label: 'Walks', values: [3, 1, 2, 6] },
]
const days: CivilDate[] = ['2026-03-02', '2026-03-04', '2026-03-09', '2026-03-12', '2026-03-17']

/** The part of the gallery that shows the charts family. */
export const Section = defineComponent({
  name: 'ChartsSection',
  setup() {
    const selection = ref<ChartSelection | null>(null)
    const hidden = ref<ChoiceValue[]>([])
    const segment = ref<string | null>(null)
    const day = ref<CivilDate | null>(null)
    return () =>
      h('view', { identifier: 'charts-section', direction: 'column', gap: 16 }, [
        h(MChart, {
          id: 'charts-chart',
          label: 'Weekly activity',
          categories,
          series,
          height: 160,
          animated: false,
          modelValue: selection.value,
          hiddenSeries: hidden.value,
          'onUpdate:modelValue': (value: ChartSelection | null) => {
            selection.value = value
          },
          'onUpdate:hiddenSeries': (value: ChoiceValue[]) => {
            hidden.value = value
          },
        }),
        h(MRow, { gap: 'lg', align: 'start' }, () => [
          h(MDonutChart, {
            id: 'charts-donut',
            label: 'Budget',
            size: 140,
            strokeWidth: 10,
            animated: false,
            segments: [
              { id: 'rent', label: 'Rent', value: 5 },
              { id: 'food', label: 'Food', value: 3 },
            ],
            modelValue: segment.value,
            'onUpdate:modelValue': (value: string | null) => {
              segment.value = value
            },
          }),
          h(MGauge, {
            id: 'charts-gauge',
            label: 'Load',
            value: 72,
            semi: true,
            size: 160,
            suffix: '%',
            animated: false,
            zones: [
              { from: 0, tone: 'success' },
              { from: 70, tone: 'warning', label: 'Busy' },
            ],
          }),
          h(MColumn, { grow: 1, width: 0 }, () =>
            h(MSparkline, {
              id: 'charts-sparkline',
              label: 'Visits',
              height: 48,
              animated: false,
              points: [
                { id: 'a', label: 'Jan', value: 3 },
                { id: 'b', label: 'Feb', value: 7 },
                { id: 'c', label: 'Mar', value: 5 },
              ],
            }),
          ),
        ]),
        h(MHeatmap, {
          id: 'charts-heatmap',
          label: 'Practice',
          start: '2026-03-02',
          end: '2026-03-22',
          animated: false,
          values: days.map((date, index) => ({ date, value: index + 1 })),
          modelValue: day.value,
          'onUpdate:modelValue': (value: CivilDate) => {
            day.value = value
          },
        }),
      ])
  },
})

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const { api, find, host, settle, frame, textOf, pass } = context
  const assert: AppKitContext['assert'] = context.assert
  const layer = (id: string) => find(id).native.layer.sublayers.objectAtIndex(0)
  const plot = find('charts-chart-plot')
  assert.ok(plot.native.isKindOfClass(api.NSButton.class()), 'The plot is one control')
  const walks = layer('charts-chart-series-1')
  assert.ok(walks.path, 'A series is drawn as a path')
  assert.equal(Number(walks.lineWidth), 2.5)
  assert.equal(String(walks.lineCap), 'round')
  plot.native.keyDown(
    api.NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
      api.NSEventType.KeyDown,
      { x: 0, y: 0 },
      0,
      0,
      host.window.windowNumber,
      null,
      String.fromCharCode(0xf703),
      String.fromCharCode(0xf703),
      false,
      124,
    ),
  )
  await settle()
  const tooltip = find('charts-chart-tooltip')
  assert.equal(tooltip.parent, host.overlay)
  assert.ok(
    tooltip.children[0]!.children.some((node) => node.kind === 'text' && textOf(node) === 'Mon'),
    'The tooltip names the point the keys reached',
  )
  find('charts-chart-column-3').native.mouseEntered(null)
  await settle()
  const column = frame(find('charts-chart-column-3'))
  assert.ok(column.width > 0 && column.height === 160, 'Each category has a hover area')
  assert.ok(
    host
      .find('charts-chart-tooltip')!
      .children[0]!.children.some((node) => node.kind === 'text' && textOf(node) === 'Thu'),
    'The tooltip follows the pointer',
  )
  plot.native.performClick(null)
  await settle()
  assert.equal(host.find('charts-chart-tooltip'), undefined, 'Choosing a point closes the tooltip')
  assert.ok(String(plot.native.accessibilityLabel).includes('Thu · Runs: 4'))
  pass('A chart draws its series, reads its points by key and pointer, and selects one')

  const ring = layer('charts-donut-segment-rent')
  assert.equal(Number(ring.lineWidth), 14, 'The stroke of the ring scales with its size')
  const reading = layer('charts-gauge-reading')
  assert.ok(reading.path && reading.strokeColor, 'The gauge fills to its reading')
  assert.equal(frame(find('charts-gauge-dial')).height, Math.round(160 * 0.58))
  const line = find('charts-sparkline-plot').children[0]!
  assert.ok(line.native.layer.sublayers.objectAtIndex(0).path, 'The sparkline draws its line')
  const marker = frame(find('charts-sparkline-marker'))
  assert.ok(marker.x > 0 && marker.width === 12, 'The sparkline marks its latest value')
  const grid = find('charts-heatmap-grid')
  assert.ok(grid.native.isKindOfClass(api.NSButton.class()), 'The heatmap is one control')
  assert.ok(find('charts-heatmap-2026-03-02').native.layer.backgroundColor)
  pass('Donut, gauge, sparkline and heatmap draw from the theme')

  for (const [control, tooltip, code, characters] of [
    [plot, 'charts-chart-tooltip', 124, 0xf703],
    [grid, 'charts-heatmap-tooltip', 125, 0xf701],
  ] as const) {
    host.backend.focus(control)
    control.native.keyDown(
      api.NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
        api.NSEventType.KeyDown,
        { x: 0, y: 0 },
        0,
        0,
        host.window.windowNumber,
        null,
        String.fromCharCode(characters),
        String.fromCharCode(characters),
        false,
        code,
      ),
    )
    await settle()
    assert.ok(host.find(tooltip), `The keys open the tooltip of ${tooltip}`)
    host.backend.focus(null)
    await settle()
    assert.equal(host.find(tooltip), undefined, `Leaving ${tooltip} closes it`)
  }
  pass('Leaving a chart or heatmap drops its keyboard cursor and tooltip')
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const { Xaml, find, host, settle, click, check, delay } = context
  const assert: XamlContext['assert'] = context.assert
  await check(
    'A chart draws its series, reads its points by key and pointer, and selects one',
    async () => {
      const plot = find('charts-chart-plot')
      const path = find('charts-chart-series-1').state.path
      assert.ok(Number(path.Data.Figures.Size) > 0, 'A series is drawn as a path')
      assert.equal(Number(path.StrokeThickness), 2.5)
      assert.equal(path.StrokeStartLineCap, Xaml.Media.PenLineCap.Round)
      plot.native.KeyDown(null, { Key: 39, Handled: false })
      await settle()
      assert.equal(find('charts-chart-tooltip').parent, host.overlay)
      find('charts-chart-column-3').native.PointerEntered(null, {})
      await settle()
      await click(plot)
      assert.equal(host.find('charts-chart-tooltip'), undefined)
      assert.ok(String(plot.props.label).includes('Thu · Runs: 4'))
    },
  )
  await check('Donut, gauge, sparkline and heatmap draw from the theme', () => {
    assert.equal(Number(find('charts-donut-segment-rent').state.path.StrokeThickness), 14)
    assert.ok(Number(find('charts-gauge-reading').state.path.Data.Figures.Size) > 0)
    assert.equal(find('charts-sparkline-marker').applied!.width, 12)
    assert.ok(find('charts-heatmap-grid').native.Click)
  })
  await check('Leaving a chart or heatmap drops its keyboard cursor and tooltip', async () => {
    const plot = find('charts-chart-plot')
    const grid = find('charts-heatmap-grid')
    const gone = async (id: string) => {
      for (let attempt = 0; attempt < 20 && host.find(id); attempt++) await delay(50)
      assert.equal(host.find(id), undefined, `Leaving closes ${id}`)
    }
    host.backend.focus(plot)
    plot.native.KeyDown(null, { Key: 39, Handled: false })
    await settle()
    assert.ok(host.find('charts-chart-tooltip'))
    host.backend.focus(grid)
    await gone('charts-chart-tooltip')
    grid.native.KeyDown(null, { Key: 40, Handled: false })
    await settle()
    assert.ok(host.find('charts-heatmap-tooltip'))
    host.backend.focus(plot)
    await gone('charts-heatmap-tooltip')
    host.backend.focus(null)
  })
}
