import type {
  WebColorValue,
  WebGradientBindings,
  WebGradientOptions,
  WebGradientValues,
  WebReadableValue,
} from '@rafaelaugusto/jolt/web'
import {
  conceal,
  gradient as webGradient,
  loader,
  reveal,
  shimmer,
} from '@rafaelaugusto/jolt/web/effects'
import {
  mapGradientBindings,
  type MotionCircular,
  type MotionPlayback,
} from '@getcortexlabs/mavis-core/experimental'
import { onDetachedRevive } from '../detached-effects.js'
import type { WebMotionFeature } from '../motion-features.js'

/** A linear, radial or conic gradient the surface paints and animates. */
export const gradient: WebMotionFeature = {
  name: 'gradient',
  surface: ({ target, owner, sources }) => ({
    gradient(options) {
      let paint = webGradient(owner, target, options)
      let held = false,
        ended = false
      const latest: WebGradientValues = {}
      const links = new Set<{ values: WebGradientBindings; dispose: () => void }>()
      const remember = (values: WebGradientValues) => {
        Object.assign(latest, values)
      }
      const rebuild = () => {
        if (ended || !paint.disposed || !target.isConnected) return false
        paint = webGradient(owner, target, {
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
  }),
}

/** The shimmer of a placeholder and the dots, bars or ring of a loader. */
export const loading: WebMotionFeature = {
  name: 'loading',
  surface: ({ target, owner }) => ({
    shimmer(options) {
      const effect = shimmer(owner, target, options)
      return { supported: true, dispose: () => effect.dispose() }
    },
    loader(options) {
      const effect = loader(owner, target, options)
      return { supported: true, dispose: () => effect.dispose() }
    },
  }),
}

const circles = new WeakMap<HTMLElement, { dispose(): void }>()
/** A circle that reveals or conceals the surface from an origin. */
export const circular: WebMotionFeature = {
  name: 'circular',
  surface: ({ target, owner }) => ({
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
          ? reveal(owner, target, { from: options.origin, duration: options.duration })
          : conceal(owner, target, { to: options.origin, duration: options.duration })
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
  }),
}
