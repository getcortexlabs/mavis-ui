import type { Frame, LayoutNode, LayoutProps } from './layout.js'

/** A node of the desktop tree. Hosts own `native`; the renderer owns the rest. */
export interface NativeNode extends LayoutNode {
  kind: string
  text: string
  props: LayoutProps & Record<string, any>
  children: NativeNode[]
  parent: NativeNode | null
  native?: any
  /** Private to the backend: delegates, editors, layers. */
  state?: any
  applied?: Frame & { contentWidth?: number; contentHeight?: number }
  /** Stays the last of its siblings: the overlay of the window. */
  pinned?: boolean
  dispose?: () => void
}

export interface NativeHost {
  create(kind: string, initial?: Record<string, unknown> | null): NativeNode
  update(node: NativeNode, key?: string, previous?: unknown): void
  attach(node: NativeNode, parent: NativeNode): void
  /** Takes the view out of the window and keeps it, for KeepAlive to attach again later. */
  park(node: NativeNode): void
  detach(node: NativeNode): void
  layout(): void
  /**
   * Asked before a removed node is torn down. True keeps its view where it is, out of the layout,
   * until `finish` completes the removal: a motion region lets a child leave with motion.
   */
  leave?(node: NativeNode, finish: () => void): boolean
}

export interface DesktopPlayback {
  finished: Promise<boolean>
  readonly paused: boolean
  /** Holds every property at its presented value until `play()`. */
  pause(): void
  play(): void
  cancel(): void
}

/** Where the drivers present a node: its translation and scale, which layout frames leave out. */
export interface DesktopPose {
  x: number
  y: number
  scaleX: number
  scaleY: number
}

export type DesktopMotionProperty = 'opacity' | 'x' | 'y' | 'scaleX' | 'scaleY' | 'rotate'

export type DesktopEase = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut'

/** A tween, or a spring that starts from the presented value and velocity. */
export interface DesktopTransition {
  type?: 'tween' | 'spring'
  duration?: number
  /** One easing, or one per segment between keyframes. */
  ease?: DesktopEase | readonly DesktopEase[]
  bounce?: number
  velocity?: number
  delay?: number
  /** How many more times to play it: an integer up to 1000 or Infinity. */
  repeat?: number
  repeatType?: 'loop' | 'reverse'
  /** Milliseconds to hold the end before each repeat. */
  repeatDelay?: number
  reducedMotion?: boolean
}

/** Targets, or keyframes where `null` stands for the presented value. */
export type DesktopMotionValues = Partial<
  Record<DesktopMotionProperty | 'scale', number | readonly (number | null)[]>
>

export interface DesktopMotion {
  animate(property: DesktopMotionProperty, to: number, options?: DesktopTransition): DesktopPlayback
  animate(values: DesktopMotionValues, transition?: DesktopTransition): DesktopPlayback
  /** The point scale and rotation pivot on, in fractions of the size. The default is the centre. */
  configure(options: { origin?: 'center' | { x: number; y: number } }): void
  dispose(): void
}

/** A drag over a node, in the coordinates of that node. `dx` and `dy` are since it began. */
export interface DragEvent {
  phase: 'start' | 'move' | 'end' | 'cancel'
  x: number
  y: number
  dx: number
  dy: number
}

/** A key pressed on a focused control. Names follow `KeyboardEvent.key`. */
export interface KeyEvent {
  key: string
  shift: boolean
  mod: boolean
  alt: boolean
}

export type Cursor = 'default' | 'pointer' | 'grab' | 'resize-x' | 'resize-y'

/** A linear gradient behind a view. The angle follows CSS: 180, the default, runs downwards. */
export interface Gradient {
  colors: readonly string[]
  /** Where each colour sits, from 0 to 1; evenly spaced when absent. */
  stops?: readonly number[]
  angle?: number
}

/** The ends of a gradient in the unit square of its box, y downwards. */
export function gradientEnds(angle = 180) {
  const radians = (angle * Math.PI) / 180
  const dx = Math.sin(radians) / 2
  const dy = -Math.cos(radians) / 2
  const at = (value: number) => Math.round(value * 1e6) / 1e6
  return {
    start: { x: at(0.5 - dx), y: at(0.5 - dy) },
    end: { x: at(0.5 + dx), y: at(0.5 + dy) },
  }
}

/** What the person may choose in the dialog of the system. */
export interface FileRequest {
  multiple: boolean
  /** Extensions (`.pdf`), MIME types or MIME families (`image/*`); empty accepts anything. */
  accept: readonly string[]
}

/** A command of the application: an item of the menu bar on the Mac, a shortcut on Windows. */
export interface MenuCommand {
  label: string
  /** `mod+shift+k`: mod is Command on the Mac and Control on Windows. */
  shortcut?: string
  disabled?: boolean
  action(): void
}

