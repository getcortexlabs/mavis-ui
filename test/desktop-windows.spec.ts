import {
  createMotionScrollSource,
  createMotionSurface,
} from '@getcortexlabs/mavis-core/experimental'
import { win32 } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import {
  MBox,
  MScreen,
  createDesktopApp,
  createMavis,
  mavis,
  midnight,
  type NativeNode,
} from '../packages/desktop/src/index'
import {
  createHost,
  fileDialogScript,
  fontAddresses,
  keyName,
  modifierOf,
  parseShortcut,
} from '../packages/desktop/src/windows'
import { Gallery } from './desktop/gallery'
import { run } from './desktop/gallery-check-windows'
import winrt, { XamlWindow, files, focusedElement, opened, reset, system } from './desktop/winrt'

// The driver settles at once, leaving the values a window would present at the end.
vi.mock('@rafaelaugusto/jolt/windows', async (original) => ({
  ...(await original<typeof import('@rafaelaugusto/jolt/windows')>()),
  windowsMotion: (element: any) => ({
    target: element,
    read: (key: string) => {
      if (key === 'opacity') return element.Opacity ?? 1
      const property = {
        x: 'TranslateX',
        y: 'TranslateY',
        scaleX: 'ScaleX',
        scaleY: 'ScaleY',
        rotate: 'Rotation',
      }[key]
      return element.RenderTransform?.[property ?? ''] ?? (key.startsWith('scale') ? 1 : 0)
    },
    animate: (values: Record<string, number | readonly number[]>) => {
      const transform = (element.RenderTransform ??= {})
      for (const [key, frames] of Object.entries(values)) {
        const value = Array.isArray(frames) ? frames.at(-1) : frames
        if (key === 'opacity') element.Opacity = value
        else if (key === 'scale') transform.ScaleX = transform.ScaleY = value
        else
          transform[
            {
              x: 'TranslateX',
              y: 'TranslateY',
              scaleX: 'ScaleX',
              scaleY: 'ScaleY',
              rotate: 'Rotation',
            }[key]!
          ] = value
      }
      return {
        finished: Promise.resolve(true),
        paused: false,
        pause() {},
        play() {},
        resume() {},
        cancel() {},
        stop() {},
      }
    },
    configure() {},
    dispose() {},
  }),
}))

const settle = async () => {
  await nextTick()
  await Promise.resolve()
  await new Promise((resolve) => setTimeout(resolve, 0))
}
async function gallery() {
  const host = createHost({ title: 'Gallery', width: 900, height: 1180, fonts: 'C:/app/fonts' })
  const app = createDesktopApp(host, Gallery)
  app.use(createMavis({ host, theme: mavis, darkTheme: midnight, appearance: 'light' }))
  app.mount(host.root)
  host.show()
  await settle()
  // The picture reports its load in the shared status; wait for it so it does not overwrite a
  // later event on a slow machine.
  for (
    let tries = 0;
    tries < 60 && !String(host.find('pointer')?.native.Text).startsWith('loaded');
    tries++
  )
    await new Promise((resolve) => setTimeout(resolve, 50))
  const find = (id: string) => {
    const node = host.find(id)
    if (!node) throw new Error(`Missing ${id}`)
    return node
  }
  const caption = (node: NativeNode) =>
    node.children.find((child) => child.kind === 'text' && !child.props.icon)!.native.Text
  const key = (name: 'PreviewKeyDown' | 'PreviewKeyUp', code: number) => {
    const event = { Key: code, Handled: false }
    host.root.native[name](null, event)
    return event
  }
  return { host, app, find, caption, key }
}

