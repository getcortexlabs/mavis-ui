import { onBeforeUnmount, ref, watch, type ShallowRef } from 'vue'
import { chartEntranceMotion, type MavisTheme } from '@getcortexlabs/mavis-core'
import { useDesktopHost } from '../context.js'
import type { DesktopPlayback, NativeNode } from '../node.js'

const round = (value: number) => Math.round(value * 1000) / 1000

/** The width the layout gave a node, read after every layout; 0 before the first one. */
export function useFrameWidth(node: ShallowRef<NativeNode | undefined>) {
  const host = useDesktopHost()
  const width = ref(0)
  const stop = host.onLayout(() => {
    const next = node.value?.frame?.width ?? 0
    if (next !== width.value) width.value = next
  })
  onBeforeUnmount(stop)
  return width
}

/**
 * A chart's first appearance: its drawing fades in once it has a frame. Reduced motion, or a
 * chart that is not animated, shows it at once; a later change of data is drawn at once too.
 */
export function useChartEntrance(
  node: ShallowRef<NativeNode | undefined>,
  animated: () => boolean,
  theme: () => MavisTheme,
) {
  const host = useDesktopHost()
  let playback: DesktopPlayback | undefined
  let target: NativeNode | undefined
  const settle = () => {
    playback?.cancel()
    playback = undefined
    if (target) host.motion(target).animate('opacity', 1, { reducedMotion: true })
  }
  const stop = host.onReducedMotion(() => {
    if (playback && host.reducedMotion()) settle()
  })
  watch(
    node,
    (next) => {
      if (!next || next === target) return
      target = next
      if (!animated() || host.reducedMotion()) return
      const motion = host.motion(next)
      motion.animate('opacity', 0, { reducedMotion: true })
      host.afterLayout(() => {
        if (target !== next || host.closed) return
        const { duration, ease } = chartEntranceMotion(theme())
        playback = motion.animate('opacity', 1, {
          duration,
          ease,
          reducedMotion: host.reducedMotion(),
        })
        void playback.finished.then(() => {
          playback = undefined
        })
      })
    },
    { flush: 'post', immediate: true },
  )
  onBeforeUnmount(() => {
    stop()
    playback?.cancel()
  })
}

/**
 * Part of the circle of radius 40 around (50, 50) in a box of 100, from `start` to `end` (0–1 of
 * the turn), as SVG path data. A ring turns clockwise from twelve o'clock; a semicircle runs
 * from nine o'clock over the top to three, as the Web and mobile renderers draw them.
 */
export function ringArc(start: number, end: number, semi = false) {
  const from = Math.max(0, Math.min(1, start))
  const to = Math.max(from, Math.min(1, end))
  if (to - from <= 1e-6) return ''
  if (!semi && to - from >= 1 - 1e-6) return 'M 50 10 A 40 40 0 1 1 50 90 A 40 40 0 1 1 50 10'
  const turn = semi ? Math.PI : Math.PI * 2
  const point = (share: number) =>
    semi
      ? [50 - 40 * Math.cos(share * turn), 50 - 40 * Math.sin(share * turn)]
      : [50 + 40 * Math.sin(share * turn), 50 - 40 * Math.cos(share * turn)]
  const [x0, y0] = point(from).map(round)
  const [x1, y1] = point(to).map(round)
  const large = (to - from) * turn > Math.PI ? 1 : 0
  return `M ${x0} ${y0} A 40 40 0 ${large} 1 ${x1} ${y1}`
}

/** Circles as one path: the marks of a line chart. */
export function circles(points: readonly { x: number; y: number }[], radius: number) {
  return points
    .map(({ x, y }) => {
      const left = round(x - radius)
      const r = round(radius)
      return `M ${left} ${round(y)} a ${r} ${r} 0 1 0 ${round(radius * 2)} 0 a ${r} ${r} 0 1 0 ${round(-radius * 2)} 0 Z`
    })
    .join(' ')
}

/** Rectangles as one path: the bars of a series. */
export function rectangles(
  boxes: readonly { x: number; y: number; width: number; height: number }[],
) {
  return boxes
    .map(
      (box) =>
        `M ${round(box.x)} ${round(box.y)} h ${round(box.width)} v ${round(box.height)} h ${round(-box.width)} Z`,
    )
    .join(' ')
}

/** The ink that reads on a fill: black on light colours, white on dark ones. */
export function inkOn(fill: string, fallback: string) {
  if (!/^#[\da-f]{6}$/i.test(fill)) return fallback
  const channels = [1, 3, 5].map((index) => {
    const value = Number.parseInt(fill.slice(index, index + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]! > 0.179
    ? '#000000'
    : '#FFFFFF'
}
