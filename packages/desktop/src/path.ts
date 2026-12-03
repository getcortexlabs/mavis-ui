/** A path drawn by a host: absolute moves, lines, cubic curves and closes. */
export type PathCommand =
  | readonly ['M', number, number]
  | readonly ['L', number, number]
  | readonly ['C', number, number, number, number, number, number]
  | readonly ['Z']

const counts: Record<string, number> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  A: 7,
  Z: 0,
}

/**
 * Reads SVG path data. Quadratic curves and arcs become cubic curves, so a host only draws moves,
 * lines and cubics. Throws on data it cannot read rather than drawing part of it.
 */
export function parsePath(data: string): PathCommand[] {
  const tokens = data.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? []
  const commands: PathCommand[] = []
  let index = 0
  let x = 0
  let y = 0
  let startX = 0
  let startY = 0
  // The control point a smooth curve reflects, and the kind of the previous segment.
  let controlX = 0
  let controlY = 0
  let previous = ''
  let command = ''
  const number = () => {
    const token = tokens[index++]
    const value = Number(token)
    if (token === undefined || /[a-zA-Z]/.test(token) || !Number.isFinite(value))
      throw new SyntaxError(`Path data "${data.slice(0, 40)}" is missing a number`)
    return value
  }
  const flag = () => {
    // Arc flags may be written without separators: "a1 1 0 011 1".
    const token = tokens[index]!
    if (token.length > 1 && (token[0] === '0' || token[0] === '1') && !token.includes('.')) {
      tokens[index] = token.slice(1)
      return token[0] === '1'
    }
    return number() !== 0
  }
  while (index < tokens.length) {
    const token = tokens[index]!
    if (/[a-zA-Z]/.test(token)) {
      command = token
      index++
      if (!(command.toUpperCase() in counts))
        throw new SyntaxError(`Path data has a command it cannot draw: ${command}`)
    } else if (!command) throw new SyntaxError('Path data must start with a command')
    const kind = command.toUpperCase()
    const relative = command !== kind
    const ox = relative ? x : 0
    const oy = relative ? y : 0
    if (kind === 'Z') {
      commands.push(['Z'])
      x = startX
      y = startY
      previous = 'Z'
      command = ''
      continue
    }
    if (kind === 'M') {
      x = ox + number()
      y = oy + number()
      startX = x
      startY = y
      commands.push(['M', x, y])
      // Pairs after a move are lines.
      command = relative ? 'l' : 'L'
    } else if (kind === 'L' || kind === 'H' || kind === 'V') {
      if (kind !== 'V') x = ox + number()
      if (kind !== 'H') y = oy + number()
      commands.push(['L', x, y])
    } else if (kind === 'C' || kind === 'S') {
      let x1: number
      let y1: number
      if (kind === 'C') {
        x1 = ox + number()
        y1 = oy + number()
      } else {
        const smooth = previous === 'C' || previous === 'S'
        x1 = smooth ? 2 * x - controlX : x
        y1 = smooth ? 2 * y - controlY : y
      }
      const x2 = ox + number()
      const y2 = oy + number()
      x = ox + number()
      y = oy + number()
      commands.push(['C', x1, y1, x2, y2, x, y])
      controlX = x2
      controlY = y2
    } else if (kind === 'Q' || kind === 'T') {
      let qx: number
      let qy: number
      if (kind === 'Q') {
        qx = ox + number()
        qy = oy + number()
      } else {
        const smooth = previous === 'Q' || previous === 'T'
        qx = smooth ? 2 * x - controlX : x
        qy = smooth ? 2 * y - controlY : y
      }
      const endX = ox + number()
      const endY = oy + number()
      commands.push([
        'C',
        x + (2 / 3) * (qx - x),
        y + (2 / 3) * (qy - y),
        endX + (2 / 3) * (qx - endX),
        endY + (2 / 3) * (qy - endY),
        endX,
        endY,
      ])
      controlX = qx
      controlY = qy
      x = endX
      y = endY
    } else if (kind === 'A') {
      const rx = number()
      const ry = number()
      const rotation = number()
      const large = flag()
      const sweep = flag()
      const endX = ox + number()
      const endY = oy + number()
      commands.push(...arc(x, y, rx, ry, rotation, large, sweep, endX, endY))
      x = endX
      y = endY
    }
    previous = kind
  }
  return commands
}

