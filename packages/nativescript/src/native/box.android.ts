import { GridLayout, Property } from '@nativescript/core'

declare const com: {
  mavis: { ui: { Box: new (context: unknown) => object } }
}

const imageAspectRatio = new Property<MavisBox, number>({
  name: 'imageAspectRatio',
  defaultValue: 0,
})

export class MavisBox extends GridLayout {
  [imageAspectRatio.setNative](value: number) {
    this.nativeViewProtected.setImageAspectRatio(value)
  }

  createNativeView() {
    return new com.mavis.ui.Box(this._context)
  }
}

imageAspectRatio.register(MavisBox)
