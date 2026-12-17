import { createApp, h, ref, type Component } from 'vue'
import {
  MTimePicker,
  MDatePicker,
  MDateRangePicker,
  MCalendar,
  MDataTable,
  MImageCompare,
  MScheduler,
} from '@getcortexlabs/mavis-web'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import '@getcortexlabs/mavis-web/base.css'

const screen = location.search.slice(1)
const time = ref('08:00')
const position = ref(50)
const start = Date.parse('2026-11-02T09:00:00Z')
const meetings = Array.from({ length: 12 }, (_, id) => ({
  id: 'e' + id,
  title: 'Meeting ' + id,
  start: start + id * 1_800_000,
  end: start + id * 1_800_000 + 5_400_000,
}))
const picture = (color: string) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="20"><rect width="30" height="20" fill="${color}"/></svg>`,
  )
const items = Array.from({ length: 90 }, (_, id) => ({ id, day: 'Day ' + (id + 1) }))
const columns = [{ key: 'day', label: 'Day' }]
let reads = 0

const app = createApp({
  render() {
    if (screen === 'scheduler')
      return h(MScheduler, {
        label: 'Schedule',
        date: '2026-11-02',
        days: 1,
        timeZone: 'UTC',
        dayWidth: 500,
        hourHeight: 120,
        modelValue: meetings,
        animated: false,
      })
    if (screen === 'compare')
      return h(MImageCompare, {
        before: picture('red'),
        after: picture('blue'),
        label: 'Compare',
        hint: true,
        modelValue: position.value,
        'onUpdate:modelValue': (value) => {
          position.value = value
        },
      })
    if (screen === 'days' || screen === 'tall') {
      return h(MDataTable as Component, {
        label: 'Days',
        columns: [
          {
            ...columns[0],
            value: (item: (typeof items)[number]) => {
              document.body.dataset.reads = String(++reads)
              return item.day
            },
          },
        ],
        items,
        itemKey: (item: (typeof items)[number]) => String(item.id),
        virtual: { height: 380, estimatedRowHeight: screen === 'tall' ? 24 : 48, overscan: 3 },
      })
    }
    if (screen === 'date') return h(MDatePicker, { label: 'Date', modelValue: '2026-11-12' })
    if (screen === 'range')
      return h(MDateRangePicker, { label: 'Dates', modelValue: { start: '2026-11-12', end: null } })
    if (screen === 'calendar')
      return h(MCalendar, {
        label: 'Dates',
        mode: 'range',
        modelValue: { start: '2026-11-12', end: null },
        unavailableDates: ['2026-11-13'],
      })
    return [
      h(MTimePicker, {
        label: 'Time',
        locale: 'en-US',
        hourCycle: 'h23',
        modelValue: time.value,
        'onUpdate:modelValue': (value) => {
          time.value = value ?? ''
        },
      }),
      h('output', time.value),
    ]
  },
})
app.use(createMavisServices()).mount('#app')
