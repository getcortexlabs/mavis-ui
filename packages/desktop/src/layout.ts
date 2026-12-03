export type Length = number | `${number}%` | 'auto'
export type Justify = 'start' | 'center' | 'end' | 'between' | 'around'
export type Align = 'start' | 'center' | 'end' | 'stretch'

/** Geometry a host node declares. Every value is already resolved to points. */
export interface LayoutProps {
  hidden?: boolean
  /** Out of flow: fills the padding box of its parent. */
  absolute?: boolean
  layout?: 'flex' | 'grid' | 'layers'
  direction?: 'row' | 'column'
  justify?: Justify
  align?: Align
  alignSelf?: Align
  justifySelf?: Align
  wrap?: boolean
  gap?: number
  paddingX?: number
  paddingY?: number
  paddingTop?: number
  paddingBottom?: number
  paddingLeft?: number
  paddingRight?: number
  width?: Length
  height?: Length
  minWidth?: number
  minHeight?: number
  maxWidth?: number
  grow?: number
  shrink?: number
  columns?: number
  minColumnWidth?: number
  span?: number
  scroll?: 'x' | 'y'
  /** Width over height, for a leaf whose height follows its width. */
  aspectRatio?: number
  /** Moves the node from where its parent placed it: a popover beside its anchor. */
  offsetX?: number
  offsetY?: number
}

export interface Frame {
  x: number
  y: number
  width: number
  height: number
}

export interface LayoutNode {
  kind?: string
  props: LayoutProps
  children: LayoutNode[]
  /** Leaves report their size for a width; `Infinity` asks for the unwrapped size. */
  measure?: (width: number) => { width: number; height: number }
  frame?: Frame
  contentSize?: { width: number; height: number }
}

const epsilon = 0.01

function length(value: Length | undefined, basis: number | undefined) {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.endsWith('%'))
    return basis === undefined ? undefined : (basis * Number.parseFloat(value)) / 100
  return undefined
}

function padding(props: LayoutProps) {
  const x = props.paddingX ?? 0
  const y = props.paddingY ?? 0
  return {
    left: props.paddingLeft ?? x,
    right: props.paddingRight ?? x,
    top: props.paddingTop ?? y,
    bottom: props.paddingBottom ?? y,
  }
}

function clampWidth(value: number, props: LayoutProps) {
  return Math.max(props.minWidth ?? 0, Math.min(props.maxWidth ?? Infinity, value))
}

const flow = (node: LayoutNode) =>
  node.children.filter(
    (child) => child.kind?.[0] !== '#' && !child.props.hidden && !child.props.absolute,
  )

interface Item {
  child: LayoutNode
  size: number
  base: number
  cross: number
  measured?: number
}

/** Grow fills free space by weight; shrink removes it by weight times basis, as flexbox does. */
function distribute(items: Item[], free: number, main: 'width' | 'height') {
  const floor = (item: Item) =>
    main === 'width' ? (item.child.props.minWidth ?? 0) : (item.child.props.minHeight ?? 0)
  const ceiling = (item: Item) =>
    main === 'width' ? (item.child.props.maxWidth ?? Infinity) : Infinity
  let active = items.filter((item) =>
    free > 0 ? (item.child.props.grow ?? 0) > 0 : (item.child.props.shrink ?? 0) > 0,
  )
  while (active.length && Math.abs(free) > epsilon) {
    const weight = (item: Item) =>
      free > 0 ? (item.child.props.grow ?? 0) : (item.child.props.shrink ?? 0) * item.base
    const total = active.reduce((sum, item) => sum + weight(item), 0)
    if (total <= 0) break
    let used = 0
    const frozen: Item[] = []
    for (const item of active) {
      const wanted = item.size + (free * weight(item)) / total
      const next = Math.max(floor(item), Math.min(ceiling(item), wanted))
      used += next - item.size
      item.size = next
      if (Math.abs(next - wanted) > epsilon) frozen.push(item)
    }
    free -= used
    if (!frozen.length) break
    active = active.filter((item) => !frozen.includes(item))
  }
  return free
}

