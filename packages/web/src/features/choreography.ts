import { mapMotionScene, type MotionStateTransition } from '@getcortexlabs/mavis-core/experimental'
import type { WebMotionValue } from '@rafaelaugusto/jolt/web'
import { motionStates } from '@rafaelaugusto/jolt/web/states'
import { seekableTimeline, timeline as webTimeline } from '@rafaelaugusto/jolt/web/timeline'
import type { WebMotionFeature } from '../motion-features.js'

/** Controlled and seekable timelines over a region's surfaces. */
export const timeline: WebMotionFeature = {
  name: 'timeline',
  region: ({ runtime, resolve, steps }) => ({
    seekableTimeline: (items, options) =>
      seekableTimeline(
        runtime,
        mapMotionScene(items, resolve, ({ owner, value }) => {
          resolve(owner)
          return value as WebMotionValue
        }),
        options,
      ),
    timeline: (items) =>
      webTimeline(runtime, steps(items) as unknown as Parameters<typeof webTimeline>[1]),
  }),
}

/** Named poses a region's surfaces move between. */
export const states: WebMotionFeature = {
  name: 'states',
  region: ({ runtime, resolve }) => ({
    states(targets, definitions, options) {
      const timing = (input: MotionStateTransition | undefined) => {
        const { targets, ...transition } = input ?? {}
        return { ...transition, ...targets }
      }
      const control = motionStates(
        runtime,
        Object.fromEntries(
          Object.entries(targets).map(([name, surface]) => [name, surface && resolve(surface)]),
        ),
        Object.fromEntries(
          Object.entries(definitions).map(([name, frames]) => [
            name,
            Object.fromEntries(
              Object.entries(frames).filter(
                (row): row is [string, NonNullable<(typeof row)[1]>] => row[1] !== undefined,
              ),
            ),
          ]),
        ),
        { transition: timing(options?.transition) },
      )
      return {
        get current() {
          return control.current
        },
        get settled() {
          return control.settled
        },
        get paused() {
          return control.paused
        },
        to: (name, transition) => control.to(name, timing(transition)),
        attach: (name, surface) => control.attach(name, surface && resolve(surface)),
        pause: () => control.pause(),
        play: () => control.play(),
        stop: () => control.stop(),
        dispose: () => control.dispose(),
      }
    },
  }),
}
