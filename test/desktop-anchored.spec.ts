import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref, type Ref } from 'vue'
import type { NativeNode } from '../packages/desktop/src/index'
import { Anchored } from '../packages/desktop/src/components/anchored'
import { harness } from './desktop-harness'

function scene(options: Record<string, unknown> = {}) {
  const view = harness({ width: 400, height: 300 })
  const open = ref(true)
  const dismissed: string[] = []
  const top = ref(40)
  const trigger: Ref<NativeNode | undefined> = ref()
  const Root = defineComponent(() => () => [
    h('view', { identifier: 'screen', direction: 'column', paddingTop: top.value, paddingX: 20 }, [
      h('press', {
        identifier: 'trigger',
        ref: trigger,
        width: 120,
        height: 30,
        alignSelf: 'start',
      }),
      h('press', { identifier: 'other', width: 120, height: 30, alignSelf: 'start' }),
    ]),
    h(
      Anchored,
      {
        open: open.value,
        anchor: () => trigger.value,
        identifier: 'layer',
        onDismiss: (reason: string) => dismissed.push(reason),
        ...options,
      },
      () =>
        h('view', { identifier: 'surface', direction: 'column', width: 160 }, [
          h('press', { identifier: 'one', height: 24 }),
          h('press', { identifier: 'two', height: 24 }),
        ]),
    ),
  ])
  return { ...view, open, dismissed, top, Root }
}
const box = (node: NativeNode) => [
  node.frame!.x,
  node.frame!.y,
  node.frame!.width,
  node.frame!.height,
]

describe('anchored layer', () => {
  it('opens under its anchor, above the screen, and follows it', async () => {
    const view = scene()
    await view.mount(view.Root)
    await view.settle()
    const layer = view.find('layer')
    expect(layer.parent).toBe(view.host.overlay)
    expect(box(layer)).toEqual([20, 40 + 30 + 8, 160, 48])
    expect(layer.props.opacity).toBeUndefined()
    view.top.value = 100
    await view.settle()
    await view.settle()
    expect(box(view.find('layer')).slice(0, 2)).toEqual([20, 138])
  })

  it('flips above an anchor near the bottom and stays inside the window', async () => {
    const view = scene({ placement: 'bottom-end' })
    view.top.value = 250
    await view.mount(view.Root)
    await view.settle()
    // 250 - 8 - 48 above; its right edge on the right edge of the anchor, kept 8 from the window.
    expect(box(view.find('layer')).slice(0, 2)).toEqual([8, 194])
  })

  it('is at least as wide as its anchor when asked', async () => {
    const view = scene({ matchWidth: true })
    await view.mount(view.Root)
    await view.settle()
    view.find('trigger').props.width = 240
    view.host.layout()
    await view.settle()
    await view.settle()
    expect(view.find('layer').frame!.width).toBe(240)
  })

  it('keeps the keyboard while open and gives it back when it closes', async () => {
    const view = scene()
    view.open.value = false
    await view.mount(view.Root)
    expect(view.host.find('layer')).toBeUndefined()
    view.host.backend.focus(view.find('trigger'))
    view.open.value = true
    await view.settle()
    expect(view.log.focused).toBe(view.find('one'))
    view.key('Tab')
    view.key('Tab')
    expect(view.log.focused).toBe(view.find('one'))
    expect(view.key('Escape')).toBe(true)
    const scrim = view.host.overlay.children.find((child) => child.kind === 'press')!
    expect(scrim.props).toMatchObject({ focusable: false, accessibilityHidden: true })
    expect(box(scrim)).toEqual([0, 0, 400, 300])
    scrim.props.onPress()
    expect(view.dismissed).toEqual(['escape', 'outside'])
    // The owner closes; nothing closes by itself.
    expect(view.host.find('layer')).toBeDefined()
    view.open.value = false
    await view.settle()
    expect(view.log.focused).toBe(view.find('trigger'))
    expect(view.key('Escape')).toBe(false)

    // A click that took the keyboard elsewhere keeps it when the layer closes.
    view.open.value = true
    await view.settle()
    view.host.backend.focus(view.find('other'))
    view.open.value = false
    await view.settle()
    expect(view.log.focused).toBe(view.find('other'))
  })

  it('leaves the keyboard and the screen alone when it neither traps nor is modal', async () => {
    const view = scene({ trap: false, modal: false })
    await view.mount(view.Root)
    view.host.backend.focus(view.find('trigger'))
    await view.settle()
    expect(view.log.focused).toBe(view.find('trigger'))
    expect(view.host.overlay.children.filter((child) => child.kind === 'press')).toEqual([])
    expect(view.key('Tab')).toBe(false)
    expect(view.key('Escape')).toBe(true)
    expect(view.dismissed).toEqual(['escape'])
  })

  it('sits in the middle of the window without an anchor, over a scrim', async () => {
    const view = scene({ anchor: undefined, scrim: '#00000066' })
    await view.mount(view.Root)
    await view.settle()
    expect(box(view.find('layer'))).toEqual([120, 126, 160, 48])
    const scrim = view.host.overlay.children.find((child) => child.kind === 'press')!
    expect(scrim.props.backgroundColor).toBe('#00000066')
  })

  it('opens beside a point of the window instead of its anchor', async () => {
    const point = ref({ x: 200, y: 150 })
    const view = scene({
      gap: 0,
      get point() {
        return point.value
      },
    })
    await view.mount(view.Root)
    await view.settle()
    expect(box(view.find('layer'))).toEqual([200, 150, 160, 48])
    point.value = { x: 380, y: 290 }
    await view.settle()
    await view.settle()
    // Kept inside the window: above the point, and moved in from the right edge.
    expect(box(view.find('layer')).slice(0, 2)).toEqual([400 - 8 - 160, 290 - 48])
  })

  it('gives up height from its scrolling view when it is taller than the window', async () => {
    const view = harness({ width: 400, height: 300 })
    const rows = ref(4)
    await view.mount(() =>
      h(Anchored, { open: true, identifier: 'layer' }, () =>
        h('view', { direction: 'column', width: 200, shrink: 1, paddingY: 10 }, [
          h('view', { identifier: 'title', height: 20 }),
          h(
            'scroll',
            { identifier: 'list', scroll: 'y', direction: 'column', shrink: 1 },
            Array.from({ length: rows.value }, (_, index) =>
              h('press', { key: index, height: 40 }),
            ),
          ),
        ]),
      ),
    )
    await view.settle()
    expect(box(view.find('layer'))).toEqual([100, 50, 200, 200])
    rows.value = 20
    await view.settle()
    await view.settle()
    const layer = view.find('layer')
    expect(box(layer)).toEqual([100, 8, 200, 284])
    const list = view.find('list')
    expect(list.frame!.height).toBe(284 - 40)
    expect(list.contentSize!.height).toBe(800)
    rows.value = 2
    await view.settle()
    await view.settle()
    expect(box(view.find('layer'))).toEqual([100, 90, 200, 120])
  })
})
