<script setup lang="ts">
import { markRaw, onBeforeUnmount, ref } from 'vue'
import {
  createMotionRegion,
  type MotionKeyboardState,
} from '@getcortexlabs/mavis-core/experimental'

const region = markRaw(createMotionRegion())
const state = ref<MotionKeyboardState>()
const attached = ref(0)
const stop = region.onAvailable(() => {
  attached.value++
  const observer = region.onKeyboard((next) => {
    state.value = next
  })
  state.value = observer.snapshot()
  return () => {
    observer.dispose()
    state.value = undefined
  }
})
onBeforeUnmount(stop)
</script>
<template>
  <MBox :motionRegion="region">
    <MCard padding="lg" gap="sm">
      <MText id="kept-keyboard-state">{{
        state ? `${state.visible ? 'visible' : 'hidden'} · ${Math.round(state.height)}` : 'released'
      }}</MText>
      <MText id="kept-keyboard-attached" variant="caption">{{ attached }}</MText>
    </MCard>
  </MBox>
</template>
