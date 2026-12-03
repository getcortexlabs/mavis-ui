import { appKitMotion, motionValue, pointerSource } from '@rafaelaugusto/jolt/appkit'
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
  type NativeNode,
} from './node.js'
import { fitPath, parsePath, readViewBox } from './path.js'

const api = globalThis as any

const rect = (x: number, y: number, width: number, height: number) => ({
  origin: { x, y },
  size: { width, height },
})

function color(value: string, alpha = 1) {
  const hex = value.replace('#', '')
  const full = hex.length <= 4 ? [...hex].map((digit) => digit + digit).join('') : hex
  const channel = (index: number) => Number.parseInt(full.slice(index, index + 2), 16) / 255
  return api.NSColor.colorWithSRGBRedGreenBlueAlpha(
    channel(0),
    channel(2),
    channel(4),
    full.length === 8 ? channel(6) : alpha,
  )
}

/** rgb(), rgba() and hex, the forms a theme shadow is written in. */
function shadowColor(value: string) {
  const match = /rgba?\(([^)]+)\)/.exec(value)
  if (!match) return { color: color(value), opacity: 1 }
  const [red = 0, green = 0, blue = 0, alpha = 1] = match[1]!
    .split(/[,/\s]+/)
    .filter(Boolean)
    .map((part) => (part.endsWith('%') ? Number.parseFloat(part) / 100 : Number(part)))
  return {
    color: api.NSColor.colorWithSRGBRedGreenBlueAlpha(red / 255, green / 255, blue / 255, 1),
    opacity: alpha,
  }
}

const weights: Record<string, number> = {
  '100': -0.8,
  '200': -0.6,
  '300': -0.4,
  '400': 0,
  normal: 0,
  '500': 0.23,
  '600': 0.3,
  '700': 0.4,
  bold: 0.4,
  '800': 0.56,
  '900': 0.62,
}

const roles: Record<string, string> = {
  button: 'AXButton',
  link: 'AXLink',
  heading: 'AXHeading',
  img: 'AXImage',
  list: 'AXList',
  listitem: 'AXGroup',
  group: 'AXGroup',
  status: 'AXGroup',
  alert: 'AXGroup',
  checkbox: 'AXCheckBox',
  radio: 'AXRadioButton',
  switch: 'AXCheckBox',
  tab: 'AXRadioButton',
  tablist: 'AXTabGroup',
  dialog: 'AXGroup',
}

/** The value VoiceOver reads for a control that is on, off or partly on. */
const checkValues: Record<string, number> = { checked: 1, unchecked: 0, mixed: 2 }
const checkRoles = new Set(['checkbox', 'switch', 'radio', 'tab'])

const contentTypes: Record<string, string> = {
  username: 'NSTextContentTypeUsername',
  password: 'NSTextContentTypePassword',
  'new-password': 'NSTextContentTypeNewPassword',
  'one-time-code': 'NSTextContentTypeOneTimeCode',
  email: 'NSTextContentTypeEmailAddress',
  tel: 'NSTextContentTypeTelephoneNumber',
  url: 'NSTextContentTypeURL',
}

/** `mod+shift+k`, `f5`, `enter`: mod is Command. */
function shortcut(value: unknown) {
  if (typeof value !== 'string' || !value) return { key: '', mask: 0 }
  const flags = api.NSEventModifierFlags
  let mask = 0
  let key = ''
  for (const part of value.toLowerCase().split('+')) {
    if (part === 'mod' || part === 'cmd' || part === 'command') mask |= flags.Command
    else if (part === 'shift') mask |= flags.Shift
    else if (part === 'alt' || part === 'option') mask |= flags.Option
    else if (part === 'ctrl' || part === 'control') mask |= flags.Control
    else if (part === 'enter' || part === 'return') key = '\r'
    else if (part === 'escape' || part === 'esc') key = '\u001b'
    else if (part === 'space') key = ' '
    else if (part === 'tab') key = '\t'
    else if (/^f\d{1,2}$/.test(part)) key = String.fromCharCode(0xf704 + Number(part.slice(1)) - 1)
    else key = part
  }
  return { key, mask }
}

const keyNames: Record<number, string> = {
  36: 'Enter',
  48: 'Tab',
  49: ' ',
  51: 'Backspace',
  53: 'Escape',
  96: 'F5',
  97: 'F6',
  98: 'F7',
  99: 'F3',
  100: 'F8',
  101: 'F9',
  103: 'F11',
  109: 'F10',
  111: 'F12',
  115: 'Home',
  116: 'PageUp',
  117: 'Delete',
  118: 'F4',
  119: 'End',
  120: 'F2',
  121: 'PageDown',
  122: 'F1',
  123: 'ArrowLeft',
  124: 'ArrowRight',
  125: 'ArrowDown',
  126: 'ArrowUp',
}
function keyOf(event: any): KeyEvent {
  const flags = api.NSEventModifierFlags
  const held = Number(event.modifierFlags)
  return {
    key: keyNames[Number(event.keyCode)] ?? String(event.charactersIgnoringModifiers ?? ''),
    shift: Boolean(held & flags.Shift),
    mod: Boolean(held & flags.Command),
    alt: Boolean(held & flags.Option),
  }
}
const families: Record<string, string> = {
  'image/*': 'public.image',
  'audio/*': 'public.audio',
  'video/*': 'public.movie',
  'text/*': 'public.text',
}
/** The paths of the files a pasteboard carries. */
function filesOf(pasteboard: any) {
  const urls = pasteboard?.readObjectsForClassesOptions([api.NSURL.class()], {
    NSPasteboardURLReadingFileURLsOnly: true,
  })
  const paths: string[] = []
  for (let index = 0; index < Number(urls?.count ?? 0); index++)
    paths.push(String(urls.objectAtIndex(index).path))
  return paths
}
/** What every view that accepts dropped files does with a drag. */
const dropping = {
  draggingEntered(this: any) {
    if (!this.drop) return 0
    this.dropHover?.(true)
    // NSDragOperationCopy.
    return 1
  },
  draggingExited(this: any) {
    this.dropHover?.(false)
  },
  prepareForDragOperation(this: any) {
    return Boolean(this.drop)
  },
  performDragOperation(this: any, sender: any) {
    this.dropHover?.(false)
    const paths = this.drop ? filesOf(sender.draggingPasteboard) : []
    if (!paths.length) return false
    this.drop(paths)
    return true
  },
}
/** The keys an editor reports as commands rather than as key events. */
const commandKeys: Record<string, string> = {
  'moveUp:': 'ArrowUp',
  'moveDown:': 'ArrowDown',
  'moveLeft:': 'ArrowLeft',
  'moveRight:': 'ArrowRight',
  'insertNewline:': 'Enter',
  'cancelOperation:': 'Escape',
  'insertTab:': 'Tab',
  'insertBacktab:': 'Tab',
  'deleteBackward:': 'Backspace',
  'scrollPageUp:': 'PageUp',
  'scrollPageDown:': 'PageDown',
  'scrollToBeginningOfDocument:': 'Home',
  'scrollToEndOfDocument:': 'End',
}
const cursors: Record<string, string> = {
  pointer: 'pointingHandCursor',
  grab: 'openHandCursor',
  'resize-x': 'resizeLeftRightCursor',
  'resize-y': 'resizeUpDownCursor',
}
const gravity: Record<string, string> = { cover: 'resizeAspectFill', contain: 'resizeAspect' }
/** The tracking area of a view that listens for the pointer entering and leaving it. */
function track(view: any) {
  if (view.tracking) {
    view.removeTrackingArea(view.tracking)
    view.tracking = undefined
  }
  if (!view.hover) return
  const options = api.NSTrackingAreaOptions
  view.tracking = api.NSTrackingArea.alloc().initWithRectOptionsOwnerUserInfo(
    view.bounds,
    options.MouseEnteredAndExited | options.ActiveInKeyWindow | options.InVisibleRect,
    view,
    null,
  )
  view.addTrackingArea(view.tracking)
}

