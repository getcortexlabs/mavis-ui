<script setup lang="ts">
import { defineComponent, provide, ref } from 'vue'
import { deckDiagnostics, touchPredictionKey } from '@getcortexlabs/mavis-core/vue'

const cards = [
  {
    id: 'forest',
    title: 'A morning among trees.',
    description: 'Pack a picnic and find a quiet trail.',
  },
  {
    id: 'coast',
    title: 'Follow the coastline.',
    description: 'Salt in the air. No plans until sunset.',
  },
  { id: 'city', title: 'Get beautifully lost.', description: 'Find a new favourite street.' },
]
const current = ref<string | null>('forest')
const disabled = ref(false),
  refuse = ref(false),
  attached = ref(true),
  session = ref(false)
const threshold = ref(90)
const decisions = ref<string[]>([]),
  requests = ref(0)
const stats = ref('Read counters after a gesture')
const counters: { readonly frames: number; readonly events: number; readonly disposed: boolean }[] =
  []
let moves = 0
provide(deckDiagnostics, {
  attach: (graph) => counters.push(graph),
  move: () => moves++,
})
const Mode = defineComponent({
  setup(_, { slots }) {
    provide(touchPredictionKey, session.value)
    return () => slots.default?.()
  },
})
function read() {
  const frames = counters.reduce((n, graph) => n + graph.frames, 0)
  const events = counters.reduce((n, graph) => n + graph.events, 0)
  const active = counters.filter((graph) => !graph.disposed).length
  stats.value = `${frames} frames · ${events} release${events === 1 ? '' : 's'} · ${moves} moves · ${active} active`
}
function propose(id: string | number | null) {
  requests.value++
  if (!refuse.value) current.value = id === null ? null : String(id)
}
</script>
<template>
  <MScreen id="deck-screen" scroll>
    <MColumn gap="md" padding="md">
      <MText
        variant="overline"
        tone="primary"
        :text="session ? 'DRAG SESSION' : 'INTERACTION GRAPH'"
      />
      <Mode v-if="attached" :key="String(session)">
        <MSwipeDeck
          id="controlled"
          label="Where to next?"
          :height="200"
          :items="cards"
          :disabled="disabled"
          :modelValue="current"
          :threshold="threshold"
          @decide="decisions.push($event.item.id + ':' + $event.decision)"
          @update:modelValue="propose"
        />
      </Mode>
      <MText
        id="deck-state"
        :text="`${current} · ${requests} request${requests === 1 ? '' : 's'} · ${decisions.join(', ')}`"
      />
      <MText id="deck-stats" variant="caption" :text="stats" />
      <MRow gap="sm" wrap>
        <MButton id="read" text="Read counters" @click="read" />
        <MButton
          id="refuse"
          :text="refuse ? 'Allow updates' : 'Refuse updates'"
          @click="refuse = !refuse"
        />
        <MButton id="reset" text="Reset" variant="secondary" @click="current = 'forest'" />
        <MButton id="replace" text="Replace" variant="secondary" @click="current = 'city'" />
        <MButton
          id="disable"
          :text="disabled ? 'Enable' : 'Disable'"
          variant="secondary"
          @click="disabled = !disabled"
        />
        <MButton
          id="toggle"
          :text="attached ? 'Detach' : 'Attach'"
          variant="secondary"
          @click="attached = !attached"
        />
        <MButton
          id="threshold"
          :text="'Threshold ' + threshold"
          variant="secondary"
          @click="threshold = threshold === 90 ? 180 : 90"
        />
        <MButton
          id="mode"
          :text="session ? 'Use graph' : 'Use session'"
          variant="secondary"
          @click="session = !session"
        />
      </MRow>
      <MBox :height="800" />
      <MText text="End of vertical scroll" />
    </MColumn>
  </MScreen>
</template>