/** An elliptical arc as cubic curves, after the SVG implementation notes (F.6.5). */
function arc(
  x1: number,
  y1: number,
  rx: number,
  ry: number,
  rotation: number,
  large: boolean,
  sweep: boolean,
  x2: number,
  y2: number,
): PathCommand[] {
  if (x1 === x2 && y1 === y2) return []
  rx = Math.abs(rx)
  ry = Math.abs(ry)
  if (!rx || !ry) return [['L', x2, y2]]
  const phi = (rotation * Math.PI) / 180
  const cos = Math.cos(phi)
  const sin = Math.sin(phi)
  const dx = (x1 - x2) / 2
  const dy = (y1 - y2) / 2
  const px = cos * dx + sin * dy
  const py = -sin * dx + cos * dy
  const scale = (px * px) / (rx * rx) + (py * py) / (ry * ry)
  if (scale > 1) {
    rx *= Math.sqrt(scale)
    ry *= Math.sqrt(scale)
  }
  const numerator = rx * rx * ry * ry - rx * rx * py * py - ry * ry * px * px
  const denominator = rx * rx * py * py + ry * ry * px * px
  const factor = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, numerator / denominator))
  const cxp = (factor * rx * py) / ry
  const cyp = (-factor * ry * px) / rx
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2
  const angle = (ux: number, uy: number, vx: number, vy: number) =>
    Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
  const start = angle(1, 0, (px - cxp) / rx, (py - cyp) / ry)
  let delta = angle((px - cxp) / rx, (py - cyp) / ry, (-px - cxp) / rx, (-py - cyp) / ry)
  if (!sweep && delta > 0) delta -= 2 * Math.PI
  else if (sweep && delta < 0) delta += 2 * Math.PI
  const segments = Math.max(1, Math.ceil(Math.abs(delta) / (Math.PI / 2) - 1e-9))
  const step = delta / segments
  const handle = (4 / 3) * Math.tan(step / 4)
  const point = (theta: number) => {
    const ex = rx * Math.cos(theta)
    const ey = ry * Math.sin(theta)
    return [cos * ex - sin * ey + cx, sin * ex + cos * ey + cy] as const
  }
  const tangent = (theta: number) => {
    const ex = -rx * Math.sin(theta)
    const ey = ry * Math.cos(theta)
    return [cos * ex - sin * ey, sin * ex + cos * ey] as const
  }
  const result: PathCommand[] = []
  let theta = start
  for (let segment = 0; segment < segments; segment++) {
    const next = theta + step
    const [ax, ay] = point(theta)
    const [bx, by] = segment === segments - 1 ? [x2, y2] : point(next)
    const [tax, tay] = tangent(theta)
    const [tbx, tby] = tangent(next)
    result.push([
      'C',
      ax + handle * tax,
      ay + handle * tay,
      bx - handle * tbx,
      by - handle * tby,
      bx,
      by,
    ])
    theta = next
  }
  return result
}

/** Maps a path from its view box onto a size, keeping proportions as SVG's default does. */
export function fitPath(
  commands: readonly PathCommand[],
  box: readonly [number, number, number, number] | undefined,
  width: number,
  height: number,
  stretch = false,
): PathCommand[] {
  if (!box || !box[2] || !box[3]) return [...commands]
  const [minX, minY, boxWidth, boxHeight] = box
  let sx = width / boxWidth
  let sy = height / boxHeight
  let tx = 0
  let ty = 0
  if (!stretch) {
    const scale = Math.min(sx, sy)
    tx = (width - boxWidth * scale) / 2
    ty = (height - boxHeight * scale) / 2
    sx = sy = scale
  }
  const mapX = (value: number) => (value - minX) * sx + tx
  const mapY = (value: number) => (value - minY) * sy + ty
  return commands.map((command) =>
    command[0] === 'Z'
      ? command
      : command[0] === 'C'
        ? ([
            'C',
            mapX(command[1]),
            mapY(command[2]),
            mapX(command[3]),
            mapY(command[4]),
            mapX(command[5]),
            mapY(command[6]),
          ] as const)
        : ([command[0], mapX(command[1]), mapY(command[2])] as const),
  )
}

/** `0 0 100 40` or four numbers. */
export function readViewBox(value: unknown): [number, number, number, number] | undefined {
  const parts = Array.isArray(value)
    ? value.map(Number)
    : typeof value === 'string'
      ? value
          .trim()
          .split(/[\s,]+/)
          .map(Number)
      : []
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) return undefined
  return parts as [number, number, number, number]
}

const round = (value: number) => Math.round(value * 1000) / 1000

/** The path as the mini-language XAML reads. */
export function pathMarkup(commands: readonly PathCommand[]) {
  return commands
    .map((command) =>
      command[0] === 'Z'
        ? 'Z'
        : command[0] === 'C'
          ? `C${round(command[1])},${round(command[2])} ${round(command[3])},${round(command[4])} ${round(command[5])},${round(command[6])}`
          : `${command[0]}${round(command[1])},${round(command[2])}`,
    )
    .join(' ')
}
