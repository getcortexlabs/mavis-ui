import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { createMenu } from '@getcortexlabs/mavis-core/vue'
import { renderer, node, fire, type TestNode } from './renderer.js'
import {
  dialogSwipe,
  mavis,
  menuChoiceHold,
  menuItemMotion,
  overlayMotion,
  overlayOrigin,
  overlayOriginFraction,
  sheetHandleMotion,
  tooltipLean,
} from '@getcortexlabs/mavis-core'

const theme = mavis
const calm = { ...theme, motion: { ...theme.motion, pressScale: 1, releaseBounce: 0 } }

describe('overlay motion', () => {
  it('grows from a smaller scale with the theme spring and only fades without press depth', () => {
    const recipe = overlayMotion(theme)
    expect(recipe.from.opacity).toBe(0)
    expect(recipe.from.scale).toBeGreaterThan(0.85)
    expect(recipe.from.scale).toBeLessThan(1)
    expect(recipe.to.scale).toBeGreaterThan(recipe.from.scale)
    expect(recipe.enter.type).toBe('spring')
    expect(recipe.enter.bounce).toBeLessThanOrEqual(0.3)
    expect(overlayMotion(calm).from.scale).toBe(1)
    expect(overlayMotion(calm).enter.bounce).toBe(0)
  })

  it('places the pivot at the trigger center, clamped to the overlay', () => {
    const panel = { x: 100, y: 200, width: 240, height: 160 }
    expect(overlayOrigin({ x: 120, y: 150, width: 40, height: 40 }, panel)).toEqual({ x: 40, y: 0 })
    expect(overlayOrigin({ x: 400, y: 400, width: 40, height: 40 }, panel)).toEqual({
      x: 240,
      y: 160,
    })
    expect(overlayOriginFraction({ x: 200, y: 260, width: 40, height: 40 }, panel)).toEqual({
      x: 0.5,
      y: 0.5,
    })
    expect(
      overlayOriginFraction({ x: 0, y: 0, width: 1, height: 1 }, { ...panel, width: 0 }).x,
    ).toBe(0.5)
  })

  it('staggers menu actions briefly from the trigger side', () => {
    const first = menuItemMotion(theme, 0)
    const fourth = menuItemMotion(theme, 3)
    expect(first.transition.delay).toBe(0)
    expect(fourth.transition.delay).toBeGreaterThan(first.transition.delay)
    expect(menuItemMotion(theme, 40).transition.delay).toBe(
      menuItemMotion(theme, 5).transition.delay,
    )
    expect(first.from.y).toBeLessThan(0)
    expect(menuItemMotion(theme, 0, true).from.y).toBeGreaterThan(0)
    expect(first.to).toEqual({ opacity: 1, y: 0 })
  })

  it('holds a chosen action only when motion is allowed', () => {
    expect(menuChoiceHold(theme, false)).toBeGreaterThan(0)
    expect(menuChoiceHold(theme, false)).toBeLessThan(250)
    expect(menuChoiceHold(theme, true)).toBe(0)
  })

  it('leans tooltips sideways by a few pixels at most', () => {
    expect(tooltipLean(0, 40)).toBe(0)
    expect(tooltipLean(20, 40)).toBe(4)
    expect(tooltipLean(-200, 40)).toBe(-4)
    expect(tooltipLean(10, 40)).toBe(2)
    expect(tooltipLean(Number.NaN, 40)).toBe(0)
    expect(tooltipLean(10, 0)).toBe(0)
  })

  it('asks to dismiss a dialog after a long or fast downward drag only', () => {
    expect(dialogSwipe(120, 0)).toBe(true)
    expect(dialogSwipe(40, 1200)).toBe(true)
    expect(dialogSwipe(40, 100)).toBe(false)
    expect(dialogSwipe(-200, 2000)).toBe(false)
    expect(dialogSwipe(Number.NaN, 0)).toBe(false)
  })

  it('stretches the sheet handle while held and springs back', () => {
    const held = sheetHandleMotion(theme, true)
    const released = sheetHandleMotion(theme, false)
    expect(held.keyframes.scaleX).toBeGreaterThan(1)
    expect(held.keyframes.scaleX).toBeLessThanOrEqual(1.6)
    expect(released.keyframes.scaleX).toBe(1)
    expect(released.transition.bounce).toBeGreaterThan(0)
    expect(sheetHandleMotion(calm, true).keyframes.scaleX).toBe(1)
  })
})

