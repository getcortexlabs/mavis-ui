vi.mock('@rafaelaugusto/jolt/glass', () => ({ GlassView: class {}, GlassContainer: class {} }))
// Native effect implementations are exercised by device probes, not this fake renderer.
vi.mock('@rafaelaugusto/jolt/sensors', () => ({ sensor: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/testing', () => ({ replaySensor: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/blur', () => ({ blur: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/shapes', () => ({ shape: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/physics', () => ({ physicsWorld: vi.fn() }))
// Native gesture behavior runs in the device probes; this renderer has no native backend.
vi.mock('@rafaelaugusto/jolt/reorder', () => ({ ReorderHandle: class {}, reorder: vi.fn() }))
import { nativeEvents } from './renderer.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, resolveComponent, type App } from 'vue'
import { animate, haptic, reducedMotion } from '@rafaelaugusto/jolt'
import { attachPressFeedback } from '../packages/nativescript/src/native/press.js'
import { mavis, midnight } from '../packages/nativescript/src/index.js'
import {
  createMavis,
  MButton,
  MCard,
  MColumn,
  MRow,
  MSlider,
  MRangeSlider,
  MSwitch,
  MCheckbox,
  MText,
  useMavisTheme,
} from '../packages/nativescript/src/vue/index.js'
import { sliderScale } from '../packages/core/src/slider.js'
import { defineTheme } from '../packages/core/src/index.js'
import { fire, find, node, renderer } from './renderer.js'

vi.mock('../packages/nativescript/src/native/press.ts', () => ({
  attachPressFeedback: vi.fn(() => Object.assign(vi.fn(), { update: vi.fn() })),
}))
vi.mock('@rafaelaugusto/jolt', () => ({
  listTransferOptions: vi.fn(),
  haptic: vi.fn(),
  reducedMotion: vi.fn(() => false),
  listTransferScroll: vi.fn(),
  animate: vi.fn(() => ({ stop: vi.fn() })),
}))
const platform = vi.hoisted(() => {
  const listeners = new Set<(args: { newValue: 'light' | 'dark' }) => void>()
  const Application = {
    systemAppearanceChangedEvent: 'systemAppearanceChanged',
    launchEvent: 'launch',
    appearance: 'light' as 'light' | 'dark',
    listeners,
    systemAppearance: () => Application.appearance,
    on: (_event: string, listener: (args: { newValue: 'light' | 'dark' }) => void) => {
      listeners.add(listener)
    },
    off: (_event: string, listener: (args: { newValue: 'light' | 'dark' }) => void) => {
      listeners.delete(listener)
    },
    change(next: 'light' | 'dark') {
      Application.appearance = next
      for (const listener of listeners) listener({ newValue: next })
    },
  }
  return { isAndroid: true, isIOS: false, Application }
})
vi.mock('@rafaelaugusto/jolt/gestures', () => ({ GestureSurface: class {} }))
vi.mock('@rafaelaugusto/jolt/interaction', () => ({ interaction: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/engine', () => ({ fullEngine: () => {} }))
vi.mock('@nativescript/core', () => platform)
vi.mock('@rafaelaugusto/jolt/vue', () => ({ JoltTransition: {} }))
vi.mock('@rafaelaugusto/jolt/shared-navigation', () => ({ sharedNavigation: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/shared-layout', () => ({ sharedLayout: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/bottom-sheet', () => ({
  GestureSurface: class {},
  bottomSheet: vi.fn(),
}))

const apps: App[] = []
afterEach(() => {
  for (const app of apps.splice(0)) app.unmount()
  platform.isAndroid = true
  platform.Application.appearance = 'light'
})

function mount(component: Parameters<typeof renderer.createApp>[0], dark = false) {
  const root = node('root')
  const app = renderer.createApp(component)
  app.use(createMavis({ theme: dark ? midnight : mavis }))
  app.mount(root)
  apps.push(app)
  return { root, app }
}

describe('Vue integration', () => {
  it('stops Checkbox mark motion and restores its scale on disabled and unload', async () => {
    const disabled = ref(false)
    const { root } = mount({
      render: () => h(MCheckbox, { label: 'Topic', disabled: disabled.value }),
    })
    const control = find(root, 'MavisCheckboxButton')
    const mark = find(root, 'MavisFlexLayout').children[0]!
    const view = { scaleX: 1, scaleY: 1 }
    const controlView = nativeEvents({})
    fire(control, 'onLoaded', { object: controlView })
    fire(mark, 'onLoaded', { object: view })
    controlView.notify('touch', { action: 'down' })
    const motion = vi.mocked(animate).mock.results.at(-1)!.value
    view.scaleX = 0.9
    disabled.value = true
    await nextTick()
    expect(motion.stop).toHaveBeenCalledOnce()
    expect(view.scaleX).toBe(1)
    disabled.value = false
    await nextTick()
    controlView.notify('touch', { action: 'down' })
    const next = vi.mocked(animate).mock.results.at(-1)!.value
    fire(control, 'onUnloaded')
    expect(next.stop).toHaveBeenCalledOnce()
    expect(controlView.observerCount('touch')).toBe(0)
    fire(control, 'onLoaded', { object: controlView })
    expect(controlView.observerCount('touch')).toBe(1)
    fire(control, 'onUnloaded')
    expect(controlView.observerCount('touch')).toBe(0)
  })

  it('releases Switch label press feedback when disabled, unloaded and unmounted', async () => {
    const disabled = ref(false)
    const { root, app } = mount({
      render: () => h(MSwitch, { label: 'Updates', disabled: disabled.value }),
    })
    const label = find(root, 'MavisLabel').parent!
    const view = { scaleX: 1, scaleY: 1 }
    fire(label, 'onLoaded', { object: view })
    const cleanup = vi.mocked(attachPressFeedback).mock.results.at(-1)!.value
    disabled.value = true
    await nextTick()
    expect(cleanup).toHaveBeenCalledOnce()
    disabled.value = false
    await nextTick()
    const second = vi.mocked(attachPressFeedback).mock.results.at(-1)!.value
    fire(label, 'onUnloaded')
    expect(second).toHaveBeenCalledOnce()
    fire(label, 'onLoaded', { object: view })
    const third = vi.mocked(attachPressFeedback).mock.results.at(-1)!.value
    app.unmount()
    apps.splice(apps.indexOf(app), 1)
    expect(third).toHaveBeenCalledOnce()
  })

  it('follows the device appearance, pins explicit choices and releases its listener', async () => {
    platform.Application.appearance = 'dark'
    const root = node('root')
    const app = renderer.createApp({
      setup() {
        const { theme, appearance, setAppearance } = useMavisTheme()
        return () =>
          h(
            MButton,
            { id: 'mode', onClick: () => setAppearance('light') },
            () => `${appearance.value}:${theme.value.name}`,
          )
      },
    })
    app.use(createMavis({ theme: mavis, darkTheme: midnight }))
    app.mount(root)
    const label = () => find(root, 'MavisButton').props.text
    expect(label()).toBe('system:midnight')
    platform.Application.change('light')
    await nextTick()
    expect(label()).toBe('system:mavis')
    fire(find(root, 'MavisButton'), 'onTap')
    await nextTick()
    expect(label()).toBe('light:mavis')
    platform.Application.change('dark')
    await nextTick()
    expect(label()).toBe('light:mavis')
    expect(platform.Application.listeners.size).toBe(2)
    app.unmount()
    expect(platform.Application.listeners.size).toBe(0)
  })

  it('activates a whole interactive card and releases feedback when disabled', async () => {
    const disabled = ref(false)
    const clicks = vi.fn()
    const { root } = mount({
      render: () =>
        h(
          MCard,
          {
            interactive: true,
            disabled: disabled.value,
            accessibilityLabel: 'Open collection',
            onClick: clicks,
          },
          { default: () => h(MText, { text: 'Collection' }) },
        ),
    })
    const card = find(root, 'MavisFlexLayout')
    const native = { scaleX: 1, scaleY: 1 }
    fire(card, 'onLoaded', { object: native })
    const remove = vi.mocked(attachPressFeedback).mock.results.at(-1)!.value
    expect(card.props.accessibilityRole).toBe('button')
    fire(card, 'onTap')
    expect(clicks).toHaveBeenCalledOnce()
    disabled.value = true
    await nextTick()
    fire(card, 'onTap')
    expect(clicks).toHaveBeenCalledOnce()
    expect(remove).toHaveBeenCalledOnce()
    expect(card.props.accessibilityState).toBe('disabled')
  })
  it('resolves m-* names and updates existing views when the theme changes', async () => {
    let changeTheme!: () => void
    const { root } = mount(
      defineComponent({
        setup() {
          const { setTheme } = useMavisTheme()
          changeTheme = () =>
            setTheme(defineTheme({ name: 'motion', motion: { pressScale: 0.9 } }, midnight))
          return () =>
            h(
              resolveComponent('m-column'),
              { gap: 'lg' },
              {
                default: () => h(resolveComponent('m-button'), {}, { default: () => 'Continuar' }),
              },
            )
        },
      }),
    )
    const button = find(root, 'MavisButton')
    expect(button.props.text).toBe('Continuar')
    const native = { scaleX: 1, scaleY: 1 }
    fire(button, 'onLoaded', { object: native })
    expect(attachPressFeedback).toHaveBeenLastCalledWith(native, mavis.motion, expect.any(Function))
    const remove = vi.mocked(attachPressFeedback).mock.results.at(-1)!.value
    expect(button.props.style).toMatchObject({ backgroundColor: mavis.colors.primary })
    changeTheme()
    await nextTick()
    expect(find(root, 'MavisButton')).toBe(button)
    expect(remove).not.toHaveBeenCalled()
    expect(remove.update).toHaveBeenLastCalledWith(expect.objectContaining({ pressScale: 0.9 }))
    expect(button.props.style).toMatchObject({ backgroundColor: midnight.colors.primary })
    expect(find(root, 'MavisFlexLayout').props.style).toMatchObject({ gap: 24 })
  })

  it('keeps theme changes scoped to their app', async () => {
    let changeTheme!: () => void
    const first = mount(
      defineComponent({
        setup() {
          const { setTheme } = useMavisTheme()
          changeTheme = () => setTheme(midnight)
          return () => h(MText, { text: 'First' })
        },
      }),
    )
    const second = mount({ render: () => h(MText, { text: 'Second' }) })
    changeTheme()
    await nextTick()
    expect(find(first.root, 'MavisLabel').props.style).toMatchObject({
      color: midnight.colors.text,
    })
    expect(find(second.root, 'MavisLabel').props.style).toMatchObject({ color: mavis.colors.text })
  })

  it('blocks clicks while disabled or loading and releases press feedback', async () => {
    const disabled = ref(false),
      loading = ref(false),
      clicks = vi.fn()
    const { root, app } = mount({
      render: () =>
        h(
          MButton,
          {
            disabled: disabled.value,
            loading: loading.value,
            onClick: clicks,
          },
          { default: () => 'Salvar' },
        ),
    })
    const button = find(root, 'MavisButton')
    const native = { scaleX: 1, scaleY: 1 }
    fire(button, 'onLoaded', { object: native })
    expect(attachPressFeedback).toHaveBeenCalledTimes(1)
    const remove = vi.mocked(attachPressFeedback).mock.results[0]!.value
    fire(button, 'onTap')
    expect(clicks).toHaveBeenCalledTimes(1)
    disabled.value = true
    await nextTick()
    fire(button, 'onTap')
    expect(clicks).toHaveBeenCalledTimes(1)
    expect(remove).toHaveBeenCalledTimes(1)
    expect(button.props.isEnabled).toBe(false)
    expect(button.props.accessibilityState).toBe('disabled')
    disabled.value = false
    loading.value = true
    await nextTick()
    expect(button.props.text).toBe('Loading…')
    expect(button.props.accessibilityLabel).toBe('Loading…')
    fire(button, 'onTap')
    expect(clicks).toHaveBeenCalledTimes(1)
    loading.value = false
    await nextTick()
    expect(attachPressFeedback).toHaveBeenCalledTimes(2)
    expect(button.props.accessibilityState).toBe('')
    const lastRemove = vi.mocked(attachPressFeedback).mock.results[1]!.value
    app.unmount()
    apps.splice(apps.indexOf(app), 1)
    expect(lastRemove).toHaveBeenCalledTimes(1)
  })

  it('updates slot text and preserves local styles alongside theme defaults', async () => {
    const text = ref('One')
    const { root } = mount({
      render: () =>
        h(
          MColumn,
          { padding: 'lg', paddingX: 'sm', style: { opacity: 0.8 } },
          {
            default: () => h(MText, { as: 'h1', variant: 'title' }, { default: () => text.value }),
          },
        ),
    })
    text.value = 'Two'
    await nextTick()
    expect(find(root, 'MavisLabel').props.text).toBe('Two')
    expect(find(root, 'MavisLabel').props).toMatchObject({
      accessible: true,
      accessibilityRole: 'header',
    })
    expect(find(root, 'MavisFlexLayout').props.style).toMatchObject({
      paddingTop: 24,
      paddingLeft: 8,
      opacity: 0.8,
    })
  })

  it('preserves content height in columns and allows text to fit inside rows', () => {
    const column = mount({
      render: () =>
        h(
          MColumn,
          {},
          {
            default: () => h(MText, { text: 'Long content' }),
          },
        ),
    })
    const row = mount({
      render: () =>
        h(
          MColumn,
          {},
          {
            default: () => h(MRow, {}, { default: () => h(MText, { text: 'Long content' }) }),
          },
        ),
    })
    expect(find(column.root, 'MavisLabel').props.style).toMatchObject({ flexShrink: 0 })
    expect(find(row.root, 'MavisLabel').props.style).toMatchObject({ flexShrink: 1 })
  })

  it('releases a press effect on unload and attaches it once on reload', () => {
    const { root } = mount({ render: () => h(MButton, { text: 'Open' }) })
    const button = find(root, 'MavisButton')
    const native = { scaleX: 1, scaleY: 1 }
    fire(button, 'onLoaded', { object: native })
    const remove = vi.mocked(attachPressFeedback).mock.results[0]!.value
    fire(button, 'onUnloaded')
    expect(remove).toHaveBeenCalledOnce()
    fire(button, 'onLoaded', { object: native })
    expect(attachPressFeedback).toHaveBeenCalledTimes(2)
  })

  it('preserves the semantic slider range on iOS and snaps fractional input', async () => {
    platform.isAndroid = false
    const changes = vi.fn()
    const { root } = mount({
      render: () =>
        h(MSlider, {
          modelValue: 21,
          min: 16,
          max: 28,
          step: 0.5,
          label: 'Temperature',
          'onUpdate:modelValue': changes,
        }),
    })
    const slider = find(root, 'MavisSlider')
    expect(slider.props).toMatchObject({
      minValue: 16,
      maxValue: 28,
      value: 21,
      accessibilityValue: '21',
    })
    fire(slider, 'onValueChange', { value: 22.3 })
    expect(changes).toHaveBeenCalledWith(22.5)
  })

  it('observes touch only while a loaded slider can show its value bubble', async () => {
    const disabled = ref(false)
    const showValue = ref(true)
    const { root, app } = mount({
      render: () =>
        h(MSlider, {
          modelValue: 30,
          label: 'Duration',
          disabled: disabled.value,
          showValue: showValue.value,
          ticks: true,
        }),
    })
    const slider = find(root, 'MavisSlider')
    const first = nativeEvents({})
    const second = nativeEvents({})
    expect(slider.props.onTouch).toBeUndefined()
    fire(slider, 'onLoaded', { object: first })
    expect(first.observerCount('touch')).toBe(1)
    first.notify('touch', { action: 'down' })
    fire(slider, 'onUnloaded', { object: first })
    expect(first.observerCount('touch')).toBe(0)
    fire(slider, 'onLoaded', { object: second })
    fire(slider, 'onUnloaded', { object: first })
    expect(second.observerCount('touch')).toBe(1)
    disabled.value = true
    await nextTick()
    expect(second.observerCount('touch')).toBe(0)
    disabled.value = false
    showValue.value = false
    await nextTick()
    expect(second.observerCount('touch')).toBe(0)
    showValue.value = true
    await nextTick()
    expect(second.observerCount('touch')).toBe(1)
    apps.splice(apps.indexOf(app), 1)
    app.unmount()
    expect(second.observerCount('touch')).toBe(0)
  })

  it('coalesces range pan samples inside each step and suppresses ticks under reduced motion', async () => {
    vi.mocked(haptic).mockClear()
    const update = vi.fn()
    const { root } = mount(
      {
        render: () =>
          h(MRangeSlider, {
            label: 'Range',
            modelValue: [20, 80],
            step: 10,
            ticks: true,
            hapticOnStep: true,
            'onUpdate:modelValue': update,
          }),
      },
      true,
    )
    const track = find(root, 'AbsoluteLayout')
    fire(track, 'onLayoutChanged', { object: { getActualSize: () => ({ width: 348 }) } })
    await nextTick()
    const handle = track.children.find((child) => child.props.onPan)!
    const pan = (state: number, deltaX: number) =>
      fire(handle, 'onPan', { object: handle, state, deltaX })
    pan(1, 0)
    for (let i = 0; i < 100; i++) pan(2, 30 + i / 20)
    expect(update.mock.calls).toEqual([[[30, 80]]])
    expect(haptic).toHaveBeenCalledTimes(1)
    vi.mocked(reducedMotion).mockReturnValueOnce(true)
    pan(2, 500)
    pan(3, 500)
    expect(update).toHaveBeenLastCalledWith([80, 80])
    expect(haptic).toHaveBeenCalledTimes(1)
  })
  it('snaps slider input and does not emit feedback for model updates', async () => {
    const value = ref(21),
      changes = vi.fn()
    const { root } = mount({
      render: () =>
        h(MSlider, {
          modelValue: value.value,
          min: 16,
          max: 28,
          step: 0.5,
          label: 'Temperature',
          'onUpdate:modelValue': (next: number) => {
            changes(next)
            value.value = next
          },
        }),
    })
    const slider = find(root, 'MavisSlider')
    fire(slider, 'onValueChange', { value: 10 })
    expect(changes).not.toHaveBeenCalled()
    fire(slider, 'onValueChange', { value: 12.6 })
    await nextTick()
    expect(value.value).toBe(22.5)
    expect(slider.props.value).toBe(13)
    fire(slider, 'onValueChange', { value: 13 })
    expect(changes).toHaveBeenCalledTimes(1)
    expect(sliderScale(0, 1, 0.1).fromNative(3)).toBe(0.3)
    expect(sliderScale(16, 28, 0.5).fromNative(200)).toBe(28)
    expect(sliderScale(0, 1, 0.3).fromNative(4)).toBe(1)
    expect(() => sliderScale(16, 28, 0)).toThrow(RangeError)
  })
})
