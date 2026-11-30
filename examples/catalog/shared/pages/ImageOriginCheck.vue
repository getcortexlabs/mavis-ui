<script setup lang="ts">
import { markRaw, onBeforeUnmount, ref } from 'vue'
import { createMotionSurface, type MotionSurface } from '@getcortexlabs/mavis-core/experimental'
import { formaImage } from '../assets/forma-image'

const photo = markRaw(createMotionSurface())
const origin =
  (typeof location === 'undefined'
    ? undefined
    : new URLSearchParams(location.hash.split('?')[1]).get('origin')) ??
  'https://images.mavis.invalid'
const src = ref(formaImage),
  fit = ref<'cover' | 'contain'>('cover'),
  status = ref('loading'),
  failure = ref('')
let pixels: MotionSurface | undefined
const stop = photo.use((motion) => {
  pixels = motion
  status.value = 'ready'
  return () => {
    pixels = undefined
  }
})
onBeforeUnmount(stop)
async function dissolve(to: string, paused = false) {
  if (!pixels) return
  failure.value = ''
  status.value = 'preparing'
  try {
    const operation = await pixels.imageEffect('dissolve', { to, duration: 400, paused })
    if (paused) status.value = 'paused'
    status.value = (await operation.finished) ? 'committed' : 'cancelled'
  } catch (reason) {
    failure.value = reason instanceof Error ? reason.name : String(reason)
    status.value = 'refused'
  }
}
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="md">
      <m-text as="h1" variant="title">Image origins</m-text>
      <m-image
        id="origin-photo"
        v-model:src="src"
        :motionSurface="photo"
        :fit="fit"
        alt="Color study"
        :aspectRatio="4 / 3"
      />
      <m-row gap="sm" wrap>
        <m-button id="origin-paused" @click="dissolve(src, true)">Prepare a dissolve</m-button>
        <m-button id="origin-fit" @click="fit = fit === 'cover' ? 'contain' : 'cover'"
          >Change image fit</m-button
        >
        <m-button id="origin-foreign" @click="dissolve(`${origin}/without-cors.png`)"
          >Dissolve to a foreign image</m-button
        >
        <m-button id="origin-open" variant="secondary" @click="dissolve(`${origin}/with-cors.png`)"
          >Dissolve to an open image</m-button
        >
      </m-row>
      <m-text id="origin-status">{{ status }}</m-text>
      <m-text id="origin-failure">{{ failure }}</m-text>
    </m-column>
  </m-screen>
</template>
