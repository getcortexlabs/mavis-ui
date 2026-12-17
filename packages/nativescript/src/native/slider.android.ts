import { valueProperty } from '@nativescript/core/ui/slider'
import { reducedMotion } from '@rafaelaugusto/jolt'
import { Color, Property, Slider, backgroundColorProperty } from '@nativescript/core'

interface SemanticRange {
  min: number
  max: number
  step: number
  value: number
  label: string
  text: string
}

declare const com: {
  mavis: {
    ui: {
      AccessibleSlider: new (context: unknown) => {
        setSemanticRange(
          min: number,
          max: number,
          step: number,
          value: number,
          text: string,
          label: string,
        ): void
      }
    }
  }
}

const semanticRangeProperty = new Property<MavisSlider, SemanticRange>({ name: 'semanticRange' })

export class MavisSlider extends Slider {
  [valueProperty.setNative](value: number) {
    const bar = this.nativeViewProtected
    // SeekBar animates the drawable, never the semantic value or the JS model.
    if (this.isLoaded && !bar.isPressed() && !reducedMotion())
      bar.setProgress(value - this.minValue, true)
    else Reflect.get(Slider.prototype, valueProperty.setNative).call(this, value)
  }
  createNativeView() {
    return new com.mavis.ui.AccessibleSlider(this._context)
  }

  [backgroundColorProperty.setNative](value: Color) {
    if (value instanceof Color) this.nativeViewProtected.setTrackColor(value.android)
  }

  [semanticRangeProperty.setNative](range: SemanticRange) {
    if (!range) return
    this.nativeViewProtected.setSemanticRange(
      range.min,
      range.max,
      range.step,
      range.value,
      range.text,
      range.label,
    )
  }
}

semanticRangeProperty.register(MavisSlider)