describe('menu choice hold', () => {
  const Pass = defineComponent({
    setup:
      (_, { slots }) =>
      () =>
        h('slot', slots.default?.()),
  })
  const Button = defineComponent({
    inheritAttrs: false,
    setup:
      (_, { attrs }) =>
      () =>
        h('action', { ...attrs }),
  })
  const Item = defineComponent({
    props: { index: Number, above: Boolean, chosen: Boolean },
    setup:
      (props, { slots }) =>
      () =>
        h('item', { index: props.index, chosen: props.chosen }, slots.default?.()),
  })
  const items = [
    { value: 'edit', label: 'Edit' },
    { value: 'remove', label: 'Remove' },
  ]
  function render(reduced: boolean, withItem = true) {
    const Menu = createMenu({
      Popover: Pass,
      Column: Pass,
      Text: Pass,
      Button,
      Separator: Pass,
      ...(withItem ? { Item, reduced: () => reduced } : {}),
    })
    const open = ref(true)
    const events: string[] = []
    const root = node('root')
    const app = renderer.createApp({
      render: () =>
        h(Menu, {
          label: 'Actions',
          triggerLabel: 'Actions',
          items,
          open: open.value,
          onSelect: (value: unknown) => events.push(`select:${value}`),
          'onUpdate:open': (value: boolean) => {
            events.push(`open:${value}`)
            open.value = value
          },
          onClose: (reason: string) => events.push(`close:${reason}`),
        }),
    })
    app.mount(root)
    const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
    return { root, open, events, all: () => all(root), app }
  }

  it('selects at once, acknowledges the choice and closes after a short hold', async () => {
    vi.useFakeTimers()
    try {
      const menu = render(false)
      const actions = menu.all().filter((el) => el.tag === 'action')
      const wrappers = menu.all().filter((el) => el.tag === 'item')
      expect(wrappers.map((el) => el.props.index)).toEqual([0, 1])
      fire(actions[1]!, 'onClick')
      await nextTick()
      expect(menu.events).toEqual(['select:remove'])
      expect(menu.all().find((el) => el.tag === 'item' && el.props.chosen)?.props.index).toBe(1)
      fire(actions[0]!, 'onClick')
      expect(menu.events).toEqual(['select:remove'])
      vi.advanceTimersByTime(menuChoiceHold(mavis, false))
      await nextTick()
      expect(menu.events).toEqual(['select:remove', 'open:false', 'close:select'])
      menu.app.unmount()
    } finally {
      vi.useRealTimers()
    }
  })

  it('closes immediately under reduced motion or without a motion wrapper', () => {
    for (const menu of [render(true), render(false, false)]) {
      const action = menu.all().find((el) => el.tag === 'action')!
      fire(action, 'onClick')
      expect(menu.events).toEqual(['select:edit', 'open:false', 'close:select'])
      menu.app.unmount()
    }
  })

  it('drops a pending close when the menu is closed or unmounted meanwhile', async () => {
    vi.useFakeTimers()
    try {
      const menu = render(false)
      fire(
        menu.all().find((el) => el.tag === 'action')!,
        'onClick',
      )
      menu.open.value = false
      await nextTick()
      vi.advanceTimersByTime(1000)
      expect(menu.events).toEqual(['select:edit'])
      menu.app.unmount()
    } finally {
      vi.useRealTimers()
    }
  })
})
