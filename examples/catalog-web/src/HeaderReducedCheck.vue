<script setup lang="ts">
import { markRaw, ref } from 'vue'
import { createMotionRegion } from '@getcortexlabs/mavis-core/experimental'
import { configureMavisWebMotion } from '@getcortexlabs/mavis-web/experimental'
import CollapsibleHeaderDemo from '../../catalog/shared/demos/CollapsibleHeaderDemo.vue'

type Policy = 'user' | 'always' | 'never'
const app = markRaw(createMotionRegion())
const policy = ref<Policy>('always')
let release = configureMavisWebMotion(app, { reducedMotion: policy.value })
const choose = (next: Policy) => {
  release()
  policy.value = next
  release = configureMavisWebMotion(app, { reducedMotion: next })
}
</script>
<template>
  <main>
    <m-column padding="lg" gap="md">
      <m-text as="h1" variant="title">Header under the app setting</m-text>
      <m-row gap="sm">
        <m-button id="policy-always" variant="secondary" @click="choose('always')">Always</m-button>
        <m-button id="policy-never" variant="secondary" @click="choose('never')">Never</m-button>
        <m-button id="policy-user" variant="secondary" @click="choose('user')">User</m-button>
      </m-row>
      <m-text id="policy">{{ policy }}</m-text>
      <m-box :motionRegion="app">
        <CollapsibleHeaderDemo lang="en" />
      </m-box>
    </m-column>
  </main>
</template>
