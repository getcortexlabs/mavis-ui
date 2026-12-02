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
  'Visibility',
  'IsHitTestVisible',
  'RequestedTheme',
  'SizeChanged',
  'PreviewKeyDown',
  'PreviewKeyUp',
  'KeyDown',
  'GotFocus',
  'LostFocus',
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
  Border: [...uiElement, 'Background', 'BorderThickness', 'BorderBrush', 'CornerRadius'],
  TextBlock: [...uiElement, ...text],
  Button: [...control, 'Content', 'Click'],
  ScrollViewer: [
    ...control,
    'Content',
    'VerticalScrollBarVisibility',
    'HorizontalScrollBarVisibility',
    'VerticalScrollMode',
    'HorizontalScrollMode',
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
        ActualWidth: 0,
        ActualHeight: 0,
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
        Focus() {
          focused = proxy
          return true
        },
      }
      if (type === 'Canvas' || type === 'Grid') self.Children = new Vector(self)
      if (type === 'TextBlock') self.Inlines = new Vector(self)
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
const Controls = strict('Controls', {
  Canvas: Object.assign(element('Canvas'), { SetLeft: attach('left'), SetTop: attach('top') }),
  Grid: element('Grid'),
  Border: element('Border'),
  TextBlock: element('TextBlock'),
  Button: element('Button'),
  ScrollViewer: element('ScrollViewer'),
  TextBox: element('TextBox'),
  PasswordBox: element('PasswordBox'),
  ProgressRing: element('ProgressRing'),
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
      Media: strict('Media', {
        SolidColorBrush: class {
          constructor(readonly Color: unknown) {}
        },
        FontFamily: class {
          constructor(readonly Source: string) {}
        },
      }),
      Documents: strict('Documents', { Run: element('Run') }),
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
  on(event: string, handler: () => void) {
    ;(this.handlers[event] ??= []).push(handler)
  }
  emit(event: string) {
    for (const handler of this.handlers[event] ?? []) handler()
  }
  show() {
    this.shown = true
  }
  close() {
    this.emit('closed')
  }
}

export function reset() {
  elements.clear()
  opened.length = 0
  focused = undefined
  UISettings.dark = false
}
export const system = (dark: boolean) => {
  UISettings.dark = dark
  UISettings.current.ColorValuesChanged?.()
}
export const focusedElement = () => focused

export default { Windows, XamlWindow, native: { pumpMessages() {} } }
