import { expect, it } from 'vitest'
import { createSSRApp, h, resolveComponent, type Component } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { createMavis, MButton } from '../packages/web/src/index.js'
import { createMavis as lazy } from '../packages/web/src/lazy.js'

it('registers the same names and resolves every deferred component to the original export', async () => {
  const app = () => createSSRApp({ render: () => null })
  const full = app().use(createMavis())._context.components
  const split = app().use(lazy())._context.components
  expect(Object.keys(split).sort()).toEqual(Object.keys(full).sort())
  expect(split.MButton).toBe(MButton)
  expect(split.MKanban).not.toBe(full.MKanban)
  await Promise.all(
    Object.entries(split).map(async ([name, component]) => {
      const load = (component as { __asyncLoader?: () => Promise<Component> }).__asyncLoader
      expect(load ? await load() : component, name).toBe(full[name])
    }),
  )
  expect(Object.keys(app().use(lazy({ components: false }))._context.components)).toEqual([])
  expect(Object.keys(app().use(lazy({ components: { MButton } }))._context.components)).toEqual([
    'MButton',
  ])
})

it('renders a deferred deck and the actual cover during SSR', async () => {
  const app = createSSRApp({
    render: () =>
      h(resolveComponent('MSwipeDeck'), {
        label: 'Discover',
        modelValue: 'a',
        items: [{ id: 'a', title: 'First', image: '/photo.png' }],
      }),
  }).use(lazy())
  const html = await renderToString(app)
  expect(html).toContain('First')
  expect(html).toMatch(/<img[^>]+src="\/photo.png"/)
})
