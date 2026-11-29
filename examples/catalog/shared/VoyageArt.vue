<script setup lang="ts">
import { computed } from 'vue'
import { voyageTag, type VoyageStop } from './voyage'

const props = defineProps<{ stop: VoyageStop; size: 'card' | 'hero' }>()
const hero = computed(() => props.size === 'hero')
</script>
<template>
  <m-box
    :sharedTag="voyageTag(stop.id)"
    :height="hero ? 280 : 132"
    :radius="hero ? 28 : 'lg'"
    :backgroundColor="stop.sky"
    :accessibilityHidden="true"
  >
    <m-column :padding="hero ? 'lg' : 'md'" align="start">
      <m-box
        :width="hero ? 72 : 36"
        :height="hero ? 72 : 36"
        :radius="hero ? 36 : 18"
        :backgroundColor="stop.sun"
      />
    </m-column>
    <m-column :padding="hero ? 'lg' : 'md'" justify="end">
      <m-box :height="hero ? 96 : 44" :radius="hero ? 'lg' : 'md'" :backgroundColor="stop.ground" />
    </m-column>
  </m-box>
</template>
