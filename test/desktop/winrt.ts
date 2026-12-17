/**
 * A model of the WinRT objects the Windows backend uses, for a machine without Windows. It is
 * strict on purpose: a member a XAML class does not have throws here as it would there, an element
 * cannot be given a second parent, and `KeyboardAccelerators` has no vector methods, as in the
 * runtime. It does not draw or measure like XAML; the Windows job in CI does that.
 */
const strict = <T extends object>(name: string, target: T, extra: readonly string[] = []): T =>
  new Proxy(target, {
    get(object, key, receiver) {
      if (typeof key === 'symbol' || key in object || extra.includes(key) || key === 'then')
        return Reflect.get(object, key, receiver)
      throw new TypeError(`${name}.${key} does not exist`)
    },
    set(object, key, value, receiver) {
      if (typeof key === 'symbol' || key in object || extra.includes(key))
        return Reflect.set(object, key, value, receiver)
      throw new TypeError(`${name}.${key} cannot be set`)
    },
  })

export class Vector {
  items: any[] = []
  constructor(readonly owner: any) {}
  get Size() {
    return this.items.length
  }
  private adopt(item: any) {
    if (item.parent) throw new Error(`${item.type} is already the child of another element`)
    item.parent = this.owner
  }
  Append(item: any) {
    this.adopt(item)
    this.items.push(item)
  }
  InsertAt(index: number, item: any) {
    if (index < 0 || index > this.items.length) throw new RangeError('InsertAt out of range')
    this.adopt(item)
    this.items.splice(index, 0, item)
  }
  RemoveAt(index: number) {
    if (index < 0 || index >= this.items.length) throw new RangeError('RemoveAt out of range')
    this.items.splice(index, 1)[0].parent = undefined
  }
  Clear() {
    for (const item of this.items) item.parent = undefined
    this.items = []
  }
  GetAt(index: number) {
    return this.items[index]
  }
}

const uiElement = [
  'Width',
  'Height',
  'MinWidth',
  'MinHeight',
  'Opacity',
  'RenderTransform',
  'Visibility',
  'IsHitTestVisible',
  'RequestedTheme',
  'SizeChanged',
  'PreviewKeyDown',
  'PreviewKeyUp',
  'KeyDown',
  'GotFocus',
  'LostFocus',
  'PointerEntered',
  'PointerExited',
  'PointerPressed',
  'PointerReleased',
  'PointerCaptureLost',
  'PointerCanceled',
  'RightTapped',
  'AllowDrop',
  'DragEnter',
  'DragLeave',
  'DragOver',
  'Drop',
  'ManipulationMode',
  'ManipulationStarted',
  'ManipulationDelta',
  'ManipulationCompleted',
  'IsLoaded',
  'Loaded',
]
const control = [
  ...uiElement,
  'Padding',
  'BorderThickness',
  'BorderBrush',
  'Background',
  'Foreground',
  'FontSize',
  'FontWeight',
  'FontFamily',
  'FontStyle',
  'IsEnabled',
  'IsTabStop',
  'CornerRadius',
  'HorizontalContentAlignment',
  'VerticalContentAlignment',
]
const text = [
  'Text',
  'FontSize',
  'FontWeight',
  'FontFamily',
  'FontStyle',
  'Foreground',
  'TextAlignment',
  'TextWrapping',
  'TextTrimming',
  'MaxLines',
  'LineHeight',
  'CharacterSpacing',
  'IsTextSelectionEnabled',
  'TextDecorations',
]
const members: Record<string, readonly string[]> = {
  Canvas: [...uiElement, 'Background'],
  Grid: [...uiElement, 'Background'],
  Border: [...uiElement, 'Background', 'BorderThickness', 'BorderBrush', 'CornerRadius', 'Child'],
  Image: [...uiElement, 'Source', 'Stretch', 'ImageOpened', 'ImageFailed'],
  TextBlock: [...uiElement, ...text],
  Button: [...control, 'Content', 'Click'],
  CheckBox: [...control, 'Content', 'Click', 'Template', 'IsChecked', 'IsThreeState'],
  RadioButton: [...control, 'Content', 'Click', 'Template', 'IsChecked', 'GroupName'],
  ScrollViewer: [
    ...control,
    'Content',
    'VerticalScrollBarVisibility',
    'HorizontalScrollBarVisibility',
    'VerticalScrollMode',
    'HorizontalScrollMode',
    'ViewChanged',
  ],
  TextBox: [
    ...control,
    'Text',
    'TextChanged',
    'PlaceholderText',
    'MaxLength',
    'IsReadOnly',
    'AcceptsReturn',
    'TextWrapping',
    'IsSpellCheckEnabled',
  ],
  PasswordBox: [...control, 'Password', 'PasswordChanged', 'PlaceholderText', 'MaxLength'],
  ProgressRing: [...control, 'IsActive'],
  Run: ['Text', 'FontWeight', 'Foreground', 'FontStyle'],
  Path: [
    ...uiElement,
    'Data',
    'Fill',
    'Stroke',
    'StrokeThickness',
    'StrokeStartLineCap',
    'StrokeEndLineCap',
    'StrokeDashCap',
    'StrokeLineJoin',
    'StrokeDashArray',
  ],
  PathGeometry: ['Figures', 'Transform', 'Bounds'],
  PathFigure: ['StartPoint', 'IsClosed', 'IsFilled', 'Segments'],
  LineSegment: ['Point'],
  BezierSegment: ['Point1', 'Point2', 'Point3'],
  LinearGradientBrush: ['StartPoint', 'EndPoint', 'GradientStops', 'Opacity'],
  GradientStop: ['Color', 'Offset'],
}

