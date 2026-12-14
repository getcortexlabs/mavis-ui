import type { MotionPlayback, replaceMotionSymbol } from '@getcortexlabs/mavis-core/experimental'
import {
  installMotionFeatures,
  isMotionFeatureInstalled,
  type WebMotionFeature,
} from '../motion-features.js'

type Replacement = typeof replaceMotionSymbol
let ready: Replacement | undefined
let pending: Promise<Replacement | undefined> | undefined
let effects: WebMotionFeature | undefined

export function registerIconReplacement(replace: Replacement, feature: WebMotionFeature) {
  ready = replace
  effects = feature
}

// A consumer can start a bounce from surface.use() on the first mount. Keep that playback
// cancellable even while its chunk is in flight. Full installations use Jolt synchronously.
const firstEffect: WebMotionFeature = {
  name: 'symbolEffects',
  surface: (motion) => ({
    symbolEffect(name, options) {
      let active: MotionPlayback | undefined
      let stopped = false
      let settle!: (done: boolean) => void
      const finished = new Promise<boolean>((resolve) => {
        settle = resolve
      })
      void Promise.resolve(iconDriver())
        .then(() => {
          if (stopped || !motion.target.isConnected) return false
          active = effects?.surface?.(motion).symbolEffect?.(name, options)
          return active?.finished ?? false
        })
        .then(settle, () => settle(false))
      return {
        finished,
        stop() {
          stopped = true
          active?.stop()
          settle(false)
        },
      }
    },
  }),
}

export function iconDriver(): Replacement | Promise<Replacement | undefined> {
  if (ready) return ready
  if (!isMotionFeatureInstalled('symbolEffects')) installMotionFeatures([firstEffect])
  return (pending ??= import('./icon-replacement.js')
    .then((module) => {
      module.prepareIconReplacement()
      return ready
    })
    .catch(() => {
      // A failed motion download leaves Vue's current artwork in place.
      pending = undefined
      return undefined
    }))
}
