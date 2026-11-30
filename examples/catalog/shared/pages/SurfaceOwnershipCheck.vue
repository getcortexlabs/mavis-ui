<script setup lang="ts">
import { markRaw, onBeforeUnmount, ref } from 'vue'
import {
  createMotionSurface,
  type MotionSurface,
  type MotionBlur,
} from '@getcortexlabs/mavis-core/experimental'

const surface = markRaw(createMotionSurface())
const generation = ref(1)
const amount = ref(0)
let motion: MotionSurface | undefined
let blur: MotionBlur | undefined
const stop = surface.use((owner) => {
  motion = owner
  return () => {
    motion = undefined
    blur = undefined
  }
})
onBeforeUnmount(stop)
function scrub() {
  if (!motion) return
  blur?.dispose()
  blur = motion.blur({ amount: 0, radius: 16 })
  const playback = blur.animate(1, { type: 'tween', ease: 'linear', duration: 1000 })
  playback.pause()
  playback.progress = 0.5
  amount.value = blur.snapshot().amount
}
function finish() {
  blur?.stop()
  blur?.dispose()
  blur = undefined
}
function emitFinite() {
  motion?.particles({ duration: 130, lifetime: 260, rate: 30, colors: ['#4262C4'] })
}
</script>
<template>
  <m-screen
    ><m-column padding="md" gap="sm">
      <m-box :key="generation" id="owner-target" :motionSurface="surface" :width="200" :height="90"
        ><m-text>Original content</m-text></m-box
      >
      <m-button id="owner-scrub" @click="scrub">Seek to half blur</m-button>
      <m-button id="owner-stop" @click="finish">Stop and release</m-button>
      <m-button id="owner-finite" @click="emitFinite">Emit for 130 ms</m-button>
      <m-button id="owner-replace" @click="generation++">Replace surface</m-button>
      <m-text id="owner-amount">{{ amount }}</m-text>
    </m-column></m-screen
  >
</template>
