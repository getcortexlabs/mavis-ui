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

it('renders only the first window with logical positions during SSR', async () => {
  const virtual = { height: 300, overscan: 2, estimatedRowHeight: 60 }
  const items = Array.from({ length: 2000 }, (_, i) => ({
    id: 'r' + i,
    title: 'Project ' + i,
    column: 'a',
  }))
  const page = createSSRApp({
    render: () =>
      h('main', [
        h(resolveComponent('MDataTable'), {
          items,
          label: 'Projects',
          virtual,
          columns: [{ key: 'title', label: 'Title' }],
        }),
        h(resolveComponent('MKanban'), {
          modelValue: items,
          columns: [{ id: 'a', title: 'Review' }],
          label: 'Board',
          virtual,
        }),
      ]),
  }).use(lazy())
  const html = await renderToString(page)
  expect(html).toContain('aria-rowcount="2001"')
  expect(html).toContain('aria-setsize="2000"')
  expect(html.match(/data-kanban-card=/g)?.length).toBeLessThan(12)
  expect(html.match(/aria-rowindex=/g)?.length).toBeLessThan(12)
  expect(html).not.toContain('Project 1999')
})
