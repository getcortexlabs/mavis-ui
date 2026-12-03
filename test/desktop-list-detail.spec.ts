import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import {
  MButton,
  MColumn,
  MInput,
  MListDetail,
  MScreen,
  MText,
  type ListDetailKey,
  type NativeNode,
} from '../packages/desktop/src/index'
import type { ListDetailListScope } from '../packages/core/src/vue/list-detail'
import { harness } from './desktop-harness'

const records = Array.from({ length: 30 }, (_, index) => ({
  id: `m-${index}`,
  subject: `Message ${index}`,
}))

function scene() {
  const selected = ref<ListDetailKey | null>(null)
  const reasons: string[] = []
  const draft = ref('')
  let mounts = 0
  const Detail = defineComponent({
    props: { id: { type: String, required: true } },
    setup(props) {
      mounts++
      return () =>
        h(MColumn, { padding: 'md', gap: 'sm' }, () => [
          h(MText, { id: 'subject', text: `Subject ${props.id}`, as: 'h2' }),
          h(MInput, {
            id: 'draft',
            label: 'Reply',
            modelValue: draft.value,
            'onUpdate:modelValue': (value: string) => {
              draft.value = value
            },
          }),
        ])
    },
  })
  const Root = () =>
    h(MScreen, () =>
      h(
        MListDetail,
        {
          id: 'mail',
          label: 'Mail',
          height: 400,
          selected: selected.value,
          listLabel: 'Messages',
          detailLabel: 'Message',
          'onUpdate:selected': (key: ListDetailKey | null, reason: string) => {
            reasons.push(reason)
            selected.value = key
          },
        },
        {
          list: ({ row, select }: ListDetailListScope) =>
            records.map((record) =>
              h(MButton, {
                key: record.id,
                id: `row-${record.id}`,
                text: record.subject,
                variant: 'ghost',
                ...row(record.id),
                onClick: () => select(record.id),
              }),
            ),
          detail: ({ selected: key }: { selected: string | number }) =>
            h(Detail, { id: String(key) }),
          empty: () => h(MText, { id: 'pick', text: 'Pick a message' }),
        },
      ),
    )
  return { selected, reasons, draft, Root, mounts: () => mounts }
}

const pane = (view: ReturnType<typeof harness>, label: string) =>
  view.all().find((node) => node.props.label === label)!
const press = (node: NativeNode) => node.props.onPress()

describe('desktop list-detail', () => {
  it('shows both panes on a wide window and one with Back on a narrow one, with one detail', async () => {
    const view = harness({ width: 900, height: 600 })
    const state = scene()
    await view.mount(state.Root)
    await view.settle()
    expect(pane(view, 'Messages').props.hidden).toBeUndefined()
    expect(pane(view, 'Message').props.hidden).toBeUndefined()
    expect(pane(view, 'Messages').frame!.width).toBe(320)
    expect(view.texts()).toContain('Pick a message')
    expect(view.texts()).not.toContain('Back')

    press(view.find('row-m-3'))
    await view.settle()
    expect(state.selected.value).toBe('m-3')
    view.find('draft').props.onInput('Kept across layouts')
    await view.settle()
    const draft = view.find('draft')
    view.log.focused = draft

    await view.resize(500, 600)
    await view.settle()
    expect(pane(view, 'Messages').props.hidden).toBe(true)
    expect(pane(view, 'Message').props.hidden).toBeUndefined()
    expect(view.texts()).toContain('Back')
    expect(view.find('draft')).toBe(draft)
    expect(state.draft.value).toBe('Kept across layouts')
    expect(view.log.focused).toBe(draft)

    await view.resize(1000, 600)
    await view.settle()
    expect(state.mounts()).toBe(1)
    expect(view.find('draft')).toBe(draft)
    expect(view.texts()).not.toContain('Back')
  })

  it('moves the keyboard to Back when the list hides, and back to the row it came from', async () => {
    const view = harness({ width: 900, height: 600 })
    const state = scene()
    await view.mount(state.Root)
    await view.settle()
    const row = view.find('row-m-12')
    press(row)
    view.log.focused = row
    await view.settle()
    await view.resize(500, 600)
    await view.settle()
    const back = view.all().find((node) => node.kind === 'press' && node.props.label === 'Back')!
    expect(view.log.focused).toBe(back)

    press(back)
    await view.settle()
    expect(state.selected.value).toBeNull()
    expect(state.reasons).toEqual(['select', 'back'])
    expect(pane(view, 'Messages').props.hidden).toBeUndefined()
    expect(view.log.focused).toBe(view.find('row-m-12'))
    // The list is scrolled back to the row that was first in view before it was hidden.
    expect(view.log.scrolls.some((scroll) => scroll.node === pane(view, 'Messages'))).toBe(true)
  })

  it('slides the detail in from the inline end, and not under reduced motion', async () => {
    const view = harness({ width: 500, height: 600 })
    const state = scene()
    await view.mount(state.Root)
    await view.settle()
    view.log.animations.length = 0
    press(view.find('row-m-1'))
    await view.settle()
    const detail = pane(view, 'Message')
    expect(
      view.log.animations.filter((entry) => entry.node === detail).map((entry) => entry.property),
    ).toEqual(expect.arrayContaining(['x', 'opacity']))
    expect(
      view.log.animations.find((entry) => entry.node === detail && entry.property === 'x'),
    ).toMatchObject({ to: 24 })
    view.host.setReducedMotion(true)
    view.log.animations.length = 0
    press(view.all().find((node) => node.kind === 'press' && node.props.label === 'Back')!)
    await view.settle()
    expect(view.log.animations.filter((entry) => entry.node === pane(view, 'Messages'))).toEqual([])
  })
})
