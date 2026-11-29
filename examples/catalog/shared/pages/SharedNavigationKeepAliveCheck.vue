<script setup lang="ts">
import { KeepAlive, defineComponent, h, nextTick, ref, resolveComponent } from 'vue'
import { useSharedNavigation } from '@getcortexlabs/mavis-core/vue'
import { describeVoyage, lastVoyage } from '../voyage'

const shared = useSharedNavigation()
const calls = ref(0)
const view = ref<'first' | 'second'>('first')
const kept = ref(true)
const result = ref('idle')

const card = (color: string, id: string) =>
  defineComponent({
    name: `KeptCard-${id}`,
    setup() {
      return () =>
        h(resolveComponent('MBox'), {
          id,
          sharedTag: 'kept-card',
          height: id === 'kept-first' ? 72 : 120,
          width: id === 'kept-first' ? 120 : 200,
          radius: 'lg',
          backgroundColor: color,
        })
    },
  })
const First = card('#B83670', 'kept-first')
const Second = card('#4262C4', 'kept-second')

function fly(change: () => void) {
  result.value = 'flying'
  void shared
    .navigate({
      tag: 'kept-card',
      navigate: async () => {
        calls.value++
        change()
        await nextTick()
      },
    })
    .finished.then((value) => {
      lastVoyage.value = value
      result.value = describeVoyage(value)
    })
}
const swap = () => fly(() => (view.value = view.value === 'first' ? 'second' : 'first'))
const drop = () => fly(() => (kept.value = false))
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="lg">
      <m-text as="h1" variant="title">Shared navigation KeepAlive</m-text>
      <m-row gap="sm" wrap>
        <m-button id="kept-swap" @click="swap">Swap kept view</m-button>
        <m-button id="kept-drop" variant="secondary" @click="drop">Unmount KeepAlive</m-button>
        <m-button id="kept-restore" variant="ghost" @click="kept = true">Restore</m-button>
      </m-row>
      <m-column :height="140">
        <KeepAlive v-if="kept">
          <component :is="view === 'first' ? First : Second" :key="view" />
        </KeepAlive>
      </m-column>
      <m-text id="kept-result">{{ result }}</m-text>
      <m-text id="kept-calls">{{ calls }}</m-text>
    </m-column>
  </m-screen>
</template>
