<script setup lang="ts">
import { markRaw, onBeforeUnmount, ref } from 'vue'
import {
  createMotionSurface,
  type MotionGradient,
  type MotionSurface,
  type MotionTextGradient,
} from '@getcortexlabs/mavis-core/experimental'
import type { IconName } from '@getcortexlabs/mavis-core'

const props = defineProps<{
  tone: 'text' | 'primary' | 'accent'
  icon: IconName
  replace: boolean
  drawing: MotionSurface
}>()
const emit = defineEmits<{ event: [string] }>()

const title = markRaw(createMotionSurface({ lifetime: 'retained' })),
  card = markRaw(createMotionSurface({ lifetime: 'retained' })),
  glyph = markRaw(createMotionSurface({ lifetime: 'retained' }))
const setups = ref(0)
let text: MotionTextGradient | undefined, background: MotionGradient | undefined

const stop = [
  title.use((motion) => {
    setups.value++
    text = motion.gradientText({ colors: ['#B83670', '#4262C4'], angle: 15 })
    emit('event', `text:${text.supported ? 'clip' : 'plain'}`)
    return () => {
      text = undefined
      emit('event', 'text:released')
    }
  }),
  card.use((motion) => {
    background = motion.gradient({ type: 'linear', colors: ['#F6DBED', '#DCE3FF'], angle: 90 })
    return () => {
      background = undefined
      emit('event', 'background:released')
    }
  }),
]
onBeforeUnmount(() => stop.forEach((release) => release()))
defineExpose({
  suspended: () => [text?.suspended ?? null, background ? 'live' : null],
})
</script>
<template>
  <m-box id="lt-card" :motionSurface="card" padding="lg" radius="lg">
    <m-column gap="sm">
      <m-text
        id="lt-title"
        :motionSurface="title"
        variant="title"
        :tone="props.tone"
        text="Light keeps its place."
      />
      <m-icon
        id="lt-icon"
        :name="props.icon"
        :motionSurface="glyph"
        :replace="props.replace"
        label="Weather"
      />
      <m-box
        id="lt-drawing"
        :motionSurface="props.drawing"
        :width="48"
        :height="32"
        accessibilityHidden
      />
      <m-text id="lt-setups" variant="caption">{{ setups }}</m-text>
      <m-button id="lt-release-text" variant="ghost" @click="text?.dispose()"
        >Release text gradient</m-button
      >
    </m-column>
  </m-box>
</template>