const layout = [
  'hidden',
  'absolute',
  'layout',
  'direction',
  'justify',
  'align',
  'alignSelf',
  'justifySelf',
  'wrap',
  'gap',
  'paddingX',
  'paddingY',
  'paddingTop',
  'paddingBottom',
  'paddingLeft',
  'paddingRight',
  'width',
  'height',
  'minWidth',
  'minHeight',
  'maxWidth',
  'grow',
  'shrink',
  'columns',
  'minColumnWidth',
  'span',
  'scroll',
  'aspectRatio',
  'offsetX',
  'offsetY',
]
const semantics = ['identifier', 'label', 'role', 'accessibilityHidden', 'heading', 'state']
const paint = [
  'backgroundColor',
  'radius',
  'borderWidth',
  'borderColor',
  'shadow',
  'opacity',
  'clip',
  'passthrough',
  'hollow',
  'gradient',
]
/**
 * Pointer behaviour a view or a pressable can declare. `onTap` reports a primary press that ends
 * where it began, with the point in the coordinates of the node: a track jumps to that point.
 */
const pointer = [
  'tooltip',
  'cursor',
  'onHover',
  'onDrag',
  'onTap',
  'onContext',
  'onDrop',
  'onDropHover',
]
const view = [...layout, ...semantics, ...paint, ...pointer]
const font = ['fontSize', 'fontWeight', 'fontFamily', 'lineHeight', 'color']

/** The vocabulary between the components and a host: every value already resolved. */
export const hostProps: Readonly<Record<string, readonly string[]>> = Object.freeze({
  view,
  scroll: [...view, 'onScroll'],
  press: [
    ...view,
    'disabled',
    'busy',
    'shortcut',
    'focusable',
    'focusColor',
    'onPress',
    'onPressChange',
    'onKey',
    'onFocus',
    'onBlur',
  ],
  image: [...layout, ...semantics, ...paint, 'tooltip', 'source', 'fit', 'onLoad', 'onError'],
  text: [
    ...layout,
    ...semantics,
    ...font,
    'opacity',
    'text',
    'runs',
    'icon',
    'italic',
    'letterSpacing',
    'textAlign',
    'maxLines',
    'underline',
    'selectable',
  ],
  input: [
    ...layout,
    ...semantics,
    ...font,
    'opacity',
    'value',
    'placeholder',
    'placeholderColor',
    'secure',
    'multiline',
    'rows',
    'readonly',
    'disabled',
    'required',
    'invalid',
    'maxLength',
    'autocorrect',
    'contentType',
    'help',
    'onInput',
    'onSubmit',
    'onEscape',
    'onFocus',
    'onBlur',
    'onKey',
  ],
  spinner: [...layout, ...semantics, 'opacity', 'size', 'color', 'value'],
  /** A vector shape: SVG path data in the coordinates of its view box, or of its own frame. */
  shape: [
    ...layout,
    ...semantics,
    ...pointer,
    'opacity',
    'path',
    'viewBox',
    'stretch',
    'fill',
    'stroke',
    'strokeWidth',
    'lineCap',
    'lineJoin',
    'dash',
  ],
})

/** What an operating system supplies. Everything above it is shared between the hosts. */
export interface Backend {
  name: string
  target: 'macos' | 'windows'
  root(node: NativeNode): void
  create(node: NativeNode, initial?: Record<string, unknown> | null): void
  apply(node: NativeNode, key: string, value: unknown, previous: unknown): void
  insert(parent: NativeNode, child: NativeNode, before: NativeNode | undefined): void
  remove(child: NativeNode): void
  frame(node: NativeNode): void
  release(node: NativeNode): void
  viewport(): { width: number; height: number }
  insets(): { top: number; right: number; bottom: number; left: number }
  onResize(listener: () => void): void
  onClose(listener: () => void): void
  appearance(dark: boolean, background: string): void
  systemAppearance(): 'light' | 'dark'
  onSystemAppearance(listener: (appearance: 'light' | 'dark') => void): () => void
  reducedMotion(): boolean
  /** Whether the window can be seen: false while it is hidden, and on the Mac also while it is minimized or covered. */
  visible(): boolean
  /** Called when the window may have been hidden or shown. */
  onVisibility(listener: () => void): void
  motionValue?(
    node: NativeNode,
    initial: number,
  ): ReturnType<typeof import('@rafaelaugusto/jolt/appkit').motionValue>
  pointerSource?(node: NativeNode): import('@rafaelaugusto/jolt/windows').DesktopPointerSource
  motion(node: NativeNode): DesktopMotion
  focus(node: NativeNode | null): void
  /** The control that has the keyboard, when it is one of the tree. */
  focused(): NativeNode | null
  /** Every key pressed in the window, before the control that has the keyboard. */
  onKey(listener: (event: KeyEvent) => boolean | void): void
  /** The paths chosen in the dialog of the system, or null when it was dismissed. */
  chooseFiles(request: FileRequest): Promise<string[] | null>
  title(text: string): void
  /** Adds commands under a name; the returned function takes them away. */
  menu(name: string, commands: readonly MenuCommand[]): () => void
  /** The translation and scale a motion owner presents on a node right now. */
  presented?(node: NativeNode): DesktopPose
  /** The offset of a scrolling node, and a way to move it. */
  scrollOffset(node: NativeNode): { x: number; y: number }
  scrollTo(node: NativeNode, x: number, y: number, animated?: boolean): void
  announce(message: string): void
  open(url: string): void
  show(): void
  close(): void
  stop(): void
  afterLayout?(): void
}
