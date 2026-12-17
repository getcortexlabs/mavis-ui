import { layoutTree } from './layout.js'
import {
  hostProps,
  type Backend,
  type DesktopMotion,
  type DesktopPose,
  type KeyEvent,
  type NativeHost,
  type NativeNode,
} from './node.js'

export interface FocusScopeOptions {
  /** Escape was pressed while the scope was the innermost one. */
  onEscape?: () => void
  /** The control that takes the keyboard when the scope opens; the first one by default. */
  initial?: NativeNode | (() => NativeNode | undefined)
}

export interface DesktopHost extends NativeHost {
  readonly root: NativeNode
  /** A layer above the screens that only takes the pointer where it has content. */
  readonly overlay: NativeNode
  readonly nodes: Set<NativeNode>
  readonly backend: Backend
  readonly closed: boolean
  /** The node in the window whose `identifier` is the id or testId a component was given. */
  find(identifier: string): NativeNode | undefined
  /** Runs once after the next layout, when frames are final. */
  afterLayout(callback: () => void): void
  /** Runs after every layout, until the returned function is called. */
  onLayout(listener: () => void): () => void
  /** Where a node is in the window, with the scrolling of its ancestors taken into account. */
  frameInWindow(node: NativeNode): { x: number; y: number; width: number; height: number }
  /** Reports that a scrolling node moved, to every `onScroll` listener. */
  scrolled(node: NativeNode): void
  /** Runs when a scrolling node that reports itself moves, until the returned function is called. */
  onScroll(listener: (node: NativeNode) => void): () => void
  /**
   * Lets the direct children removed from a container leave with motion: `keep` decides for each
   * one and calls `finish` once it has left. The returned function stops asking.
   */
  onLeave(
    container: NativeNode,
    keep: (node: NativeNode, finish: () => void) => boolean,
  ): () => void
  /** The translation and scale a node presents, at rest when no motion owner has moved it. */
  presented(node: NativeNode): DesktopPose
  /** Whether a node has a motion owner, for work that must not create one. */
  moved(node: NativeNode): boolean
  /**
   * Keys pressed in the window, before the control that has the keyboard and before a focus
   * scope. The latest listener is asked first; one that returns true keeps the key.
   */
  onKey(listener: (event: KeyEvent) => boolean | void): () => void
  /** The controls of a subtree that take the keyboard, in reading order. */
  tabStops(node: NativeNode): NativeNode[]
  /**
   * Keeps the keyboard inside a subtree: Tab cycles through its controls and Escape is reported.
   * The returned function ends the scope and gives the keyboard back to the control that had it.
   */
  focusScope(node: NativeNode, options?: FocusScopeOptions): () => void
  motion(node: NativeNode): DesktopMotion
  reducedMotion(): boolean
  setReducedMotion(value: boolean | null): void
  onReducedMotion(listener: () => void): () => void
  /** Whether the window can be seen, for work that is wasted behind other windows. */
  visible(): boolean
  onVisibility(listener: () => void): () => void
  show(): void
  close(): void
  stop(): void
}

const same = (a: NativeNode['applied'], b: NativeNode['applied']) =>
  a !== undefined &&
  b !== undefined &&
  a.x === b.x &&
  a.y === b.y &&
  a.width === b.width &&
  a.height === b.height &&
  a.contentWidth === b.contentWidth &&
  a.contentHeight === b.contentHeight