export const elements = new Set<any>()
let focused: any

function element(type: string) {
  return class {
    constructor() {
      const self: any = {
        type,
        parent: undefined,
        attached: {} as Record<string, unknown>,
        actual: { width: 0, height: 0 },
        // XAML reports the size it arranged: the one the element was given.
        get ActualWidth() {
          return typeof self.Width === 'number' && !Number.isNaN(self.Width)
            ? self.Width
            : self.actual.width
        },
        set ActualWidth(value: number) {
          self.actual.width = value
        },
        get ActualHeight() {
          return typeof self.Height === 'number' && !Number.isNaN(self.Height)
            ? self.Height
            : self.actual.height
        },
        set ActualHeight(value: number) {
          self.actual.height = value
        },
        DesiredSize: { Width: 0, Height: 0 },
        // Present on every element, and without the vector methods, as in the runtime.
        KeyboardAccelerators: {},
        Measure(size: { Width: number; Height: number }) {
          if (type !== 'TextBlock') return
          const fontSize = Number(self.FontSize ?? 14)
          const line = Math.ceil(fontSize * 1.25)
          const content =
            self.Inlines.items.length > 0
              ? self.Inlines.items.map((run: any) => run.Text).join('')
              : String(self.Text ?? '')
          const natural = content.length * fontSize * 0.5
          const lines =
            natural <= size.Width || self.MaxLines === 1
              ? 1
              : Math.ceil(natural / Math.max(1, size.Width))
          self.DesiredSize = {
            Width: Math.min(natural, size.Width),
            Height: (self.MaxLines ? Math.min(self.MaxLines, lines) : lines) * line,
          }
        },
        // A control takes the keyboard when it is enabled and a tab stop.
        Focus() {
          if (
            ![
              'Button',
              'RadioButton',
              'CheckBox',
              'TextBox',
              'PasswordBox',
              'ScrollViewer',
            ].includes(type)
          )
            return false
          if (self.IsEnabled === false || self.IsTabStop === false) return false
          // XAML refuses to focus what it has not loaded yet.
          if (self.IsLoaded === false) return false
          if (focused === proxy) return true
          const previous = focused
          focused = proxy
          previous?.LostFocus?.()
          proxy.GotFocus?.()
          return true
        },
      }
      // XAML raises the change after the text is set, whoever set it.
      const changing = (property: string, event: string) => {
        let value = ''
        Object.defineProperty(self, property, {
          enumerable: true,
          get: () => value,
          set(next: string) {
            // A single-line TextBox keeps the first line; XAML stores a break as a return.
            if (type === 'TextBox')
              next = self.AcceptsReturn ? next.replace(/\r?\n/g, '\r') : next.split(/[\r\n]/)[0]!
            if (next === value) return
            value = next
            queueMicrotask(() => proxy[event]?.())
          },
        })
      }
      if (type === 'TextBox') changing('Text', 'TextChanged')
      if (type === 'PasswordBox') changing('Password', 'PasswordChanged')
      if (type === 'Canvas' || type === 'Grid') self.Children = new Vector(self)
      if (type === 'ScrollViewer')
        Object.assign(self, {
          HorizontalOffset: 0,
          VerticalOffset: 0,
          // The offsets are boxed numbers in WinRT; the model takes what the backend passes.
          ChangeView(x: number | null, y: number | null) {
            const moved =
              (x !== null && x !== self.HorizontalOffset) ||
              (y !== null && y !== self.VerticalOffset)
            if (x !== null) self.HorizontalOffset = x
            if (y !== null) self.VerticalOffset = y
            if (moved) self.ViewChanged?.()
            return true
          },
          ScrollToHorizontalOffset(x: number) {
            self.ChangeView(x, null)
          },
          ScrollToVerticalOffset(y: number) {
            self.ChangeView(null, y)
          },
        })
      if (type === 'TextBlock') self.Inlines = new Vector(self)
      if (type === 'PathGeometry') self.Figures = new Vector(self)
      if (type === 'PathFigure') self.Segments = new Vector(self)
      if (type === 'LinearGradientBrush') self.GradientStops = new Vector(self)
      const proxy = strict(type, self, members[type])
      elements.add(proxy)
      return proxy
    }
  }
}

