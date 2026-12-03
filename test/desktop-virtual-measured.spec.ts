import { describe, expect, it } from 'vitest'
import { h, KeepAlive, ref } from 'vue'
import type { VirtualListHandle } from '@getcortexlabs/mavis-core'
import { MScreen, MText, MVirtualList, type NativeNode } from '../packages/desktop/src/index'
import { harness } from './desktop-harness'

/** Rows with one to nineteen lines of text at the harness's text metrics. */
const feed = (count: number, prefix = 'm') =>
  Array.from({ length: count }, (_, index) => ({
    id: `${prefix}-${index}`,
    text: `${prefix} ${index} ` + 'word '.repeat(1 + (index % 7) * 60),
  }))
type Entry = ReturnType<typeof feed>[number]

async function measuredList(size = { width: 800, height: 600 }, count = 10_000) {
  const view = harness(size)
  const data = ref(feed(count))
  const shown = ref(true)
  const list = ref<VirtualListHandle>()
  // Text added to the first row without changing the items.
  const extra = ref('')
  await view.mount(() =>
    h(MScreen, () =>
      h(KeepAlive, () =>
        shown.value
          ? h(
              MVirtualList,
              {
                ref: list,
                id: 'list',
                label: 'Feed',
                items: data.value,
                rowHeight: 'auto',
                estimatedRowHeight: 60,
                height: 300,
                overscan: 1,
              },
              {
                default: ({ item }: { item: Entry }) =>
                  h(MText, { text: item.id === 'm-0' ? item.text + extra.value : item.text }),
              },
            )
          : h(MText, { text: 'Elsewhere' }),
      ),
    ),
  )
  await view.settle()
  const scroller = view.find('list')
  const rows = () =>
    scroller.children[0]!.children.filter((node: NativeNode) => node.native && node.frame)
  const textOf = (row: NativeNode) => String(row.children[0]!.props.text)
  const top = () => view.host.backend.scrollOffset(scroller).y
  /** The first row in view and how far its top is from the top of the viewport. */
  const first = () => {
    const row = rows()
      .filter((node) => node.frame!.y + node.frame!.height > top())
      .sort((a, b) => a.frame!.y - b.frame!.y)[0]!
    return { text: textOf(row).split(' ').slice(0, 2).join(' '), at: row.frame!.y - top() }
  }
  return { view, data, extra, shown, list, scroller, rows, first, top }
}

describe('measured desktop virtual list', () => {
  it('stacks rows by the height their content took and realizes only the viewport', async () => {
    const { rows } = await measuredList()
    const placed = rows().sort((a, b) => a.frame!.y - b.frame!.y)
    expect(placed.length).toBeLessThanOrEqual(8)
    expect(new Set(placed.map((row) => row.frame!.height)).size).toBeGreaterThan(1)
    for (let index = 1; index < placed.length; index++)
      expect(placed[index]!.frame!.y).toBe(
        placed[index - 1]!.frame!.y + placed[index - 1]!.frame!.height,
      )
  })

  it('keeps the row in view through inserts above, removal, a new width and user scrolling', async () => {
    const { view, data, scroller, first, rows } = await measuredList()
    view.host.backend.scrollTo(scroller, 0, 40_000)
    await view.settle()
    await new Promise((resolve) => setTimeout(resolve, 200))
    await view.settle()
    const reading = first()
    data.value = [...feed(5, 'new'), ...data.value]
    await view.settle()
    expect(first()).toEqual(reading)
    data.value = data.value.filter((item) => !item.id.startsWith('new-') && item.id !== 'm-1')
    await view.settle()
    expect(first()).toEqual(reading)
    await view.resize(520, 600)
    expect(first()).toMatchObject({ text: reading.text })
    expect(Math.abs(first().at - reading.at)).toBeLessThanOrEqual(1)
    expect(rows().length).toBeLessThanOrEqual(10)
  })

  it('lands a far key at the start, centre or end once its neighbours are measured', async () => {
    const { view, extra, list, rows, top } = await measuredList()
    const row = (id: string) =>
      rows().find((node) => String(node.children[0]!.props.text).startsWith(`m ${id} `))!
    expect(list.value!.scrollToKey('m-7000', { align: 'end' })).toBe(true)
    await view.settle()
    const target = row('7000')
    expect(target.frame!.y + target.frame!.height - top()).toBe(300)
    list.value!.scrollToKey('m-2500', { align: 'center' })
    await view.settle()
    const centred = row('2500')
    expect(
      Math.abs(centred.frame!.y + centred.frame!.height / 2 - top() - 150),
    ).toBeLessThanOrEqual(1)
    list.value!.scrollToIndex(9999)
    await view.settle()
    expect(row('9999')).toBeTruthy()
    // A row that grows while its key is still being aligned pushes the rows below it down.
    list.value!.scrollToIndex(0)
    await view.settle()
    extra.value = 'word '.repeat(400)
    await view.settle()
    expect(row('1').frame!.y).toBe(row('0').frame!.y + row('0').frame!.height)
    expect(list.value!.scrollToKey('gone')).toBe(false)
    expect(() => list.value!.scrollToKey('m-1', { align: 'top' as 'start' })).toThrow(/align/)
  })

  it('stops observing layouts while kept alive and does no work at rest', async () => {
    const { view, shown, first } = await measuredList({ width: 800, height: 600 }, 200)
    const reading = first()
    let renders = 0
    const stop = view.host.onLayout(() => renders++)
    await new Promise((resolve) => setTimeout(resolve, 200))
    await view.settle()
    expect(renders).toBe(0)
    shown.value = false
    await view.settle()
    shown.value = true
    await view.settle()
    expect(first()).toEqual(reading)
    stop()
  })
})
