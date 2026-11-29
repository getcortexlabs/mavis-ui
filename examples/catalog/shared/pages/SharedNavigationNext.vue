<script setup lang="ts">
import { useSharedNavigation } from '@getcortexlabs/mavis-core/vue'
import { useCatalog } from '../context'
import { describeVoyage, lastVoyage } from '../voyage'

const { navigation } = useCatalog()
const shared = useSharedNavigation()
function back() {
  void shared
    .navigate({
      tag: 'check-card',
      navigate: (options) => navigation.back('/checks/shared-navigation', options),
    })
    .finished.then((result) => {
      lastVoyage.value = result
    })
}
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="lg">
      <m-text as="h1" variant="title">Destination</m-text>
      <m-box sharedTag="check-card" :height="240" radius="lg" backgroundColor="#4262C4" />
      <m-button id="check-back" @click="back">Back</m-button>
      <m-button id="check-away" variant="secondary" @click="navigation.push('/showcase')"
        >Leave</m-button
      >
      <m-text id="check-result">{{ describeVoyage(lastVoyage) }}</m-text>
    </m-column>
  </m-screen>
</template>