const enumeration = (name: string, ...names: string[]) =>
  strict(name, Object.fromEntries(names.map((entry, index) => [entry, index])))
const attach =
  (key: string) =>
  (view: any, value: unknown): void => {
    view.attached[key] = value
  }

class UISettings {
  static current: UISettings
  static dark = false
  AnimationsEnabled = true
  ColorValuesChanged: (() => void) | null = null
  constructor() {
    UISettings.current = this
  }
  GetColorValue() {
    return UISettings.dark ? { R: 0, G: 0, B: 0 } : { R: 255, G: 255, B: 255 }
  }
}

export const opened: string[] = []
export const files: string[] = []
const Controls = strict('Controls', {
  Canvas: Object.assign(element('Canvas'), { SetLeft: attach('left'), SetTop: attach('top') }),
  Grid: element('Grid'),
  Border: element('Border'),
  TextBlock: element('TextBlock'),
  Button: element('Button'),
  RadioButton: element('RadioButton'),
  CheckBox: element('CheckBox'),
  ScrollViewer: element('ScrollViewer'),
  TextBox: element('TextBox'),
  PasswordBox: element('PasswordBox'),
  ProgressRing: element('ProgressRing'),
  Image: element('Image'),
  ToolTipService: {
    SetToolTip: attach('tooltip'),
    GetToolTip: (view: any) => view.attached.tooltip,
  },
  ScrollBarVisibility: enumeration('ScrollBarVisibility', 'Disabled', 'Auto', 'Hidden', 'Visible'),
  ScrollMode: enumeration('ScrollMode', 'Disabled', 'Enabled', 'Auto'),
})