describe('Windows backend against a model of the XAML objects', () => {
  beforeEach(reset)

  it('drives a native surface from scroll offsets, reduced motion and disposal', async () => {
    const host = createHost({ width: 300, height: 200, fonts: 'C:/app/fonts' })
    const scroll = createMotionScrollSource(),
      surface = createMotionSurface()
    const stop = scroll.onAvailable(() =>
      surface.onAvailable(() => {
        const link = surface.scrollLinked(
          scroll,
          { x: [0, 40], opacity: [0, 1] },
          { range: [0, 100] },
        )
        expect(link.execution).toBe('native')
        return () => link.dispose()
      }),
    )
    const app = createDesktopApp(
      host,
      defineComponent(
        () => () =>
          h(MScreen, { id: 'feed', scroll: true, motionScroll: scroll }, () => [
            h(MBox, { id: 'surface', motionSurface: surface, height: 80 }),
            h(MBox, { height: 600 }),
          ]),
      ),
    )
    app.use(createMavis({ host, theme: mavis }))
    try {
      app.mount(host.root)
      host.show()
      await settle()
      const feed = host.find('feed')!,
        child = host.find('surface')!
      host.backend.scrollTo(feed, 0, 50)
      scroll.refresh()
      expect(child.native.RenderTransform.TranslateX).toBe(20)
      expect(child.native.Opacity).toBe(0.5)
      host.setReducedMotion(true)
      expect(child.native.RenderTransform.TranslateX).toBe(40)
      expect(child.native.Opacity).toBe(0.5)
    } finally {
      stop()
      app.unmount()
      host.close()
    }
    expect(scroll.available).toBe(false)
  })

  it('reads a shortcut as a virtual key and its modifiers', () => {
    expect(parseShortcut('mod+shift+k')).toEqual({
      code: 75,
      control: true,
      shift: true,
      alt: false,
    })
    expect(parseShortcut('f5')).toMatchObject({ code: 116, control: false })
    expect(parseShortcut('alt+enter')).toMatchObject({ code: 13, alt: true })
    expect(parseShortcut('mod+1')).toMatchObject({ code: 49, control: true })
    expect(parseShortcut('mod')).toBeUndefined()
    expect(parseShortcut(undefined)).toBeUndefined()
    expect([17, 163, 16, 160, 18, 165, 65].map(modifierOf)).toEqual([
      'control',
      'control',
      'shift',
      'shift',
      'alt',
      'alt',
      undefined,
    ])
  })

  it('reports the focus leaving a pressable and the window being hidden', async () => {
    const host = createHost({ title: 'Focus', width: 400, height: 300, fonts: 'C:/app/fonts' })
    const events: string[] = []
    const app = createDesktopApp(
      host,
      defineComponent(
        () => () =>
          h('press', {
            identifier: 'target',
            onFocus: () => events.push('focus'),
            onBlur: () => events.push('blur'),
          }),
      ),
    )
    app.mount(host.root)
    host.show()
    await settle()
    const target = host.find('target')!
    target.native.GotFocus()
    expect(host.backend.focused()).toBe(target)
    target.native.LostFocus()
    expect(events).toEqual(['focus', 'blur'])
    expect(host.backend.focused()).toBe(null)
    let changes = 0
    host.onVisibility(() => changes++)
    expect(host.visible()).toBe(true)
    XamlWindow.current.hide()
    await settle()
    expect(host.visible()).toBe(false)
    XamlWindow.current.show()
    await settle()
    expect(host.visible()).toBe(true)
    expect(changes).toBe(2)
    host.close()
    expect(host.visible()).toBe(false)
  })

  it('gives the keyboard to an element XAML has not loaded yet once it loads', async () => {
    const { host, find } = await gallery()
    const target = find('scope-first')
    const field = find('scope-field')
    target.native.IsLoaded = false
    host.backend.focus(target)
    expect(host.backend.focused()).toBe(target)
    expect(focusedElement()).not.toBe(target.native)
    // A focus event XAML queued for another element earlier arrives before the load.
    field.state.editor.GotFocus()
    expect(host.backend.focused()).toBe(field)
    target.native.IsLoaded = true
    target.native.Loaded()
    expect(host.backend.focused()).toBe(target)
    expect(focusedElement()).toBe(target.native)
    expect(target.native.Loaded).toBe(null)
  })

  it('shows keys to the host first, keeps Tab in a scope and reports a secondary click', async () => {
    const { host, find, key } = await gallery()
    const first = find('scope-first')
    const field = find('scope-field')
    const last = find('scope-last')
    host.backend.focus(find('stepper'))
    expect(host.backend.focused()).toBe(find('stepper'))
    expect(key('PreviewKeyDown', 9).Handled).toBe(false)

    let escaped = 0
    const release = host.focusScope(find('scope'), { onEscape: () => escaped++ })
    await settle()
    expect(host.backend.focused()).toBe(first)
    expect(focusedElement()).toBe(first.native)
    expect(key('PreviewKeyDown', 9).Handled).toBe(true)
    expect(host.backend.focused()).toBe(field)
    expect(focusedElement()).toBe(field.state.editor)
    key('PreviewKeyDown', 9)
    expect(host.backend.focused()).toBe(last)
    key('PreviewKeyDown', 9)
    expect(host.backend.focused()).toBe(first)
    key('PreviewKeyDown', 16)
    key('PreviewKeyDown', 9)
    key('PreviewKeyUp', 16)
    expect(host.backend.focused()).toBe(last)
    expect(key('PreviewKeyDown', 27).Handled).toBe(true)
    expect(escaped).toBe(1)
    release()
    expect(host.backend.focused()).toBe(find('stepper'))
    // A control that loses the keyboard to something outside the tree is no longer the focused one.
    find('stepper').native.LostFocus()
    expect(host.backend.focused()).toBeNull()

    const pointer = () => find('pointer').native.Text
    const down = { Key: 40, Handled: false }
    const up = { Key: 38, Handled: false }
    field.state.editor.PreviewKeyDown(null, down)
    field.state.editor.PreviewKeyDown(null, up)
    expect([down.Handled, up.Handled]).toEqual([true, false])
    await settle()
    expect(pointer()).toBe('field ArrowUp')
    const tapped = { GetPosition: () => ({ X: 5.2, Y: 7 }), Handled: false }
    find('scope').native.RightTapped(null, tapped)
    await settle()
    expect(tapped.Handled).toBe(true)
    expect(pointer()).toBe('context 5,7')

    const target = find('scope').native
    expect(target.AllowDrop).toBe(true)
    const over = { AcceptedOperation: 0 }
    target.DragEnter()
    target.DragOver(null, over)
    expect(over.AcceptedOperation).toBe(1)
    await settle()
    expect(pointer()).toBe('drop over')
    // What Explorer drops is a view of storage items, read by position.
    const items = [{ Path: 'C:\\Users\\ada\\notes.txt' }, { Path: 'C:\\Users\\ada\\photo.png' }]
    target.Drop(null, {
      DataView: {
        GetStorageItemsAsync: () =>
          Promise.resolve({ Size: items.length, GetAt: (index: number) => items[index] }),
      },
    })
    await settle()
    expect(pointer()).toBe('dropped notes.txt photo.png')
    host.stop()
  })

  it('writes the file dialog for a request and takes a replacement for it', async () => {
    const script = fileDialogScript({ multiple: true, accept: ['.pdf', 'image/*'] }, 4242)
    expect(script).toContain('$dialog.Multiselect = $true')
    expect(script).toContain(
      "$dialog.Filter = 'Files|*.pdf;*.png;*.jpg;*.jpeg;*.gif;*.webp;*.bmp|All files|*.*'",
    )
    expect(script).toContain('$owner.AssignHandle([IntPtr]4242)')
    // A type with no known extension, or an extension that could leave the quotes, opens to all.
    expect(fileDialogScript({ multiple: false, accept: ['x/unknown'] }, 1)).toContain(
      "$dialog.Filter = 'All files|*.*'",
    )
    expect(fileDialogScript({ multiple: false, accept: [".a'; rm"] }, 1)).toContain(
      "$dialog.Filter = 'All files|*.*'; $owner",
    )
    const asked: unknown[] = []
    const host = createHost({
      chooseFiles: async (request) => {
        asked.push(request)
        return ['C:\\notes.txt']
      },
    })
    expect(await host.backend.chooseFiles({ multiple: false, accept: ['.txt'] })).toEqual([
      'C:\\notes.txt',
    ])
    expect(asked).toEqual([{ multiple: false, accept: ['.txt'] }])
    host.stop()
  })

  it('reaches a command by its shortcut and names the window', async () => {
    const { host, key } = await gallery()
    const ran: string[] = []
    const remove = host.backend.menu('View', [
      { label: 'Reload', shortcut: 'mod+e', action: () => ran.push('reload') },
      { label: 'Zoom', shortcut: 'mod+0', disabled: true, action: () => ran.push('zoom') },
      { label: 'About', action: () => ran.push('about') },
    ])
    key('PreviewKeyDown', 17)
    expect(key('PreviewKeyDown', 69).Handled).toBe(true)
    expect(key('PreviewKeyDown', 48).Handled).toBe(false)
    remove()
    expect(key('PreviewKeyDown', 69).Handled).toBe(false)
    expect(ran).toEqual(['reload'])
    host.backend.title('Places')
    expect(XamlWindow.current.title).toBe('Places')
    host.stop()
  })

  it('names the icon font from the folder of the executable, copying it there when it is elsewhere', () => {
    const copied: string[][] = []
    const system = (execPath: string, fail = false) => ({
      platform: 'win32',
      execPath,
      path: win32,
      copy(from: string, to: string) {
        if (fail) throw new Error('read-only')
        copied.push([from, to])
      },
    })
    expect(fontAddresses('C:\\app\\dist\\fonts', system('C:\\app\\node.exe'))).toEqual([
      'ms-appx:///dist/fonts/lucide.ttf#lucide',
      'file:///C:/app/dist/fonts/lucide.ttf#lucide',
      'C:/app/dist/fonts/lucide.ttf#lucide',
      'C:\\app\\dist\\fonts\\lucide.ttf#lucide',
    ])
    expect(copied).toEqual([])
    expect(
      fontAddresses('C:\\app\\dist\\fonts', system('C:\\app\\.mavis\\runtime\\node.exe'))[0],
    ).toBe('ms-appx:///mavis-fonts/lucide.ttf#lucide')
    expect(copied).toEqual([
      ['C:\\app\\dist\\fonts\\lucide.ttf', 'C:\\app\\.mavis\\runtime\\mavis-fonts\\lucide.ttf'],
    ])
    expect(
      fontAddresses('C:\\app\\dist\\fonts', system('D:\\Program Files\\node.exe', true))[0],
    ).toBe('file:///C:/app/dist/fonts/lucide.ttf#lucide')
    expect(fontAddresses('/app/fonts', { ...system('/usr/bin/node'), platform: 'darwin' })).toEqual(
      ['/app/fonts/lucide.ttf#lucide'],
    )
  })

  it('builds every accepted property with members the XAML classes have', async () => {
    const { host, find } = await gallery()
    expect(XamlWindow.current.shown).toBe(true)
    // Each parent holds its native children in the order of the nodes.
    const walk = (node: NativeNode) => {
      const content = node.state?.content
      if (content)
        expect(content.Children.items).toEqual(
          node.children.filter((child) => child.native).map((child) => child.native),
        )
      for (const child of node.children) walk(child)
    }
    walk(host.root)

    // Moving a node to another parent takes it out of the first.
    const [small, header] = [find('small'), find('header')]
    host.backend.insert(header, small, undefined)
    expect(find('buttons').state.content.Children.items).not.toContain(small.native)
    expect(header.state.content.Children.items.at(-1)).toBe(small.native)

    const title = find('title').native
    expect(title.Text).toBe('Mavis on the desktop')
    expect(title.FontSize).toBe(mavis.typography.title.fontSize)
    expect(title.attached.headingLevel).toBe(1)
    expect(title.attached.automationId).toBe('title')
    expect(find('lead').native.Inlines.items.map((run: any) => run.Text)).toEqual([
      'Native controls, ',
      'one shared screen',
      '.',
    ])
    const icon = find('ghost').children.find((child) => child.props.icon)!.native
    expect(icon.FontFamily.Source).toBe('C:/app/fonts/lucide.ttf#lucide')
    expect(find('disabled').native.IsEnabled).toBe(false)
    expect(find('loading').children.some((child) => child.native.type === 'ProgressRing')).toBe(
      true,
    )
    // A frame is a position on the parent canvas and a size.
    const primary = find('primary')
    expect(primary.native.Height).toBe(mavis.control.md.height)
    expect(primary.native.attached.left + primary.native.Width).toBeLessThanOrEqual(900)
    expect(find('card').state.decoration.CornerRadius.TopLeft).toBeGreaterThan(0)
  })

  it('runs clicks and shortcuts, and leaves a disabled button alone', async () => {
    const { find, caption, key } = await gallery()
    const primary = find('primary')
    primary.native.Click()
    await settle()
    expect(caption(primary)).toBe('Saved 1')

    expect(key('PreviewKeyDown', 83).Handled).toBe(false)
    key('PreviewKeyDown', 17)
    expect(key('PreviewKeyDown', 83).Handled).toBe(true)
    await settle()
    expect(caption(primary)).toBe('Saved 2')
    key('PreviewKeyUp', 17)
    key('PreviewKeyDown', 83)
    // A modifier still held when the window loses the keyboard is forgotten.
    key('PreviewKeyDown', 162)
    XamlWindow.current.emit('deactivate')
    key('PreviewKeyDown', 83)
    await settle()
    expect(caption(primary)).toBe('Saved 2')

    find('disabled').native.Click()
    find('link').native.Click()
    expect(opened).toHaveLength(1)
  })

  it('edits the model, limits the length and swaps the editor for a secure one', async () => {
    const { host, find } = await gallery()
    const name = find('name')
    const editor = name.state.editor
    expect(editor.type).toBe('TextBox')
    expect(editor.attached.name).toBe('Name')
    editor.Text = 'Grace Hopper'
    editor.TextChanged()
    await settle()
    expect(name.props.value).toBe('Grace Hopper')

    const password = find('password')
    expect(password.state.editor.type).toBe('PasswordBox')
    expect(password.state.editor.Password).toBe('secret')
    const toggle = [...host.nodes].find((node) => node.props.label === 'Show password')!
    toggle.native.Click()
    await settle()
    expect(password.state.editor.type).toBe('TextBox')
    expect(password.state.editor.Text).toBe('secret')
    expect(password.native.Children.items).toEqual([password.state.editor])
    password.state.editor.Text = 'a'.repeat(30)
    password.state.editor.TextChanged()
    await settle()
    expect(password.state.editor.Text).toBe('a'.repeat(16))
    expect(password.props.value).toBe('a'.repeat(16))

    host.backend.focus(name)
    expect(focusedElement()).toBe(editor)
    // The lines were given before the editor was told it has several.
    const notes = find('notes')
    expect(notes.state.editor.AcceptsReturn).toBe(true)
    expect(notes.state.editor.Text).toBe('First line\rSecond line')
    expect(notes.state.read()).toBe('First line\nSecond line')
  })

  it('reports the pointer, keys and scrolling of a node, and loads pictures', async () => {
    const host = createHost({ width: 400, height: 300, fonts: 'C:/app/fonts' })
    const seen: unknown[] = []
    const loaded: unknown[] = []
    const app = createDesktopApp(
      host,
      defineComponent(
        () => () =>
          h(
            'scroll',
            { identifier: 'list', scroll: 'y', onScroll: (at: unknown) => seen.push(at) },
            [
              h('view', {
                identifier: 'handle',
                height: 40,
                tooltip: 'Drag to resize',
                cursor: 'resize-x',
                onHover: (inside: boolean) => seen.push(inside),
                onDrag: (event: unknown) => seen.push(event),
              }),
              h('press', {
                identifier: 'stepper',
                height: 40,
                onKey: (event: { key: string }) => {
                  seen.push(event)
                  return event.key === 'ArrowRight'
                },
              }),
              h('image', {
                identifier: 'local',
                source: 'C:/pictures/cover-640x320.png',
                onLoad: (size: unknown) => loaded.push(size),
              }),
              h('image', {
                identifier: 'web',
                source: 'https://example.com/a.png',
                fit: 'contain',
              }),
              h('image', {
                identifier: 'missing',
                source: 'C:/pictures/none.png',
                onError: () => loaded.push('error'),
              }),
              h('view', { height: 900 }),
            ],
          ),
      ),
    )
    app.use(createMavis({ host, theme: mavis, appearance: 'light' }))
    app.mount(host.root)
    await settle()
    const find = (id: string) => host.find(id)!

    const handle = find('handle').native
    expect(handle.attached.tooltip).toBe('Drag to resize')
    // A panel is only under the pointer once it has a background.
    expect(handle.Background.Color).toEqual({ A: 0, R: 0, G: 0, B: 0 })
    handle.PointerEntered()
    handle.PointerExited()
    expect(handle.ManipulationMode).toBe(3)
    handle.ManipulationStarted(null, { Position: { X: 4, Y: 5 }, Cumulative: undefined })
    handle.ManipulationDelta(null, {
      Position: { X: 14, Y: 5 },
      Cumulative: { Translation: { X: 10, Y: 0 } },
    })
    handle.ManipulationCompleted(null, {
      Position: { X: 24, Y: 5 },
      Cumulative: { Translation: { X: 20, Y: 0 } },
    })
    expect(seen).toEqual([
      true,
      false,
      { phase: 'start', x: 4, y: 5, dx: 0, dy: 0 },
      { phase: 'move', x: 14, y: 5, dx: 10, dy: 0 },
      { phase: 'end', x: 24, y: 5, dx: 20, dy: 0 },
    ])

    seen.length = 0
    const stepper = find('stepper').native
    host.root.native.PreviewKeyDown(null, { Key: 16 })
    const right = { Key: 39, Handled: false }
    const left = { Key: 37, Handled: false }
    stepper.KeyDown(null, right)
    stepper.KeyDown(null, left)
    expect(seen).toEqual([
      { key: 'ArrowRight', shift: true, mod: false, alt: false },
      { key: 'ArrowLeft', shift: true, mod: false, alt: false },
    ])
    expect([right.Handled, left.Handled]).toEqual([true, false])
    expect([65, 49, 116, 13].map(keyName)).toEqual(['a', '1', 'F5', 'Enter'])

    seen.length = 0
    host.backend.scrollTo(find('list'), 0, 120)
    expect(host.backend.scrollOffset(find('list'))).toEqual({ x: 0, y: 120 })
    host.backend.scrollTo(find('list'), 0, 40, true)
    expect(seen).toEqual([
      { x: 0, y: 120 },
      { x: 0, y: 40 },
    ])

    await settle()
    expect(files).toEqual(['C:\\pictures\\cover-640x320.png', 'C:\\pictures\\none.png'])
    // XAML reports the picture once it has decoded the stream it was given.
    expect(loaded).toHaveLength(2)
    expect(loaded).toEqual(expect.arrayContaining(['error', { width: 640, height: 320 }]))
    // The picture takes the width of the column and the height its own size implies.
    expect(find('local').native.Height).toBe(200)
    const web = find('web').state.image
    expect(web.Source.UriSource.value).toBe('https://example.com/a.png')
    expect(web.Stretch).toBe(2)

    app.unmount()
    expect(stepper.KeyDown).toBeNull()
    expect(handle.PointerEntered).toBeNull()
  })

  it('passes the check that runs on a Windows machine', async () => {
    const report = await run({ output: 'C:/app', runtime: winrt, capture: '' })
    expect(report.failures).toEqual([])
    expect(report.checks.length).toBeGreaterThanOrEqual(11)
  }, 120_000)

  it('follows the theme, a dismissed alert and the end of the app', async () => {
    const { host, app, find } = await gallery()
    const root = host.root.native
    expect(root.RequestedTheme).toBe(1)
    const before = find('title').native.Foreground.Color
    system(true)
    await settle()
    // The app pinned the light appearance, so the system does not move it.
    expect(root.RequestedTheme).toBe(1)
    expect(find('title').native.Foreground.Color).toEqual(before)

    const dismiss = [...host.nodes].find((node) => node.props.label === 'Dismiss message')!
    dismiss.native.Click()
    await settle()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(host.find('alert')).toBeUndefined()

    const primary = find('primary').native
    app.unmount()
    host.close()
    expect(root.Children.items).toEqual([])
    expect(primary.Click).toBeNull()
    expect(root.PreviewKeyDown).toBeNull()
  })
})
