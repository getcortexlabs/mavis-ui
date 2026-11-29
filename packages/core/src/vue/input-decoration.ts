import type { InjectionKey } from '@vue/runtime-core'
import type { MotionSurface } from '../experimental.js'

/**
 * @internal Decorative surfaces a composed control lends to the Input it renders: the leading
 * icon and the trailing action. The Input keeps every value, name and focus behavior.
 */
export interface InputDecoration {
  icon?: MotionSurface
  action?: MotionSurface
}
export const inputDecorationKey: InjectionKey<InputDecoration> = Symbol('mavis.input-decoration')