function spread(justify: Justify | undefined, free: number, count: number) {
  if (free <= 0 || !count) return { offset: 0, between: 0 }
  if (justify === 'center') return { offset: free / 2, between: 0 }
  if (justify === 'end') return { offset: free, between: 0 }
  if (justify === 'between' && count > 1) return { offset: 0, between: free / (count - 1) }
  if (justify === 'around') return { offset: free / count / 2, between: free / count }
  return { offset: 0, between: 0 }
}

function crossOffset(align: Align, free: number) {
  return align === 'center' ? free / 2 : align === 'end' ? free : 0
}

export function createLayout() {
  const widths = new Map<LayoutNode, number>()
  const heights = new Map<LayoutNode, Map<string, number>>()
  const last = new Map<LayoutNode, string>()

  function intrinsic(node: LayoutNode): number {
    const known = widths.get(node)
    if (known !== undefined) return known
    const props = node.props
    let width: number
    if (typeof props.width === 'number') width = props.width
    else if (node.measure) width = node.measure(Infinity).width
    else {
      const edges = padding(props)
      const sizes = flow(node).map(intrinsic)
      const gap = props.gap ?? 0
      const widest = sizes.reduce((max, size) => Math.max(max, size), 0)
      if (props.layout === 'grid') {
        const columns = Math.max(1, props.columns ?? 1)
        width = columns * widest + gap * (columns - 1)
      } else if (props.layout !== 'layers' && props.direction === 'row')
        width = sizes.reduce((sum, size) => sum + size, 0) + gap * Math.max(0, sizes.length - 1)
      else width = widest
      width += edges.left + edges.right
    }
    width = clampWidth(width, props)
    widths.set(node, width)
    return width
  }

  function place(child: LayoutNode, x: number, y: number, width: number, height: number) {
    x += child.props.offsetX ?? 0
    y += child.props.offsetY ?? 0
    const left = Math.round(x)
    const top = Math.round(y)
    child.frame = {
      x: left,
      y: top,
      width: Math.max(0, Math.round(x + width) - left),
      height: Math.max(0, Math.round(y + height) - top),
    }
  }

  /** Lays out the subtree for a definite width and returns the height it takes. */
  function arrange(node: LayoutNode, width: number, height?: number): number {
    const props = node.props
    // A ratio gives the height its width implies, unless the parent already fixed one.
    if (height === undefined && props.aspectRatio && props.aspectRatio > 0)
      height = Math.max(width / props.aspectRatio, props.minHeight ?? 0)
    const key = `${width}|${height ?? ''}`
    const known = heights.get(node)?.get(key)
    if (known !== undefined && last.get(node) === key) return known
    let result: number
    if (node.measure) result = height ?? Math.max(node.measure(width).height, props.minHeight ?? 0)
    else {
      result = container(node, width, height)
      if (height === undefined && (props.minHeight ?? 0) > result + epsilon)
        result = container(node, width, props.minHeight)
      for (const child of node.children) {
        if (child.kind?.[0] === '#' || child.props.hidden) {
          if (child.kind?.[0] !== '#') child.frame = { x: 0, y: 0, width: 0, height: 0 }
          continue
        }
        if (!child.props.absolute) continue
        arrange(child, width, result)
        place(child, 0, 0, width, result)
      }
    }
    let cache = heights.get(node)
    if (!cache) heights.set(node, (cache = new Map()))
    cache.set(key, result)
    last.set(node, key)
    return result
  }

  function container(node: LayoutNode, width: number, height?: number): number {
    const props = node.props
    const edges = padding(props)
    const innerWidth = Math.max(0, width - edges.left - edges.right)
    const inner = (value: number | undefined) =>
      value === undefined ? undefined : Math.max(0, value - edges.top - edges.bottom)
    const run = (contentWidth: number, innerHeight: number | undefined) => {
      const kids = flow(node)
      if (props.layout === 'grid') return grid(node, kids, contentWidth, edges)
      if (props.layout === 'layers') return layers(node, kids, contentWidth, innerHeight, edges)
      if (props.direction === 'row') return rows(node, kids, contentWidth, innerHeight, edges)
      return column(node, kids, contentWidth, innerHeight, edges)
    }
    if (props.scroll === 'x') {
      const wanted = Math.max(innerWidth, intrinsic(node) - edges.left - edges.right)
      const content = run(wanted, inner(height)) + edges.top + edges.bottom
      node.contentSize = {
        width: wanted + edges.left + edges.right,
        height: height ?? content,
      }
      return height ?? content
    }
    if (props.scroll === 'y') {
      let content = run(innerWidth, undefined) + edges.top + edges.bottom
      if (height !== undefined && content < height - epsilon) {
        run(innerWidth, inner(height))
        content = height
      }
      node.contentSize = { width, height: content }
      return height ?? content
    }
    node.contentSize = undefined
    const content = run(innerWidth, inner(height)) + edges.top + edges.bottom
    return height ?? content
  }

  function settle(item: Item, width: number, height: number) {
    if (item.measured === undefined || Math.abs(item.measured - height) > epsilon)
      arrange(item.child, width, height)
  }

  function column(
    node: LayoutNode,
    kids: LayoutNode[],
    innerWidth: number,
    innerHeight: number | undefined,
    edges: ReturnType<typeof padding>,
  ) {
    const props = node.props
    const gap = props.gap ?? 0
    const items = kids.map((child): Item => {
      const own = child.props
      const align = own.alignSelf ?? props.align ?? 'stretch'
      let width = length(own.width, innerWidth)
      if (width === undefined)
        width = align === 'stretch' ? innerWidth : Math.min(intrinsic(child), innerWidth)
      width = clampWidth(width, own)
      const fixed = length(own.height, innerHeight)
      const measured = fixed === undefined ? arrange(child, width) : undefined
      const size = Math.max(fixed ?? measured!, own.minHeight ?? 0)
      return { child, size, base: size, cross: width, measured }
    })
    const used =
      items.reduce((sum, item) => sum + item.size, 0) + gap * Math.max(0, items.length - 1)
    let free = innerHeight === undefined ? 0 : innerHeight - used
    if (Math.abs(free) > epsilon) free = distribute(items, free, 'height')
    const { offset, between } = spread(props.justify, free, items.length)
    let y = edges.top + offset
    for (const item of items) {
      const align = item.child.props.alignSelf ?? props.align ?? 'stretch'
      settle(item, item.cross, item.size)
      place(
        item.child,
        edges.left + crossOffset(align, innerWidth - item.cross),
        y,
        item.cross,
        item.size,
      )
      y += item.size + gap + between
    }
    return used
  }

  function line(
    node: LayoutNode,
    items: Item[],
    innerWidth: number,
    innerHeight: number | undefined,
    edges: ReturnType<typeof padding>,
    top: number,
  ) {
    const props = node.props
    const gap = props.gap ?? 0
    const used =
      items.reduce((sum, item) => sum + item.size, 0) + gap * Math.max(0, items.length - 1)
    let free = innerWidth - used
    if (Math.abs(free) > epsilon) free = distribute(items, free, 'width')
    for (const item of items) {
      const fixed = length(item.child.props.height, innerHeight)
      item.measured = fixed === undefined ? arrange(item.child, item.size) : undefined
      item.cross = Math.max(fixed ?? item.measured!, item.child.props.minHeight ?? 0)
    }
    const height = innerHeight ?? items.reduce((max, item) => Math.max(max, item.cross), 0)
    const { offset, between } = spread(props.justify, free, items.length)
    let x = edges.left + offset
    for (const item of items) {
      const own = item.child.props
      const align = own.alignSelf ?? props.align ?? 'center'
      if (align === 'stretch' && length(own.height, innerHeight) === undefined) item.cross = height
      settle(item, item.size, item.cross)
      place(item.child, x, top + crossOffset(align, height - item.cross), item.size, item.cross)
      x += item.size + gap + between
    }
    return height
  }

  function rows(
    node: LayoutNode,
    kids: LayoutNode[],
    innerWidth: number,
    innerHeight: number | undefined,
    edges: ReturnType<typeof padding>,
  ) {
    const props = node.props
    const gap = props.gap ?? 0
    const items = kids.map((child): Item => {
      const base = clampWidth(
        length(child.props.width, innerWidth) ?? intrinsic(child),
        child.props,
      )
      return { child, size: base, base, cross: 0 }
    })
    if (!props.wrap) return line(node, items, innerWidth, innerHeight, edges, edges.top)
    const lines: Item[][] = []
    let current: Item[] = []
    let used = 0
    for (const item of items) {
      const size = Math.min(item.base, innerWidth)
      if (current.length && used + gap + size > innerWidth + epsilon) {
        lines.push(current)
        current = []
        used = 0
      }
      used += (current.length ? gap : 0) + size
      current.push(item)
    }
    if (current.length) lines.push(current)
    let top = edges.top
    lines.forEach((entries, index) => {
      top +=
        line(node, entries, innerWidth, undefined, edges, top) +
        (index < lines.length - 1 ? gap : 0)
    })
    return top - edges.top
  }

  function grid(
    node: LayoutNode,
    kids: LayoutNode[],
    innerWidth: number,
    edges: ReturnType<typeof padding>,
  ) {
    const props = node.props
    const gap = props.gap ?? 0
    const fit =
      props.minColumnWidth === undefined
        ? undefined
        : Math.max(1, Math.floor((innerWidth + gap) / (props.minColumnWidth + gap)))
    const columns = Math.max(
      1,
      fit === undefined ? (props.columns ?? 1) : Math.min(props.columns ?? fit, fit),
    )
    const cell = (innerWidth - gap * (columns - 1)) / columns
    const tracks: { item: Item; column: number }[][] = []
    let current: { item: Item; column: number }[] = []
    let cursor = 0
    for (const child of kids) {
      const span = Math.max(1, Math.min(columns, Math.floor(child.props.span ?? 1)))
      if (cursor + span > columns) {
        tracks.push(current)
        current = []
        cursor = 0
      }
      const area = cell * span + gap * (span - 1)
      const width = clampWidth(length(child.props.width, area) ?? area, child.props)
      current.push({ item: { child, size: width, base: area, cross: 0 }, column: cursor })
      cursor += span
    }
    if (current.length) tracks.push(current)
    let top = edges.top
    tracks.forEach((track, index) => {
      for (const { item } of track) {
        const fixed = length(item.child.props.height, undefined)
        item.measured = fixed === undefined ? arrange(item.child, item.size) : undefined
        item.cross = Math.max(fixed ?? item.measured!, item.child.props.minHeight ?? 0)
      }
      const height = track.reduce((max, { item }) => Math.max(max, item.cross), 0)
      for (const { item, column } of track) {
        const align = item.child.props.alignSelf ?? 'stretch'
        if (align === 'stretch' && length(item.child.props.height, undefined) === undefined)
          item.cross = height
        settle(item, item.size, item.cross)
        place(
          item.child,
          edges.left +
            column * (cell + gap) +
            crossOffset(item.child.props.justifySelf ?? 'stretch', item.base - item.size),
          top + crossOffset(align, height - item.cross),
          item.size,
          item.cross,
        )
      }
      top += height + (index < tracks.length - 1 ? gap : 0)
    })
    return top - edges.top
  }

  function layers(
    node: LayoutNode,
    kids: LayoutNode[],
    innerWidth: number,
    innerHeight: number | undefined,
    edges: ReturnType<typeof padding>,
  ) {
    const items = kids.map((child): Item => {
      const own = child.props
      let width = length(own.width, innerWidth)
      if (width === undefined)
        width =
          (own.justifySelf ?? 'stretch') === 'stretch'
            ? innerWidth
            : Math.min(intrinsic(child), innerWidth)
      width = clampWidth(width, own)
      const fixed = length(own.height, innerHeight)
      const measured = fixed === undefined ? arrange(child, width) : undefined
      return {
        child,
        size: width,
        base: width,
        cross: Math.max(fixed ?? measured!, own.minHeight ?? 0),
        measured,
      }
    })
    const content = items.reduce((max, item) => Math.max(max, item.cross), 0)
    const height = innerHeight ?? content
    for (const item of items) {
      const own = item.child.props
      const vertical = own.alignSelf ?? 'stretch'
      if (vertical === 'stretch' && length(own.height, innerHeight) === undefined)
        item.cross = height
      settle(item, item.size, item.cross)
      place(
        item.child,
        edges.left + crossOffset(own.justifySelf ?? 'stretch', innerWidth - item.size),
        edges.top + crossOffset(vertical, height - item.cross),
        item.size,
        item.cross,
      )
    }
    return content
  }

  return { arrange, intrinsic }
}

/** Fills every frame under `root` for a window of the given size. */
export function layoutTree(root: LayoutNode, width: number, height: number) {
  const pass = createLayout()
  root.frame = { x: 0, y: 0, width, height }
  pass.arrange(root, width, height)
}
