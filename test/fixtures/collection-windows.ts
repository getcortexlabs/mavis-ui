import { createApp, h, ref, shallowRef } from 'vue'
import { MDataTable, MKanban } from '@getcortexlabs/mavis-web'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import type { DataCellChange, KanbanCard } from '@getcortexlabs/mavis-core'
import '@getcortexlabs/mavis-web/style.css'

const items = ref(
  Array.from({ length: 10000 }, (_, id) => ({
    id,
    title: 'Order ' + (id + 1),
    status: id % 3 ? 'Ready' : 'Review',
  })),
)
const cards = shallowRef(
  Array.from(
    { length: 2000 },
    (_, i) =>
      ({
        id: 'c' + i,
        title: 'Story ' + (i + 1),
        description: i % 3 ? undefined : 'Review the latest layout with the design team.',
        column: i < 1000 ? 'draft' : 'print',
      }) as KanbanCard,
  ),
)
const selected = shallowRef<readonly (string | number)[]>([])
const query = ref('')
const moves = ref(0)
const board = location.search === '?board'
const virtual = { height: 430, overscan: 2 }
const lanes = [
  { id: 'draft', title: 'Draft' },
  { id: 'print', title: 'Print' },
]
const app = createApp({
  render() {
    return h(
      'main',
      {
        style:
          'max-width: 960px; margin: 32px auto; padding: 0 24px; font: 16px system-ui; color:#273246',
      },
      [
        h(
          'p',
          { style: 'font-size:13px; letter-spacing:.14em; font-weight:600; color:#536ba5' },
          board ? 'EDITORIAL  /  2,000 STORIES' : 'OPERATIONS  /  10,000 ORDERS',
        ),
        board
          ? h('input', {
              type: 'search',
              placeholder: 'Filter stories',
              'aria-label': 'Filter stories',
              style:
                'font:inherit; padding:8px 12px; border:1px solid #aaa; border-radius:10px; margin-bottom:12px',
              value: query.value,
              onInput: (e: Event) => {
                query.value = (e.target as HTMLInputElement).value
              },
            })
          : null,
        board
          ? h(MKanban, {
              label: 'Publishing queue',
              columns: lanes,
              modelValue: cards.value,
              query: query.value,
              virtual,
              'onUpdate:modelValue': (value: KanbanCard[]) => {
                cards.value = value
                moves.value++
              },
            })
          : h(MDataTable, {
              label: 'Order tracking',
              items: items.value,
              selectable: true,
              virtual,
              selected: selected.value,
              'onUpdate:selected': (value: (string | number)[]) => {
                selected.value = value
              },
              columns: [
                { key: 'title', label: 'Order', editor: { type: 'text' } },
                { key: 'status', label: 'Status' },
              ],
              commitCell: ({ itemKey, value }: DataCellChange<unknown>) => {
                items.value[Number(itemKey)]!.title = String(value)
                return { status: 'saved' as const }
              },
            }),
        h(
          'output',
          { style: 'display:block; margin-top:12px' },
          board ? moves.value + ' moved' : selected.value.length + ' selected',
        ),
      ],
    )
  },
})
app.use(createMavisServices())
app.mount('#app')
window.addEventListener('close-view', () => app.unmount())
