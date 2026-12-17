<script setup lang="ts">
import { ref, nextTick, onBeforeUnmount } from 'vue'
import type { SheetSnap } from '@getcortexlabs/mavis-core'
import ImageCropperDemo from '../demos/ImageCropperDemo.vue'
import { createMotionGesture, relateMotionGestures } from '@getcortexlabs/mavis-core/experimental'
const sheetGesture = createMotionGesture()
const cropGesture = createMotionGesture()
const relation = relateMotionGestures([
  { gesture: cropGesture, kind: 'pinch', other: sheetGesture, relation: 'block' },
  { gesture: sheetGesture, other: cropGesture, otherKind: 'pan', relation: 'waitFor' },
])
onBeforeUnmount(() => relation.dispose())
const crop = ref(false)
const multi = ref(false)
const point = ref<SheetSnap>('40%')
const locked = ref(false)
const requests = ref(0)
const mounted = ref(true)
const open = ref(false)
const dismissible = ref(true)
const reject = ref(false)
const long = ref(false)
const closes = ref(0)
const draft = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
async function closeAndReconfigure() {
  open.value = false
  await nextTick()
  dismissible.value = false
}
const reopen = () => {
  open.value = false
  clearTimeout(timer)
  timer = setTimeout(() => {
    open.value = true
  }, 80)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="md">
      <m-text variant="heading">Sheet lifecycle</m-text>
      <m-button @click="open = true">Open sheet</m-button>
      <m-button @click="mounted = !mounted">{{
        mounted ? 'Unmount sheet' : 'Mount sheet'
      }}</m-button>
      <m-button @click="multi = true">Open stops</m-button>
      <m-sheet
        v-model:open="multi"
        title="Stops"
        :snap-points="['40%', 'content', '100%']"
        :snap="point"
        expand-label="Ampliar"
        collapse-label="Recolher"
        :format-snap="(value) => 'Altura ' + value"
        :dismissible="dismissible"
        @update:snap="
          (value) => {
            requests++
            if (!locked) point = value
          }
        "
      >
        <m-text id="stop-state">{{ point }} / {{ requests }}</m-text>
        <m-button @click="locked = !locked">{{ locked ? 'Accept stop' : 'Lock stop' }}</m-button>
        <m-button @click="point = 'content'">Fit contents</m-button>
        <m-button @click="long = !long">Resize contents</m-button>
        <m-button @click="dismissible = !dismissible">Toggle dismissal</m-button>
        <m-text v-for="n in long ? 28 : 0" :key="n">Row {{ n }}</m-text>
      </m-sheet>
      <m-button @click="crop = true">Open crop</m-button>
      <m-sheet
        :gesture="sheetGesture"
        v-model:open="crop"
        title="Photo"
        :snap-points="['75%', '100%']"
        snap="100%"
      >
        <ImageCropperDemo :gesture="cropGesture" v-if="crop" lang="en" />
      </m-sheet>
      <m-text id="sheet-close-count">{{ closes }} close requests</m-text>
      <m-sheet
        v-if="mounted"
        :open="open"
        title="Lifecycle"
        :dismissible="dismissible"
        gap="md"
        @update:open="
          (value) => {
            if (!reject) open = value
          }
        "
        @close="closes++"
      >
        <m-input v-model="draft" label="Draft" />
        <m-button @click="closeAndReconfigure">Close and disable dismissal</m-button>
        <m-button @click="reopen">Close and reopen</m-button>
        <m-button @click="reject = !reject">{{
          reject ? 'Accept dismissal' : 'Reject dismissal'
        }}</m-button>
        <m-button @click="dismissible = !dismissible">{{
          dismissible ? 'Disable dismissal' : 'Enable dismissal'
        }}</m-button>
        <m-button @click="long = !long">{{ long ? 'Less content' : 'More content' }}</m-button>
        <m-button @click="mounted = false">Remove presentation</m-button>
        <m-text v-for="n in long ? 20 : 0" :key="n">More room for line {{ n }}.</m-text>
      </m-sheet>
    </m-column>
  </m-screen>
</template>