/** The tree, scheduling and layout every desktop host shares. */
export function createDesktopHost(backend: Backend, onClose: () => void = () => {}): DesktopHost {
  const root: NativeNode = {
    kind: 'root',
    text: '',
    props: { layout: 'layers' },
    children: [],
    parent: null,
  }
  backend.root(root)
  const nodes = new Set<NativeNode>([root])
  const motions = new Map<NativeNode, DesktopMotion>()
  const pending: (() => void)[] = []
  const layoutListeners = new Set<() => void>()
  const scrollListeners = new Set<(node: NativeNode) => void>()
  const leaving = new Map<NativeNode, (node: NativeNode, finish: () => void) => boolean>()
  const motionListeners = new Set<() => void>()
  const visibilityListeners = new Set<() => void>()
  const visibilityChanged = () => {
    for (const listener of visibilityListeners) listener()
  }
  backend.onVisibility(visibilityChanged)
  let closed = false
  let scheduled = false
  let reduced: boolean | null = null

  function create(kind: string, initial?: Record<string, unknown> | null): NativeNode {
    if (kind[0] !== '#' && !(kind in hostProps))
      throw new Error(
        `<${kind}> is not a desktop element. Shared screens are built from Mavis components.`,
      )
    const node: NativeNode = { kind, text: '', props: {}, children: [], parent: null }
    nodes.add(node)
    if (kind[0] === '#') return node
    backend.create(node, initial)
    node.dispose = () => {
      motions.get(node)?.dispose()
      motions.delete(node)
      backend.release(node)
      nodes.delete(node)
    }
    return node
  }

  function update(node: NativeNode, key?: string, previous?: unknown) {
    if (closed) return
    if (node.kind[0] === '#' || key === undefined) {
      if (node.kind === 'text') {
        backend.apply(node, 'text', node.text, undefined)
        layout()
      } else if (node.text.trim() && node.kind !== '#comment')
        throw new Error('Text belongs inside MText on desktop; a layout cannot show it.')
      return
    }
    if (!hostProps[node.kind]!.includes(key))
      throw new Error(`<${node.kind}> has no ${key} on the ${backend.name} host.`)
    backend.apply(node, key, node.props[key], previous)
    layout()
  }

  function attach(node: NativeNode, parent: NativeNode) {
    if (closed) return
    if (!node.native) {
      if (node.kind === '#text' && node.text.trim())
        throw new Error('Text belongs inside MText on desktop; a layout cannot show it.')
      return
    }
    const siblings = parent.children
    let before: NativeNode | undefined
    for (let index = siblings.indexOf(node) + 1; index < siblings.length; index++)
      if (siblings[index]!.native) {
        before = siblings[index]
        break
      }
    backend.insert(parent, node, before)
  }

  function park(node: NativeNode) {
    if (node.native && !closed) backend.remove(node)
    node.applied = undefined
  }

  function detach(node: NativeNode) {
    if (node.native && !closed) backend.remove(node)
    node.applied = undefined
    nodes.delete(node)
    // Once the app is gone, an empty overlay is all the window holds: it goes too, and comes
    // back the next time a layer asks for it.
    const layer = overlay
    if (layer && node !== layer && !layer.children.length && root.children.length === 1) {
      overlay = undefined
      root.children.splice(root.children.indexOf(layer), 1)
      layer.parent = null
      layer.dispose?.()
      detach(layer)
    }
  }

  function place(node: NativeNode) {
    for (const child of node.children) {
      if (!child.native || child.props.hidden || !child.frame) continue
      const next = {
        ...child.frame,
        contentWidth: child.contentSize?.width,
        contentHeight: child.contentSize?.height,
      }
      if (!same(child.applied, next)) {
        child.applied = next
        backend.frame(child)
      }
      place(child)
    }
  }

  function flush() {
    scheduled = false
    if (closed) return
    const { width, height } = backend.viewport()
    layoutTree(root, width, height)
    place(root)
    backend.afterLayout?.()
    for (const callback of pending.splice(0)) callback()
    for (const listener of [...layoutListeners]) listener()
  }

  function layout() {
    if (scheduled || closed) return
    scheduled = true
    queueMicrotask(flush)
  }

  function stop() {
    if (closed) return
    closed = true
    for (const motion of motions.values()) motion.dispose()
    motions.clear()
    layoutListeners.clear()
    scrollListeners.clear()
    leaving.clear()
    keyListeners.length = scopes.length = 0
    for (const node of nodes) if (node !== root) backend.release(node)
    nodes.clear()
    backend.stop()
  }

  const keyListeners: ((event: KeyEvent) => boolean | void)[] = []
  const scopes: { node: NativeNode; options: FocusScopeOptions; restore: NativeNode | null }[] = []
  const attached = (node: NativeNode | null) => {
    for (let current = node; current; current = current.parent) if (current === root) return true
    return false
  }
  function tabStops(node: NativeNode, stops: NativeNode[] = []) {
    const props = node.props
    if (!node.native || props.hidden || props.passthrough || props.accessibilityHidden) return stops
    const control = node.kind === 'input' || node.kind === 'press'
    if (control && !props.disabled && props.focusable !== false) stops.push(node)
    for (const child of node.children) tabStops(child, stops)
    return stops
  }
  backend.onKey((event) => {
    if (closed) return false
    for (let index = keyListeners.length - 1; index >= 0; index--)
      if (keyListeners[index]!(event)) return true
    const scope = scopes.at(-1)
    if (!scope) return false
    if (event.key === 'Escape' && scope.options.onEscape) {
      scope.options.onEscape()
      return true
    }
    if (event.key !== 'Tab' || event.mod || event.alt) return false
    const stops = tabStops(scope.node)
    if (!stops.length) return true
    const current = stops.indexOf(backend.focused()!)
    const next = event.shift
      ? current <= 0
        ? stops.length - 1
        : current - 1
      : (current + 1) % stops.length
    backend.focus(stops[next]!)
    return true
  })
  backend.onResize(layout)
  let overlay: NativeNode | undefined
  const api: DesktopHost = {
    root,
    get overlay() {
      if (!overlay) {
        overlay = create('view')
        overlay.pinned = true
        overlay.props = { absolute: true, layout: 'layers', hollow: true }
        backend.apply(overlay, 'hollow', true, undefined)
        overlay.parent = root
        root.children.push(overlay)
        attach(overlay, root)
        layout()
      }
      return overlay
    },
    nodes,
    backend,
    create,
    update,
    attach,
    park,
    detach,
    layout,
    leave(node, finish) {
      const keep = !closed && node.parent ? leaving.get(node.parent) : undefined
      return Boolean(keep?.(node, finish))
    },
    find: (identifier) =>
      [...nodes].find((node) => node.props.identifier === identifier && attached(node)),
    afterLayout(callback) {
      pending.push(callback)
      layout()
    },
    onLayout(listener) {
      layoutListeners.add(listener)
      return () => layoutListeners.delete(listener)
    },
    frameInWindow(node) {
      const frame = node.frame ?? { x: 0, y: 0, width: 0, height: 0 }
      let { x, y } = frame
      for (let parent = node.parent; parent && parent !== root; parent = parent.parent) {
        x += parent.frame?.x ?? 0
        y += parent.frame?.y ?? 0
        if (parent.kind === 'scroll' && parent.native) {
          const offset = backend.scrollOffset(parent)
          x -= offset.x
          y -= offset.y
        }
      }
      return { x, y, width: frame.width, height: frame.height }
    },
    scrolled(node) {
      if (closed) return
      for (const listener of [...scrollListeners]) listener(node)
    },
    onScroll(listener) {
      scrollListeners.add(listener)
      return () => scrollListeners.delete(listener)
    },
    onLeave(container, keep) {
      leaving.set(container, keep)
      return () => {
        if (leaving.get(container) === keep) leaving.delete(container)
      }
    },
    presented(node) {
      const rest = { x: 0, y: 0, scaleX: 1, scaleY: 1 }
      return motions.has(node) && !closed ? (backend.presented?.(node) ?? rest) : rest
    },
    moved: (node) => motions.has(node),
    onKey(listener) {
      keyListeners.push(listener)
      return () => {
        const index = keyListeners.indexOf(listener)
        if (index >= 0) keyListeners.splice(index, 1)
      }
    },
    tabStops: (node) => tabStops(node),
    focusScope(node, options = {}) {
      const scope = { node, options, restore: backend.focused() }
      scopes.push(scope)
      // The controls of the scope exist once it has been laid out.
      api.afterLayout(() => {
        if (!scopes.includes(scope)) return
        const initial = typeof options.initial === 'function' ? options.initial() : options.initial
        const first = initial ?? tabStops(node)[0]
        if (first) backend.focus(first)
      })
      return () => {
        const index = scopes.indexOf(scope)
        if (index < 0) return
        const innermost = index === scopes.length - 1
        scopes.splice(index, 1)
        if (closed || !innermost) return
        // A click may have taken the keyboard to something outside the scope: it stays there.
        const current = backend.focused()
        let outside = Boolean(current && attached(current))
        for (let inner = current; inner && outside; inner = inner.parent)
          if (inner === node) outside = false
        if (outside) return
        if (scope.restore?.native && attached(scope.restore)) backend.focus(scope.restore)
        else backend.focus(null)
      }
    },
    motion(node) {
      let motion = motions.get(node)
      if (!motion) motions.set(node, (motion = backend.motion(node)))
      return motion
    },
    reducedMotion: () => reduced ?? backend.reducedMotion(),
    setReducedMotion(value) {
      reduced = value
      for (const listener of motionListeners) listener()
    },
    onReducedMotion(listener) {
      motionListeners.add(listener)
      return () => motionListeners.delete(listener)
    },
    visible: () => !closed && backend.visible(),
    onVisibility(listener) {
      visibilityListeners.add(listener)
      return () => visibilityListeners.delete(listener)
    },
    show() {
      backend.show()
      layout()
      visibilityChanged()
    },
    close() {
      backend.close()
    },
    stop() {
      if (closed) return
      onClose()
      stop()
    },
    get closed() {
      return closed
    },
  }
  backend.onClose(() => api.stop())
  return api
}
