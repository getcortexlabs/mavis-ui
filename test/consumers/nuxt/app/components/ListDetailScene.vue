<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { ListDetailKey } from '@getcortexlabs/mavis-core'
const letters = ['A', 'B', 'C', 'D']
const selected = ref<ListDetailKey | null>('B')
const ready = ref(false)
const mounts = ref(0)
const layout = ref('stack')
onMounted(() => (ready.value = true))
</script>
<template>
  <MColumn padding="md" gap="md">
    <MText id="list-detail-ready" :text="ready ? 'ready' : 'pending'" />
    <MText id="list-detail-state" :text="`${selected ?? 'none'}|${layout}|${mounts}`" />
    <MListDetail
      v-model:selected="selected"
      label="Letters"
      listLabel="All letters"
      detailLabel="Open letter"
      :height="360"
      :breakpoint="640"
      @layout="layout = $event"
    >
      <template #list="{ row, select }">
        <MButton
          v-for="letter in letters"
          :key="letter"
          v-bind="row(letter)"
          :text="`Letter ${letter}`"
          variant="ghost"
          @click="select(letter)"
        />
      </template>
      <template #detail="{ selected: key }"
        ><ListDetailLetter :letter="String(key)" @mounted="mounts++"
      /></template>
      <template #empty><MText text="Pick a letter" /></template>
    </MListDetail>
  </MColumn>
</template>