export const Windows = strict('Windows', {
  UI: strict('Windows.UI', {
    ColorHelper: { FromArgb: (A: number, R: number, G: number, B: number) => ({ A, R, G, B }) },
    ViewManagement: strict('ViewManagement', {
      UISettings,
      UIColorType: enumeration('UIColorType', 'Background', 'Foreground'),
    }),
    Text: strict('Windows.UI.Text', {
      FontWeights: strict(
        'FontWeights',
        Object.fromEntries(
          [
            'Thin',
            'ExtraLight',
            'Light',
            'Normal',
            'Medium',
            'SemiBold',
            'Bold',
            'ExtraBold',
            'Black',
          ].map((name, index) => [name, { Weight: (index + 1) * 100 }]),
        ),
      ),
      FontStyle: enumeration('FontStyle', 'Normal', 'Oblique', 'Italic'),
      TextDecorations: enumeration('TextDecorations', 'None', 'Underline', 'Strikethrough'),
    }),
    Xaml: strict('Windows.UI.Xaml', {
      Controls,
      Shapes: strict('Shapes', { Path: element('Path') }),
      Media: strict('Media', {
        PathGeometry: element('PathGeometry'),
        PathFigure: element('PathFigure'),
        LineSegment: element('LineSegment'),
        BezierSegment: element('BezierSegment'),
        LinearGradientBrush: element('LinearGradientBrush'),
        GradientStop: element('GradientStop'),
        DoubleCollection: class {
          items: number[] = []
          get Size() {
            return this.items.length
          }
          Append(value: number) {
            this.items.push(value)
          }
          GetAt(index: number) {
            return this.items[index]
          }
        },
        PenLineCap: enumeration('PenLineCap', 'Flat', 'Square', 'Round', 'Triangle'),
        PenLineJoin: enumeration('PenLineJoin', 'Miter', 'Bevel', 'Round'),
        Stretch: enumeration('Stretch', 'None', 'Fill', 'Uniform', 'UniformToFill'),
        Imaging: strict('Imaging', {
          BitmapImage: class {
            UriSource: unknown
            PixelWidth = 0
            PixelHeight = 0
            stream: unknown
            SetSourceAsync(stream: { size: [number, number] }) {
              this.stream = stream
              ;[this.PixelWidth, this.PixelHeight] = stream.size
              // XAML tells the element that shows the picture once it has decoded it.
              return Promise.resolve().then(() => {
                for (const shown of elements)
                  if (shown.type === 'Image' && shown.Source === this) shown.ImageOpened?.()
              })
            }
          },
          RenderTargetBitmap: class {
            RenderAsync() {
              return Promise.resolve()
            }
          },
        }),
        SolidColorBrush: class {
          constructor(readonly Color: unknown) {}
        },
        FontFamily: class {
          constructor(readonly Source: string) {}
        },
      }),
      Documents: strict('Documents', { Run: element('Run') }),
      Markup: { XamlReader: { Load: (template: string) => ({ template }) } },
      Automation: strict('Automation', {
        AutomationProperties: strict('AutomationProperties', {
          SetAutomationId: attach('automationId'),
          SetName: attach('name'),
          SetAccessibilityView: attach('accessibilityView'),
          SetHeadingLevel: attach('headingLevel'),
          SetIsRequiredForForm: attach('required'),
          SetHelpText: attach('help'),
        }),
        Peers: strict('Peers', {
          ButtonAutomationPeer: class {
            constructor(readonly owner: any) {
              if (owner.type !== 'Button') throw new TypeError('Not a Button')
            }
            GetPattern() {
              return { Invoke: () => this.owner.IsEnabled !== false && this.owner.Click?.() }
            }
          },
          CheckBoxAutomationPeer: class {
            constructor(readonly owner: any) {
              if (owner.type !== 'CheckBox') throw new TypeError('Expected CheckBox')
            }
            GetPattern() {
              const owner = this.owner
              return {
                get ToggleState() {
                  return owner.IsChecked === null ? 2 : Number(owner.IsChecked)
                },
                Toggle() {
                  if (owner.IsEnabled !== false) owner.Click?.()
                },
              }
            }
          },
          RadioButtonAutomationPeer: class {
            constructor(readonly owner: any) {
              if (owner.type !== 'RadioButton') throw new TypeError('Expected RadioButton')
            }
            GetPattern() {
              const owner = this.owner
              return {
                get IsSelected() {
                  return !!owner.IsChecked
                },
                Select() {
                  if (owner.IsEnabled !== false) owner.Click?.()
                },
              }
            }
          },
          PatternInterface: enumeration(
            'PatternInterface',
            'Invoke',
            'Selection',
            'Toggle',
            'SelectionItem',
            'Value',
          ),
          AccessibilityView: enumeration('AccessibilityView', 'Raw', 'Control', 'Content'),
          AutomationHeadingLevel: enumeration(
            'AutomationHeadingLevel',
            'None',
            'Level1',
            'Level2',
            'Level3',
            'Level4',
            'Level5',
            'Level6',
          ),
        }),
      }),
      Input: strict('Input', {
        ManipulationModes: strict('ManipulationModes', {
          None: 0,
          TranslateX: 1,
          TranslateY: 2,
          System: 0x10000,
        }),
        FocusManager: { GetFocusedElement: () => focused },
        KeyboardAccelerator: class {},
      }),
      Visibility: enumeration('Visibility', 'Visible', 'Collapsed'),
      TextAlignment: enumeration('TextAlignment', 'Center', 'Left', 'Right'),
      TextWrapping: enumeration('TextWrapping', 'NoWrap', 'Wrap'),
      TextTrimming: enumeration('TextTrimming', 'None', 'CharacterEllipsis'),
      HorizontalAlignment: enumeration('HorizontalAlignment', 'Left', 'Center', 'Right', 'Stretch'),
      VerticalAlignment: enumeration('VerticalAlignment', 'Top', 'Center', 'Bottom', 'Stretch'),
      ElementTheme: enumeration('ElementTheme', 'Default', 'Light', 'Dark'),
      FocusState: enumeration('FocusState', 'Unfocused', 'Pointer', 'Keyboard', 'Programmatic'),
    }),
  }),
  System: strict('Windows.System', {
    VirtualKey: strict('VirtualKey', { Enter: 13, Escape: 27 }),
    Launcher: {
      LaunchUriAsync(uri: { value: string }) {
        opened.push(uri.value)
      },
    },
  }),
  Storage: strict('Windows.Storage', {
    StorageFile: {
      // A file whose name says how large its picture is, or one that cannot be opened.
      GetFileFromPathAsync(path: string) {
        files.push(path)
        // The folder remote and inline pictures are fetched into holds one pixel each here. Only
        // the file name says a size: the temporary folder's own name can contain digits too.
        const size = path.includes('mavis-images')
          ? [0, 1, 1]
          : /(\d+)x(\d+)/.exec(path.split(/[\\/]/).pop()!)
        return size
          ? Promise.resolve({
              OpenAsync: () => Promise.resolve({ size: [Number(size[1]), Number(size[2])] }),
            })
          : Promise.reject(new Error(`No file at ${path}`))
      },
    },
    FileAccessMode: enumeration('FileAccessMode', 'Read', 'ReadWrite'),
  }),
  ApplicationModel: strict('Windows.ApplicationModel', {
    DataTransfer: strict('DataTransfer', {
      DataPackageOperation: strict('DataPackageOperation', { None: 0, Copy: 1, Move: 2, Link: 4 }),
    }),
  }),
  Foundation: strict('Windows.Foundation', {
    Uri: class {
      constructor(readonly value: string) {}
    },
  }),
})

