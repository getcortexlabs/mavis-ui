import { inject, type InjectionKey } from '@vue/runtime-core'

/** @internal Supplied by `createMavisServices({ touchPrediction })`. */
export const touchPredictionKey: InjectionKey<boolean> = Symbol('mavis-touch-prediction')

/** @internal */
export function touchPredictionOption(value: unknown): boolean {
  if (value !== undefined && typeof value !== 'boolean')
    throw new TypeError('touchPrediction must be a boolean.')
  return value === true
}

/** Whether surfaces that follow the finger are drawn where the platform predicts it. */
export function useTouchPrediction(): boolean {
  return inject(touchPredictionKey, false)
}