/** How far the pointer may move during a press that still counts as a click. */
const slop = 4
/** A point of a mouse event in the coordinates of a flipped view. */
function pointIn(view: any, event: any) {
  const at = view.convertPointFromView(event.locationInWindow, null)
  return { x: Number(at.x), y: Number(at.y) }
}
const near = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y) <= slop
/** Whether a view around this one is dragged by the pointer. */
function insideDrag(view: any) {
  for (let parent = view.superview; parent; parent = parent.superview) {
    const recognizers = parent.gestureRecognizers
    for (let index = 0; index < Number(recognizers?.count ?? 0); index++) {
      const recognizer = recognizers.objectAtIndex(index)
      if (recognizer.enabled && recognizer.isKindOfClass(api.NSPanGestureRecognizer.class()))
        return true
    }
  }
  return false
}
/** The press that tracks the pointer itself, inside a view a drag may take the pointer from. */
let held: any

let classes: ReturnType<typeof define> | undefined

function define() {
  class MavisView extends api.NSView {
    static {
      api.NativeClass(this)
    }
    declare passthrough?: boolean
    declare hollow?: boolean
    declare hover?: ((inside: boolean) => void) | null
    declare tracking?: any
    declare pointer?: any
    declare context?: ((at: { x: number; y: number }) => void) | null
    declare drop?: ((paths: string[]) => void) | null
    declare dropHover?: ((inside: boolean) => void) | null
    declare tap?: ((at: { x: number; y: number }) => void) | null
    declare pressedAt?: { x: number; y: number }
    declare panned?: boolean
    draggingEntered() {
      return dropping.draggingEntered.call(this)
    }
    draggingExited() {
      dropping.draggingExited.call(this)
    }
    prepareForDragOperation() {
      return dropping.prepareForDragOperation.call(this)
    }
    performDragOperation(sender: unknown) {
      return dropping.performDragOperation.call(this, sender)
    }
    // The bridge overrides the Objective-C property name, not its isFlipped selector.
    get flipped() {
      return true
    }
    // A view that reports taps keeps the press: its ancestors do not see it.
    mouseDown(event: any) {
      if (!this.tap) return super.mouseDown(event)
      this.pressedAt = pointIn(this, event)
      this.panned = false
    }
    mouseUp(event: any) {
      const from = this.pressedAt
      if (!this.tap || !from) return super.mouseUp(event)
      this.pressedAt = undefined
      const at = pointIn(this, event)
      if (!this.panned && near(from, at)) this.tap(at)
    }
    hitTest(point: unknown) {
      if (this.passthrough) return null
      const hit = super.hitTest(point)
      // A hollow view is only where its children are.
      return this.hollow && hit === this ? null : hit
    }
    updateTrackingAreas() {
      super.updateTrackingAreas()
      track(this)
    }
    mouseEntered() {
      this.hover?.(true)
    }
    mouseExited() {
      this.hover?.(false)
    }
    resetCursorRects() {
      if (this.pointer) this.addCursorRectCursor(this.bounds, this.pointer)
    }
    rightMouseDown(event: any) {
      if (!this.context) return super.rightMouseDown(event)
      const at = this.convertPointFromView(event.locationInWindow, null)
      this.context({ x: Number(at.x), y: Number(at.y) })
    }
  }
  /** A borderless button that owns the clicks of everything inside it except other controls. */
  class MavisPress extends api.NSButton {
    static {
      api.NativeClass(this)
    }
    declare pressChange?: (pressed: boolean) => void
    declare ring?: number
    declare hover?: ((inside: boolean) => void) | null
    declare tracking?: any
    declare pointer?: any
    declare keyPress?: ((event: KeyEvent) => boolean | void) | null
    declare dragging?: boolean
    declare context?: ((at: { x: number; y: number }) => void) | null
    declare focusChange?: ((focused: boolean) => void) | null
    declare drop?: ((paths: string[]) => void) | null
    declare dropHover?: ((inside: boolean) => void) | null
    declare passthrough?: boolean
    declare tap?: ((at: { x: number; y: number }) => void) | null
    declare pressedAt?: { x: number; y: number }
    declare panned?: boolean
    /** A click this press tracks itself, until a drag of a view around it takes the pointer. */
    declare holding?: { x: number; y: number; live: boolean }
    draggingEntered() {
      return dropping.draggingEntered.call(this)
    }
    draggingExited() {
      dropping.draggingExited.call(this)
    }
    prepareForDragOperation() {
      return dropping.prepareForDragOperation.call(this)
    }
    performDragOperation(sender: unknown) {
      return dropping.performDragOperation.call(this, sender)
    }
    get flipped() {
      return true
    }
    becomeFirstResponder() {
      const accepted = super.becomeFirstResponder()
      if (accepted) this.focusChange?.(true)
      return accepted
    }
    resignFirstResponder() {
      const accepted = super.resignFirstResponder()
      if (accepted) this.focusChange?.(false)
      return accepted
    }
    rightMouseDown(event: any) {
      if (!this.context) return super.rightMouseDown(event)
      const at = this.convertPointFromView(event.locationInWindow, null)
      this.context({ x: Number(at.x), y: Number(at.y) })
    }
    updateTrackingAreas() {
      super.updateTrackingAreas()
      track(this)
    }
    mouseEntered() {
      this.hover?.(true)
    }
    mouseExited() {
      this.hover?.(false)
    }
    resetCursorRects() {
      if (this.pointer) this.addCursorRectCursor(this.bounds, this.pointer)
    }
    keyDown(event: unknown) {
      if (this.keyPress?.(keyOf(event))) return
      super.keyDown(event)
    }
    hitTest(point: unknown) {
      if (this.passthrough) return null
      const hit = super.hitTest(point)
      if (!hit || hit === this) return hit
      for (let view = hit; view && view !== this; view = view.superview) {
        const control = view.isKindOfClass(api.NSControl.class())
        const label =
          view.isKindOfClass(api.NSTextField.class()) && !view.editable && !view.selectable
        if ((control && !label) || view.isKindOfClass(api.NSTextView.class())) return hit
      }
      return this
    }
    mouseDown(event: unknown) {
      // A button that is dragged takes the focus and leaves the pointer to its recognizer:
      // the tracking loop of NSButton would swallow the drag.
      if (this.dragging) {
        this.window?.makeFirstResponder(this)
        this.pressedAt = pointIn(this, event)
        this.panned = false
        return
      }
      // Inside a view that is dragged, the press follows the pointer itself, so the drag of
      // that view still reaches its recognizer once the pointer moves.
      if (this.enabled && insideDrag(this)) {
        this.holding = { ...pointIn(this, event), live: true }
        held = this
        this.pressChange?.(true)
        return
      }
      this.pressChange?.(true)
      try {
        super.mouseDown(event)
      } finally {
        this.pressChange?.(false)
      }
    }
    /** Gives up a click this press tracks: the pointer moved, or a drag around it began. */
    letGo() {
      if (!this.holding?.live) return
      this.holding.live = false
      if (held === this) held = undefined
      this.pressChange?.(false)
    }
    mouseDragged(event: unknown) {
      const holding = this.holding
      if (holding) {
        if (holding.live && !near(holding, pointIn(this, event))) this.letGo()
        return
      }
      if (!this.pressedAt) super.mouseDragged(event)
    }
    mouseUp(event: unknown) {
      const at = pointIn(this, event)
      const holding = this.holding
      if (holding) {
        const { live } = holding
        this.letGo()
        this.holding = undefined
        const size = this.bounds.size
        const inside = at.x >= 0 && at.y >= 0 && at.x <= size.width && at.y <= size.height
        if (live && inside && near(holding, at)) this.performClick(null)
        return
      }
      const from = this.pressedAt
      if (!from) return super.mouseUp(event)
      this.pressedAt = undefined
      if (!this.panned && near(from, at)) this.tap?.(at)
    }
    drawFocusRingMask() {
      const radius = this.ring ?? 0
      api.NSBezierPath.bezierPathWithRoundedRectXRadiusYRadius(this.bounds, radius, radius).fill()
    }
    get focusRingMaskBounds() {
      return this.bounds
    }
  }
  class MavisAction extends api.NSObject {
    static ObjCExposedMethods = {
      activate: { returns: api.interop.types.void, params: [api.interop.types.id] },
    }
    static {
      api.NativeClass(this)
    }
    declare callback?: ((sender: any) => void) | null
    activate(sender: unknown) {
      this.callback?.(sender)
    }
  }
  const editing = (Base: any) =>
    class extends Base {
      static {
        api.NativeClass(this)
      }
      declare focusChange?: ((focused: boolean) => void) | null
      becomeFirstResponder() {
        const accepted = super.becomeFirstResponder()
        if (accepted) this.focusChange?.(true)
        return accepted
      }
    }
  const MavisField = editing(api.NSTextField)
  const MavisSecureField = editing(api.NSSecureTextField)
  class MavisInputDelegate extends api.NSObject {
    static ObjCProtocols = [api.NSTextFieldDelegate]
    static {
      api.NativeClass(this)
    }
    declare change?: (() => void) | null
    declare end?: (() => void) | null
    declare command?: ((selector: string, editor: any) => boolean) | null
    controlTextDidChange() {
      this.change?.()
    }
    controlTextDidEndEditing() {
      this.end?.()
    }
    controlTextViewDoCommandBySelector(_control: unknown, editor: unknown, selector: string) {
      return this.command?.(String(selector), editor) ?? false
    }
  }
  class MavisWindowDelegate extends api.NSObject {
    static ObjCProtocols = [api.NSWindowDelegate]
    static {
      api.NativeClass(this)
    }
    declare resize?: (() => void) | null
    declare close?: (() => void) | null
    declare occlusion?: (() => void) | null
    windowDidResize() {
      this.resize?.()
    }
    windowDidChangeOcclusionState() {
      this.occlusion?.()
    }
    windowWillClose() {
      this.close?.()
    }
  }
  return {
    MavisView,
    MavisPress,
    MavisAction,
    MavisField,
    MavisSecureField,
    MavisInputDelegate,
    MavisWindowDelegate,
  }
}

