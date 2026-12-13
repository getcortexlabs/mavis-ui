import type {
  MotionRegionAdapter,
  MotionSurfaceAdapter,
} from '@getcortexlabs/mavis-core/experimental'
import type { WebDiagnostics, WebRuntime } from '@rafaelaugusto/jolt/web'

/** Paint keys an application value owns on an element, with how many bindings hold each. */
export const boundPaint = new WeakMap<HTMLElement, Map<string, number>>()
// The shadow the component declared when application motion took it, and the last one rendered.
const movedShadow = new WeakMap<HTMLElement, string | undefined>()
const declaredShadow = new WeakMap<HTMLElement, string | undefined>()
/**
 * Vue may rerender slots while an application value owns paint on this element. A shadow the
 * application animated stays until the component declares a different one: then the theme wins.
 */
export function preserveBoundPaint(target: HTMLElement | undefined, shadow?: string) {
  if (!target) return {}
  const paint: Record<string, string> = Object.fromEntries(
    [...(boundPaint.get(target)?.keys() ?? [])].map((key) => [
      key,
      target.style[key as 'backgroundColor'],
    ]),
  )
  if (movedShadow.has(target)) {
    const current = target.style.boxShadow
    if (movedShadow.get(target) !== shadow) movedShadow.delete(target)
    else if (current && current !== shadow) paint.boxShadow = current
  }
  declaredShadow.set(target, shadow)
  return paint
}
export const takeShadow = (target: HTMLElement, values: object) => {
  if (!movedShadow.has(target) && Object.keys(values).some((key) => key.startsWith('shadow')))
    movedShadow.set(target, declaredShadow.get(target))
}

type Placed = { runtime: WebRuntime; target: HTMLElement }
export const surfaces = new WeakMap<MotionSurfaceAdapter, Placed>()
export function webSurfaceTarget(adapter: MotionSurfaceAdapter) {
  const target = surfaces.get(adapter)
  if (!target) throw new TypeError('Use a Web motion surface.')
  return target
}

export const regions = new WeakMap<MotionRegionAdapter, Placed>()
export function webRegion(adapter: MotionRegionAdapter) {
  const region = regions.get(adapter)
  if (!region) throw new TypeError('Use a mounted Web motion region.')
  return region
}
export const collectors = new WeakMap<
  WebRuntime,
  { control: WebDiagnostics; releasing: Set<() => void> }
>()
export function webRegionDiagnostics(runtime: WebRuntime) {
  return collectors.get(runtime)
}
