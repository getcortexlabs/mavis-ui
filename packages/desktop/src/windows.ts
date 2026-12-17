import runtime from '@nativescript/windows-napi'
import { windowsMotion, pointerSource } from '@rafaelaugusto/jolt/windows'
import { registerMotion } from './motion-scroll.js'
import { createDesktopHost, type DesktopHost } from './host.js'
import { localImage, measureImage } from './image.js'
import {
  gradientEnds,
  type Backend,
  type DragEvent,
  type FileRequest,
  type Gradient,
  type KeyEvent,
  type MenuCommand,
  type NativeNode,
} from './node.js'
import { fitPath, parsePath, readViewBox } from './path.js'

const weights: Record<string, string> = {
  '100': 'Thin',
  '200': 'ExtraLight',
  '300': 'Light',
  '400': 'Normal',
  normal: 'Normal',
  '500': 'Medium',
  '600': 'SemiBold',
  '700': 'Bold',
  bold: 'Bold',
  '800': 'ExtraBold',
  '900': 'Black',
}

function channels(value: string) {
  const match = /rgba?\(([^)]+)\)/.exec(value)
  if (match) {
    const [red = 0, green = 0, blue = 0, alpha = 1] = match[1]!
      .split(/[,/\s]+/)
      .filter(Boolean)
      .map((part) => (part.endsWith('%') ? Number.parseFloat(part) / 100 : Number(part)))
    return [Math.round(alpha * 255), red, green, blue] as const
  }
  const hex = value.replace('#', '')
  const full = hex.length <= 4 ? [...hex].map((digit) => digit + digit).join('') : hex
  const channel = (index: number) => Number.parseInt(full.slice(index, index + 2), 16)
  return [full.length === 8 ? channel(6) : 255, channel(0), channel(2), channel(4)] as const
}

export interface Shortcut {
  code: number
  control: boolean
  shift: boolean
  alt: boolean
}
const named: Record<string, number> = {
  enter: 13,
  return: 13,
  escape: 27,
  esc: 27,
  space: 32,
  tab: 9,
}

/** `mod+shift+k`, `f5`, `enter` as a virtual key code and its modifiers: mod is Control. */
export function parseShortcut(value: unknown): Shortcut | undefined {
  if (typeof value !== 'string' || !value) return undefined
  const shortcut = { code: 0, control: false, shift: false, alt: false }
  for (const part of value.toLowerCase().split('+')) {
    if (part === 'mod' || part === 'ctrl' || part === 'control') shortcut.control = true
    else if (part === 'shift') shortcut.shift = true
    else if (part === 'alt' || part === 'option') shortcut.alt = true
    else if (part in named) shortcut.code = named[part]!
    else if (/^f\d{1,2}$/.test(part)) shortcut.code = 111 + Number(part.slice(1))
    else if (/^[a-z0-9]$/.test(part)) shortcut.code = part.toUpperCase().charCodeAt(0)
  }
  return shortcut.code ? shortcut : undefined
}
const keyNames: Record<number, string> = {
  8: 'Backspace',
  9: 'Tab',
  13: 'Enter',
  27: 'Escape',
  32: ' ',
  33: 'PageUp',
  34: 'PageDown',
  35: 'End',
  36: 'Home',
  37: 'ArrowLeft',
  38: 'ArrowUp',
  39: 'ArrowRight',
  40: 'ArrowDown',
  46: 'Delete',
}
/** The `KeyboardEvent.key` name of a virtual key code. */
export function keyName(code: number) {
  if (keyNames[code]) return keyNames[code]!
  if ((code >= 48 && code <= 57) || (code >= 65 && code <= 90))
    return String.fromCharCode(code).toLowerCase()
  if (code >= 112 && code <= 123) return `F${code - 111}`
  return ''
}
/** Control, Shift and Menu arrive as the generic key or as their left and right variants. */
export function modifierOf(code: number) {
  if (code === 17 || code === 162 || code === 163) return 'control' as const
  if (code === 16 || code === 160 || code === 161) return 'shift' as const
  if (code === 18 || code === 164 || code === 165) return 'alt' as const
  return undefined
}

/**
 * The ways a font file can be named to XAML, most likely first. An application address starts at
 * the folder of the executable, so a font kept elsewhere is copied beside it.
 */
