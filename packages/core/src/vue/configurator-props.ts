import type { PropType } from '@vue/runtime-core'
import type { ChoiceOption, ChoiceValue } from '../choice.js'
import type { NumberLocale } from '../number-input.js'
import type { SharedNavigationEntry } from '../shared-navigation-entry.js'
import type { MotionSurface } from '../experimental.js'
import { inputProps, boxProps, gestureProp } from './props.js'

const field = {
  id: inputProps.id,
  label: inputProps.label,
  width: inputProps.width,
  grow: inputProps.grow,
  shrink: inputProps.shrink,
  disabled: Boolean,
  readonly: Boolean,
  helperText: inputProps.helperText,
  error: inputProps.error,
  accessibilityHidden: inputProps.accessibilityHidden,
}
export const numberInputProps = {
  ...field,
  modelValue: { type: Number as PropType<number | null>, default: null },
  draft: { type: String, default: undefined },
  min: { type: Number, default: undefined },
  max: { type: Number, default: undefined },
  step: { type: Number, default: 1 },
  locale: {
    type: String as PropType<NumberLocale>,
    default: 'en-US',
    validator: (value: string) => ['en-US', 'pt-BR'].includes(value),
  },
  name: inputProps.name,
  placeholder: inputProps.placeholder,
  incrementLabel: { type: String, default: 'Increase' },
  decrementLabel: { type: String, default: 'Decrease' },
}
export const multiSelectProps = {
  ...field,
  modelValue: { type: Array as PropType<readonly ChoiceValue[]>, default: () => [] },
  options: { type: Array as PropType<readonly ChoiceOption[]>, required: true as const },
  maxSelected: { type: Number, default: undefined },
  placeholder: { type: String, default: 'Choose options' },
  searchLabel: { type: String, default: 'Search options' },
  closeLabel: { type: String, default: 'Done' },
  emptyLabel: { type: String, default: 'No matching options' },
  removeLabel: { type: String, default: 'Remove' },
}
export const imageProps = {
  sharedTag: { type: String, default: undefined },
  returnEntry: { type: Object as PropType<SharedNavigationEntry>, default: undefined },
  /** Web image-selection and request hints, forwarded to the inner img. */
  srcset: { type: String, default: undefined },
  sizes: { type: String, default: undefined },
  loading: { type: String as PropType<'eager' | 'lazy'>, default: undefined },
  decoding: { type: String as PropType<'async' | 'sync' | 'auto'>, default: undefined },
  fetchpriority: { type: String as PropType<'high' | 'low' | 'auto'>, default: undefined },
  ...boxProps,
  motionSurface: { type: Object as PropType<MotionSurface>, default: undefined },
  src: { type: String, required: true as const },
  alt: { type: String, required: true as const },
  aspectRatio: { type: Number, default: 4 / 3 },
  fit: {
    type: String as PropType<'cover' | 'contain'>,
    default: 'cover',
    validator: (value: string) => ['cover', 'contain'].includes(value),
  },
  radius: { ...boxProps.radius, default: 'md' },
  loadingLabel: { type: String, default: 'Loading image' },
  errorLabel: { type: String, default: 'Image unavailable' },
  /** How a decoded photo appears. `settle` also shimmers while loading. */
  reveal: {
    type: String as PropType<'fade' | 'settle' | 'none'>,
    default: 'fade',
    validator: (value: string) => ['fade', 'settle', 'none'].includes(value),
  },
  /** Largest pinch or double-tap scale of a loaded photo. 1 keeps it still; up to 8. */
  zoom: { type: Number, default: 1 },
  /** Experimental. Receives the photo's pan and pinch recognizers while `zoom` is above 1. */
  gesture: gestureProp,
}
