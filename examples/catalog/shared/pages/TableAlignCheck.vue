<script setup lang="ts">
import { ref } from 'vue'
import type { DataColumn, DataSort } from '@getcortexlabs/mavis-core'
const columns: DataColumn[] = [
  { key: 'name', label: 'Image', width: 200 },
  { key: 'size', label: 'Size', align: 'end', width: 200 },
  { key: 'layers', label: 'Layers', align: 'end', width: 200 },
  { key: 'pulls', label: 'Pulls', align: 'end', sortable: true, width: 200 },
]
const items = [
  { id: 'api', name: 'api', size: '412 MB', layers: 14, pulls: 1280 },
  { id: 'web', name: 'web', size: '18 MB', layers: 6, pulls: 96 },
]
const sort = ref<DataSort | null>(null)
</script>
<template>
  <MScreen scroll>
    <MColumn padding="md" gap="md">
      <MDataTable
        id="align-table"
        label="Images"
        :items="items"
        :columns="columns"
        v-model:sort="sort"
      >
        <template #cell:layers="{ value }">
          <span>{{ value }} layers</span>
        </template>
      </MDataTable>
    </MColumn>
  </MScreen>
</template>
