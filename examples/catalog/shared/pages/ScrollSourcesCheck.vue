<script setup lang="ts">
import { computed, markRaw, onBeforeUnmount, ref } from 'vue'
import {
  createMotionScrollSource,
  createMotionSurface,
  whenMotionAvailable,
} from '@getcortexlabs/mavis-core/experimental'
import type { VirtualListHandle } from '@getcortexlabs/mavis-core'
import { useCatalogLocale } from '../locale'

const { locale } = useCatalogLocale()
const pt = computed(() => locale.value === 'pt')
const horizontal = ref(false)
const rows = Array.from({ length: 48 }, (_, index) => ({ id: index, label: String(index + 1) }))
const list = ref<VirtualListHandle>()
const listSource = markRaw(createMotionScrollSource())
const screenSource = markRaw(createMotionScrollSource())
const marker = markRaw(createMotionSurface())
const peer = markRaw(createMotionSurface())
const backend = ref('')
const offList = whenMotionAvailable([listSource, marker], () => {
  const link = marker.scrollLinked(listSource, { x: [0, 96] }, { range: [0, 240] })
  backend.value = link.execution
  return () => link.dispose()
})
const offScreen = whenMotionAvailable([screenSource, marker, peer], () => {
  const a = marker.scrollLinked(screenSource, { x: [0, 96] }, { range: [0, 240], axis: 'x' })
  const b = peer.scrollLinked(
    screenSource,
    { x: [0, 96] },
    { range: [0, 240], axis: 'x', execution: 'scheduler' },
  )
  backend.value = [a.execution, b.execution].join(' · ')
  return () => {
    b.dispose()
    a.dispose()
  }
})
onBeforeUnmount(() => {
  offScreen()
  offList()
})
</script>
<template>
  <MScreen
    :key="horizontal ? 'screen' : 'list'"
    :scroll="horizontal"
    scrollAxis="x"
    :motionScroll="horizontal ? screenSource : undefined"
    id="sources-screen"
  >
    <MColumn padding="lg" gap="md" :width="horizontal ? 1100 : undefined">
      <MText variant="title">{{
        horizontal
          ? pt
            ? 'Rolagem horizontal'
            : 'Horizontal scrolling'
          : pt
            ? 'Lista de linhas fixas'
            : 'Fixed-row list'
      }}</MText>
      <MText>{{
        pt
          ? 'O indicador acompanha a posição de rolagem.'
          : 'The indicator follows the scroll position.'
      }}</MText>
      <MBox
        id="sources-marker"
        :motionSurface="marker"
        :width="48"
        :height="28"
        radius="full"
        backgroundColor="#904aa8"
      />
      <MBox
        v-if="horizontal"
        id="sources-peer"
        :motionSurface="peer"
        :width="48"
        :height="28"
        radius="full"
        backgroundColor="#348d92"
      />
      <MText id="sources-mode" variant="caption">{{ backend }}</MText>
      <MButton id="sources-toggle" @click="horizontal = !horizontal">{{
        horizontal
          ? pt
            ? 'Abrir lista'
            : 'Open list'
          : pt
            ? 'Abrir rolagem horizontal'
            : 'Open horizontal scrolling'
      }}</MButton>
      <template v-if="!horizontal">
        <MRow gap="sm"
          ><MButton id="sources-jump" @click="list?.scrollToIndex(7)">{{
            pt ? 'Linha 8' : 'Row 8'
          }}</MButton
          ><MButton id="sources-reset" variant="secondary" @click="list?.scrollToIndex(0)">{{
            pt ? 'Início' : 'Start'
          }}</MButton></MRow
        >
        <MVirtualList
          id="sources-list"
          ref="list"
          :label="pt ? 'Linhas numeradas' : 'Numbered rows'"
          :items="rows"
          :motionScroll="listSource"
          :height="300"
          :rowHeight="48"
          ><template #default="{ item }"
            ><MText>{{ pt ? 'Linha' : 'Row' }} {{ item.label }}</MText></template
          ></MVirtualList
        >
      </template>
    </MColumn>
  </MScreen>
</template>
