import { haptic } from '@rafaelaugusto/jolt/web/haptics'
import type { WebReadableValue, WebRuntime, WebMotionScope } from '@rafaelaugusto/jolt/web'
import { motionKeyframes, type MotionSurfaceAdapter } from '@getcortexlabs/mavis-core/experimental'
import { explainSurfaceConflicts } from './surface-diagnostics.js'
import {
  surfaceFeatureMethods,
  type WebSurfaceFeatureMethods,
  type WebSurfaceMotion,
} from './motion-features.js'

/** Paint channels an application value owns on an element, with how many bindings hold each. */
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
const takeShadow = (target: HTMLElement, values: object) => {
  if (!movedShadow.has(target) && Object.keys(values).some((key) => key.startsWith('shadow')))
    movedShadow.set(target, declaredShadow.get(target))
}

const targets = new WeakMap<MotionSurfaceAdapter, { runtime: WebRuntime; target: HTMLElement }>()
export function webSurfaceTarget(adapter: MotionSurfaceAdapter) {
  const target = targets.get(adapter)
  if (!target) throw new TypeError('Use a Web motion surface.')
  return target
}

/** No shadow, or one outer shadow without spread: the shape shared with iOS. */
function singleShadow(target: HTMLElement) {
  const shadow = target.ownerDocument.defaultView!.getComputedStyle(target).boxShadow
  if (!shadow || shadow === 'none') return true
  const flat = shadow.replace(/\([^)]*\)/g, '')
  if (flat.includes(',') || /\binset\b/.test(flat)) return false
  const lengths = flat.match(/-?[\d.]+px/g) ?? []
  return lengths.length >= 2 && lengths.length <= 4 && parseFloat(lengths[3] ?? '0') === 0
}
function backdropFilter(target: HTMLElement) {
  const css = target.ownerDocument.defaultView?.CSS
  return Boolean(
    css?.supports('backdrop-filter', 'blur(1px)') ||
    css?.supports('-webkit-backdrop-filter', 'blur(1px)'),
  )
}

/**
 * Application motion uses the same Jolt context as this component's press layer. Poses and
 * playback are available as soon as the surface binds; installed features add the rest.
 */
export function webMotionSurface(
  runtime: WebRuntime,
  target: HTMLElement,
  enabled: () => boolean,
  owner: WebRuntime | WebMotionScope = runtime,
  sources = new WeakMap<object, WebReadableValue>(),
  refreshes = new Map<object, () => void>(),
  plainText: () => boolean = () => false,
  sections: WebSurfaceMotion['sections'] = new Set(),
) {
  const interrupt = (properties: readonly string[]) => {
    for (const section of sections) section.interrupt(properties)
  }
  const motion: WebSurfaceMotion = {
    runtime,
    target,
    owner,
    enabled,
    sources,
    refreshes,
    sections,
    interrupt,
    text() {
      if (!plainText())
        throw new TypeError(
          'Declare a motionSurface on MText with an explicit text prop; rich/slotted text is unsupported.',
        )
      return target
    },
  }
  const adapter: MotionSurfaceAdapter & WebSurfaceFeatureMethods = {
    ...surfaceFeatureMethods(motion),
    componentImpact(style) {
      if (enabled()) haptic(owner, style)
    },
    supports: (effect) =>
      effect === 'text' || effect === 'textGradient'
        ? plainText()
        : effect === 'image' || effect === 'liquid'
          ? target.tagName === 'IMG'
          : effect === 'shadow'
            ? singleShadow(target)
            : effect === 'glass'
              ? backdropFilter(target)
              : true,
    use(setup) {
      const scope = runtime.scope()
      try {
        scope.use((child) =>
          setup(
            webMotionSurface(
              runtime,
              target,
              enabled,
              child,
              sources,
              refreshes,
              plainText,
              sections,
            ).adapter,
          ),
        )
      } catch (error) {
        scope.dispose()
        throw error
      }
      return () => scope.dispose()
    },
    refresh: () => runtime.refresh(target),
    animate(values, options) {
      interrupt(Object.keys(values))
      const playback = owner.animate(target, motionKeyframes(values), options)
      takeShadow(target, values)
      return playback
    },
    set(values) {
      interrupt(Object.keys(values))
      const playback = owner.set(target, values)
      takeShadow(target, values)
      return playback
    },
  }
  explainSurfaceConflicts(adapter, [
    'animate',
    'set',
    'bind',
    'decay',
    'drag',
    'refresh',
    'scrollLinked',
    'scrollSection',
  ])
  targets.set(adapter, { runtime, target })
  return {
    adapter,
    refresh: () => {
      for (const refresh of refreshes.values()) refresh()
    },
  }
}
