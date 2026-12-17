import { defineComponent, h, type PropType } from 'vue'
import { createImageCropper } from '@getcortexlabs/mavis-core/vue'
import { type CropSource } from '@getcortexlabs/mavis-core'
import type { MotionSurface } from '@getcortexlabs/mavis-core/experimental'
import { loadCropImage } from '../image-crop.js'
import { MBox, MColumn, MRow } from './layout.js'
import { MStack } from './MStack.js'
import { MText } from './MText.js'
import { TextButton } from './MButton.js'
import { MSlider } from './MSlider.js'

import { Host } from './advanced-host.js'
import { Measure } from './advanced-measure.js'
import { Gesture } from './advanced-gesture.js'
const CropPreview = defineComponent({
  props: {
    source: { type: Object as PropType<CropSource>, required: true },
    width: Number,
    height: Number,
    motionSurface: Object as PropType<MotionSurface>,
  },
  setup(props) {
    return () =>
      h(
        'div',
        {
          'data-m-crop-layer': '',
          style: { position: 'absolute', inset: 0, pointerEvents: 'none' },
        },
        h(
          MBox,
          {
            width: props.width,
            height: props.height,
            motionSurface: props.motionSurface,
            style: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
          },
          () =>
            h('img', {
              src: props.source!.preview,
              alt: '',
              draggable: false,
              width: props.width,
              height: props.height,
              style: { display: 'block', maxWidth: 'none', width: '100%', height: '100%' },
            }),
        ),
      )
  },
})
export const MImageCropper = createImageCropper(
  {
    Box: MBox,
    Button: TextButton,
    Column: MColumn,
    Gesture,
    Host,
    Measure,
    Row: MRow,
    Slider: MSlider,
    Stack: MStack,
    Text: MText,
    CropPreview,
  },
  'web',
  loadCropImage,
)
