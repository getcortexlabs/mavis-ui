<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import type { SheetSnap, VirtualListHandle } from '@getcortexlabs/mavis-core'

const level = ref(20)
const range = ref<readonly [number, number]>([20, 80])
const rows = shallowRef<{ id: number }[]>([])
const list = ref<VirtualListHandle>()
const opened = ref(false)
const pulls = ref(false)
function openSheet(allowDismiss: boolean) {
  pulls.value = allowDismiss
  point.value = allowDismiss ? '100%' : '40%'
  opened.value = true
}
const point = ref<SheetSnap>('40%')
const format = (value: number) => value + ' dB'
function preset() {
  level.value = 70
  range.value = [30, 90]
}
const size = (length: number) => {
  rows.value = Array.from({ length }, (_, id) => ({ id }))
}
</script>
<template>
  <MScreen>
    <MColumn gap="sm" padding="md">
      <MRow gap="sm">
        <MButton
          v-for="count in [1000, 10000, 100000]"
          :key="count"
          :id="'size-' + count"
          size="sm"
          :text="String(count)"
          @click="size(count)"
        />
        <MButton id="steps-end" text="End" size="sm" @click="list?.scrollToKey(rows.length - 1)" />
      </MRow>
      <MVirtualList
        id="steps-list"
        ref="list"
        :items="rows"
        label="Levels"
        :animated="false"
        :row-height="40"
        :height="160"
      >
        <template #default="{ itemKey }"
          ><MText :id="'level-' + itemKey" :text="'Level ' + itemKey"
        /></template>
      </MVirtualList>
      <MSlider
        id="steps-single"
        v-model="level"
        :step="10"
        ticks
        haptic-on-step
        :format-value="format"
        label="Gain"
      />
      <MRangeSlider
        id="steps-range"
        v-model="range"
        :step="10"
        ticks
        :format-value="format"
        label="Band"
      />
      <MRow gap="sm">
        <MButton id="steps-set" text="Preset" @click="preset" />
        <MButton id="steps-open" text="Open" @click="openSheet(false)" />
        <MText id="steps-state" :text="level + ' / ' + range.join('-')" />
      </MRow>
      <MButton id="steps-pulls" text="Test drag dismissal" @click="openSheet(true)" />
      <MSheet
        id="steps-panel"
        title="Volume"
        v-model:open="opened"
        :snap-points="pulls ? ['100%', '40%'] : ['40%', 'content', '100%']"
        v-model:snap="point"
        :dismissible="pulls"
        expand-label="Ampliar"
        collapse-label="Recolher"
        :format-snap="(value) => 'Altura ' + value"
      >
        <MText v-if="pulls" id="steps-stop" :text="String(point)" />
        <MButton id="steps-expand" text="Expand" @click="point = '100%'" />
        <MButton id="steps-close" text="Finish" @click="opened = false" />
      </MSheet>
    </MColumn>
  </MScreen>
</template>
