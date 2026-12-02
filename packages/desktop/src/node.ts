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
  dispose?: () => void
}

export interface NativeHost {
  create(kind: string): NativeNode
  update(node: NativeNode, key?: string, previous?: unknown): void
  attach(node: NativeNode, parent: NativeNode): void
  detach(node: NativeNode): void
  layout(): void
}

export interface DesktopPlayback {
  finished: Promise<boolean>
  cancel(): void
}

export type DesktopMotionProperty = 'opacity' | 'x' | 'y' | 'scaleX' | 'scaleY' | 'rotate'

export interface DesktopMotion {
  animate(
    property: DesktopMotionProperty,
    to: number,
    options?: {
      duration?: number
      ease?: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut'
      reducedMotion?: boolean
    },
  ): DesktopPlayback
  dispose(): void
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
]
const view = [...layout, ...semantics, ...paint]
const font = ['fontSize', 'fontWeight', 'fontFamily', 'lineHeight', 'color']

/** The vocabulary between the components and a host: every value already resolved. */
export const hostProps: Readonly<Record<string, readonly string[]>> = Object.freeze({
  view,
  scroll: view,
  press: [...view, 'disabled', 'busy', 'shortcut', 'focusColor', 'onPress', 'onPressChange'],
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
  ],
  spinner: [...layout, ...semantics, 'opacity', 'size', 'color'],
})

/** What an operating system supplies. Everything above it is shared between the hosts. */
export interface Backend {
  name: string
  target: 'macos' | 'windows'
  root(node: NativeNode): void
  create(node: NativeNode): void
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
  motion(node: NativeNode): DesktopMotion
  focus(node: NativeNode | null): void
  announce(message: string): void
  open(url: string): void
  show(): void
  close(): void
  stop(): void
  afterLayout?(): void
}
