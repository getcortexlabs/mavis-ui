import type { WebMotionScope } from '@rafaelaugusto/jolt/web'
import {
  sectionScrollRange,
  type MotionScrollFrames,
  type SectionScrollOptions,
} from '@getcortexlabs/mavis-core/experimental'

export function webSectionScroll(
  owner: Pick<WebMotionScope, 'scrollLinked'>,
  source: HTMLElement,
  section: HTMLElement,
  target: HTMLElement,
  frames: MotionScrollFrames,
  options: SectionScrollOptions,
  observe: (section: Element) => () => void,
) {
  if (!source.contains(section))
    throw new TypeError('The section must belong to the scrolling MScreen.')
  let link: ReturnType<WebMotionScope['scrollLinked']> | undefined
  let previous = '',
    disposed = false
  const active = new Map(Object.entries(frames))
  if (active.has('scale')) {
    if (!active.has('scaleX')) active.set('scaleX', active.get('scale')!)
    if (!active.has('scaleY')) active.set('scaleY', active.get('scale')!)
    active.delete('scale')
  }
  const refresh = () => {
    if (disposed || !section.isConnected) return
    const bounds = section.getBoundingClientRect(),
      container = source.getBoundingClientRect()
    const measured = sectionScrollRange(
      bounds.top - container.top - source.clientTop + source.scrollTop,
      bounds.height,
      source.clientHeight,
      Math.max(0, source.scrollHeight - source.clientHeight),
      options,
    )
    const key = `${measured.range}:${measured.settled}`
    if (key === previous) {
      link?.refresh()
      return
    }
    const values = measured.settled
      ? Object.fromEntries(
          [...active].map(([property, values]) => [property, [values.at(-1)!, values.at(-1)!]]),
        )
      : Object.fromEntries(active)
    link?.dispose()
    link = owner.scrollLinked(source, target, values, {
      range: measured.range,
      execution: options.execution,
    })
    previous = key
  }
  const releaseAnchor = observe(section)
  const dispose = () => {
    if (disposed) return
    disposed = true
    releaseAnchor()
    link?.dispose()
  }
  try {
    refresh()
  } catch (error) {
    dispose()
    throw error
  }
  return {
    get execution() {
      return disposed ? ('released' as const) : (link?.execution ?? ('released' as const))
    },
    refresh,
    interrupt(properties: readonly string[]) {
      for (const property of properties)
        for (const key of property === 'scale' ? ['scaleX', 'scaleY'] : [property])
          active.delete(key)
      if (!active.size) dispose()
    },
    dispose,
  }
}
