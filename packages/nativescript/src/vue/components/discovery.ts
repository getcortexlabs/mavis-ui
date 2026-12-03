import { MotionRows } from './MotionRows.js'
import { h, type Component } from 'nativescript-vue'
import {
  createDiscoveryControls,
  createCarousel,
  createTreeView,
  createDataTable,
} from '@getcortexlabs/mavis-core/vue'
import { MRow, MColumn, MBox } from './layout.js'
import { MText } from './MText.js'
import { MButton } from './MButton.js'
import { MIcon } from './MIcon.js'
import { MSlider } from './MSlider.js'
import { MCheckbox } from './MCheckbox.js'
import { MInput } from './MInput.js'
import { MSelect } from './MSelect.js'
import { MProgress } from './MProgress.js'
import { MReveal } from './MReveal.js'
import { DateCalendar } from './DateCalendar.js'
import { reducedMotion } from '@rafaelaugusto/jolt'
const ui = {
  Row: MRow,
  Column: MColumn,
  Box: MBox,
  Text: MText,
  Button: MButton,
  Icon: MIcon,
  Slider: MSlider,
  Checkbox: MCheckbox,
  Progress: MProgress,
  Reveal: MReveal,
  Calendar: DateCalendar,
}
export const { MCalendar, MRating } = createDiscoveryControls(ui, 'native')
export const MTreeView = createTreeView({ ...ui, reduced: () => reducedMotion() }, 'native')
export const MCarousel = createCarousel(
  {
    ...ui,
    gestures: () => ({}),
  },
  'native',
)
export const MDataTable = createDataTable(
  {
    ...ui,
    Checkbox: (props: Record<string, unknown>) =>
      h(MCheckbox as Component, { ...props, labelHidden: true }),
    Input: MInput,
    Select: MSelect,
    // One accessible button reads the value and says it can be edited; a tap opens the editor.
    trigger: ({ label, hint, onActivate }, content) =>
      h(
        'StackLayout',
        {
          orientation: 'horizontal',
          accessible: true,
          accessibilityRole: 'button',
          accessibilityLabel: label,
          accessibilityHint: hint,
          onTap: onActivate,
        },
        content,
      ),
    table: (columns, header, rows, label) =>
      h('ScrollView', { orientation: 'horizontal', accessibilityLabel: label }, [
        h(MotionRows, {
          nodes: [
            h(
              'GridLayout',
              {
                columns: columns.map((column) => column.width ?? 160).join(','),
                rows: 'auto',
                padding: 8,
              },
              header.map((content, index) =>
                h('StackLayout', { col: index, padding: 8, verticalAlignment: 'middle' }, [
                  content,
                ]),
              ),
            ),
            ...rows.map((row) =>
              h(
                'GridLayout',
                {
                  key: row.key,
                  columns: columns.map((column) => column.width ?? 160).join(','),
                  rows: 'auto',
                  padding: 8,
                  borderRadius: 12,
                  backgroundColor: row.tint ?? 'transparent',
                },
                row.cells.map((content, index) =>
                  h('StackLayout', { col: index, padding: 8, verticalAlignment: 'middle' }, [
                    // An editor carries its own label above the field.
                    columns[index]!.label && row.editing !== columns[index]!.key
                      ? h(MText, {
                          text: columns[index]!.label,
                          variant: 'caption',
                          tone: 'muted',
                          align: columns[index]!.align === 'end' ? 'right' : 'left',
                        })
                      : null,
                    content,
                  ]),
                ),
              ),
            ),
          ],
        }),
      ]),
  },
  'native',
)
