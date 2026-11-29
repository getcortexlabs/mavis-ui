import { describe, expect, it } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from '@vue/server-renderer'
import { renderer, node } from './renderer.js'
import {
  bindMotionScrollSource,
  bindMotionSurface,
  createMotionScrollSource,
  type MotionSurface,
  type MotionSurfaceAdapter,
} from '../packages/core/src/experimental.js'
import { createThemeContext, themeKey } from '../packages/core/src/vue/theme.js'
import { mavis } from '../packages/core/src/index.js'
import {
  appBarCondensePose,
  useAppBarCondense,
  useArrival,
  useSearchIcon,
} from '../packages/core/src/vue/wayfinding-motion.js'
import { createMavis, MAppBar, MBreadcrumb, MSearchBar } from '../packages/web/src/index.js'

type Call = { kind: string; values: Record<string, unknown>; options?: Record<string, unknown> }
function bind(surface: MotionSurface, instant = false) {
  const calls: Call[] = []
  const pending: ((done: boolean) => void)[] = []
  const handle = () => {
    if (instant) return { finished: Promise.resolve(true), stop: () => {} }
    let finish!: (done: boolean) => void
    const finished = new Promise<boolean>((resolve) => (finish = resolve))
    pending.push(finish)
    return { finished, stop: () => finish(false) }
  }
  const adapter = {
    animate: (values: Record<string, unknown>, options: Record<string, unknown>) => {
      calls.push({ kind: 'animate', values, options })
      return handle()
    },
    set: (values: Record<string, unknown>) => {
      calls.push({ kind: 'set', values })
      return { finished: Promise.resolve(true), stop: () => {} }
    },
    scrollLinked: (_source: unknown, values: Record<string, unknown>, options: object) => {
      calls.push({ kind: 'scroll', values, options: options as Record<string, unknown> })
      return { execution: 'scheduler', refresh() {}, dispose() {} }
    },
    supports: () => false,
  } as unknown as MotionSurfaceAdapter
  return { calls, pending, release: bindMotionSurface(surface, adapter) }
}
function host<T>(setup: () => T) {
  let result!: T
  const app = renderer.createApp(
    defineComponent({
      setup() {
        result = setup()
        return () => null
      },
    }),
  )
  app.provide(themeKey, createThemeContext(mavis))
  app.mount(node('root'))
  return { result, app }
}
const settle = async () => {
  for (let i = 0; i < 4; i++) await nextTick()
}

describe('wayfinding motion', () => {
  it('plays one staggered arrival, skips it under reduced motion and settles on request', () => {
    const { result: moving, app } = host(() => useArrival({ animated: true, index: 2 }))
    const a = bind(moving.surface)
    expect(a.calls).toHaveLength(1)
    expect(a.calls[0]!.values).toMatchObject({ opacity: [0, 1] })
    expect(a.calls[0]!.options).toMatchObject({ delay: 90 })
    moving.settle()
    expect(a.calls.at(-1)).toEqual({ kind: 'set', values: { opacity: 1, y: 0, scale: 1 } })
    moving.settle()
    expect(a.calls).toHaveLength(2)
    app.unmount()
    const reduced = host(() => useArrival({ animated: true, reduced: () => true }))
    expect(bind(reduced.result.surface).calls).toEqual([])
    reduced.app.unmount()
    const resting = host(() => useArrival({ animated: false }))
    expect(bind(resting.result.surface).calls).toEqual([])
    resting.app.unmount()
  })

  it('re-centers a condensed title only when a subtitle leaves room', () => {
    expect(appBarCondensePose(mavis, false).title).toEqual({ scale: 0.86, y: 0 })
    const { y } = appBarCondensePose(mavis, true).title
    const caption = mavis.typography.caption
    expect(y).toBeCloseTo((caption.fontSize * caption.lineHeight + mavis.space.xs) / 2, 1)
    expect(appBarCondensePose(mavis, true).elevation).toEqual({ opacity: 1 })
  })

  it('animates to an app-owned condensed state and links to a scroll source instead', async () => {
    const condensed = ref(false)
    const { result, app } = host(() =>
      useAppBarCondense({
        scroll: () => undefined,
        condensed: () => condensed.value,
        distance: () => 64,
        subtitle: () => true,
      }),
    )
    const title = bind(result.title)
    const lift = bind(result.elevation)
    expect(title.calls[0]).toEqual({ kind: 'set', values: { scale: 1, y: 0 } })
    expect(lift.calls[0]).toEqual({ kind: 'set', values: { opacity: 0 } })
    condensed.value = true
    await settle()
    expect(title.calls.at(-1)).toMatchObject({ kind: 'animate', values: { scale: 0.86 } })
    expect(lift.calls.at(-1)).toMatchObject({ kind: 'animate', values: { opacity: 1 } })
    app.unmount()

    const source = createMotionScrollSource()
    const linked = host(() =>
      useAppBarCondense({
        scroll: () => source,
        condensed: () => true,
        distance: () => 48,
        subtitle: () => false,
      }),
    )
    const bound = bind(linked.result.title)
    expect(bound.calls).toEqual([{ kind: 'set', values: { scale: 1, y: 0 } }])
    const unbind = bindMotionScrollSource(source, { kind: 'web' })
    expect(bound.calls.at(-1)).toEqual({
      kind: 'scroll',
      values: { scale: [1, 0.86], y: [0, 0] },
      options: { range: [0, 48] },
    })
    unbind()
    linked.app.unmount()
  })

  it('looks around while typing and pulses only while the host searches', async () => {
    const value = ref(''),
      searching = ref(false)
    const { result, app } = host(() =>
      useSearchIcon(
        () => value.value,
        () => searching.value,
      ),
    )
    const icon = bind(result)
    value.value = 'l'
    await settle()
    expect(icon.calls.at(-1)).toMatchObject({ kind: 'animate', values: { rotate: [0, -10, 0] } })
    searching.value = true
    await settle()
    expect(icon.calls.at(-1)).toMatchObject({ values: { scale: [1, 1.16, 1] } })
    const pulses = icon.calls.length
    value.value = 'la'
    await settle()
    expect(icon.calls).toHaveLength(pulses)
    searching.value = false
    await settle()
    expect(icon.calls.at(-1)).toMatchObject({ values: { scale: 1, rotate: 0 } })
    app.unmount()
  })

  it('does not loop a pulse that reduced motion ends at once', async () => {
    const searching = ref(false)
    const { result, app } = host(() =>
      useSearchIcon(
        () => '',
        () => searching.value,
      ),
    )
    const icon = bind(result, true)
    searching.value = true
    await settle()
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(icon.calls.filter((call) => call.kind === 'animate')).toHaveLength(1)
    app.unmount()
  })
})

it('renders condensed, busy and current-page states on the server', async () => {
  const app = createSSRApp({
    render: () =>
      h('main', [
        h(MAppBar, { title: 'Library', condensed: true }),
        h(MAppBar, { title: 'Plain' }),
        h(MSearchBar, { label: 'Find', modelValue: 'lake', searching: true }),
        h(MBreadcrumb, {
          items: [
            { key: 'a', label: 'Home', href: '/' },
            { key: 'b', label: 'Here' },
          ],
        }),
      ]),
  })
  app.use(createMavis())
  const html = await renderToString(app)
  expect(html).toContain('m-app-bar-elevation m-app-bar-lifted')
  expect(html.match(/m-app-bar-elevation/g)).toHaveLength(1)
  expect(html).toContain('aria-busy="true"')
  expect(html).toContain('Clear search')
  expect(html).toContain('m-breadcrumb-accent')
  expect(html).toContain('aria-current="page"')
})
