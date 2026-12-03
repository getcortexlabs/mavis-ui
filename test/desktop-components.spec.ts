import { describe, expect, it } from 'vitest'
import { Teleport, defineComponent, getCurrentInstance, h, ref, watch } from 'vue'
import { createMotionSurface } from '@getcortexlabs/mavis-core/experimental'
import {
  MAlert,
  MBox,
  MButton,
  MCard,
  MColumn,
  MEmptyState,
  MGrid,
  MIcon,
  MInput,
  MLink,
  MReveal,
  MRow,
  MScreen,
  MSpan,
  MText,
  MThemeProvider,
  defineTheme,
  iconGlyph,
  mavis,
  midnight,
  useMavisTheme,
} from '../packages/desktop/src/index'
import { harness } from './desktop-harness'

const frame = (node: { frame?: { x: number; y: number; width: number; height: number } }) => [
  node.frame!.x,
  node.frame!.y,
  node.frame!.width,
  node.frame!.height,
]

describe('desktop components', () => {
  it('lays a screen out from the contract of rows and columns', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, { scroll: true }, () =>
        h(MColumn, { id: 'page', padding: 'lg', gap: 'md' }, () => [
          h(
            MRow,
            { id: 'bar', justify: 'between', align: 'center', paddingX: 'sm', paddingY: 'xs' },
            () => [
              h(MText, { id: 'title', text: 'Places', variant: 'heading' }),
              h(MColumn, {
                id: 'fixed',
                width: 120,
                height: 40,
                radius: 'md',
                backgroundColor: '#112233',
              }),
            ],
          ),
          h(MRow, { id: 'split', gap: 'sm', align: 'stretch' }, () => [
            h(MColumn, { id: 'side', width: 200 }),
            h(MColumn, { id: 'main', grow: 1, width: 0 }),
          ]),
        ]),
      ),
    )
    const space = mavis.space
    expect(frame(view.find('page')).slice(0, 3)).toEqual([0, 0, 800])
    expect(view.find('bar').frame!.x).toBe(space.lg)
    expect(view.find('bar').frame!.width).toBe(800 - space.lg * 2)
    expect(view.find('title').frame!.x).toBe(space.sm)
    expect(view.find('fixed').frame).toMatchObject({ width: 120, height: 40 })
    expect(view.find('fixed').frame!.x).toBe(800 - space.lg * 2 - space.sm - 120)
    expect(view.find('fixed').props).toMatchObject({
      radius: mavis.radius.md,
      backgroundColor: '#112233',
    })
    expect(view.find('side').frame!.width).toBe(200)
    expect(view.find('main').frame!.width).toBe(800 - space.lg * 2 - space.sm - 200)
  })

  it('wraps a row and sizes a grid by columns, minimum width and span', async () => {
    const view = harness({ width: 400, height: 600 })
    await view.mount(() =>
      h(MScreen, () => [
        h(MRow, { wrap: true, gap: 8 }, () => [
          h(MColumn, { id: 'a', width: 250, height: 10 }),
          h(MColumn, { id: 'b', width: 250, height: 10 }),
        ]),
        h(MGrid, { columns: 2, gap: 10 }, () => [
          h(MColumn, { id: 'wide', height: 10, columnSpan: 2 }),
          h(MColumn, { id: 'cell', height: 10 }),
        ]),
        h(MGrid, { minColumnWidth: 150, gap: 10 }, () => [
          h(MColumn, { id: 'one', height: 10 }),
          h(MColumn, { id: 'two', height: 10 }),
          h(MColumn, { id: 'three', height: 10 }),
        ]),
      ]),
    )
    expect(view.find('b').frame).toMatchObject({ x: 0, y: 18 })
    expect(view.find('wide').frame!.width).toBe(400)
    expect(view.find('cell').frame!.width).toBe(195)
    expect(view.find('two').frame).toMatchObject({ x: 205, y: 0, width: 195 })
    expect(view.find('three').frame).toMatchObject({ x: 0, y: 20 })
    await view.resize(700, 600)
    expect(view.find('three').frame).toMatchObject({ y: 0 })
    expect(() => h(MGrid, { columns: 0 })).not.toThrow()
  })

  it('resolves text typography, weight, alignment, clamp, selection and runs', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, () => [
        h(MText, {
          id: 'title',
          text: 'Saved',
          as: 'h2',
          variant: 'title',
          tone: 'success',
          weight: '800',
          align: 'center',
          maxLines: 2,
          selectable: true,
        }),
        h(MText, { id: 'single', text: 'One line', wrap: false }),
        h(MText, { id: 'rich' }, () => [
          'Open ',
          h(MSpan, { emphasis: 'strong', tone: 'primary' }, () => 'today'),
        ]),
      ]),
    )
    expect(view.find('title').props).toMatchObject({
      text: 'Saved',
      fontSize: mavis.typography.title.fontSize,
      fontWeight: '800',
      color: mavis.colors.success,
      textAlign: 'center',
      maxLines: 2,
      selectable: true,
      heading: 2,
    })
    expect(view.find('single').props.maxLines).toBe(1)
    expect(view.find('rich').props.text).toBe('Open today')
    expect(JSON.parse(view.find('rich').props.runs)).toEqual([
      { text: 'Open ' },
      { text: 'today', weight: 'bold', color: mavis.colors.primary },
    ])
  })

  it('draws buttons by variant and size, with icons, loading and shortcuts', async () => {
    const view = harness()
    const clicks: string[] = []
    const loading = ref(false)
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { align: 'start', gap: 'sm' }, () => [
          h(MButton, {
            id: 'save',
            text: 'Save',
            icon: 'check',
            trailingIcon: 'arrow-right',
            shortcut: 'mod+shift+s',
            loading: loading.value,
            loadingIndicator: 'ring',
            loadingText: 'Saving',
            onClick: () => clicks.push('save'),
          }),
          h(MButton, { id: 'more', variant: 'secondary', size: 'sm', text: 'More' }),
          h(MButton, { id: 'quiet', variant: 'ghost', size: 'lg', text: 'Later', disabled: true }),
          h(MButton, { id: 'close', variant: 'ghost', icon: 'x', accessibilityLabel: 'Close' }),
          h(MButton, { id: 'wide', text: 'Wide', grow: 1 }),
        ]),
      ),
    )
    const save = view.find('save')
    expect(save.kind).toBe('press')
    expect(save.props).toMatchObject({
      backgroundColor: mavis.colors.primary,
      minHeight: mavis.control.md.height,
      shortcut: 'mod+shift+s',
      role: 'button',
      label: 'Save',
    })
    expect(save.children.filter((child) => child.native).map((child) => child.props.text)).toEqual([
      iconGlyph('check'),
      'Save',
      iconGlyph('arrow-right'),
    ])
    expect(save.frame!.height).toBe(mavis.control.md.height)
    expect(view.find('more').props).toMatchObject({
      backgroundColor: mavis.colors.elevated,
      minHeight: mavis.control.sm.height,
    })
    expect(view.find('quiet').props).toMatchObject({ disabled: true, opacity: 0.45 })
    expect(view.find('quiet').props.backgroundColor).toBeUndefined()
    const close = view.find('close')
    expect(close.props.label).toBe('Close')
    expect(close.frame!.width).toBe(close.frame!.height)
    save.props.onPress()
    view.find('quiet').props.onPress()
    expect(clicks).toEqual(['save'])
    loading.value = true
    await view.settle()
    expect(save.props).toMatchObject({ disabled: true, busy: true, label: 'Saving' })
    expect(save.children.filter((child) => child.native).map((child) => child.kind)).toEqual([
      'spinner',
      'text',
      'text',
    ])
    save.props.onPress()
    expect(clicks).toEqual(['save'])
    expect(() => h(MButton, { icon: 'x' })).not.toThrow()
  })

  it('scales a pressed button and card with the theme and leaves an owned surface to the app', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, () => [
        h(MButton, { id: 'go', text: 'Go' }),
        h(MCard, { id: 'card', interactive: true }, () => h(MText, { text: 'Card' })),
        h(MButton, { id: 'owned', text: 'Owned', motionSurface: createMotionSurface() }),
      ]),
    )
    const scales = (id: string) =>
      view.log.animations
        .filter((entry) => entry.node === view.find(id) && entry.property === 'scaleX')
        .map((entry) => entry.to)
    for (const id of ['go', 'card']) {
      view.find(id).props.onPressChange(true)
      view.find(id).props.onPressChange(false)
      await view.settle()
      expect(scales(id)).toEqual([0.97, 1])
      expect(view.find(id).props.opacity).toBe(1)
    }
    view.find('owned').props.onPressChange(true)
    await view.settle()
    expect(scales('owned')).toEqual([])
    expect(view.find('owned').props.opacity).toBe(0.82)
  })

  it('refuses an icon-only button without a name and a property it does not have', async () => {
    await expect(
      harness().mount(() => h(MScreen, () => h(MButton, { icon: 'x' }))),
    ).rejects.toThrow('accessibilityLabel')
    await expect(
      harness().mount(() => h(MScreen, () => h(MColumn, { tooltip: 'No' }))),
    ).rejects.toThrow('MColumn does not take tooltip on desktop')
    await expect(
      harness().mount(() => h(MScreen, () => h(MButton, { text: 'Drag', reorderHandle: true }))),
    ).rejects.toThrow('MButton.reorderHandle is not available on desktop.')
    await expect(harness().mount(() => h(MScreen, () => h('div')))).rejects.toThrow(
      '<div> is not a desktop element',
    )
    await expect(
      harness().mount(() => h(MScreen, () => h(MColumn, () => 'Loose'))),
    ).rejects.toThrow('Text belongs inside MText')
  })

  it('throws an error raised while mounting in production builds too', async () => {
    // Vue only logs unhandled errors in production; the bundled desktop app runs that build.
    let during: boolean | undefined
    const Entry = defineComponent(() => {
      during = getCurrentInstance()!.appContext.config.throwUnhandledErrorInProduction
      return () => h(MText, { text: 'Ready' })
    })
    const app = await harness().mount(() => h(MScreen, () => h(Entry)))
    expect(during).toBe(true)
    expect(app.config.throwUnhandledErrorInProduction).toBeFalsy()
  })

  it('navigates in the app through the navigation service and outside it through the system', async () => {
    const view = harness()
    const pushed: string[] = []
    const errors: unknown[] = []
    await view.mount(
      () =>
        h(MScreen, () => [
          h(MButton, { id: 'go', text: 'Open', href: '/entries/library' }),
          h(MLink, { id: 'docs', href: 'https://example.com/docs', text: 'Docs' }),
          h(MLink, {
            id: 'own',
            href: '/own',
            text: 'Own',
            navigate: (href: string) => {
              pushed.push(`own:${href}`)
            },
          }),
          h(MCard, { id: 'card', href: '/card', accessibilityLabel: 'Card' }, () =>
            h(MText, { text: 'Inside' }),
          ),
          h(MCard, { id: 'plain' }, () => h(MText, { text: 'Plain' })),
          h(MLink, {
            id: 'bad',
            href: '/x',
            text: 'Broken',
            onError: (error: unknown) => errors.push(error),
          }),
        ]),
      {
        navigation: {
          resolve: (href) => href,
          push: async (href) => {
            if (href === '/x') throw new Error('guarded')
            pushed.push(href)
          },
          replace: async () => {},
          back: () => {},
        },
      },
    )
    await view.find('go').props.onPress()
    await view.find('docs').props.onPress()
    await view.find('own').props.onPress()
    await view.find('card').props.onPress()
    await view.find('bad').props.onPress()
    expect(pushed).toEqual(['/entries/library', 'own:/own', '/card'])
    expect(view.log.opened).toEqual(['https://example.com/docs'])
    expect(errors).toHaveLength(1)
    expect(view.find('go').props.role).toBe('link')
    expect(view.find('docs').kind).toBe('press')
    expect(view.find('card').kind).toBe('press')
    expect(view.find('plain').kind).toBe('view')
  })

  it('draws a card from its tokens and lets every box property replace them', async () => {
    const view = harness()
    const taps: number[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MRow, { align: 'start', gap: 'sm' }, () => [
          h(MCard, { id: 'plain' }, () => h(MText, { text: 'Plain' })),
          h(
            MCard,
            {
              id: 'custom',
              padding: 'none',
              radius: 'lg',
              backgroundColor: '#010203',
              elevation: 'lg',
              grow: 1,
              gap: 'sm',
              interactive: true,
              onClick: () => taps.push(1),
            },
            () => [h(MText, { text: 'Title' }), h(MRow, () => h(MIcon, { name: 'star' }))],
          ),
          h(MCard, { id: 'off', interactive: true, disabled: true, accessibilityLabel: 'Off' }),
        ]),
      ),
    )
    const tokens = mavis.components.card
    const plain = view.find('plain')
    expect(plain.props).toMatchObject({
      paddingX: mavis.space[tokens.padding as 'lg'],
      radius: mavis.radius[tokens.radius as 'lg'],
      backgroundColor: mavis.colors.surface,
      borderColor: mavis.colors.border,
    })
    const custom = view.find('custom')
    expect(custom.kind).toBe('press')
    expect(custom.props).toMatchObject({
      paddingX: 0,
      paddingY: 0,
      radius: mavis.radius.lg,
      backgroundColor: '#010203',
      grow: 1,
      gap: mavis.space.sm,
      role: 'button',
    })
    expect(custom.props.shadow).toContain(String(mavis.elevation.lg.blur))
    expect(custom.frame!.width).toBeGreaterThan(plain.frame!.width)
    custom.props.onPress()
    view.find('off').props.onPress()
    expect(taps).toEqual([1])
    expect(view.find('off').props).toMatchObject({ disabled: true, opacity: 0.45 })
  })

  it('edits through the input contract and exposes its handle', async () => {
    const view = harness()
    const value = ref('ada')
    const events: string[] = []
    const field = ref<{ focus(): void; blur(): void }>()
    const secure = ref(true)
    await view.mount(() =>
      h(MScreen, () =>
        h(MInput, {
          ref: field,
          id: 'password',
          label: 'Password',
          modelValue: value.value,
          type: secure.value ? 'password' : 'text',
          placeholder: 'Eight characters',
          helperText: 'Keep it private',
          required: true,
          maxLength: 12,
          autocomplete: 'current-password',
          autocorrect: false,
          autocapitalize: 'none',
          returnKey: 'go',
          name: 'password',
          icon: 'lock',
          trailingAction: { icon: 'eye', label: 'Show password' },
          'onUpdate:modelValue': (next: string) => {
            value.value = next
          },
          onSubmit: (next: string) => events.push(`submit:${next}`),
          onAction: () => {
            secure.value = !secure.value
            events.push('action')
          },
          onFocus: () => events.push('focus'),
          onBlur: () => events.push('blur'),
          onEscape: () => events.push('escape'),
        }),
      ),
    )
    const editor = view.find('password')
    expect(editor.kind).toBe('input')
    expect(editor.props).toMatchObject({
      value: 'ada',
      label: 'Password',
      placeholder: 'Eight characters',
      secure: true,
      required: true,
      maxLength: 12,
      contentType: 'password',
      autocorrect: false,
      help: 'Keep it private',
    })
    expect(view.texts()).toEqual(['Password', 'Keep it private'])
    editor.props.onInput('ada lovelace')
    await view.settle()
    expect(value.value).toBe('ada lovelace')
    expect(editor.props.value).toBe('ada lovelace')
    editor.props.onSubmit('ada lovelace')
    editor.props.onEscape()
    field.value!.focus()
    expect(view.log.focused).toBe(editor)
    editor.props.onFocus()
    await view.settle()
    expect(editor.parent!.props).toMatchObject({
      borderColor: mavis.colors.primary,
      borderWidth: 2,
    })
    field.value!.blur()
    expect(view.log.focused).toBeNull()
    editor.props.onBlur()
    const action = view.all().find((node) => node.props.label === 'Show password')!
    action.props.onPress()
    await view.settle()
    expect(editor.props.secure).toBeUndefined()
    expect(events).toEqual(['submit:ada lovelace', 'escape', 'focus', 'blur', 'action'])
  })

  it('shows input errors, multiple lines and refuses an impossible combination', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, () =>
        h(MInput, {
          id: 'notes',
          label: 'Notes',
          modelValue: '',
          multiline: true,
          rows: 4,
          error: 'Write something',
          helperText: 'Optional',
          readonly: true,
          trailingIcon: 'pencil',
        }),
      ),
    )
    const editor = view.find('notes')
    expect(editor.props).toMatchObject({ multiline: true, rows: 4, readonly: true, invalid: true })
    expect(editor.parent!.props).toMatchObject({
      borderColor: mavis.colors.danger,
      backgroundColor: mavis.colors.elevated,
      align: 'start',
    })
    expect(view.texts()).toEqual(['Notes', 'Write something'])
    await expect(
      harness().mount(() =>
        h(MScreen, () => h(MInput, { label: 'Bad', multiline: true, type: 'password' })),
      ),
    ).rejects.toThrow('multiline requires type="text"')
  })

  it('announces alerts, renders their actions and asks the owner to dismiss', async () => {
    const view = harness()
    const open = ref(true)
    const closed: string[] = []
    await view.mount(() =>
      h(MScreen, () => [
        h(
          MAlert,
          {
            id: 'saved',
            title: 'Saved',
            description: 'On this Mac',
            tone: 'success',
            announce: true,
            dismissible: true,
            closeLabel: 'Dismiss',
            open: open.value,
            'onUpdate:open': (next: boolean) => {
              open.value = next
            },
            onClose: () => closed.push('close'),
          },
          { actions: () => h(MButton, { id: 'undo', text: 'Undo', variant: 'secondary' }) },
        ),
        h(MAlert, { id: 'broken', title: 'Could not save', tone: 'error' }),
      ]),
    )
    expect(view.log.announcements).toEqual(['Saved. On this Mac'])
    expect(view.find('saved').props.borderColor).toBe(mavis.colors.success)
    expect(view.find('broken').props.borderColor).toBe(mavis.colors.danger)
    expect(view.find('undo').kind).toBe('press')
    const dismiss = view.all().find((node) => node.props.label === 'Dismiss')!
    dismiss.props.onPress()
    await view.settle()
    expect(closed).toEqual(['close'])
    expect(open.value).toBe(false)
    await view.settle()
    expect(view.host.find('saved')).toBeUndefined()
  })

  it('shows an empty state with its icon, heading level and actions', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MEmptyState,
          {
            id: 'empty',
            title: 'No places yet',
            description: 'Add the first one',
            icon: 'map-pin',
            tone: 'accent',
            titleAs: 'h3',
            compact: true,
          },
          { actions: () => h(MButton, { id: 'add', text: 'Add a place' }) },
        ),
      ),
    )
    const icon = view.all().find((node) => node.props.text === iconGlyph('map-pin'))!
    expect(icon.props).toMatchObject({ color: mavis.colors.accent, fontSize: 28 })
    const title = view.all().find((node) => node.props.text === 'No places yet')!
    expect(title.props).toMatchObject({ heading: 3, textAlign: 'center' })
    expect(view.find('add').frame!.width).toBeLessThan(400)
    expect(icon.frame!.x).toBe(Math.round((64 - 28) / 2))
  })

  it('keeps a reveal mounted while it leaves and plays its entrance after layout', async () => {
    const view = harness()
    const show = ref(false)
    await view.mount(() =>
      h(MScreen, () => [
        h(MText, { id: 'above', text: 'Above' }),
        h(MReveal, { id: 'more', show: show.value, gap: 'sm' }, () =>
          h(MText, { id: 'inside', text: 'Inside' }),
        ),
        h(MText, { id: 'below', text: 'Below' }),
      ]),
    )
    expect(view.host.find('more')).toBeUndefined()
    const before = view.find('below').frame!.y
    show.value = true
    await view.settle()
    await view.settle()
    const reveal = view.find('more')
    expect(view.find('below').frame!.y).toBeGreaterThan(before)
    expect(
      view.log.animations
        .filter((entry) => entry.node === reveal)
        .map((entry) => [entry.property, entry.to]),
    ).toEqual([
      ['opacity', 0],
      ['y', mavis.motion.enterOffset],
      ['opacity', 1],
      ['y', 0],
    ])
    show.value = false
    await view.settle()
    await view.settle()
    expect(view.host.find('more')).toBeUndefined()
    expect(view.find('below').frame!.y).toBe(before)
  })

  it('keeps an overlay above the screen and out of its flow', async () => {
    const view = harness()
    await view.mount(() =>
      h(
        MScreen,
        { id: 'screen', scroll: true, scrollAxis: 'y' },
        {
          default: () => h(MColumn, { id: 'content', height: 900 }),
          overlay: () =>
            h(MColumn, { id: 'layer', justify: 'end' }, () =>
              h(MText, { id: 'badge', text: 'Offline' }),
            ),
        },
      ),
    )
    const screen = view.find('screen')
    expect(screen.kind).toBe('scroll')
    expect(screen.contentSize).toEqual({ width: 800, height: 900 })
    expect(frame(view.find('layer'))).toEqual([0, 0, 800, 600])
    expect(view.find('layer').parent!.props).toMatchObject({ absolute: true, passthrough: true })
    expect(view.find('badge').frame!.y).toBeGreaterThan(500)
  })

  it('keeps teleported content in a layer above the screen that is mounted after it', async () => {
    const view = harness()
    const layer = view.host.overlay
    expect(view.host.overlay).toBe(layer)
    const shown = ref(true)
    await view.mount(
      defineComponent(() => () => [
        h(MScreen, { id: 'screen' }, () => h(MText, { text: 'Screen' })),
        shown.value
          ? h(Teleport, { to: view.host.overlay }, [
              h('view', { identifier: 'toast', justifySelf: 'end', alignSelf: 'end', width: 200 }, [
                h(MText, { id: 'message', text: 'Saved' }),
              ]),
            ])
          : null,
      ]),
    )
    const top = view.host.root.children.filter((child) => child.kind[0] !== '#')
    expect(top.at(-1)).toBe(layer)
    expect(top.map((child) => child.kind)).toEqual(['scroll', 'view'])
    expect(layer.props).toMatchObject({ absolute: true, hollow: true })
    expect(frame(layer)).toEqual([0, 0, 800, 600])
    const toast = view.find('toast')
    expect(toast.parent).toBe(layer)
    expect(frame(toast).slice(0, 3)).toEqual([600, 600 - toast.frame!.height, 200])
    // A popover is placed from where its anchor is in the window, whatever scrolls above it.
    const anchor = view.find('screen').children.find((child) => child.kind === 'text')!
    expect(view.host.frameInWindow(anchor)).toEqual({ ...anchor.frame })
    let layouts = 0
    const stop = view.host.onLayout(() => layouts++)
    view.host.layout()
    await view.settle()
    stop()
    view.host.layout()
    await view.settle()
    expect(layouts).toBe(1)

    shown.value = false
    await view.settle()
    expect(view.host.find('toast')).toBeUndefined()
    expect(layer.children.filter((child) => child.native)).toEqual([])
  })

  it('sizes a picture by its ratio, then by what it loaded', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { id: 'column', width: 300, align: 'stretch' }, () => [
          h('image', { identifier: 'ratio', source: 'a.png', aspectRatio: 1.5 }),
          h('image', { identifier: 'natural', source: 'b.png' }),
        ]),
      ),
    )
    expect(frame(view.find('ratio'))).toEqual([0, 0, 300, 200])
    expect(view.find('natural').frame!.height).toBe(0)
    view.find('natural').state.natural = { width: 600, height: 150 }
    view.host.layout()
    await view.settle()
    expect(frame(view.find('natural'))).toEqual([0, 200, 300, 75])
  })

  it('reads role and testId on every component and ignores class', async () => {
    const view = harness()
    await view.mount(() =>
      h(MScreen, { testId: 'screen' }, () => [
        h(MColumn, { testId: 'list', role: 'list', class: 'web-only', 'data-track': 'x' }, () =>
          h(MRow, { testId: 'item', role: 'listitem' }),
        ),
        h(MText, { testId: 'note', role: 'status', text: 'Note' }),
        h(MCard, { testId: 'card', role: 'group' }),
        h(MButton, { testId: 'button', text: 'Go', class: ['a', 'b'] }),
        h(MInput, { testId: 'field', label: 'Name' }),
        h(MGrid, { testId: 'grid' }),
        h(MBox, { testId: 'box' }),
      ]),
    )
    expect(view.find('list').props.role).toBe('list')
    expect(view.find('item').props.role).toBe('listitem')
    expect(view.find('note').props.role).toBe('status')
    expect(view.find('card').props.role).toBe('group')
    expect(view.find('field').kind).toBe('input')
    for (const id of ['screen', 'button', 'grid', 'box']) expect(view.find(id)).toBeTruthy()
    await expect(
      harness().mount(() => h(MScreen, () => h(MColumn, { role: 'marquee' }))),
    ).rejects.toThrow('does not know the role')
  })

  it('animates a declared motion surface through the host drivers', async () => {
    const view = harness()
    const surface = createMotionSurface()
    await view.mount(() =>
      h(MScreen, () => [
        h(MBox, { id: 'box', motionSurface: surface, width: 40, height: 40 }),
        h(MButton, { id: 'button', text: 'Go', motionSurface: createMotionSurface() }),
      ]),
    )
    expect(surface.available).toBe(true)
    await surface.animate({ opacity: [0, 1], scale: 1.1, rotateX: 20 }, { duration: 120 }).finished
    const box = view.find('box')
    expect(
      view.log.animations
        .filter((entry) => entry.node === box)
        .map((entry) => [entry.property, entry.to]),
    ).toEqual([
      ['opacity', 0],
      ['opacity', 1],
      ['scaleX', 1.1],
      ['scaleY', 1.1],
    ])
  })

  it('takes colours, spacing and type from the application theme and from a scope', async () => {
    const view = harness()
    const brand = defineTheme({
      name: 'brand',
      colors: { primary: '#0055AA', background: '#FDFDFD' },
      space: { md: 20 },
      typography: { body: { fontSize: 17 } },
    })
    await view.mount(
      () =>
        h(MScreen, () => [
          h(MColumn, { id: 'padded', padding: 'md' }, () => h(MText, { id: 'copy', text: 'Body' })),
          h(MButton, { id: 'action', text: 'Go' }),
          h(MThemeProvider, { theme: midnight }, () => h(MText, { id: 'night', text: 'Night' })),
        ]),
      { theme: brand, darkTheme: midnight, appearance: 'system' },
    )
    expect(view.find('padded').props.paddingX).toBe(20)
    expect(view.find('copy').props.fontSize).toBe(17)
    expect(view.find('action').props.backgroundColor).toBe('#0055AA')
    expect(view.find('night').props.color).toBe(midnight.colors.text)
    expect(view.log.appearance.at(-1)).toEqual({ dark: false, background: '#FDFDFD' })
    await view.system('dark')
    expect(view.log.appearance.at(-1)).toEqual({
      dark: true,
      background: midnight.colors.background,
    })
    expect(view.find('copy').props.color).toBe(midnight.colors.text)
  })

  it('applies every part of a project theme, light and dark, and tells the app what changed', async () => {
    const family = {
      web: 'Georgia, serif',
      ios: 'Georgia',
      android: 'serif',
      windows: 'Cambria',
    }
    const day = defineTheme({
      name: 'day',
      colors: { primary: '#0055AA', surface: '#FFFFFF', text: '#101010' },
      space: { md: 20 },
      radius: { md: 9 },
      typography: {
        title: { fontFamily: family, fontSize: 30, fontWeight: '800', lineHeight: 1.3 },
        body: { fontFamily: 'Avenir Next', letterSpacing: 0.02 },
      },
      control: { md: { height: 40, padding: 18, fontSize: 15 } },
      components: {
        button: { fontFamily: family, fontWeight: '700', radius: 6 },
        input: { fontSize: 18, paddingX: 14 },
        card: { padding: 'md', radius: 'md', elevation: 'md' },
      },
      elevation: { md: { y: 6, blur: 18 } },
    })
    const night = defineTheme({
      name: 'night',
      appearance: 'dark',
      colors: { primary: '#99CCFF', surface: '#202020', text: '#F0F0F0' },
      radius: { md: 9 },
    })
    const seen: string[] = []
    const Screen = defineComponent(() => {
      const context = useMavisTheme()
      watch(
        () => [context.appearance.value, context.systemAppearance.value, context.theme.value.name],
        (next) => seen.push(next.join(' ')),
      )
      return () =>
        h(MScreen, () => [
          h(MText, { id: 'title', variant: 'title', text: 'Title' }),
          h(MText, { id: 'copy', text: 'Body' }),
          h(MButton, { id: 'action', text: 'Go' }),
          h(MInput, { id: 'field', label: 'Name' }),
          h(MCard, { id: 'card' }, () => h(MText, { text: 'Card' })),
          h(MThemeProvider, { theme: night }, () =>
            h(MCard, { id: 'scoped' }, () => h(MText, { id: 'inside', text: 'Scoped' })),
          ),
        ])
    })
    for (const target of ['macos', 'windows'] as const) {
      const view = harness(undefined, target)
      seen.length = 0
      const mounted = await view.mount(Screen, { theme: day, darkTheme: night })
      expect(view.find('title').props).toMatchObject({
        fontFamily: target === 'macos' ? 'Georgia' : 'Cambria',
        fontSize: 30,
        fontWeight: '800',
        lineHeight: 1.3,
      })
      expect(view.find('copy').props).toMatchObject({
        fontFamily: 'Avenir Next',
        letterSpacing: 0.02,
        color: '#101010',
      })
      const action = view.find('action')
      expect(action.props).toMatchObject({
        minHeight: 40,
        paddingX: 18,
        radius: 6,
        backgroundColor: '#0055AA',
      })
      expect(action.children.find((child) => child.kind === 'text')!.props).toMatchObject({
        fontFamily: target === 'macos' ? 'Georgia' : 'Cambria',
        fontSize: 15,
        fontWeight: '700',
      })
      const editor = view.host.find('field')!
      expect(editor.props).toMatchObject({ fontSize: 18, fontFamily: 'Avenir Next' })
      expect(view.find('card').props).toMatchObject({
        paddingX: 20,
        radius: 9,
        backgroundColor: '#FFFFFF',
        shadow: `0 6 18 0 ${day.elevation.md.color}`,
      })
      expect(view.find('scoped').props.backgroundColor).toBe('#202020')
      expect(view.find('inside').props.color).toBe('#F0F0F0')

      await view.system('dark')
      expect(view.find('action').props.backgroundColor).toBe('#99CCFF')
      expect(view.find('card').props.backgroundColor).toBe('#202020')
      mounted.runWithContext(useMavisTheme).setAppearance('light')
      await view.settle()
      expect(view.find('card').props.backgroundColor).toBe('#FFFFFF')
      expect(view.log.appearance.at(-1)).toEqual({ dark: false, background: day.colors.background })
      expect(seen).toEqual(['system dark night', 'light dark day'])
    }
  })

  it('releases every node when a screen is replaced', async () => {
    const view = harness()
    const first = ref(true)
    const Screen = defineComponent(
      () => () =>
        first.value
          ? h(MScreen, { id: 'one' }, () => h(MInput, { id: 'field', label: 'Name' }))
          : h(MScreen, { id: 'two' }, () => h(MText, { text: 'Next' })),
    )
    await view.mount(Screen)
    const before = view.host.nodes.size
    first.value = false
    await view.settle()
    expect(view.host.find('field')).toBeUndefined()
    expect(view.host.find('two')).toBeTruthy()
    expect(view.host.nodes.size).toBeLessThan(before)
  })
})
