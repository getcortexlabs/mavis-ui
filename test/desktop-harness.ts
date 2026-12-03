import { nextTick, type Component } from 'vue'
import { measureImage } from '../packages/desktop/src/image'
import {
  createDesktopApp,
  createDesktopHost,
  createMavis,
  type Backend,
  type KeyEvent,
  type MavisDesktopOptions,
  type MenuCommand,
  type NativeNode,
} from '../packages/desktop/src/index'
import type { DesktopTransition } from '../packages/desktop/src/node'

/** A host with no operating system behind it: text is half its font size wide per character. */
export function harness(size = { width: 800, height: 600 }, target: 'macos' | 'windows' = 'macos') {
  const log = {
    animations: [] as { node: NativeNode; property: string; to: number }[],
    /** Every call to a node's driver, as it was given and as it stands. */
    playbacks: [] as {
      node: NativeNode
      values: Record<string, number | readonly (number | null)[]>
      transition: DesktopTransition | undefined
      paused: boolean
      cancelled: boolean
    }[],
    origins: [] as { node: NativeNode; origin: unknown }[],
    announcements: [] as string[],
    opened: [] as string[],
    scrolls: [] as { node: NativeNode; x: number; y: number; animated: boolean }[],
    appearance: [] as { dark: boolean; background: string }[],
    focused: null as NativeNode | null,
    title: '',
    files: null as string[] | null,
    requests: [] as { multiple: boolean; accept: readonly string[] }[],
    menus: [] as { name: string; commands: readonly MenuCommand[] }[],
  }
  let keys: (event: KeyEvent) => boolean | void = () => false
  let resize = () => {}
  let close = () => {}
  let shown = true
  let visibility = () => {}
  let system: 'light' | 'dark' = 'light'
  const observers = new Set<(appearance: 'light' | 'dark') => void>()
  const backend: Backend = {
    name: 'Test',
    target,
    root(node) {
      node.native = {}
    },
    create(node) {
      node.native = { kind: node.kind }
      if (node.kind === 'text')
        node.measure = (width) => {
          const fontSize = Number(node.props.fontSize ?? 14)
          const line = Math.ceil(fontSize * 1.25)
          const natural = String(node.props.text ?? node.text).length * fontSize * 0.5
          if (!Number.isFinite(width) || width >= natural || node.props.maxLines === 1)
            return { width: Math.min(natural, width), height: line }
          const lines = Math.ceil(natural / Math.max(1, width))
          const clamp = Number(node.props.maxLines ?? 0)
          return { width, height: (clamp ? Math.min(clamp, lines) : lines) * line }
        }
      if (node.kind === 'input')
        node.measure = () => ({
          width: 120,
          height:
            Math.ceil(Number(node.props.fontSize ?? 14) * 1.25) * Number(node.props.rows ?? 1),
        })
      if (node.kind === 'spinner')
        node.measure = () => ({
          width: Number(node.props.size ?? 16),
          height: Number(node.props.size ?? 16),
        })
      if (node.kind === 'image') {
        node.state = { natural: undefined }
        node.measure = (width) => measureImage(node, width)
      }
    },
    apply() {},
    insert() {},
    remove() {},
    frame() {},
    release() {},
    viewport: () => size,
    insets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
    onResize(listener) {
      resize = listener
    },
    onClose(listener) {
      close = listener
    },
    appearance(dark, background) {
      log.appearance.push({ dark, background })
    },
    systemAppearance: () => system,
    onSystemAppearance(listener) {
      observers.add(listener)
      return () => observers.delete(listener)
    },
    reducedMotion: () => false,
    visible: () => shown,
    onVisibility(listener) {
      visibility = listener
    },
    motion: (node) => ({
      animate(
        target: string | Record<string, number | readonly (number | null)[]>,
        ...rest: unknown[]
      ) {
        const grouped = typeof target !== 'string'
        const values = grouped ? target : { [target]: rest[0] as number }
        for (const [key, value] of Object.entries(values))
          for (const frame of Array.isArray(value) ? value : [value])
            for (const property of key === 'scale' ? ['scaleX', 'scaleY'] : [key])
              if (typeof frame === 'number') log.animations.push({ node, property, to: frame })
        const playback = {
          node,
          values,
          transition: (grouped ? rest[0] : rest[1]) as DesktopTransition | undefined,
          paused: false,
          cancelled: false,
        }
        log.playbacks.push(playback)
        return {
          finished: Promise.resolve(true),
          get paused() {
            return playback.paused
          },
          pause() {
            playback.paused = true
          },
          play() {
            playback.paused = false
          },
          cancel() {
            playback.cancelled = true
          },
        }
      },
      configure({ origin }: { origin?: unknown }) {
        log.origins.push({ node, origin })
      },
      dispose() {},
    }),
    focus(node) {
      log.focused = node
    },
    focused: () => log.focused,
    onKey(listener) {
      keys = listener
    },
    chooseFiles(request) {
      log.requests.push(request)
      return Promise.resolve(log.files)
    },
    title(text) {
      log.title = text
    },
    menu(name, commands) {
      const entry = { name, commands }
      log.menus.push(entry)
      return () => {
        log.menus.splice(log.menus.indexOf(entry), 1)
      }
    },
    presented: (node) => node.native.pose ?? { x: 0, y: 0, scaleX: 1, scaleY: 1 },
    scrollOffset: (node) => node.native.offset ?? { x: 0, y: 0 },
    scrollTo(node, x, y, animated = false) {
      node.native.offset = { x, y }
      log.scrolls.push({ node, x, y, animated })
      node.props.onScroll?.({ x, y })
    },
    announce(message) {
      log.announcements.push(message)
    },
    open(url) {
      log.opened.push(url)
    },
    show() {},
    close() {
      close()
    },
    stop() {},
  }
  const host = createDesktopHost(backend)
  const settle = async () => {
    await nextTick()
    await Promise.resolve()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  const all = (node: NativeNode = host.root): NativeNode[] => [
    node,
    ...node.children.flatMap((child) => all(child)),
  ]
  return {
    host,
    log,
    settle,
    all,
    /** A key pressed in the window; true when something kept it. */
    key: (key: string, modifiers: Partial<Omit<KeyEvent, 'key'>> = {}) =>
      Boolean(keys({ key, shift: false, mod: false, alt: false, ...modifiers })),
    async mount(root: Component, options: Omit<MavisDesktopOptions, 'host'> = {}) {
      const app = createDesktopApp(host, root)
      app.config.warnHandler = (message) => {
        if (!message.startsWith('Unhandled error')) throw new Error(message)
      }
      app.use(createMavis({ host, ...options }))
      app.mount(host.root)
      await settle()
      return app
    },
    find(identifier: string) {
      const node = host.find(identifier)
      if (!node) throw new Error(`No node is identified as ${identifier}`)
      return node
    },
    texts: () =>
      all()
        .filter((node) => node.kind === 'text' && !node.props.icon)
        .map((node) => String(node.props.text)),
    resize(width: number, height: number) {
      size = { width, height }
      resize()
      return settle()
    },
    /** Hides or shows the window, as minimizing it or covering it does. */
    visible(value: boolean) {
      shown = value
      visibility()
      return settle()
    },
    system(appearance: 'light' | 'dark') {
      system = appearance
      for (const observer of observers) observer(appearance)
      return settle()
    },
  }
}