export interface MacHostOptions {
  title?: string
  width?: number
  height?: number
  onClose?: () => void
  /** No window on screen and no activation: for checks that read the native tree. */
  offscreen?: boolean
  /** Replaces the dialog of the system for choosing files. */
  chooseFiles?: (request: FileRequest) => Promise<string[] | null>
  /** The folder that holds `lucide.ttf`; defaults to `fonts` beside the running bundle. */
  fonts?: string
}

export interface MacMenuItem {
  label: string
  /** The key pressed with Command; an upper-case letter adds Shift. */
  key?: string
  action: () => void
}

export type MacHost = DesktopHost & {
  window: any
  /** The menu bar of the application: an `NSMenu`. */
  menuBar: any
  /** The dialog `chooseFiles` presents for a request, before it is shown. */
  filePanel(request: FileRequest): any
  /** Adds a menu to the menu bar, after the application and Edit menus. */
  addMenu(name: string, items: readonly MacMenuItem[]): void
  /** Delivers an event to the window the way the event loop does, keys to the host first. */
  sendEvent(event: any): void
}

/** The AppKit host: native views, text and controls behind the shared components. */
export function createHost(options: MacHostOptions = {}): MacHost {
  const {
    MavisView,
    MavisPress,
    MavisAction,
    MavisField,
    MavisSecureField,
    MavisInputDelegate,
    MavisWindowDelegate,
  } = (classes ??= define())
  const {
    title = 'Mavis',
    width = 780,
    height = 620,
    onClose = () => {},
    // MAVIS_DESKTOP_OFFSCREEN=1 runs an app with no window on screen, for checks on a machine
    // someone is using.
    offscreen = api.process?.env?.MAVIS_DESKTOP_OFFSCREEN === '1',
  } = options
  const app = api.NSApplication.sharedApplication
  app.setActivationPolicy(
    offscreen
      ? api.NSApplicationActivationPolicy.Prohibited
      : api.NSApplicationActivationPolicy.Regular,
  )
  // A plain NSWindow: once the system observes a window, the runtime sends a subclass's
  // super call back to the override (#496).
  const window = api.NSWindow.alloc().initWithContentRectStyleMaskBackingDefer(
    rect(0, 0, width, height),
    api.NSWindowStyleMask.Titled |
      api.NSWindowStyleMask.Closable |
      api.NSWindowStyleMask.Miniaturizable |
      api.NSWindowStyleMask.Resizable,
    api.NSBackingStoreType.Buffered,
    false,
  )
  window.title = title
  window.releasedWhenClosed = false
  window.minSize = { width: 360, height: 380 }
  const rootView = MavisView.alloc().initWithFrame(rect(0, 0, width, height))
  rootView.wantsLayer = true
  window.contentView = rootView

  const fonts = options.fonts ?? decodeURIComponent(new URL('./fonts', import.meta.url).pathname)
  api.objc?.import?.('CoreText')
  api.CTFontManagerRegisterFontsForURL?.(api.NSURL.fileURLWithPath(`${fonts}/lucide.ttf`), 1, null)

  const retained: any[] = []
  /** Text and editors rebuild once per layout, however many of their properties changed. */
  const stale = new Set<NativeNode>()
  const metrics = api.NSLayoutManager.new()
  let closed = false
  let pump: ReturnType<typeof setTimeout> | undefined
  let focusedNode: NativeNode | null = null
  let keyFilter: ((event: KeyEvent) => boolean | void) | null = null
  /**
   * Whether a key going down is handled before it reaches the window. The shortcuts of the
   * menus and of the controls come first, as in NSApplication, then the host, then the
   * control that has the keyboard. Text being composed by an input method keeps its keys.
   */
  function intercepted(event: any) {
    if (!keyFilter || Number(event.type) !== 10 || event.windowNumber !== window.windowNumber)
      return false
    if (Number(event.modifierFlags) & api.NSEventModifierFlags.Command) {
      if (window.performKeyEquivalent(event)) return true
      if (!offscreen && app.mainMenu?.performKeyEquivalent(event)) return true
    }
    const responder = window.firstResponder
    if (responder?.respondsToSelector?.('hasMarkedText') && responder.hasMarkedText()) return false
    return Boolean(keyFilter(keyOf(event)))
  }
  let resized = () => {}
  let closing = () => {}
  let occluded = () => {}

  function font(props: NativeNode['props']) {
    const size = Number(props.fontSize ?? 14)
    const weight = weights[String(props.fontWeight ?? '400')] ?? 0
    const named = props.fontFamily ? api.NSFont.fontWithNameSize(props.fontFamily, size) : null
    let result = named ?? api.NSFont.systemFontOfSizeWeight(size, weight)
    if (named && weight >= 0.4)
      result = api.NSFontManager.sharedFontManager.convertFontToHaveTrait(result, 2)
    if (props.italic) result = api.NSFontManager.sharedFontManager.convertFontToHaveTrait(result, 1)
    return result
  }

  function attributes(props: NativeNode['props'], run: Record<string, any> = {}) {
    const merged = { ...props, ...run, fontWeight: run.weight ?? props.fontWeight }
    const size = Number(props.fontSize ?? 14)
    const paragraph = api.NSMutableParagraphStyle.new()
    paragraph.alignment =
      props.textAlign === 'center'
        ? api.NSTextAlignment.Center
        : props.textAlign === 'right'
          ? api.NSTextAlignment.Right
          : api.NSTextAlignment.Left
    paragraph.lineBreakMode =
      props.maxLines === 1
        ? api.NSLineBreakMode.ByTruncatingTail
        : api.NSLineBreakMode.ByWordWrapping
    const face = font(merged)
    // The theme states a line box as CSS does; AppKit adds leading to the natural line.
    if (props.lineHeight && !props.icon)
      paragraph.lineSpacing = Math.max(
        0,
        size * Number(props.lineHeight) - metrics.defaultLineHeightForFont(face),
      )
    const values: Record<string, unknown> = {
      NSFont: face,
      NSColor: color(String(run.color ?? props.color ?? '#000000')),
      NSParagraphStyle: paragraph,
    }
    if (props.letterSpacing) values.NSKern = Number(props.letterSpacing) * size
    if (props.underline) values.NSUnderline = 1
    return values
  }

  function refreshText(node: NativeNode) {
    const state = node.state
    if (!state.stale) return
    state.stale = false
    state.cache.clear()
    const props = node.props
    const view = node.native
    const content = String(props.text ?? node.text ?? '')
    const text = api.NSMutableAttributedString.alloc().initWithString(content)
    text.addAttributesRange(attributes(props), { location: 0, length: content.length })
    if (props.runs) {
      let location = 0
      for (const run of JSON.parse(String(props.runs)) as Record<string, any>[]) {
        const length = String(run.text).length
        if (run.weight || run.color || run.italic)
          text.addAttributesRange(attributes(props, run), { location, length })
        location += length
      }
    }
    view.attributedStringValue = text
    const lines = Number(props.maxLines ?? 0)
    view.maximumNumberOfLines = lines
    view.lineBreakMode =
      lines === 1 ? api.NSLineBreakMode.ByTruncatingTail : api.NSLineBreakMode.ByWordWrapping
    // A label made by AppKit is a single line until its cell is told to wrap.
    view.cell.wraps = lines !== 1
    view.cell.scrollable = false
    view.cell.truncatesLastVisibleLine = lines > 1
    view.selectable = Boolean(props.selectable)
  }

  function measureText(node: NativeNode, available: number) {
    refreshText(node)
    const cache: Map<number, { width: number; height: number }> = node.state.cache
    const known = cache.get(available)
    if (known) return known
    const cell = node.native.cell
    const size = Number.isFinite(available)
      ? cell.cellSizeForBounds(rect(0, 0, Math.max(1, available), 100000))
      : cell.cellSize
    const result = {
      width: Number.isFinite(available)
        ? Math.min(Math.ceil(size.width), available)
        : Math.ceil(size.width),
      height: Math.ceil(size.height),
    }
    cache.set(available, result)
    return result
  }

  function editorOf(node: NativeNode, secure: boolean) {
    const state = node.state
    const previous = state.editor
    const editor = (secure ? MavisSecureField : MavisField).new()
    editor.bordered = false
    editor.bezeled = false
    editor.drawsBackground = false
    editor.focusRingType = api.NSFocusRingType.None
    editor.delegate = state.delegate
    editor.focusChange = (focused: boolean) => {
      if (!focused) return
      focusedNode = node
      const field = editor.currentEditor()
      const correct = node.props.autocorrect
      if (field && correct !== undefined) {
        field.automaticSpellingCorrectionEnabled = Boolean(correct)
        field.continuousSpellCheckingEnabled = Boolean(correct)
      }
      node.props.onFocus?.()
    }
    if (previous) {
      editor.stringValue = previous.stringValue
      editor.frame = previous.frame
      previous.delegate = null
      previous.focusChange = null
      previous.removeFromSuperview()
    }
    node.native.addSubview(editor)
    state.editor = editor
    state.secure = secure
    state.stale = true
  }

  function refreshInput(node: NativeNode) {
    const state = node.state
    if (!state.stale) return
    state.stale = false
    const props = node.props
    if (Boolean(props.secure) !== state.secure) editorOf(node, Boolean(props.secure))
    state.stale = false
    const editor = state.editor
    const face = font(props)
    editor.font = face
    editor.textColor = color(String(props.color ?? '#000000'))
    const multiline = Boolean(props.multiline)
    editor.usesSingleLineMode = !multiline
    editor.cell.wraps = multiline
    editor.cell.scrollable = !multiline
    editor.placeholderAttributedString = api.NSAttributedString.alloc().initWithStringAttributes(
      String(props.placeholder ?? ''),
      { NSFont: face, NSColor: color(String(props.placeholderColor ?? '#888888')) },
    )
    editor.editable = !props.readonly && !props.disabled
    editor.selectable = !props.disabled
    editor.enabled = !props.disabled
    editor.accessibilityIdentifier = String(props.identifier ?? '')
    editor.accessibilityLabel = String(props.label ?? '')
    editor.accessibilityRequired = Boolean(props.required)
    editor.accessibilityHelp = String(props.help ?? '')
    const type = contentTypes[String(props.contentType ?? '')]
    if ('contentType' in editor) editor.contentType = type ? (api[type] ?? null) : null
    state.line = Math.ceil(metrics.defaultLineHeightForFont(face))
  }

  /** A radius never exceeds half the shorter side: `full` is a circle or a pill, as in CSS. */
  /** Layer changes made by the host are not animated; motion goes through Jolt. */
  function quietly(change: () => void) {
    api.CATransaction.begin()
    api.CATransaction.setDisableActions(true)
    try {
      change()
    } finally {
      api.CATransaction.commit()
    }
  }
  function layoutGradient(node: NativeNode) {
    const gradient = node.state?.gradient
    if (!gradient) return
    quietly(() => {
      gradient.frame = node.native.bounds
      gradient.cornerRadius = node.native.layer.cornerRadius
    })
  }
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
    const path = api.CGPathCreateMutable()
    for (const command of commands) {
      if (command[0] === 'M') api.CGPathMoveToPoint(path, null, command[1], command[2])
      else if (command[0] === 'L') api.CGPathAddLineToPoint(path, null, command[1], command[2])
      else if (command[0] === 'C')
        api.CGPathAddCurveToPoint(
          path,
          null,
          command[1],
          command[2],
          command[3],
          command[4],
          command[5],
          command[6],
        )
      else api.CGPathCloseSubpath(path)
    }
    quietly(() => {
      state.layer.frame = node.native.bounds
      state.layer.path = path
    })
  }
  function shapeProperty(node: NativeNode, key: string, value: unknown) {
    const layer = node.state.layer
    if (key === 'path') {
      node.state.commands = value ? parsePath(String(value)) : []
      drawShape(node)
    } else if (key === 'viewBox' || key === 'stretch') drawShape(node)
    else if (key === 'fill' || key === 'stroke') {
      const tint = value ? color(String(value)).CGColor : null
      quietly(() => {
        if (key === 'fill') layer.fillColor = tint
        else layer.strokeColor = tint
      })
    } else if (key === 'strokeWidth') quietly(() => (layer.lineWidth = Number(value ?? 1)))
    else if (key === 'lineCap') quietly(() => (layer.lineCap = String(value ?? 'butt')))
    else if (key === 'lineJoin') quietly(() => (layer.lineJoin = String(value ?? 'miter')))
    else if (key === 'dash')
      quietly(() => (layer.lineDashPattern = Array.isArray(value) && value.length ? value : null))
    else return false
    return true
  }

  function round(node: NativeNode) {
    const radius = node.state?.radius
    if (radius === undefined) return
    const frame = node.applied
    const limit = frame ? Math.min(frame.width, frame.height) / 2 : radius
    node.native.layer.cornerRadius = Math.min(radius, limit)
    if (node.kind === 'press') node.native.ring = Math.min(radius, limit)
    layoutGradient(node)
  }

  function paint(node: NativeNode, key: string, value: unknown) {
    const view = node.native
    const layer = view.layer
    if (key === 'backgroundColor')
      layer.backgroundColor = value ? color(String(value)).CGColor : null
    else if (key === 'radius') {
      node.state.radius = Number(value ?? 0)
      round(node)
    } else if (key === 'borderWidth') layer.borderWidth = Number(value ?? 0)
    else if (key === 'borderColor') layer.borderColor = value ? color(String(value)).CGColor : null
    else if (key === 'clip') layer.masksToBounds = Boolean(value)
    else if (key === 'opacity') view.alphaValue = value === undefined ? 1 : Number(value)
    else if (key === 'shadow') {
      // AppKit owns the shadow of a layer-backed view: it is given as an NSShadow, not on the layer.
      if (!value) view.shadow = null
      else {
        const [x = '0', y = '0', blur = '0', , ...rest] = String(value).split(' ')
        const tint = shadowColor(rest.join(' '))
        const shadow = api.NSShadow.new()
        shadow.shadowColor = tint.color.colorWithAlphaComponent(tint.opacity)
        shadow.shadowOffset = { width: Number(x), height: -Number(y) }
        shadow.shadowBlurRadius = Number(blur) / 2
        layer.masksToBounds = false
        view.shadow = shadow
      }
    } else if (key === 'passthrough') view.passthrough = Boolean(value)
    else if (key === 'hollow') view.hollow = Boolean(value)
    else if (key === 'gradient') {
      const state = node.state
      const gradient = value as Gradient | undefined
      if (!gradient?.colors?.length) {
        state.gradient?.removeFromSuperlayer()
        state.gradient = undefined
        return true
      }
      if (!state.gradient) {
        state.gradient = api.CAGradientLayer.layer()
        // Below the layers of the subviews.
        layer.insertSublayerAtIndex(state.gradient, 0)
      }
      const { start, end } = gradientEnds(gradient.angle)
      quietly(() => {
        state.gradient.colors = gradient.colors.map((tint) => color(tint).CGColor)
        state.gradient.locations = gradient.stops?.length ? [...gradient.stops] : null
        state.gradient.startPoint = start
        state.gradient.endPoint = end
      })
      layoutGradient(node)
    } else return false
    return true
  }

  function semantics(node: NativeNode, key: string, value: unknown) {
    const view = node.native
    if (key === 'identifier') view.accessibilityIdentifier = String(value ?? '')
    else if (key === 'label') {
      view.accessibilityLabel = value === undefined ? null : String(value)
      if (node.kind === 'view' || node.kind === 'scroll')
        view.accessibilityElement = Boolean(value) || Boolean(node.props.role)
    } else if (key === 'accessibilityHidden') view.accessibilityHidden = Boolean(value)
    else if (key === 'role') {
      const role = roles[String(value)]
      if (value === 'none' || value === 'presentation') view.accessibilityElement = false
      else if (role) {
        view.accessibilityRole = role
        view.accessibilitySubrole = value === 'switch' ? 'AXSwitch' : null
        view.accessibilityElement = true
        if (node.props.state !== undefined) reportState(node)
      }
    } else if (key === 'heading') {
      if (value) view.accessibilityRole = 'AXHeading'
    } else if (key === 'hidden') view.hidden = Boolean(value)
    else if (key === 'state') reportState(node)
    else return false
    return true
  }

  function reportState(node: NativeNode) {
    const view = node.native
    const role = String(node.props.role)
    const state = String(node.props.state)
    const checked = checkValues[state]
    if (role === 'button') {
      // A button that stays pressed is read as a toggle, as Safari reads aria-pressed.
      view.accessibilityRole = checked === undefined ? roles.button : 'AXCheckBox'
      view.accessibilitySubrole = checked === undefined ? null : 'AXToggle'
    }
    if (role === 'button' || checkRoles.has(role)) view.accessibilityValue = checked ?? null
    view.accessibilitySelected = state === 'selected' || state === 'current'
  }

  /** Tooltip, cursor and the listeners that need something installed on the view. */
  function pointing(node: NativeNode, key: string, value: unknown) {
    const view = node.native
    if (key === 'tooltip') view.toolTip = value ? String(value) : null
    else if (key === 'cursor') {
      const name = cursors[String(value)]
      view.pointer = name ? api.NSCursor[name] : undefined
      view.window?.invalidateCursorRectsForView(view)
    } else if (key === 'onHover') {
      view.hover = value ? (inside: boolean) => node.props.onHover?.(inside) : null
      track(view)
    } else if (key === 'onDrag') {
      const state = node.state
      if (value && !state.pan) {
        const target = MavisAction.new()
        target.callback = (sender: any) => {
          const phases: Record<number, DragEvent['phase']> = {
            1: 'start',
            2: 'move',
            3: 'end',
            4: 'cancel',
            5: 'cancel',
          }
          const phase = phases[Number(sender.state)]
          if (!phase) return
          if (phase === 'start') {
            view.panned = true
            held?.letGo()
          }
          const at = sender.locationInView(view)
          const moved = sender.translationInView(view)
          node.props.onDrag?.({ phase, x: at.x, y: at.y, dx: moved.x, dy: moved.y })
        }
        const recognizer = api.NSPanGestureRecognizer.alloc().initWithTargetAction(
          target,
          'activate:',
        )
        // A click on a control inside still reaches it when the pointer does not move.
        recognizer.delaysPrimaryMouseButtonEvents = false
        view.addGestureRecognizer(recognizer)
        state.pan = { target, recognizer }
      } else if (!value && state.pan) {
        view.removeGestureRecognizer(state.pan.recognizer)
        state.pan.target.callback = null
        state.pan = undefined
      }
      if (node.kind === 'press') view.dragging = Boolean(value)
    } else if (key === 'onTap') {
      view.tap = value ? (at: { x: number; y: number }) => node.props.onTap?.(at) : null
    } else if (key === 'onKey') {
      if (node.kind === 'press')
        view.keyPress = value ? (event: KeyEvent) => node.props.onKey?.(event) : null
    } else if (key === 'onContext') {
      view.context = value ? (at: { x: number; y: number }) => node.props.onContext?.(at) : null
    } else if (key === 'onDrop') {
      view.drop = value ? (paths: string[]) => node.props.onDrop?.(paths) : null
      if (value) view.registerForDraggedTypes(['public.file-url'])
      else view.unregisterDraggedTypes()
    } else if (key === 'onDropHover') {
      view.dropHover = value ? (inside: boolean) => node.props.onDropHover?.(inside) : null
    } else return false
    return true
  }

  function loadImage(node: NativeNode, value: unknown) {
    const state = node.state
    const token = ++state.token
    const layer = node.native.layer
    if (!value) {
      layer.contents = null
      state.natural = undefined
      host.layout()
      return
    }
    const current = () => !closed && node.state === state && state.token === token
    localImage(String(value)).then(
      (path) => {
        if (!current()) return
        const image = api.NSImage.alloc().initWithContentsOfFile(path)
        const size = image?.size
        if (!image || !size || !size.width || !size.height) {
          node.props.onError?.()
          return
        }
        const scale = Number(window.backingScaleFactor) || 2
        layer.contentsScale = image.recommendedLayerContentsScale(scale)
        layer.contents = image.layerContentsForContentsScale(scale)
        state.natural = { width: Number(size.width), height: Number(size.height) }
        node.props.onLoad?.(state.natural)
        host.layout()
      },
      () => {
        if (current()) node.props.onError?.()
      },
    )
  }

  function filePanel(request: FileRequest) {
    const panel = api.NSOpenPanel.openPanel()
    panel.canChooseFiles = true
    panel.canChooseDirectories = false
    panel.allowsMultipleSelection = request.multiple
    api.objc?.import?.('UniformTypeIdentifiers')
    const kinds = request.accept
      .map((accept) =>
        accept.startsWith('.')
          ? api.UTType?.typeWithFilenameExtension(accept.slice(1))
          : families[accept]
            ? api.UTType?.typeWithIdentifier(families[accept])
            : api.UTType?.typeWithMIMEType(accept),
      )
      // The system invents a type for a name it does not know.
      .filter((kind) => kind && !String(kind.identifier).startsWith('dyn.'))
    // A type the system does not know leaves the dialog open to every file: the selection
    // checks what comes back.
    if (kinds.length && kinds.length === request.accept.length) panel.allowedContentTypes = kinds
    return panel
  }

  const backend: Backend = {
    name: 'AppKit',
    target: 'macos',
    root(node) {
      node.native = rootView
      node.state = { content: rootView }
    },
    create(node) {
      const kind = node.kind
      if (kind === 'text') {
        node.native = api.NSTextField.labelWithString('')
        node.state = { stale: true, cache: new Map() }
        node.measure = (available) => measureText(node, available)
      } else if (kind === 'input') {
        node.native = MavisView.new()
        const delegate = MavisInputDelegate.new()
        node.state = { delegate, stale: true, secure: undefined, line: 17 }
        delegate.change = () => {
          const editor = node.state.editor
          const limit = node.props.maxLength
          if (typeof limit === 'number' && editor.stringValue.length > limit)
            editor.stringValue = String(editor.stringValue).slice(0, limit)
          node.props.onInput?.(String(editor.stringValue))
        }
        delegate.end = () => node.props.onBlur?.()
        delegate.command = (selector: string, field: any) => {
          const key = commandKeys[selector]
          if (
            key &&
            node.props.onKey?.({
              key,
              shift: selector === 'insertBacktab:',
              mod: false,
              alt: false,
            })
          )
            return true
          if (selector === 'insertNewline:') {
            if (node.props.multiline) field.insertNewlineIgnoringFieldEditor(null)
            else node.props.onSubmit?.(String(node.state.editor.stringValue))
            return true
          }
          if (selector === 'cancelOperation:' && node.props.onEscape) {
            node.props.onEscape()
            return true
          }
          return false
        }
        editorOf(node, false)
        node.measure = () => {
          refreshInput(node)
          return { width: 120, height: node.state.line * Number(node.props.rows ?? 1) }
        }
      } else if (kind === 'press') {
        const view = MavisPress.new()
        view.bordered = false
        view.title = ''
        view.setButtonType(api.NSButtonType.MomentaryChange)
        const action = MavisAction.new()
        action.callback = () => node.props.onPress?.()
        view.target = action
        view.action = 'activate'
        view.pressChange = (pressed: boolean) => node.props.onPressChange?.(pressed)
        view.focusChange = (focused: boolean) => {
          if (focused) {
            focusedNode = node
            node.props.onFocus?.()
          } else {
            if (focusedNode === node) focusedNode = null
            node.props.onBlur?.()
          }
        }
        node.native = view
        node.state = { action, content: view }
      } else if (kind === 'scroll') {
        const view = api.NSScrollView.new()
        view.autohidesScrollers = true
        view.drawsBackground = false
        const content = MavisView.new()
        view.documentView = content
        node.native = view
        const clip = view.contentView
        clip.postsBoundsChangedNotifications = true
        const observer =
          api.NSNotificationCenter.defaultCenter.addObserverForNameObjectQueueUsingBlock(
            'NSViewBoundsDidChangeNotification',
            clip,
            null,
            () => {
              if (!closed && node.props.onScroll) node.props.onScroll(backend.scrollOffset(node))
            },
          )
        node.state = { content, observer }
      } else if (kind === 'image') {
        node.native = MavisView.new()
        node.native.wantsLayer = true
        node.native.layer.masksToBounds = true
        node.native.layer.contentsGravity = gravity.cover
        node.state = { token: 0 }
        node.measure = (available) => measureImage(node, available)
      } else if (kind === 'shape') {
        node.native = MavisView.new()
        node.native.wantsLayer = true
        const layer = api.CAShapeLayer.layer()
        layer.fillColor = null
        layer.strokeColor = null
        node.native.layer.addSublayer(layer)
        node.state = { layer, commands: [] }
      } else if (kind === 'spinner') {
        const view = api.NSProgressIndicator.new()
        view.style = api.NSProgressIndicatorStyle.Spinning
        view.indeterminate = true
        view.controlSize = api.NSControlSize.Small
        view.startAnimation(null)
        node.native = view
        node.state = {}
        node.measure = () => {
          const size = Number(node.props.size ?? 16)
          return { width: size, height: size }
        }
      } else {
        node.native = MavisView.new()
        node.state = { content: node.native }
      }
      node.native.wantsLayer = true
    },
    apply(node, key, value) {
      if (closed) return
      if (key.startsWith('on')) {
        pointing(node, key, value)
        return
      }
      if (semantics(node, key, value)) {
        if (node.kind === 'input' && (key === 'identifier' || key === 'label')) {
          node.state.stale = true
          stale.add(node)
        }
        return
      }
      const kind = node.kind
      if (kind === 'text') {
        if (key === 'opacity') node.native.alphaValue = value === undefined ? 1 : Number(value)
        else {
          node.state.stale = true
          stale.add(node)
        }
      } else if (kind === 'input') {
        if (key === 'value') {
          const editor = node.state.editor
          // Re-rendering unrelated state must not move the caret or the selection.
          if (String(editor.stringValue) !== String(value ?? ''))
            editor.stringValue = String(value ?? '')
        } else if (key === 'opacity')
          node.native.alphaValue = value === undefined ? 1 : Number(value)
        else {
          node.state.stale = true
          stale.add(node)
        }
      } else if (kind === 'image') {
        if (key === 'source') loadImage(node, value)
        else if (key === 'fit')
          node.native.layer.contentsGravity = gravity[String(value)] ?? gravity.cover
        else if (key === 'tooltip') node.native.toolTip = value ? String(value) : null
        // A picture always clips to its own box, rounded or not.
        else if (key !== 'clip') paint(node, key, value)
      } else if (kind === 'shape') {
        if (!shapeProperty(node, key, value) && !paint(node, key, value)) pointing(node, key, value)
      } else if (kind === 'spinner') {
        if (key === 'value') {
          const view = node.native
          const known = typeof value === 'number'
          view.indeterminate = !known
          if (known) {
            view.minValue = 0
            view.maxValue = 1
            view.doubleValue = Math.max(0, Math.min(1, value))
          } else view.startAnimation(null)
        } else if (key === 'color' && value) {
          const [red, green, blue] = [1, 3, 5].map(
            (index) => Number.parseInt(String(value).slice(index, index + 2), 16) / 255,
          )
          const light = 0.2126 * red! + 0.7152 * green! + 0.0722 * blue! > 0.6
          node.native.appearance = api.NSAppearance.appearanceNamed(
            light ? 'NSAppearanceNameDarkAqua' : 'NSAppearanceNameAqua',
          )
        } else if (key === 'opacity')
          node.native.alphaValue = value === undefined ? 1 : Number(value)
      } else if (!paint(node, key, value) && !pointing(node, key, value)) {
        if (kind === 'press') {
          if (key === 'disabled') node.native.enabled = !value
          else if (key === 'shortcut') {
            const { key: equivalent, mask } = shortcut(value)
            node.native.keyEquivalent = equivalent
            node.native.keyEquivalentModifierMask = mask
          } else if (key === 'busy') node.native.accessibilityHelp = value ? 'Busy' : ''
          else if (key === 'focusable') node.native.refusesFirstResponder = value === false
        } else if (kind === 'scroll' && key === 'scroll') {
          node.native.hasVerticalScroller = value === 'y'
          node.native.hasHorizontalScroller = value === 'x'
        }
      }
    },
    insert(parent, child, before) {
      const container = parent.state.content
      if (before?.native)
        container.addSubviewPositionedRelativeTo(
          child.native,
          api.NSWindowOrderingMode.Below,
          before.native,
        )
      else container.addSubview(child.native)
    },
    remove(child) {
      child.native.removeFromSuperview()
    },
    frame(node) {
      const { x, y, width: w, height: h, contentWidth, contentHeight } = node.applied!
      const view = node.native
      if (node.kind === 'text') {
        refreshText(node)
        if (node.props.icon) {
          // A glyph is drawn in the line box of its font, taller than the icon it is sized as.
          const natural = Math.ceil(view.cell.cellSize.height)
          view.frame = rect(x, y - (natural - h) / 2, w, natural)
          return
        }
      } else if (node.kind === 'input') {
        refreshInput(node)
        node.state.editor.frame = rect(0, 0, w, h)
      } else if (node.kind === 'scroll') {
        node.state.content.frame = rect(0, 0, contentWidth ?? w, contentHeight ?? h)
      }
      view.frame = rect(x, y, w, h)
      round(node)
      layoutGradient(node)
      if (node.kind === 'shape') drawShape(node)
    },
    release(node) {
      const state = node.state
      stale.delete(node)
      if (focusedNode === node) focusedNode = null
      if (!state) return
      if (node.native.context) node.native.context = null
      if (node.native.drop || node.native.dropHover) node.native.drop = node.native.dropHover = null
      if (state.editor) {
        state.editor.delegate = null
        state.editor.focusChange = null
      }
      if (state.delegate) state.delegate.change = state.delegate.end = state.delegate.command = null
      if (state.action) {
        state.action.callback = null
        node.native.target = null
        node.native.pressChange = undefined
        node.native.keyPress = null
        node.native.focusChange = null
      }
      if (state.pan) {
        node.native.removeGestureRecognizer(state.pan.recognizer)
        state.pan.target.callback = null
      }
      node.native.tap = null
      if (held === node.native) held = undefined
      if (state.observer) api.NSNotificationCenter.defaultCenter.removeObserver(state.observer)
      if (node.native.hover) {
        node.native.hover = null
        track(node.native)
      }
      if (node.kind === 'spinner') node.native.stopAnimation(null)
      node.state = undefined
    },
    viewport() {
      const size = window.contentView.bounds.size
      return { width: size.width, height: size.height }
    },
    insets() {
      const insets = rootView.safeAreaInsets
      return {
        top: Number(insets?.top ?? 0),
        right: Number(insets?.right ?? 0),
        bottom: Number(insets?.bottom ?? 0),
        left: Number(insets?.left ?? 0),
      }
    },
    onResize(listener) {
      resized = listener
    },
    onClose(listener) {
      closing = listener
    },
    appearance(dark, background) {
      if (closed) return
      window.appearance = api.NSAppearance.appearanceNamed(
        dark ? 'NSAppearanceNameDarkAqua' : 'NSAppearanceNameAqua',
      )
      window.backgroundColor = color(background)
      rootView.layer.backgroundColor = color(background).CGColor
    },
    systemAppearance: () =>
      String(api.NSUserDefaults.standardUserDefaults.stringForKey('AppleInterfaceStyle')) === 'Dark'
        ? 'dark'
        : 'light',
    onSystemAppearance(listener) {
      const center = api.NSDistributedNotificationCenter.defaultCenter
      const observer = center.addObserverForNameObjectQueueUsingBlock(
        'AppleInterfaceThemeChangedNotification',
        null,
        null,
        () => listener(backend.systemAppearance()),
      )
      return () => center.removeObserver(observer)
    },
    reducedMotion: () =>
      Boolean(api.NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion),
    visible: () =>
      offscreen || (Number(window.occlusionState) & api.NSWindowOcclusionState.Visible) !== 0,
    onVisibility(listener) {
      occluded = listener
    },
    motionValue: (node, initial) => motionValue(initial, { view: node.native }),
    pointerSource: (node) => pointerSource(node.native),
    motion: (node) => registerMotion(appKitMotion(node.native)),
    presented(node) {
      const layer = node.native.layer
      if (!layer) return { x: 0, y: 0, scaleX: 1, scaleY: 1 }
      // As the driver reads it: the presentation layer only while a track of its own runs.
      const read = (key: string) =>
        Number(
          (layer.animationForKey(`jolt.${key}`)
            ? (layer.presentationLayer() ?? layer)
            : layer
          ).valueForKeyPath(key),
        )
      return {
        x: read('transform.translation.x'),
        y: read('transform.translation.y'),
        scaleX: read('transform.scale.x'),
        scaleY: read('transform.scale.y'),
      }
    },
    focus(node) {
      window.makeFirstResponder(node ? (node.state?.editor ?? node.native) : null)
    },
    focused() {
      const node = focusedNode
      if (closed || !node?.native) return null
      // An editor that has the keyboard edits through the field editor of the window.
      if (node.kind === 'input') return node.state.editor.currentEditor() ? node : null
      return window.firstResponder === node.native ? node : null
    },
    onKey(listener) {
      keyFilter = listener
    },
    chooseFiles(request) {
      if (options.chooseFiles) return options.chooseFiles(request)
      // A dialog is something on screen.
      if (offscreen || closed) return Promise.resolve(null)
      return new Promise((resolve) => {
        const panel = filePanel(request)
        panel.beginSheetModalForWindowCompletionHandler(window, (response: unknown) => {
          const urls = Number(response) === 1 ? panel.URLs : null
          const paths: string[] = []
          for (let index = 0; index < Number(urls?.count ?? 0); index++)
            paths.push(String(urls.objectAtIndex(index).path))
          resolve(urls ? paths : null)
        })
      })
    },
    title(text) {
      if (!closed) window.title = text
    },
    menu(name, commands) {
      const submenu = api.NSMenu.alloc().initWithTitle(name)
      submenu.autoenablesItems = false
      const targets: any[] = []
      for (const command of commands) {
        const { key, mask } = shortcut(command.shortcut)
        const item = submenu.addItemWithTitleActionKeyEquivalent(command.label, 'activate:', key)
        if (key) item.keyEquivalentModifierMask = mask
        const target = MavisAction.new()
        target.callback = () => command.action()
        item.target = target
        item.action = 'activate'
        item.enabled = !command.disabled
        targets.push(target)
      }
      const entry = api.NSMenuItem.new()
      entry.submenu = submenu
      menuBar.addItem(entry)
      retained.push(...targets)
      return () => {
        if (Number(menuBar.indexOfItem(entry)) >= 0) menuBar.removeItem(entry)
        for (const target of targets) target.callback = null
      }
    },
    scrollOffset(node) {
      const origin = node.native.contentView.bounds.origin
      return { x: Number(origin.x), y: Number(origin.y) }
    },
    scrollTo(node, x, y, animated = false) {
      const view = node.native
      const clip = view.contentView
      const content = node.state.content.frame.size
      const visible = clip.bounds.size
      const point = {
        x: Math.max(0, Math.min(x, content.width - visible.width)),
        y: Math.max(0, Math.min(y, content.height - visible.height)),
      }
      if (animated && !backend.reducedMotion()) {
        api.NSAnimationContext.beginGrouping()
        api.NSAnimationContext.currentContext.duration = 0.25
        clip.animator().setBoundsOrigin(point)
        api.NSAnimationContext.endGrouping()
      } else clip.scrollToPoint(point)
      view.reflectScrolledClipView(clip)
    },
    announce(message) {
      api.NSAccessibilityPostNotificationWithUserInfo?.(
        window,
        api.NSAccessibilityAnnouncementRequestedNotification,
        { AXAnnouncementKey: message, AXPriorityKey: 90 },
      )
    },
    open(url) {
      api.NSWorkspace.sharedWorkspace.openURL(api.NSURL.URLWithString(url))
    },
    show() {
      if (!offscreen) {
        app.finishLaunching()
        window.center()
        window.makeKeyAndOrderFront(null)
        app.activateIgnoringOtherApps(true)
      }
      const turn = () => {
        if (closed) return
        for (let index = 0; index < 64; index++) {
          const event = app.nextEventMatchingMaskUntilDateInModeDequeue(
            api.NSEventMask.Any,
            null,
            'kCFRunLoopDefaultMode',
            true,
          )
          if (!event) break
          if (!intercepted(event)) app.sendEvent(event)
        }
        app.updateWindows()
        pump = setTimeout(turn, 4)
      }
      turn()
    },
    close() {
      window.performClose(null)
      if (offscreen) closing()
    },
    stop() {
      closed = true
      clearTimeout(pump)
      window.delegate = null
      keyFilter = null
      delegate.resize = delegate.close = delegate.occlusion = null
      for (const target of retained) target.callback = null
      if (!offscreen) app.mainMenu = null
    },
    afterLayout() {
      for (const node of stale) {
        if (!node.state) continue
        if (node.kind === 'text') refreshText(node)
        else refreshInput(node)
      }
      stale.clear()
      if (!offscreen) window.recalculateKeyViewLoop()
    },
  }

  const delegate = MavisWindowDelegate.new()
  delegate.resize = () => resized()
  delegate.close = () => closing()
  delegate.occlusion = () => occluded()
  window.delegate = delegate

  const menuBar = api.NSMenu.new()
  function systemMenu(
    name: string,
    items: readonly (readonly [string, string, string, (() => void)?])[],
  ) {
    const submenu = api.NSMenu.alloc().initWithTitle(name)
    for (const [label, selector, key, callback] of items) {
      const item = submenu.addItemWithTitleActionKeyEquivalent(label, selector, key)
      if (callback) {
        const target = MavisAction.new()
        target.callback = callback
        item.target = target
        item.action = 'activate'
        retained.push(target)
      }
    }
    const item = api.NSMenuItem.new()
    item.submenu = submenu
    menuBar.addItem(item)
  }
  const addMenu = (name: string, items: readonly MacMenuItem[]) =>
    systemMenu(
      name,
      items.map(({ label, key = '', action }) => [label, 'activate:', key, action] as const),
    )
  systemMenu(title, [[`Quit ${title}`, 'activate:', 'q', () => window.performClose(null)]])
  systemMenu('Edit', [
    ['Undo', 'undo:', 'z'],
    ['Redo', 'redo:', 'Z'],
    ['Cut', 'cut:', 'x'],
    ['Copy', 'copy:', 'c'],
    ['Paste', 'paste:', 'v'],
    ['Select All', 'selectAll:', 'a'],
  ])
  if (!offscreen) app.mainMenu = menuBar

  const host = createDesktopHost(backend, onClose)
  /** Delivers an event to the window the way the event loop does. */
  const sendEvent = (event: any) => {
    if (!intercepted(event)) window.sendEvent(event)
  }
  return Object.assign(host, { window, addMenu, menuBar, filePanel, sendEvent })
}
