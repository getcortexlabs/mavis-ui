import { followKeyboard, onKeyboard } from '@rafaelaugusto/jolt/web/keyboard'
import { physicsWorld } from '@rafaelaugusto/jolt/web/physics'
import type { WebMotionFeature } from '../motion-features.js'

/** The on-screen keyboard: regions observe it, surfaces follow its top edge. */
export const keyboard: WebMotionFeature = {
  name: 'keyboard',
  surface: ({ target, owner }) => ({
    followKeyboard: (options) => followKeyboard(owner, target, options),
  }),
  region: ({ runtime }) => ({
    onKeyboard: (callback) => onKeyboard(runtime, callback),
  }),
}

/** Circle bodies that collide, snap and spring inside a region. */
export const physics: WebMotionFeature = {
  name: 'physics',
  region: ({ runtime, target, resolve }) => ({
    async physicsWorld(bodies, options) {
      const world = physicsWorld(
        runtime,
        target,
        bodies.map(({ target, ...body }) => ({ ...body, view: resolve(target) })),
        options,
      )
      return {
        get paused() {
          return world.paused
        },
        pause: () => world.pause(),
        resume: () => world.play(),
        reset: () => world.reset(),
        impulse: (id, value) => world.impulse(id, value),
        attach: (id, value) => world.attach(id, value),
        spring: (id, value) => world.spring(id, value),
        snapTo: (id, index) => world.snapTo(id, index),
        snapshot: () => world.snapshot(),
        dispose: () => world.dispose(),
      }
    },
  }),
}
