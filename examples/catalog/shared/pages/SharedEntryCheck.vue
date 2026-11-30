<script setup lang="ts">
import { markRaw, nextTick, onBeforeUnmount, ref } from 'vue'
import {
  createMotionRegion,
  type SharedNavigationEntry,
  type SharedEntryState,
} from '@getcortexlabs/mavis-core/experimental'
import { useSharedNavigation } from '@getcortexlabs/mavis-core/vue'

const shared = useSharedNavigation()
const region = markRaw(createMotionRegion())
const draft = ref('')
const detail = ref(false),
  state = ref<SharedEntryState>('ready')
const attempts = ref(0),
  realized = ref(0),
  nested = ref(0),
  aborted = ref(0)
const guard = ref<'allow' | 'refuse' | 'reject' | 'hang'>('allow')
let entry: SharedNavigationEntry | undefined

async function open() {
  entry?.dispose()
  entry = shared.entry({
    tag: 'entry-card',
    region,
    axis: 'y',
    async back({ signal }) {
      attempts.value++
      if (guard.value === 'refuse') return false
      if (guard.value === 'reject') throw new Error('Navigation guard rejected the route')
      if (guard.value === 'hang') {
        await new Promise<void>((resolve) => {
          const stop = () => {
            aborted.value++
            resolve()
          }
          if (signal.aborted) stop()
          else signal.addEventListener('abort', stop)
        })
      }
      if (signal.aborted) return false
      detail.value = false
      await nextTick()
      return true
    },
    realize: ({ key, signal }) => {
      if (key === 'entry-card' && !signal.aborted) realized.value++
    },
    onState: (value) => {
      state.value = value
    },
  })
  await entry.open(async () => {
    detail.value = true
    await nextTick()
  })
}

onBeforeUnmount(() => entry?.dispose())
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="sm">
      <m-text as="h1">{{ detail ? 'Entry detail' : 'Entry collection' }}</m-text>
      <m-box
        v-if="!detail"
        key="card"
        sharedTag="entry-card"
        :height="90"
        backgroundColor="#678826"
      />
      <m-box v-else key="detail" id="entry-region" :motionRegion="region">
        <m-column gap="sm">
          <m-box sharedTag="entry-card" :height="100" backgroundColor="#678826" />
          <m-button id="entry-nested" @click="nested++">Nested action</m-button>
          <m-input id="entry-editor" v-model="draft" label="Draft" />
        </m-column>
      </m-box>
      <m-button v-if="!detail" id="entry-open" @click="open">Open</m-button>
      <m-row v-else gap="sm" wrap>
        <m-button
          v-for="mode in ['allow', 'refuse', 'reject', 'hang'] as const"
          :key="mode"
          :id="'entry-' + mode"
          @click="guard = mode"
          >{{ mode }}</m-button
        >
        <m-button id="entry-back" @click="entry?.back()">Back</m-button>
        <m-button id="entry-cancel" @click="entry?.cancel()">Cancel</m-button>
      </m-row>
      <m-text id="entry-state">{{ state }}</m-text>
      <m-text id="entry-counts"
        >{{ attempts }} / {{ realized }} / {{ nested }} / {{ aborted }}</m-text
      >
    </m-column>
  </m-screen>
</template>