export class XamlWindow {
  static current: XamlWindow
  content: any
  shown = false
  size = { width: 0, height: 0 }
  private handlers: Record<string, (() => void)[]> = {}
  constructor(readonly options: Record<string, unknown>) {
    XamlWindow.current = this
  }
  place(size: { width: number; height: number }) {
    this.size = size
    this.content.ActualWidth = size.width
    this.content.ActualHeight = size.height
    this.content.SizeChanged?.()
  }
  readonly hwnd = 4242
  title = ''
  on(event: string, handler: () => void) {
    ;(this.handlers[event] ??= []).push(handler)
  }
  emit(event: string) {
    for (const handler of this.handlers[event] ?? []) handler()
  }
  get visible() {
    return this.shown
  }
  show() {
    this.shown = true
    this.emit('activate')
  }
  hide() {
    this.shown = false
    this.emit('deactivate')
  }
  close() {
    this.emit('closed')
  }
}

export function reset() {
  elements.clear()
  opened.length = 0
  files.length = 0
  focused = undefined
  UISettings.dark = false
}
export const system = (dark: boolean) => {
  UISettings.dark = dark
  UISettings.current.ColorValuesChanged?.()
}
export const focusedElement = () => focused

export default {
  Windows,
  XamlWindow,
  native: {
    pumpMessages() {},
    setWindowTitle(hwnd: number, title: string) {
      if (hwnd !== XamlWindow.current.hwnd) throw new Error('Not a window')
      XamlWindow.current.title = title
    },
    // The runtime answers this only for windows made with createWindow, never for the XAML host.
    getWindowSize() {
      throw new Error('getWindowSize: hwnd argument is not a window handle')
    },
  },
  toPromise: <T>(operation: Promise<T>) => operation,
  awaitWithPump: <T>(operation: Promise<T>) => operation,
}
