import type {
  WebRuntime,
  WebMotionScope,
  WebReadableValue,
  WebColorValue,
  WebGradientBindings,
  WebGradientOptions,
  WebGradientValues,
} from '@rafaelaugusto/jolt/web'
import { onDetachedRevive } from './detached-effects.js'
import { webSurfaceEffects } from './surface-effects.js'
import { webGlyphEffects } from './glyph-effects.js'
import {
  mapGradientBindings,
  type MotionVisualAdapter,
  type MotionGlyphAdapter,
  type MotionCircular,
  type MotionPlayback,
} from '@getcortexlabs/mavis-core/experimental'
import {
  conceal as webConceal,
  gradient,
  loader,
  reveal as webReveal,
  shimmer,
} from '@rafaelaugusto/jolt/web/effects'
import { animateText as webAnimateText, rollTo as webRollTo } from '@rafaelaugusto/jolt/web/text'

const circles = new WeakMap<HTMLElement, { dispose(): void }>()
/** No shadow, or one outer shadow without spread: the shape shared with iOS. */
function singleShadow(target: HTMLElement) {
  const shadow = target.ownerDocument.defaultView!.getComputedStyle(target).boxShadow
  if (!shadow || shadow === 'none') return true
  const flat = shadow.replace(/\([^)]*\)/g, '')
  if (flat.includes(',') || /\binset\b/.test(flat)) return false
  const lengths = flat.match(/-?[\d.]+px/g) ?? []
  return lengths.length >= 2 && lengths.length <= 4 && parseFloat(lengths[3] ?? '0') === 0
}
export function webVisualEffects(
  owner: WebRuntime | WebMotionScope,
  target: HTMLElement,
  sources: WeakMap<object, WebReadableValue>,
  plainText: () => boolean,
): MotionVisualAdapter & MotionGlyphAdapter {
  const text = () => {
    if (!plainText())
      throw new TypeError(
        'Declare a motionSurface on MText with an explicit text prop; rich/slotted text is unsupported.',
      )
    return target
  }
  return {
    ...webSurfaceEffects(owner, target),
    ...webGlyphEffects(owner, target, text),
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
    gradient(options) {
      let paint = gradient(owner, target, options)
      let held = false,
        ended = false
      const latest: WebGradientValues = {}
      const links = new Set<{ values: WebGradientBindings; dispose: () => void }>()
      const remember = (values: WebGradientValues) => {
        Object.assign(latest, values)
      }
      const rebuild = () => {
        if (ended || !paint.disposed || !target.isConnected) return false
        paint = gradient(owner, target, {
          ...options,
          ...latest,
          center: { ...options.center, ...latest.center },
        } as WebGradientOptions)
        for (const link of links) link.dispose = paint.bind(link.values)
        return true
      }
      const forget = onDetachedRevive(target, () => {
        if (rebuild() && held) paint.suspend()
      })
      return {
        type: paint.type,
        get suspended() {
          return held
        },
        animate: (values, options) => {
          const playback = paint.animate(values, options)
          remember(values)
          return playback
        },
        set: (values) => {
          paint.set(values)
          remember(values)
        },
        stop: () => paint.stop(),
        suspend: () => {
          held = true
          paint.suspend()
        },
        resume: () => {
          held = false
          if (!rebuild()) paint.resume()
        },
        bind(values) {
          const link = {
            values: mapGradientBindings(
              values,
              (value) => sources.get(value) ?? (value as WebReadableValue),
              (value) => value as WebColorValue,
            ) as WebGradientBindings,
            dispose: () => {},
          }
          link.dispose = paint.bind(link.values)
          links.add(link)
          return {
            dispose() {
              links.delete(link)
              link.dispose()
            },
          }
        },
        dispose: () => {
          ended = true
          forget()
          paint.dispose()
        },
      }
    },
    shimmer(options) {
      const effect = shimmer(owner, target, options)
      return { supported: true, dispose: () => effect.dispose() }
    },
    loader(options) {
      const effect = loader(owner, target, options)
      return { supported: true, dispose: () => effect.dispose() }
    },
    animateText: (options) => webAnimateText(owner, text(), options),
    rollTo: (value, options) => webRollTo(owner, text(), value, options),
    circular() {
      circles.get(target)?.dispose()
      let inert: string | null, hidden: string | null
      const visibility = target.style.visibility
      let locked = false,
        active: MotionPlayback | undefined,
        generation = 0,
        disposed = false
      let writtenVisibility: string | undefined
      const unlock = () => {
        if (!locked) return
        locked = false
        if (target.getAttribute('inert') === '') {
          if (inert === null) target.removeAttribute('inert')
          else target.setAttribute('inert', inert)
        }
        if (target.getAttribute('aria-hidden') === 'true') {
          if (hidden === null) target.removeAttribute('aria-hidden')
          else target.setAttribute('aria-hidden', hidden)
        }
      }
      const run = (open: boolean, options: Parameters<MotionCircular['reveal']>[0] = {}) => {
        if (disposed) throw new Error('The circular control was disposed or replaced.')
        if (!open && target.contains(target.ownerDocument.activeElement))
          throw new Error('Move focus outside the circular surface before conceal().')
        // Jolt validates options before replacing the active circle.
        const handle = open
          ? webReveal(owner, target, { from: options.origin, duration: options.duration })
          : webConceal(owner, target, { to: options.origin, duration: options.duration })
        const token = ++generation
        active = handle
        writtenVisibility = target.style.visibility
        if (open) unlock()
        else {
          if (!locked) {
            inert = target.getAttribute('inert')
            hidden = target.getAttribute('aria-hidden')
          }
          locked = true
          target.setAttribute('inert', '')
          target.setAttribute('aria-hidden', 'true')
        }
        void handle.finished.then((completed) => {
          if (token !== generation || disposed) return
          active = undefined
          if (completed) writtenVisibility = target.style.visibility
          if (!completed && target.style.visibility !== 'hidden') unlock()
        })
        return handle
      }
      const control = {
        supported: true,
        reveal: (options?: Parameters<MotionCircular['reveal']>[0]) => run(true, options),
        conceal: (options?: Parameters<MotionCircular['conceal']>[0]) => run(false, options),
        dispose() {
          if (disposed) return
          disposed = true
          generation++
          active?.stop()
          unlock()
          if (circles.get(target) === control) {
            circles.delete(target)
            if (writtenVisibility !== undefined && target.style.visibility === writtenVisibility)
              target.style.visibility = visibility
          }
        },
      }
      circles.set(target, control)
      return control
    },
  }
}

function backdropFilter(target: HTMLElement) {
  const css = target.ownerDocument.defaultView?.CSS
  return Boolean(
    css?.supports('backdrop-filter', 'blur(1px)') ||
    css?.supports('-webkit-backdrop-filter', 'blur(1px)'),
  )
}
