<script setup lang="ts">
import { ref } from 'vue'
import type { ChoiceValue, SegmentedOption } from '@getcortexlabs/mavis-core'
const options: SegmentedOption[] = [
  { value: 'all', label: 'Todas · 1' },
  { value: 'running', label: 'Em andamento · 0' },
  { value: 'failed', label: 'Falharam · 0' },
  { value: 'closed', label: 'Encerradas · 1' },
]
const outside = ref<ChoiceValue | null>('all')
const inside = ref<ChoiceValue | null>('all')
const open = ref(false)
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="md">
      <m-segmented-control
        id="rows-outside"
        v-model="outside"
        :options="options"
        label="Outside"
        wrap
      />
      <m-text id="rows-outside-value">{{ outside }}</m-text>
      <m-button @click="open = true">Open filters</m-button>
      <m-sheet v-model:open="open" title="Filters" gap="md">
        <m-segmented-control
          id="rows-inside"
          v-model="inside"
          :options="options"
          label="Inside"
          wrap
        />
        <m-text id="rows-inside-value">{{ inside }}</m-text>
      </m-sheet>
    </m-column>
  </m-screen>
</template>
