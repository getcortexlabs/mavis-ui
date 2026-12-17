import type strict from 'node:assert/strict'
import { quietAssert } from './quiet-assert'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'
import { defineComponent, h, nextTick } from 'vue'
import {
  createDesktopApp,
  createMavis,
  mavis,
  midnight,
  useMavisTheme,
  type MavisThemeContext,
  type NativeNode,
} from '../../packages/desktop/src/index'
import { createHost } from '../../packages/desktop/src/windows'
import { Gallery } from './gallery'
import type { XamlContext } from './sections/context'
import * as charts from './sections/charts'
import * as choices from './sections/choices'
import * as dates from './sections/dates'
import * as feedback from './sections/feedback'
import * as fields from './sections/fields'
import * as lists from './sections/lists'
import * as media from './sections/media'
import * as motion from './sections/motion'
import * as replaced from './sections/replaced'
import * as navigation from './sections/navigation'
import * as overlays from './sections/overlays'
import * as regions from './sections/regions'
import * as structure from './sections/structure'

const assert: typeof strict = quietAssert()

/**
 * The gallery through real XAML. Every check runs even after one fails, so a single run on a
 * Windows machine says everything that is wrong.
 */
export async function run(options: { output: string; runtime: any; capture: string }) {
  const { Windows, toPromise, awaitWithPump } = options.runtime
  const Xaml = Windows.UI.Xaml
  const checks: string[] = []
  const failures: string[] = []
  async function check(name: string, body: () => unknown) {
    try {
      await body()
      checks.push(name)
      console.log(
        `XAML: ${name} (${Math.round(process.memoryUsage().rss / 1048576)} MB, ${host.nodes.size} nodes)`,
      )
    } catch (error) {
      failures.push(`${name}: ${error instanceof Error ? error.message : String(error)}`)
      console.error(
        `XAML failed: ${name} (${Math.round(process.memoryUsage().rss / 1048576)} MB, ${host.nodes.size} nodes)\n${error instanceof Error ? error.stack : error}`,
      )
    }
  }
  const host = createHost({
    title: 'Mavis gallery',
    // The window has to fit the screen of a hosted runner to be photographed whole.
    width: 900,
    height: 640,
    fonts: join(options.output, 'fonts'),
  })
  let theme!: MavisThemeContext
  const app = createDesktopApp(
    host,
    defineComponent(() => {
      theme = useMavisTheme()
      return () => h(Gallery)
    }),
  )
  app.use(createMavis({ host, theme: mavis, darkTheme: midnight, appearance: 'light' }))
  app.mount(host.root)
  host.show()
  const settle = async () => {
    await nextTick()
    await delay(250)
  }
  await settle()
  const find = (id: string) => {
    const node = host.find(id)
    assert.ok(node, `Missing ${id}`)
    return node
  }
  const labelled = (label: string) => {
    const node = [...host.nodes].find((entry) => entry.props.label === label)
    assert.ok(node, `Missing ${label}`)
    return node
  }
  const caption = (node: NativeNode) =>
    String(node.children.find((child) => child.kind === 'text' && !child.props.icon)!.native.Text)
  const click = async (node: NativeNode) => {
    const peers = Xaml.Automation.Peers
    const type = node.state?.choice
    const peer = new peers[(type ?? 'Button') + 'AutomationPeer'](node.native)
    if (type === 'CheckBox') peer.GetPattern(peers.PatternInterface.Toggle).Toggle()
    else if (type === 'RadioButton') peer.GetPattern(peers.PatternInterface.SelectionItem).Select()
    else peer.GetPattern(peers.PatternInterface.Invoke).Invoke()
    await settle()
  }
  const pointer = () => String(find('pointer').native.Text)
  const waitFor = async (expected: string) => {
    for (let attempt = 0; attempt < 60 && pointer() !== expected; attempt++) await delay(100)
    assert.equal(pointer(), expected)
  }
  const picture = async (name: string, background: string) => {
    if (!options.capture) return ''
    const bitmap = new Xaml.Media.Imaging.RenderTargetBitmap()
    await awaitWithPump(toPromise(bitmap.RenderAsync(host.root.native)), 10000)
    await delay(250)
    const file = join(options.output, `${name}.png`)
    await promisify(execFile)('pwsh', [
      '-NoProfile',
      '-File',
      options.capture,
      '-WindowHandle',
      String(host.window.hwnd),
      '-Output',
      file,
      '-ExpectedBackground',
      background,
    ])
    return file
  }

  await check('Text takes its variant from the theme', () => {
    const title = find('title').native
    assert.equal(String(title.Text), 'Mavis on the desktop')
    assert.equal(Number(title.FontSize), mavis.typography.title.fontSize)
    assert.ok(Number(title.ActualWidth) > 0)
  })
  await check('Elements take the frames the layout gave them', () => {
    for (const id of ['header', 'primary', 'card', 'wide', 'name', 'brand-card']) {
      const node = find(id)
      const frame = node.applied!
      assert.ok(
        Math.abs(Number(node.native.ActualWidth) - frame.width) <= 1 &&
          Math.abs(Number(node.native.ActualHeight) - frame.height) <= 1,
        `${id} is ${node.native.ActualWidth}x${node.native.ActualHeight}, laid out as ${frame.width}x${frame.height}`,
      )
    }
    const primary = find('primary')
    assert.equal(primary.applied!.height, mavis.control.md.height)
  })
  await check('Icons are glyphs of the bundled font', () => {
    const icon = find('ghost').children.find((child) => child.props.icon)!
    console.log(`XAML icon font: ${host.iconFont}`)
    // A glyph of the icon font is as wide as its size; a missing one falls back to a narrow box.
    if (options.capture)
      assert.ok(
        Math.abs(Number(icon.native.ActualWidth) - Number(icon.props.fontSize)) <= 1,
        `The icon is ${icon.native.ActualWidth} wide at size ${icon.props.fontSize}, through ${host.iconFont}`,
      )
  })
  await check('A multiline input keeps every line it is given', () => {
    assert.equal(String(find('notes').state.editor.Text), 'First line\rSecond line')
    assert.equal(find('notes').state.read(), 'First line\nSecond line')
  })
  await check('A click runs the handler', async () => {
    await click(find('primary'))
    assert.equal(caption(find('primary')), 'Saved 1')
    assert.equal(Boolean(find('disabled').native.IsEnabled), false)
  })
  await check('Inputs edit the model and swap the editor for a secure one', async () => {
    const name = find('name')
    name.state.editor.Text = 'Grace Hopper'
    await settle()
    assert.equal(name.props.value, 'Grace Hopper')
    const password = find('password')
    assert.equal(password.state.secure, true)
    assert.equal(String(password.state.editor.Password), 'secret')
    await click(labelled('Show password'))
    assert.equal(password.state.secure, false)
    assert.equal(String(password.state.editor.Text), 'secret')
  })
  await check('A picture loads from a file and takes the height of its ratio', async () => {
    await waitFor('loaded 1x1')
    const shown = find('picture')
    assert.equal(shown.applied!.height, Math.round(shown.applied!.width / 4))
  })
  await check('A view has a tooltip and listens for a drag', () => {
    const handle = find('handle').native
    assert.equal(String(Xaml.Controls.ToolTipService.GetToolTip(handle)), 'Drag to resize')
    const modes = Xaml.Input.ManipulationModes
    assert.equal(Number(handle.ManipulationMode), modes.TranslateX | modes.TranslateY)
  })
  await check('A scrolling view reports its offset and moves to one', async () => {
    const strip = find('strip')
    host.backend.scrollTo(strip, 0, 60)
    await settle()
    assert.deepEqual(host.backend.scrollOffset(strip), { x: 0, y: 60 })
    await waitFor('scrolled 60')
  })
  await check('A shape draws path data in its view box, and a view paints a gradient', () => {
    const triangle = find('triangle')
    const figures = triangle.state.path.Data.Figures
    assert.equal(Number(figures.Size), 1)
    const figure = figures.GetAt(0)
    assert.equal(figure.IsClosed, true)
    assert.deepEqual([Number(figure.StartPoint.X), Number(figure.StartPoint.Y)], [0, 0])
    assert.equal(Number(figure.Segments.Size), 2)
    const corner = figure.Segments.GetAt(0).Point
    // The view box of 10 is drawn 40 wide.
    assert.deepEqual([Number(corner.X), Number(corner.Y)], [40, 0])
    assert.equal(Number(triangle.state.path.Fill.Color.R), 255)
    const ring = find('ring').state.path
    assert.equal(Number(ring.StrokeThickness), 4)
    assert.equal(Number(ring.StrokeDashArray.Size), 2)
    // Dashes are counted in stroke widths: 4 and 2 points at a width of 4.
    assert.equal(Number(ring.StrokeDashArray.GetAt(0)), 1)
    assert.equal(ring.StrokeStartLineCap, Xaml.Media.PenLineCap.Round)
    const fill = find('fade').state.decoration.Background
    assert.equal(Number(fill.GradientStops.Size), 2)
    assert.deepEqual([Number(fill.StartPoint.X), Number(fill.EndPoint.X)], [0, 1])
    assert.equal(Number(fill.GradientStops.GetAt(1).Color.B), 255)
  })
  await check('A scope takes the keyboard and gives it back', async () => {
    assert.equal(find('scope-skipped').native.IsTabStop, false)
    host.backend.focus(find('stepper'))
    await settle()
    assert.equal(host.backend.focused(), find('stepper'))
    const release = host.focusScope(find('scope'))
    await settle()
    assert.equal(host.backend.focused(), find('scope-first'))
    assert.deepEqual(
      host.tabStops(find('scope')).map((node) => node.props.identifier),
      ['scope-first', 'scope-field', 'scope-last'],
    )
    release()
    await settle()
    assert.equal(host.backend.focused(), find('stepper'))
  })
  await check('The window takes a title and commands', () => {
    host.backend.title('Mavis gallery')
    const remove = host.backend.menu('View', [{ label: 'Reload', shortcut: 'mod+r', action() {} }])
    remove()
  })
  // What the runtime projects decides how menus, pickers and dropped files can be built. This
  // reports and never fails: the model of the test suite has none of these.
  if (options.capture) {
    const seen: Record<string, unknown> = {}
    const attempt = (name: string, body: () => unknown) => {
      try {
        seen[name] = body()
      } catch (error) {
        seen[name] = `error: ${error instanceof Error ? error.message : String(error)}`
      }
    }
    const members = (value: any) => {
      const names = new Set<string>()
      for (
        let current = value;
        current && current !== Object.prototype;
        current = Object.getPrototypeOf(current)
      )
        for (const name of Object.getOwnPropertyNames(current)) names.add(name)
      return [...names].filter((name) => name !== 'constructor').slice(0, 40)
    }
    attempt('vectorView', () => {
      const list = Windows.Globalization.ApplicationLanguages.Languages
      return {
        size: list.Size,
        length: list.length,
        first: typeof list.GetAt === 'function' ? list.GetAt(0) : undefined,
        iterable: typeof list[Symbol.iterator],
        array: Array.isArray(list),
        members: members(list),
      }
    })
    attempt('menuFlyout', () => {
      const menu = new Xaml.Controls.MenuFlyout()
      const item = new Xaml.Controls.MenuFlyoutItem()
      item.Text = 'Probe'
      const items = menu.Items
      const before = items.Size
      const append = typeof items.Append
      if (append === 'function') items.Append(item)
      return { append, before, after: items.Size, members: members(items) }
    })
    attempt('filePicker', () => {
      const picker = new Windows.Storage.Pickers.FileOpenPicker()
      const filter = picker.FileTypeFilter
      const append = typeof filter.Append
      if (append === 'function') filter.Append('*')
      return { append, size: filter.Size, members: members(picker) }
    })
    attempt('drop', () => {
      const target = new Xaml.Controls.Grid()
      target.AllowDrop = true
      return {
        allowDrop: target.AllowDrop,
        operation: Windows.ApplicationModel.DataTransfer.DataPackageOperation.Copy,
      }
    })
    attempt('popup', () => {
      const popup = new Xaml.Controls.Primitives.Popup()
      return { isOpen: popup.IsOpen, members: members(popup).slice(0, 12) }
    })
    attempt('slider', () => {
      const slider = new Xaml.Controls.Slider()
      slider.Maximum = 10
      slider.Value = 4
      return { value: slider.Value }
    })
    attempt('checkBox', () => {
      const box = new Xaml.Controls.CheckBox()
      box.IsChecked = true
      return { checked: box.IsChecked, type: typeof box.IsChecked }
    })
    attempt('toggle', () => {
      const toggle = new Xaml.Controls.ToggleSwitch()
      toggle.IsOn = true
      return { on: toggle.IsOn }
    })
    attempt('comboBox', () => {
      const combo = new Xaml.Controls.ComboBox()
      const append = typeof combo.Items.Append
      if (append === 'function') combo.Items.Append('One')
      return { append, size: combo.Items.Size }
    })
    const namespace = 'xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"'
    attempt('pathMarkup', () => {
      const path = Xaml.Markup.XamlReader.Load(
        `<Path ${namespace} Data="M0,0 L10,10 C12,12 14,14 16,16 Z" Stroke="Red" StrokeThickness="2"/>`,
      )
      const bounds = path.Data.Bounds
      path.Data.Transform = new Xaml.Media.ScaleTransform()
      path.Data.Transform.ScaleX = 2
      return {
        type: String(path),
        data: String(path.Data),
        bounds: [bounds.X, bounds.Y, bounds.Width, bounds.Height],
        scaled: path.Data.Transform.ScaleX,
      }
    })
    attempt('pathCode', () => {
      const geometry = new Xaml.Media.PathGeometry()
      const figure = new Xaml.Media.PathFigure()
      const segment = new Xaml.Media.LineSegment()
      segment.Point = { X: 10, Y: 10 }
      const figures = typeof geometry.Figures.Append
      const segments = typeof figure.Segments.Append
      if (segments === 'function') figure.Segments.Append(segment)
      if (figures === 'function') geometry.Figures.Append(figure)
      const shape = new Xaml.Shapes.Path()
      shape.Data = geometry
      return { figures, segments, size: geometry.Figures.Size }
    })
    attempt('polyline', () => {
      const line = new Xaml.Shapes.Polyline()
      const append = typeof line.Points.Append
      if (append === 'function') line.Points.Append({ X: 1, Y: 2 })
      return { append, size: line.Points.Size }
    })
    attempt('ellipse', () => {
      const ellipse = new Xaml.Shapes.Ellipse()
      ellipse.StrokeDashArray = undefined
      return { type: String(ellipse), dash: typeof ellipse.StrokeDashArray?.Append }
    })
    attempt('gradientCode', () => {
      const brush = new Xaml.Media.LinearGradientBrush()
      const stop = new Xaml.Media.GradientStop()
      stop.Offset = 0.5
      const append = typeof brush.GradientStops.Append
      if (append === 'function') brush.GradientStops.Append(stop)
      return { append, size: brush.GradientStops.Size }
    })
    attempt('gradientMarkup', () => {
      const brush = Xaml.Markup.XamlReader.Load(
        `<LinearGradientBrush ${namespace} StartPoint="0,0" EndPoint="1,1"><GradientStop Color="#FF0000" Offset="0"/><GradientStop Color="#0000FF" Offset="1"/></LinearGradientBrush>`,
      )
      const grid = new Xaml.Controls.Grid()
      grid.Background = brush
      return { type: String(brush), stops: brush.GradientStops.Size }
    })
    attempt('composition', () => {
      const element = find('brand-card').native
      const visual = Xaml.Hosting.ElementCompositionPreview.GetElementVisual(element)
      const compositor = visual.Compositor
      const shadow = compositor.CreateDropShadow()
      shadow.BlurRadius = 12
      const sprite = compositor.CreateSpriteVisual()
      sprite.Shadow = shadow
      Xaml.Hosting.ElementCompositionPreview.SetElementChildVisual(element, sprite)
      Xaml.Hosting.ElementCompositionPreview.SetElementChildVisual(element, null)
      return { shadow: String(shadow), blur: shadow.BlurRadius }
    })
    attempt('clip', () => {
      const geometry = new Xaml.Media.RectangleGeometry()
      geometry.Rect = { X: 0, Y: 0, Width: 10, Height: 10 }
      const grid = new Xaml.Controls.Grid()
      grid.Clip = geometry
      return { clip: String(grid.Clip), width: grid.Clip.Rect.Width }
    })
    attempt('dates', () => ({
      calendar: String(new Xaml.Controls.CalendarView()),
      date: String(new Xaml.Controls.CalendarDatePicker()),
      time: String(new Xaml.Controls.TimePicker()),
    }))
    attempt('transforms', () => {
      const grid = new Xaml.Controls.Grid()
      const rotate = new Xaml.Media.RotateTransform()
      rotate.Angle = 45
      grid.RenderTransform = rotate
      grid.RenderTransformOrigin = { X: 0.5, Y: 0.5 }
      return { angle: grid.RenderTransform.Angle }
    })
    attempt('runtime', () => ({
      keys: Object.keys(options.runtime),
      native: Object.keys(options.runtime.native ?? {}).slice(0, 60),
      interop: Object.keys(options.runtime.interop ?? {}),
    }))
    attempt('focus', () => ({
      focused: String(Xaml.Input.FocusManager.GetFocusedElement?.()),
      first: find('scope-first').native.Focus(Xaml.FocusState.Programmatic),
    }))
    console.log(`XAML probe: ${JSON.stringify(seen)}`)
  }
  await check('A scoped project theme reaches the elements', () => {
    assert.equal(Number(find('brand-title').native.FontSize), 30)
    assert.equal(Number(find('brand-action').native.CornerRadius.TopLeft), 6)
  })
  const context: XamlContext = {
    Windows,
    Xaml,
    assert,
    host,
    find,
    labelled,
    caption,
    click,
    settle,
    delay,
    check,
  }
  const families = [
    structure,
    media,
    feedback,
    overlays,
    choices,
    fields,
    navigation,
    lists,
    dates,
    charts,
    replaced,
    motion,
    regions,
  ]
  for (const family of families) {
    console.log(
      `XAML family ${families.indexOf(family) + 1}/${families.length}, ${Math.round(process.memoryUsage().rss / 1048576)} MB`,
    )
    try {
      await family.xaml(context)
    } catch (error) {
      failures.push(
        `family ${families.indexOf(family) + 1}: ${error instanceof Error ? error.message : String(error)}`,
      )
      console.error(`XAML family failed\n${error instanceof Error ? error.stack : error}`)
    }
  }
  let light = ''
  let dark = ''
  await check('The window is drawn in the light theme', async () => {
    light = await picture('gallery-light', mavis.colors.background)
  })
  await check('The window follows the appearance the application selects', async () => {
    theme.setAppearance('dark')
    await settle()
    assert.equal(host.root.native.RequestedTheme, Xaml.ElementTheme.Dark)
    dark = await picture('gallery-dark', midnight.colors.background)
    theme.setAppearance('light')
    await settle()
  })
  await check('A reveal rests where it entered and leaves with its alert', async () => {
    // Read from the values the driver animated, as the window presents them.
    host.setReducedMotion(false)
    const reveal = find('reveal').native
    // An element XAML has not been given an opacity presents 1.
    assert.equal(Number(reveal.Opacity ?? 1), 1)
    assert.equal(Number(reveal.RenderTransform?.TranslateY ?? 0), 0)
    await click(labelled('Dismiss message'))
    for (let attempt = 0; attempt < 40 && host.find('reveal'); attempt++) await delay(50)
    assert.equal(host.find('reveal'), undefined)
    assert.equal(host.find('alert'), undefined)
  })
  await check('Unmounting releases every element', async () => {
    app.unmount()
    await settle()
    // The overlay of the host stays with the window once something has used it, empty.
    const kept = host.root.children.filter((node) => node.pinned)
    assert.equal(Number(host.root.native.Children.Size), kept.length)
    for (const node of kept) {
      assert.equal(node.children.length, 0)
      assert.equal(Number(node.state.content.Children.Size), 0)
    }
  })
  host.close()
  return { checks, failures, picture: light, dark }
}
