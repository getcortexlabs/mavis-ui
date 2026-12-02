import { layoutTree } from './layout.js'
import {
  hostProps,
  type Backend,
  type DesktopMotion,
  type NativeHost,
  type NativeNode,
} from './node.js'

export interface DesktopHost extends NativeHost {
  readonly root: NativeNode
  /** A layer above the screens that only takes the pointer where it has content. */
  readonly overlay: NativeNode
  readonly nodes: Set<NativeNode>
  readonly backend: Backend
  readonly closed: boolean
  /** The node whose `identifier` is the id or testId a component was given. */
  find(identifier: string): NativeNode | undefined
  /** Runs once after the next layout, when frames are final. */
  afterLayout(callback: () => void): void
  /** Runs after every layout, until the returned function is called. */
  onLayout(listener: () => void): () => void
  /** Where a node is in the window, with the scrolling of its ancestors taken into account. */
  frameInWindow(node: NativeNode): { x: number; y: number; width: number; height: number }
  motion(node: NativeNode): DesktopMotion
  reducedMotion(): boolean
  setReducedMotion(value: boolean | null): void
  onReducedMotion(listener: () => void): () => void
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
  const motionListeners = new Set<() => void>()
  let closed = false
  let scheduled = false
  let reduced: boolean | null = null

  function create(kind: string): NativeNode {
    if (kind[0] !== '#' && !(kind in hostProps))
      throw new Error(
        `<${kind}> is not a desktop element. Shared screens are built from Mavis components.`,
      )
    const node: NativeNode = { kind, text: '', props: {}, children: [], parent: null }
    nodes.add(node)
    if (kind[0] === '#') return node
    backend.create(node)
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

  function detach(node: NativeNode) {
    if (node.native && !closed) backend.remove(node)
    node.applied = undefined
    nodes.delete(node)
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
    for (const node of nodes) if (node !== root) backend.release(node)
    nodes.clear()
    backend.stop()
  }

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
    detach,
    layout,
    find: (identifier) => [...nodes].find((node) => node.props.identifier === identifier),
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
    show() {
      backend.show()
      layout()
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
