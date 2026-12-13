import { attachMotionGesture, mapMotionItems } from '@getcortexlabs/mavis-core/experimental'
import { animateLayout } from '@rafaelaugusto/jolt/web/layout'
import { reorder as webReorder } from '@rafaelaugusto/jolt/web/reorder'
import { sharedLayout as webSharedLayout } from '@rafaelaugusto/jolt/web/shared-layout'
import { relateWebGestures } from '../gesture-relate.js'
import { webScrollElement } from '../scroll-motion.js'
import type { WebMotionFeature } from '../motion-features.js'

/** Children of a region that move, enter and leave when a change reflows them. */
export const layout: WebMotionFeature = {
  name: 'layout',
  region: ({ runtime, target }) => ({
    // Jolt owns the Vue flush boundary and bounded leaving copies, including interruption.
    animateLayout: (change, { transition, ...options }) =>
      animateLayout(runtime, target, change, { ...transition, ...options }),
  }),
}

/** One element that moves between the surfaces sharing its identity. */
export const sharedLayout: WebMotionFeature = {
  name: 'sharedLayout',
  region: ({ runtime, target, resolve }) => ({
    sharedLayout(options) {
      const control = webSharedLayout(runtime, target, options)
      return {
        get active() {
          return control.active
        },
        attach: (surface, identity) => control.attach(resolve(surface), identity),
        transition: (change, options) => control.transition(change, options),
        cancel: () => control.cancel(),
        dispose: () => control.dispose(),
      }
    },
  }),
}

/** Rows a pointer or the keyboard moves within their container. */
export const reorder: WebMotionFeature = {
  name: 'reorder',
  region: ({ runtime, resolve }) => ({
    reorder(options) {
      const { container, scroll, items, accessibility, gesture, direction, ...rest } = options
      const row = resolve(container)
      if (
        direction &&
        rest.axis === 'x' &&
        row.ownerDocument.defaultView!.getComputedStyle(row).direction !== direction
      )
        throw new TypeError('A horizontal reorder must use the same direction as its container.')
      const read = () => mapMotionItems(items(), resolve)
      const control = webReorder(runtime, row, {
        ...rest,
        items: read,
        scrollContainer: webScrollElement(scroll),
        handle: (row) => read().find((item) => item.target === row)?.handle ?? row,
        accessibility: { label: accessibility?.label, announcement: accessibility?.announcement },
      })
      const detach = gesture
        ? attachMotionGesture(gesture, { gesture: control, relate: relateWebGestures })
        : () => {}
      return {
        get activeKey() {
          return control.activeKey
        },
        move: (key, before) => control.move(key, before),
        moveUp: (key) => control.moveUp(key),
        moveDown: (key) => control.moveDown(key),
        refresh: () => control.refresh(),
        cancel: () => control.cancel(),
        pause: () => control.pause(),
        play: () => control.play(),
        dispose() {
          detach()
          control.dispose()
        },
      }
    },
  }),
}