export function fontAddresses(
  folder: string,
  system: {
    platform: string
    execPath: string
    path: {
      dirname(path: string): string
      relative(from: string, to: string): string
      join(...parts: string[]): string
      isAbsolute(path: string): boolean
      resolve(path: string): string
    }
    copy(from: string, to: string): void
  },
) {
  const plain = `${folder.replace(/\\/g, '/')}/lucide.ttf#lucide`
  if (system.platform !== 'win32') return [plain]
  const { path } = system
  const home = path.dirname(system.execPath)
  let relative = path.relative(home, path.resolve(folder))
  if (relative.startsWith('..') || path.isAbsolute(relative))
    try {
      system.copy(path.join(folder, 'lucide.ttf'), path.join(home, 'mavis-fonts', 'lucide.ttf'))
      relative = 'mavis-fonts'
    } catch {
      relative = ''
    }
  return [
    ...(relative ? [`ms-appx:///${relative.replace(/\\/g, '/')}/lucide.ttf#lucide`] : []),
    `file:///${plain}`,
    plain,
    plain.replace(/\//g, '\\'),
  ]
}

/**
 * The script that shows the file dialog of the system. XAML's own picker needs a window handle
 * this runtime cannot give it, so the dialog comes from PowerShell, owned by the window.
 */
export function fileDialogScript(request: FileRequest, hwnd: number) {
  const patterns = request.accept.flatMap((accept) =>
    accept.startsWith('.')
      ? [`*${accept}`]
      : accept === 'image/*'
        ? ['*.png', '*.jpg', '*.jpeg', '*.gif', '*.webp', '*.bmp']
        : accept === 'audio/*'
          ? ['*.mp3', '*.wav', '*.m4a']
          : accept === 'video/*'
            ? ['*.mp4', '*.mov', '*.webm']
            : accept === 'application/pdf'
              ? ['*.pdf']
              : [],
  )
  // A type with no known extension leaves the dialog open: the selection checks what comes back.
  const narrowed = patterns.length > 0 && !patterns.some((pattern) => /['|]/.test(pattern))
  const filter = narrowed ? `Files|${patterns.join(';')}|All files|*.*` : 'All files|*.*'
  return [
    'Add-Type -AssemblyName System.Windows.Forms',
    '$dialog = New-Object System.Windows.Forms.OpenFileDialog',
    `$dialog.Multiselect = $${request.multiple}`,
    `$dialog.Filter = '${filter}'`,
    '$owner = New-Object System.Windows.Forms.NativeWindow',
    `$owner.AssignHandle([IntPtr]${Math.trunc(Number(hwnd)) || 0})`,
    "if ($dialog.ShowDialog($owner) -eq 'OK') { $dialog.FileNames | ForEach-Object { [Console]::Out.WriteLine($_) } }",
  ].join('; ')
}

export interface WindowsHostOptions {
  /** Replaces the dialog of the system for choosing files. */
  chooseFiles?: (request: FileRequest) => Promise<string[] | null>
  title?: string
  width?: number
  height?: number
  onClose?: () => void
  /** The folder that holds `lucide.ttf`; defaults to `fonts` beside the running bundle. */
  fonts?: string
}

export type WindowsHost = DesktopHost & {
  window: any
  /** The address the icon font was found at, once an icon has been drawn. */
  readonly iconFont: string | undefined
}

/** The XAML Islands host: native elements, text and controls behind the shared components. */
/** How far the pointer may move during a press that still counts as a tap. */
const slop = 4
/** Where a pointer event happened, in the coordinates of an element. */
function pointOf(event: any, element: unknown) {
  const at = event?.GetCurrentPoint?.(element)?.Position
  return at ? { x: Number(at.X), y: Number(at.Y) } : undefined
}

export function createHost(options: WindowsHostOptions = {}): WindowsHost {
  const { Windows, XamlWindow, native, toPromise } = runtime
  const Xaml = Windows.UI.Xaml
  const C = Xaml.Controls
  let radioId = 0
  const templates = new Map<string, unknown>()
  function choiceTemplate(type: string) {
    if (!templates.has(type)) {
      templates.set(
        type,
        Xaml.Markup.XamlReader.Load(
          `<ControlTemplate xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" TargetType="${type}"><ContentPresenter Content="{TemplateBinding Content}" HorizontalContentAlignment="Stretch" VerticalContentAlignment="Stretch" /></ControlTemplate>`,
        ),
      )
    }
    return templates.get(type)
  }
  function syncChoice(node: NativeNode) {
    if (!node.state?.choice) return
    const state = node.props.state
    node.native.IsChecked = state === 'mixed' ? null : state === 'checked' || state === 'selected'
  }
  const Automation = Xaml.Automation.AutomationProperties
  const { title = 'Mavis', width = 780, height = 620, onClose = () => {} } = options
  const fonts = (
    options.fonts ??
    decodeURIComponent(new URL('./fonts', import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, '')
  ).replace(/\\/g, '/')
  const window = new XamlWindow({ title, theme: 'light' })
  const canvas = new C.Canvas()
  window.content = canvas
  window.place({ width, height })
  const settings = new Windows.UI.ViewManagement.UISettings()
  let closed = false
  let timer: ReturnType<typeof setInterval> | undefined
  let focusedNode: NativeNode | null = null
  // Asked for before XAML loaded it; a late focus event of another element does not cancel it.
  let pendingFocus: NativeNode | null = null
  let keyFilter: ((event: KeyEvent) => boolean | void) | undefined
  const stale = new Set<NativeNode>()
  // XAML children are addressed by position, so each parent keeps the order it gave them.
  const owners = new WeakMap<NativeNode, NativeNode>()

  const tint = (value: string) => {
    const [alpha, red, green, blue] = value === 'transparent' ? [0, 0, 0, 0] : channels(value)
    return Windows.UI.ColorHelper.FromArgb(alpha, red, green, blue)
  }
  const brush = (value: string) => new Xaml.Media.SolidColorBrush(tint(value))
  const clear = () => brush('transparent')
  function gradientBrush(gradient: Gradient) {
    const result = new Xaml.Media.LinearGradientBrush()
    const { start, end } = gradientEnds(gradient.angle)
    result.StartPoint = { X: start.x, Y: start.y }
    result.EndPoint = { X: end.x, Y: end.y }
    const last = Math.max(1, gradient.colors.length - 1)
    gradient.colors.forEach((value, index) => {
      const stop = new Xaml.Media.GradientStop()
      stop.Color = tint(value)
      stop.Offset = gradient.stops?.[index] ?? index / last
      result.GradientStops.Append(stop)
    })
    return result
  }
  const caps: Record<string, string> = { butt: 'Flat', round: 'Round', square: 'Square' }
  const joins: Record<string, string> = { miter: 'Miter', round: 'Round', bevel: 'Bevel' }
  function drawShape(node: NativeNode) {
    const state = node.state
    const frame = node.applied
    if (!frame) return
    const props = node.props
    const commands = fitPath(
      state.commands,
      readViewBox(props.viewBox),
      frame.width,
      frame.height,
      Boolean(props.stretch),
    )
    const geometry = new Xaml.Media.PathGeometry()
    let figure: any
    let start = { X: 0, Y: 0 }
    const open = (at: { X: number; Y: number }) => {
      figure = new Xaml.Media.PathFigure()
      figure.StartPoint = at
      figure.IsFilled = true
      figure.IsClosed = false
      geometry.Figures.Append(figure)
    }
    for (const command of commands) {
      if (command[0] === 'M') {
        start = { X: command[1], Y: command[2] }
        open(start)
        continue
      }
      if (command[0] === 'Z') {
        if (figure) figure.IsClosed = true
        figure = undefined
        continue
      }
      // A segment after a close starts a new figure where the closed one began.
      if (!figure) open(start)
      if (command[0] === 'L') {
        const segment = new Xaml.Media.LineSegment()
        segment.Point = { X: command[1], Y: command[2] }
        figure.Segments.Append(segment)
      } else {
        const segment = new Xaml.Media.BezierSegment()
        segment.Point1 = { X: command[1], Y: command[2] }
        segment.Point2 = { X: command[3], Y: command[4] }
        segment.Point3 = { X: command[5], Y: command[6] }
        figure.Segments.Append(segment)
      }
    }
    state.path.Data = geometry
  }
  function dashOf(node: NativeNode) {
    const dash = node.props.dash
    const path = node.state.path
    if (!Array.isArray(dash) || !dash.length) {
      path.StrokeDashArray = null
      return
    }
    // XAML measures dashes in multiples of the stroke width.
    const width = Math.max(0.0001, Number(node.props.strokeWidth ?? 1))
    const lengths = new Xaml.Media.DoubleCollection()
    for (const length of dash) lengths.Append(Number(length) / width)
    path.StrokeDashArray = lengths
  }
  function shapeProperty(node: NativeNode, key: string, value: unknown) {
    const path = node.state.path
    if (key === 'path') {
      node.state.commands = value ? parsePath(String(value)) : []
      drawShape(node)
    } else if (key === 'viewBox' || key === 'stretch') drawShape(node)
    else if (key === 'fill') path.Fill = value ? brush(String(value)) : null
    else if (key === 'stroke') path.Stroke = value ? brush(String(value)) : null
    else if (key === 'strokeWidth') {
      path.StrokeThickness = Number(value ?? 1)
      dashOf(node)
    } else if (key === 'lineCap') {
      const cap = Xaml.Media.PenLineCap[caps[String(value)] ?? 'Flat']
      path.StrokeStartLineCap = path.StrokeEndLineCap = path.StrokeDashCap = cap
    } else if (key === 'lineJoin')
      path.StrokeLineJoin = Xaml.Media.PenLineJoin[joins[String(value)] ?? 'Miter']
    else if (key === 'dash') dashOf(node)
    else return false
    return true
  }
  const edges = (value: number) => ({ Left: value, Top: value, Right: value, Bottom: value })
  const corners = (value: number) => ({
    TopLeft: value,
    TopRight: value,
    BottomRight: value,
    BottomLeft: value,
  })
  const weight = (value: unknown) =>
    Windows.UI.Text.FontWeights[weights[String(value ?? '400')] ?? 'Normal']
  let iconFont: string | undefined
  /** An icon is as wide as it is tall: the address under which XAML measures it so is the font. */
  function iconFamily(glyph: string) {
    if (!iconFont) {
      const node = (globalThis as any).process
      const builtin = (name: string) => node?.getBuiltinModule?.(name)
      const fs = builtin('node:fs')
      const path = builtin('node:path')
      const candidates =
        fs && path
          ? fontAddresses(fonts, {
              platform: String(node.platform),
              execPath: String(node.execPath),
              path,
              copy(from, to) {
                fs.mkdirSync(path.dirname(to), { recursive: true })
                fs.copyFileSync(from, to)
              },
            })
          : [`${fonts}/lucide.ttf#lucide`]
      iconFont = candidates[0]!
      if (candidates.length > 1)
        for (const candidate of candidates) {
          const probe = new C.TextBlock()
          probe.FontFamily = new Xaml.Media.FontFamily(candidate)
          probe.FontSize = 100
          probe.Text = glyph
          probe.Measure({ Width: 1000, Height: 1000 })
          if (Math.abs(Number(probe.DesiredSize.Width) - 100) <= 1) {
            iconFont = candidate
            break
          }
        }
    }
    return new Xaml.Media.FontFamily(iconFont)
  }
  const family = (value: unknown, glyph = '') =>
    value === 'lucide'
      ? iconFamily(glyph)
      : value
        ? new Xaml.Media.FontFamily(String(value))
        : undefined

  /** A panel that draws nothing until it is given a background, a border or a radius. */
  function surface(state: any) {
    const grid = new C.Grid()
    state.content = new C.Canvas()
    grid.Children.Append(state.content)
    state.grid = grid
    state.order = []
    return grid
  }
  function decoration(node: NativeNode) {
    const state = node.state
    if (!state.decoration) {
      state.decoration = new C.Border()
      state.decoration.IsHitTestVisible = false
      state.grid.Children.InsertAt(0, state.decoration)
    }
    return state.decoration
  }
  function round(node: NativeNode) {
    const radius = node.state?.radius
    if (radius === undefined) return
    const frame = node.applied
    const limit = frame ? Math.min(frame.width, frame.height) / 2 : radius
    decoration(node).CornerRadius = corners(Math.min(radius, limit))
    if (node.kind === 'press') node.native.CornerRadius = corners(Math.min(radius, limit))
  }

  function paint(node: NativeNode, key: string, value: unknown) {
    const gradient = node.props.gradient as Gradient | undefined
    if (key === 'backgroundColor') {
      if (node.kind === 'scroll') node.native.Background = value ? brush(String(value)) : clear()
      // A gradient is painted over the colour, as on the Mac.
      else if (!gradient?.colors?.length)
        decoration(node).Background = value ? brush(String(value)) : clear()
    } else if (key === 'gradient') {
      const background = node.props.backgroundColor
      decoration(node).Background = gradient?.colors?.length
        ? gradientBrush(gradient)
        : background
          ? brush(String(background))
          : clear()
    } else if (key === 'radius') {
      node.state.radius = Number(value ?? 0)
      round(node)
    } else if (key === 'borderWidth') decoration(node).BorderThickness = edges(Number(value ?? 0))
    else if (key === 'borderColor')
      decoration(node).BorderBrush = value ? brush(String(value)) : clear()
    else if (key === 'opacity') node.native.Opacity = value === undefined ? 1 : Number(value)
    else if (key === 'passthrough') node.native.IsHitTestVisible = !value
    else if (key === 'shadow' || key === 'clip') return true
    else return false
    return true
  }

  function semantics(node: NativeNode, key: string, value: unknown) {
    const view = node.state?.editor ?? node.native
    if (key === 'identifier') Automation.SetAutomationId(view, String(value ?? ''))
    else if (key === 'label') Automation.SetName(view, String(value ?? ''))
    else if (key === 'accessibilityHidden')
      Automation.SetAccessibilityView(
        node.native,
        value
          ? Xaml.Automation.Peers.AccessibilityView.Raw
          : Xaml.Automation.Peers.AccessibilityView.Content,
      )
    else if (key === 'heading') {
      const level = Xaml.Automation.Peers.AutomationHeadingLevel
      if (value && level && Automation.SetHeadingLevel)
        Automation.SetHeadingLevel(node.native, level[`Level${Number(value)}`])
    } else if (key === 'hidden')
      node.native.Visibility = value ? Xaml.Visibility.Collapsed : Xaml.Visibility.Visible
    else if (key === 'state') syncChoice(node)
    else if (key === 'role') return true
    else return false
    return true
  }

  function refreshText(node: NativeNode) {
    const state = node.state
    if (!state.stale) return
    state.stale = false
    const props = node.props
    const view = node.native
    const size = Number(props.fontSize ?? 14)
    view.FontSize = size
    view.FontWeight = weight(props.fontWeight)
    const face = family(props.fontFamily, String(props.text ?? node.text ?? ''))
    if (face) view.FontFamily = face
    view.FontStyle = props.italic
      ? Windows.UI.Text.FontStyle.Italic
      : Windows.UI.Text.FontStyle.Normal
    view.Foreground = brush(String(props.color ?? '#000000'))
    view.TextAlignment =
      props.textAlign === 'center'
        ? Xaml.TextAlignment.Center
        : props.textAlign === 'right'
          ? Xaml.TextAlignment.Right
          : Xaml.TextAlignment.Left
    const lines = Number(props.maxLines ?? 0)
    view.TextWrapping = lines === 1 ? Xaml.TextWrapping.NoWrap : Xaml.TextWrapping.Wrap
    view.MaxLines = lines
    view.TextTrimming = lines ? Xaml.TextTrimming.CharacterEllipsis : Xaml.TextTrimming.None
    if (props.lineHeight && !props.icon) view.LineHeight = size * Number(props.lineHeight)
    view.CharacterSpacing = Math.round(Number(props.letterSpacing ?? 0) * 1000)
    view.IsTextSelectionEnabled = Boolean(props.selectable)
    if (Windows.UI.Text.TextDecorations)
      view.TextDecorations = props.underline
        ? Windows.UI.Text.TextDecorations.Underline
        : Windows.UI.Text.TextDecorations.None
    if (props.runs) {
      view.Inlines.Clear()
      for (const entry of JSON.parse(String(props.runs)) as Record<string, any>[]) {
        const run = new Xaml.Documents.Run()
        run.Text = String(entry.text)
        if (entry.weight) run.FontWeight = weight(entry.weight)
        if (entry.color) run.Foreground = brush(String(entry.color))
        if (entry.italic) run.FontStyle = Windows.UI.Text.FontStyle.Italic
        view.Inlines.Append(run)
      }
    } else view.Text = String(props.text ?? node.text ?? '')
  }

  function editorOf(node: NativeNode, secure: boolean) {
    const state = node.state
    const previous = state.editor
    const editor = secure ? new C.PasswordBox() : new C.TextBox()
    editor.BorderThickness = edges(0)
    editor.Padding = edges(0)
    editor.MinHeight = 0
    editor.MinWidth = 0
    editor.Background = clear()
    // XAML keeps a line break as a carriage return; the model keeps a line feed.
    const read = () => String(secure ? editor.Password : editor.Text).replace(/\r\n?/g, '\n')
    const changed = () => {
      if (state.updating || closed) return
      const limit = node.props.maxLength
      if (typeof limit === 'number' && read().length > limit) {
        state.updating = true
        try {
          if (secure) editor.Password = read().slice(0, limit)
          else editor.Text = read().slice(0, limit)
        } finally {
          state.updating = false
        }
      }
      node.props.onInput?.(read())
    }
    if (secure) editor.PasswordChanged = changed
    else editor.TextChanged = changed
    editor.KeyDown = (_sender: unknown, event: any) => {
      if (event.Key === Windows.System.VirtualKey.Enter && !node.props.multiline)
        node.props.onSubmit?.(read())
      if (event.Key === Windows.System.VirtualKey.Escape) node.props.onEscape?.()
    }
    // The editor moves the caret and the selection with these keys unless the component takes them.
    editor.PreviewKeyDown = (_sender: unknown, event: any) => {
      const key = pressedKey(event)
      if (key.key && node.props.onKey?.(key)) event.Handled = true
    }
    editor.GotFocus = () => {
      focusedNode = node
      node.props.onFocus?.()
    }
    editor.LostFocus = () => {
      if (focusedNode === node) focusedNode = null
      node.props.onBlur?.()
    }
    if (previous) {
      state.updating = true
      try {
        const text = String(state.secure ? previous.Password : previous.Text)
        if (secure) editor.Password = text
        else editor.Text = text
      } finally {
        state.updating = false
      }
      release(previous, state.secure)
      node.native.Children.Clear()
    }
    node.native.Children.Append(editor)
    state.editor = editor
    state.secure = secure
    state.read = read
    state.stale = true
  }
  function release(editor: any, secure: boolean) {
    if (secure) editor.PasswordChanged = null
    else editor.TextChanged = null
    editor.KeyDown = editor.PreviewKeyDown = editor.GotFocus = editor.LostFocus = null
  }

  function refreshInput(node: NativeNode) {
    const state = node.state
    if (!state.stale) return
    const props = node.props
    if (Boolean(props.secure) !== state.secure) editorOf(node, Boolean(props.secure))
    state.stale = false
    const editor = state.editor
    state.updating = true
    try {
      editor.FontSize = Number(props.fontSize ?? 14)
      editor.FontWeight = weight(props.fontWeight)
      editor.Foreground = brush(String(props.color ?? '#000000'))
      editor.PlaceholderText = String(props.placeholder ?? '')
      editor.IsEnabled = !props.disabled
      editor.MaxLength = typeof props.maxLength === 'number' ? props.maxLength : 0
      if (!state.secure) {
        editor.IsReadOnly = Boolean(props.readonly)
        editor.AcceptsReturn = Boolean(props.multiline)
        editor.TextWrapping = props.multiline ? Xaml.TextWrapping.Wrap : Xaml.TextWrapping.NoWrap
        if (props.autocorrect !== undefined) editor.IsSpellCheckEnabled = Boolean(props.autocorrect)
      }
      Automation.SetAutomationId(editor, String(props.identifier ?? ''))
      Automation.SetName(editor, String(props.label ?? ''))
      Automation.SetIsRequiredForForm(editor, Boolean(props.required))
      Automation.SetHelpText(editor, String(props.help ?? ''))
    } finally {
      state.updating = false
    }
  }

  /** A panel without a background is not under the pointer in XAML: give it a clear one. */
  function reachable(node: NativeNode) {
    if (node.kind === 'view' && !node.state.reachable) {
      node.state.reachable = true
      node.native.Background = clear()
    }
  }
  /** Tooltip and the listeners that need something installed on the element. */
  function pointing(node: NativeNode, key: string, value: unknown) {
    const view = node.native
    if (key === 'tooltip') {
      C.ToolTipService.SetToolTip(view, value ? String(value) : null)
      if (value) reachable(node)
    } else if (key === 'cursor' || key === 'hollow') return true
    else if (key === 'onHover') {
      view.PointerEntered = value ? () => node.props.onHover?.(true) : null
      view.PointerExited = value ? () => node.props.onHover?.(false) : null
      if (value) reachable(node)
    } else if (key === 'onDrag') {
      const modes = Xaml.Input.ManipulationModes
      const report = (phase: DragEvent['phase']) => (_sender: unknown, event: any) => {
        const moved = event.Cumulative?.Translation
        const at = event.Position
        node.props.onDrag?.({
          phase,
          x: Number(at?.X ?? 0),
          y: Number(at?.Y ?? 0),
          dx: Number(moved?.X ?? 0),
          dy: Number(moved?.Y ?? 0),
        })
      }
      view.ManipulationMode = value ? modes.TranslateX | modes.TranslateY : modes.System
      const start = report('start')
      view.ManipulationStarted = value
        ? (sender: unknown, event: any) => {
            // A press that became a drag is not a tap when it ends.
            if (node.state) node.state.moved = true
            start(sender, event)
          }
        : null
      view.ManipulationDelta = value ? report('move') : null
      view.ManipulationCompleted = value ? report('end') : null
      if (value) reachable(node)
    } else if (key === 'onTap') {
      // A pressable reports its tap with its click; a panel listens for the pointer itself.
      if (node.kind === 'press') return true
      view.PointerPressed = value
        ? (_sender: unknown, event: any) => {
            node.state.pressedAt = pointOf(event, view)
            node.state.moved = false
          }
        : null
      view.PointerReleased = value
        ? (_sender: unknown, event: any) => {
            const from = node.state?.pressedAt
            if (!from) return
            node.state.pressedAt = undefined
            const at = pointOf(event, view)
            if (at && !node.state.moved && Math.hypot(at.x - from.x, at.y - from.y) <= slop)
              node.props.onTap?.(at)
          }
        : null
      if (value) reachable(node)
    } else if (key === 'onKey') {
      if (node.kind !== 'press') return true
      view.KeyDown = value
        ? (_sender: unknown, event: any) => {
            const key = pressedKey(event)
            if (key.key && node.props.onKey?.(key)) event.Handled = true
          }
        : null
    } else if (key === 'onContext') {
      view.RightTapped = value
        ? (_sender: unknown, event: any) => {
            const at = event.GetPosition(view)
            node.props.onContext?.({ x: Number(at.X), y: Number(at.Y) })
            event.Handled = true
          }
        : null
      if (value) reachable(node)
    } else if (key === 'onDrop') {
      view.AllowDrop = Boolean(value)
      view.DragOver = value
        ? (_sender: unknown, event: any) => {
            event.AcceptedOperation =
              Windows.ApplicationModel.DataTransfer.DataPackageOperation.Copy
          }
        : null
      view.Drop = value
        ? (_sender: unknown, event: any) => {
            node.props.onDropHover?.(false)
            // The items are asked for while the drop is still being handled.
            toPromise(event.DataView.GetStorageItemsAsync())
              .then((items: any) => {
                const paths: string[] = []
                for (let index = 0; index < Number(items.Size); index++)
                  paths.push(String(items.GetAt(index).Path))
                if (paths.length && !closed) node.props.onDrop?.(paths)
              })
              .catch(() => {})
          }
        : null
      if (value) reachable(node)
    } else if (key === 'onDropHover') {
      view.DragEnter = value ? () => node.props.onDropHover?.(true) : null
      view.DragLeave = value ? () => node.props.onDropHover?.(false) : null
    } else if (key === 'onScroll') {
      if (node.kind !== 'scroll') return true
      view.ViewChanged = value ? () => node.props.onScroll?.(backend.scrollOffset(node)) : null
    } else return false
    return true
  }

  function paintImage(node: NativeNode, key: string, value: unknown) {
    const border = node.native
    if (key === 'backgroundColor') border.Background = value ? brush(String(value)) : clear()
    else if (key === 'radius') {
      node.state.radius = Number(value ?? 0)
      roundImage(node)
    } else if (key === 'borderWidth') border.BorderThickness = edges(Number(value ?? 0))
    else if (key === 'borderColor') border.BorderBrush = value ? brush(String(value)) : clear()
    else if (key === 'opacity') border.Opacity = value === undefined ? 1 : Number(value)
    else if (key === 'tooltip') C.ToolTipService.SetToolTip(border, value ? String(value) : null)
    else if (key === 'fit')
      node.state.image.Stretch =
        value === 'contain' ? Xaml.Media.Stretch.Uniform : Xaml.Media.Stretch.UniformToFill
    else if (key === 'source') loadImage(node, value)
  }
  function roundImage(node: NativeNode) {
    const radius = node.state?.radius
    if (radius === undefined) return
    const frame = node.applied
    const limit = frame ? Math.min(frame.width, frame.height) / 2 : radius
    node.native.CornerRadius = corners(Math.min(radius, limit))
  }
  function loadImage(node: NativeNode, value: unknown) {
    const state = node.state
    const token = ++state.token
    const current = () => !closed && node.state === state && state.token === token
    const failed = () => {
      if (current()) node.props.onError?.()
    }
    if (!value) {
      state.image.Source = null
      state.natural = undefined
      host.layout()
      return
    }
    const bitmap = new Xaml.Media.Imaging.BitmapImage()
    state.image.ImageOpened = () => {
      if (!current()) return
      state.natural = { width: Number(bitmap.PixelWidth), height: Number(bitmap.PixelHeight) }
      node.props.onLoad?.(state.natural)
      host.layout()
    }
    state.image.ImageFailed = failed
    const source = String(value)
    try {
      if (/^https?:/i.test(source)) {
        // XAML fetches and decodes a web address itself, away from the UI thread.
        bitmap.UriSource = new Windows.Foundation.Uri(source)
        state.image.Source = bitmap
        return
      }
    } catch {
      failed()
      return
    }
    // A file is read through a stream: XAML refuses plain file addresses.
    localImage(source)
      .then((path) =>
        toPromise(Windows.Storage.StorageFile.GetFileFromPathAsync(path.replace(/\//g, '\\'))),
      )
      .then((file: any) => toPromise(file.OpenAsync(Windows.Storage.FileAccessMode.Read)))
      .then((stream: any) => {
        if (!current()) return
        state.image.Source = bitmap
        return toPromise(bitmap.SetSourceAsync(stream))
      })
      .catch(failed)
  }

  // Shortcuts are matched here against key events from the root: the runtime does not project
  // the vector behind `KeyboardAccelerators`.
  const shortcuts = new Map<NativeNode, Shortcut>()
  const commands = new Set<{ shortcut: Shortcut; command: MenuCommand }>()
  const held = { control: false, shift: false, alt: false }
  const pressedKey = (event: any): KeyEvent => ({
    key: keyName(Number(event.Key)),
    shift: held.shift,
    mod: held.control,
    alt: held.alt,
  })
  const keyDown = (_sender: unknown, event: any) => {
    if (closed) return
    const code = Number(event.Key)
    const modifier = modifierOf(code)
    if (modifier) {
      held[modifier] = true
      return
    }
    const key = pressedKey(event)
    if (key.key && keyFilter?.(key)) {
      event.Handled = true
      return
    }
    const matches = (shortcut: Shortcut) =>
      shortcut.code === code &&
      shortcut.control === held.control &&
      shortcut.shift === held.shift &&
      shortcut.alt === held.alt
    for (const [node, shortcut] of shortcuts) {
      if (!matches(shortcut) || node.props.disabled) continue
      event.Handled = true
      node.props.onPress?.()
      return
    }
    for (const { shortcut, command } of commands) {
      if (!matches(shortcut) || command.disabled) continue
      event.Handled = true
      command.action()
      return
    }
  }
  const keyUp = (_sender: unknown, event: any) => {
    const modifier = modifierOf(Number(event.Key))
    if (modifier) held[modifier] = false
  }
  canvas.PreviewKeyDown = keyDown
  canvas.PreviewKeyUp = keyUp
  let visibility = () => {}
  // Hiding or showing the window changes which window is active; visibility is read once that has
  // happened.
  const activation = () => setTimeout(() => !closed && visibility())
  window.on('activate', activation)
  // A modifier released while another window has the keyboard never reports its key up.
  window.on('deactivate', () => {
    held.control = held.shift = held.alt = false
    activation()
  })

  let resized = () => {}
  const backend: Backend = {
    name: 'Windows',
    target: 'windows',
    root(node) {
      node.native = canvas
      node.state = { content: canvas, order: [] }
    },
    create(node, initial) {
      const kind = node.kind
      const state: any = (node.state = {})
      if (kind === 'text') {
        node.native = new C.TextBlock()
        state.stale = true
        node.measure = (available) => {
          refreshText(node)
          const view = node.native
          const bounded = Number.isFinite(available)
          view.Width = bounded ? Math.max(0, available) : Number.NaN
          view.Height = Number.NaN
          view.Measure({ Width: bounded ? Math.max(0, available) : 100000, Height: 100000 })
          const size = view.DesiredSize
          return {
            width: bounded ? Math.min(Math.ceil(size.Width), available) : Math.ceil(size.Width),
            height: Math.ceil(size.Height),
          }
        }
      } else if (kind === 'input') {
        node.native = new C.Grid()
        state.secure = undefined
        editorOf(node, false)
        node.measure = () => ({
          width: 120,
          height:
            Math.ceil(Number(node.props.fontSize ?? 14) * 1.45) * Number(node.props.rows ?? 1),
        })
      } else if (kind === 'press') {
        // Vue supplies the initial VNode props before patching fields individually.
        // Select the automation peer once. Only the template is shared across hosts.
        const role = initial?.role
        const radio = role === 'radio' || role === 'tab'
        const toggle =
          role === 'switch' || role === 'checkbox' || (role === 'button' && initial?.state != null)
        const view = radio ? new C.RadioButton() : toggle ? new C.CheckBox() : new C.Button()
        if (radio || toggle) {
          state.choice = radio ? 'RadioButton' : 'CheckBox'
          view.Template = choiceTemplate(state.choice)
          // The model owns the selection, including vetoes. Never let XAML
          // implicitly deselect a sibling in a different Mavis group.
          if (radio) view.GroupName = 'mavis-radio-' + ++radioId
          else view.IsThreeState = true
        }
        view.Padding = edges(0)
        view.BorderThickness = edges(0)
        view.MinWidth = 0
        view.MinHeight = 0
        view.Background = clear()
        view.HorizontalContentAlignment = Xaml.HorizontalAlignment.Stretch
        view.VerticalContentAlignment = Xaml.VerticalAlignment.Stretch
        view.Content = surface(state)
        // The button marks a press handled when it reaches it, so its content reports the press
        // first: a transparent fill makes all of it take the pointer. The button holds the
        // pointer until release, and loses it when the press ends or is cancelled.
        state.grid.Background = clear()
        state.grid.PointerPressed = (_sender: unknown, event: any) => {
          if (closed || node.props.disabled) return
          // Where the press began, for a click that ends as a tap.
          state.pressedAt = pointOf(event, view)
          state.moved = false
          node.props.onPressChange?.(true)
        }
        const lift = () => {
          if (closed) return
          node.props.onPressChange?.(false)
          // The click of a released press comes in the same input; one from the keyboard later.
          setTimeout(() => {
            if (node.state) node.state.pressedAt = undefined
          })
        }
        state.grid.PointerReleased = lift
        view.PointerCaptureLost = lift
        view.PointerCanceled = lift
        view.Click = () => {
          syncChoice(node)
          if (closed || node.props.disabled) return
          const at = state.pressedAt
          state.pressedAt = undefined
          if (at && !state.moved) node.props.onTap?.(at)
          node.props.onPress?.()
        }
        view.GotFocus = () => {
          focusedNode = node
          node.props.onFocus?.()
        }
        view.LostFocus = () => {
          if (focusedNode === node) focusedNode = null
          node.props.onBlur?.()
        }
        node.native = view
      } else if (kind === 'scroll') {
        const view = new C.ScrollViewer()
        view.VerticalScrollBarVisibility = C.ScrollBarVisibility.Disabled
        view.HorizontalScrollBarVisibility = C.ScrollBarVisibility.Disabled
        view.VerticalScrollMode = C.ScrollMode.Disabled
        view.HorizontalScrollMode = C.ScrollMode.Disabled
        state.content = new C.Canvas()
        state.order = []
        view.Content = state.content
        node.native = view
      } else if (kind === 'image') {
        const border = new C.Border()
        state.image = new C.Image()
        state.image.Stretch = Xaml.Media.Stretch.UniformToFill
        border.Child = state.image
        state.token = 0
        node.native = border
        node.measure = (available) => measureImage(node, available)
      } else if (kind === 'shape') {
        node.native = new C.Grid()
        state.grid = node.native
        state.path = new Xaml.Shapes.Path()
        state.commands = []
        node.native.Children.Append(state.path)
      } else if (kind === 'spinner') {
        const view = new C.ProgressRing()
        view.IsActive = true
        view.MinWidth = 0
        view.MinHeight = 0
        node.native = view
        node.measure = () => {
          const size = Number(node.props.size ?? 16)
          return { width: size, height: size }
        }
      } else node.native = surface(state)
    },
    apply(node, key, value) {
      if (closed) return
      if (key.startsWith('on')) {
        pointing(node, key, value)
        return
      }
      if (semantics(node, key, value)) {
        if (node.kind === 'input') {
          node.state.stale = true
          stale.add(node)
        }
        return
      }
      const kind = node.kind
      if (kind === 'text') {
        if (key === 'opacity') node.native.Opacity = value === undefined ? 1 : Number(value)
        else {
          node.state.stale = true
          stale.add(node)
        }
      } else if (kind === 'input') {
        const state = node.state
        // A single-line TextBox drops everything after the first line break it is given.
        const lines = () => {
          if (!state.secure) state.editor.AcceptsReturn = Boolean(node.props.multiline)
        }
        if (key === 'multiline') {
          lines()
          const kept = String(node.props.value ?? '')
          if (!state.secure && state.read() !== kept) {
            state.updating = true
            try {
              state.editor.Text = kept
            } finally {
              state.updating = false
            }
          }
          state.stale = true
          stale.add(node)
        } else if (key === 'value') {
          lines()
          const next = String(value ?? '')
          if (state.read() !== next) {
            state.updating = true
            try {
              if (state.secure) state.editor.Password = next
              else state.editor.Text = next
            } finally {
              state.updating = false
            }
          }
        } else if (key === 'opacity') node.native.Opacity = value === undefined ? 1 : Number(value)
        else {
          state.stale = true
          stale.add(node)
        }
      } else if (kind === 'image') paintImage(node, key, value)
      else if (kind === 'shape') {
        if (!shapeProperty(node, key, value) && !paint(node, key, value)) pointing(node, key, value)
      } else if (kind === 'spinner') {
        if (key === 'color' && value) node.native.Foreground = brush(String(value))
        else if (key === 'opacity') node.native.Opacity = value === undefined ? 1 : Number(value)
      } else if (!paint(node, key, value) && !pointing(node, key, value)) {
        if (kind === 'press') {
          if (key === 'disabled') node.native.IsEnabled = !value
          else if (key === 'focusable') node.native.IsTabStop = value !== false
          else if (key === 'shortcut') {
            const shortcut = parseShortcut(value)
            if (shortcut) shortcuts.set(node, shortcut)
            else shortcuts.delete(node)
          }
        } else if (kind === 'scroll' && key === 'scroll') {
          const view = node.native
          view.VerticalScrollMode = value === 'y' ? C.ScrollMode.Enabled : C.ScrollMode.Disabled
          view.VerticalScrollBarVisibility =
            value === 'y' ? C.ScrollBarVisibility.Auto : C.ScrollBarVisibility.Disabled
          view.HorizontalScrollMode = value === 'x' ? C.ScrollMode.Enabled : C.ScrollMode.Disabled
          view.HorizontalScrollBarVisibility =
            value === 'x' ? C.ScrollBarVisibility.Auto : C.ScrollBarVisibility.Disabled
        }
      }
    },
    insert(parent, child, before) {
      // A XAML element has one parent: leave the previous one before joining another.
      if (owners.has(child) && owners.get(child) !== parent) backend.remove(child)
      const { content, order } = parent.state as { content: any; order: NativeNode[] }
      const current = order.indexOf(child)
      if (current >= 0) {
        content.Children.RemoveAt(current)
        order.splice(current, 1)
      }
      const index = before ? order.indexOf(before) : -1
      if (index < 0) {
        content.Children.Append(child.native)
        order.push(child)
      } else {
        content.Children.InsertAt(index, child.native)
        order.splice(index, 0, child)
      }
      owners.set(child, parent)
    },
    remove(child) {
      const owner = owners.get(child)
      const order: NativeNode[] | undefined = owner?.state?.order
      const index = order?.indexOf(child) ?? -1
      owners.delete(child)
      if (index < 0) return
      owner!.state.content.Children.RemoveAt(index)
      order!.splice(index, 1)
    },
    frame(node) {
      const { x, y, width: w, height: h, contentWidth, contentHeight } = node.applied!
      const view = node.native
      if (node.kind === 'text') refreshText(node)
      else if (node.kind === 'input') refreshInput(node)
      else if (node.kind === 'scroll') {
        node.state.content.Width = contentWidth ?? w
        node.state.content.Height = contentHeight ?? h
      }
      C.Canvas.SetLeft(view, x)
      C.Canvas.SetTop(view, y)
      view.Width = w
      view.Height = h
      if (node.kind === 'image') roundImage(node)
      else round(node)
      if (node.kind === 'shape') drawShape(node)
    },
    release(node) {
      const state = node.state
      stale.delete(node)
      shortcuts.delete(node)
      if (focusedNode === node) focusedNode = null
      if (!state) return
      if (state.editor) release(state.editor, state.secure)
      if (node.kind === 'press')
        node.native.Click =
          node.native.KeyDown =
          node.native.GotFocus =
          node.native.LostFocus =
            null
      if (node.props.onContext) node.native.RightTapped = null
      if (node.props.onDrop) node.native.DragOver = node.native.Drop = null
      if (node.props.onDropHover) node.native.DragEnter = node.native.DragLeave = null
      if (node.kind === 'spinner') node.native.IsActive = false
      if (node.kind === 'scroll') node.native.ViewChanged = null
      if (node.kind === 'image') state.image.ImageOpened = state.image.ImageFailed = null
      if (node.props.onHover) node.native.PointerEntered = node.native.PointerExited = null
      if (node.props.onTap && node.kind !== 'press')
        node.native.PointerPressed = node.native.PointerReleased = null
      if (node.props.onDrag)
        node.native.ManipulationStarted =
          node.native.ManipulationDelta =
          node.native.ManipulationCompleted =
            null
      node.state = undefined
    },
    viewport: () => ({ width: canvas.ActualWidth || width, height: canvas.ActualHeight || height }),
    // The XAML host reports only whether it is shown; a minimized window still counts (#490).
    visible: () => !closed && window.visible,
    onVisibility(listener) {
      visibility = listener
    },
    insets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
    onResize(listener) {
      resized = listener
      canvas.SizeChanged = () => resized()
    },
    onClose(listener) {
      window.on('closed', listener)
    },
    appearance(dark, background) {
      if (closed) return
      canvas.RequestedTheme = dark ? Xaml.ElementTheme.Dark : Xaml.ElementTheme.Light
      canvas.Background = brush(background)
    },
    systemAppearance() {
      const tint = settings.GetColorValue(Windows.UI.ViewManagement.UIColorType.Background)
      return tint.R + tint.G + tint.B < 384 ? 'dark' : 'light'
    },
    onSystemAppearance(listener) {
      settings.ColorValuesChanged = () => listener(backend.systemAppearance())
      return () => {
        settings.ColorValuesChanged = null
      }
    },
    reducedMotion: () => !settings.AnimationsEnabled,
    pointerSource: (node) => pointerSource(node.native),
    motion: (node) => registerMotion(windowsMotion(node.native, Windows)),
    presented(node) {
      // The driver animates a composite transform, or one it groups with an earlier translation;
      // XAML reports the animated value of each part while a storyboard runs.
      const pose = { x: 0, y: 0, scaleX: 1, scaleY: 1 }
      const transform = node.native.RenderTransform
      const children = transform?.Children
      const parts = children
        ? Array.from({ length: Number(children.Size) }, (_, index) => children.GetAt(index))
        : [transform]
      const read = (part: any, key: string) => {
        try {
          const value = Number(part?.[key])
          return Number.isFinite(value) ? value : undefined
        } catch {
          return undefined
        }
      }
      for (const part of parts) {
        pose.x += read(part, 'TranslateX') ?? read(part, 'X') ?? 0
        pose.y += read(part, 'TranslateY') ?? read(part, 'Y') ?? 0
        pose.scaleX *= read(part, 'ScaleX') ?? 1
        pose.scaleY *= read(part, 'ScaleY') ?? 1
      }
      return pose
    },
    focus(node) {
      pendingFocus = null
      if (node) {
        const target = node.state?.editor ?? node.native
        // XAML reports the focus it gave after this turn; the next key may arrive before that.
        if (target.Focus(Xaml.FocusState.Programmatic)) focusedNode = node
        else if (target.IsLoaded === false) {
          // An element added in this turn is not loaded yet, and XAML refuses to focus it until
          // it is: the focus waits for it.
          focusedNode = node
          pendingFocus = node
          target.Loaded = () => {
            target.Loaded = null
            if (closed || pendingFocus !== node) return
            pendingFocus = null
            if (target.Focus(Xaml.FocusState.Programmatic)) focusedNode = node
          }
        }
      } else {
        focusedNode = null
        // XAML has no blur: taking the focused editor out of the tab order moves focus on.
        const focused = Xaml.Input.FocusManager.GetFocusedElement?.()
        if (focused && 'IsTabStop' in focused) {
          focused.IsTabStop = false
          focused.IsTabStop = true
        }
      }
    },
    focused: () => (closed ? null : focusedNode),
    onKey(listener) {
      keyFilter = listener
    },
    chooseFiles(request) {
      if (options.chooseFiles) return options.chooseFiles(request)
      const run = (globalThis as any).process?.getBuiltinModule?.('node:child_process')?.execFile
      if (!run || closed) return Promise.resolve(null)
      return new Promise((resolve) =>
        run(
          'powershell.exe',
          ['-NoProfile', '-STA', '-Command', fileDialogScript(request, Number(window.hwnd))],
          { encoding: 'utf8', windowsHide: true },
          (error: unknown, output: string) => {
            const paths = String(output ?? '')
              .split(/\r?\n/)
              .filter(Boolean)
            resolve(error || !paths.length ? null : paths)
          },
        ),
      )
    },
    title(text) {
      // The runtime documents this for the windows it draws itself; a XAML host may refuse it.
      try {
        native.setWindowTitle(window.hwnd, text)
      } catch {
        return
      }
    },
    // Windows has no menu bar in this host: a command is reached by its shortcut.
    menu(_name, list) {
      const added = list.flatMap((command) => {
        const shortcut = parseShortcut(command.shortcut)
        return shortcut ? [{ shortcut, command }] : []
      })
      for (const entry of added) commands.add(entry)
      return () => {
        for (const entry of added) commands.delete(entry)
      }
    },
    scrollOffset: (node) => ({
      x: Number(node.native.HorizontalOffset),
      y: Number(node.native.VerticalOffset),
    }),
    scrollTo(node, x, y, animated = false) {
      const view = node.native
      if (animated && !backend.reducedMotion())
        try {
          view.ChangeView(x, y, null, false)
          return
        } catch {
          // Without boxed numbers the offsets are set directly.
        }
      view.ScrollToHorizontalOffset(x)
      view.ScrollToVerticalOffset(y)
    },
    announce() {},
    open(url) {
      void Windows.System.Launcher.LaunchUriAsync(new Windows.Foundation.Uri(url))
    },
    show() {
      window.show()
      timer = setInterval(() => native.pumpMessages(), 8)
    },
    close() {
      window.close()
    },
    stop() {
      closed = true
      clearInterval(timer)
      canvas.SizeChanged = null
      canvas.PreviewKeyDown = canvas.PreviewKeyUp = null
      keyFilter = undefined
      shortcuts.clear()
      commands.clear()
      settings.ColorValuesChanged = null
    },
    afterLayout() {
      for (const node of stale) {
        if (!node.state) continue
        if (node.kind === 'text') refreshText(node)
        else refreshInput(node)
      }
      stale.clear()
    },
  }

  const host = createDesktopHost(backend, onClose)
  return Object.defineProperty(Object.assign(host, { window }), 'iconFont', {
    get: () => iconFont,
  }) as WindowsHost
}
