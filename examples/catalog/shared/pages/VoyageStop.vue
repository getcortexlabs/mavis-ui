<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useSharedNavigation } from '@getcortexlabs/mavis-core/vue'
import type { SharedNavigationFlight } from '@getcortexlabs/mavis-core/experimental'
import { useCatalogLocale } from '../locale'
import { useCatalog } from '../context'
import VoyageArt from '../VoyageArt.vue'
import { describeVoyage, lastVoyage, voyageStops, voyageTag } from '../voyage'

const props = defineProps<{ id: string }>()
const { locale } = useCatalogLocale()
const { navigation, voyage } = useCatalog()
const shared = useSharedNavigation()
const pt = computed(() => locale.value === 'pt')
const stop = computed(() => voyageStops.find((item) => item.id === props.id) ?? voyageStops[0]!)
const busy = ref(false)
let flight: SharedNavigationFlight | undefined
let alive = true
onBeforeUnmount(() => {
  alive = false
})

function back() {
  if (busy.value) return
  if (voyage.entry.value && !['disposed', 'returned'].includes(voyage.entry.value.state)) {
    voyage.entry.value.back()
    return
  }
  busy.value = true
  flight = shared.navigate({
    tag: voyageTag(stop.value.id),
    navigate: (options) => navigation.back('/showcase/voyage', options),
  })
  void flight.finished.then((result) => {
    flight = undefined
    lastVoyage.value = result
    if (!alive) return
    busy.value = false
  })
}
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="xl">
      <m-box id="voyage-return-region" :motionRegion="voyage.region">
        <VoyageArt :stop="stop" size="hero" />
      </m-box>
      <m-text v-if="voyage.entry.value" variant="caption" tone="muted">{{
        voyage.axis.value === 'y'
          ? pt
            ? 'Puxe a imagem para baixo para voltar.'
            : 'Pull the picture down to return.'
          : pt
            ? 'Volte pela borda ou pelo botão abaixo.'
            : 'Return from the edge or use the button below.'
      }}</m-text>
      <m-column gap="sm">
        <m-text variant="overline" tone="accent">VOYAGE</m-text>
        <m-text as="h1" variant="display">{{ pt ? stop.name.pt : stop.name.en }}</m-text>
        <m-text tone="muted">{{ pt ? stop.line.pt : stop.line.en }}</m-text>
      </m-column>
      <m-row gap="sm" wrap>
        <m-chip v-for="fact in stop.facts" :key="fact.en" :label="pt ? fact.pt : fact.en" />
      </m-row>
      <m-text>{{ pt ? stop.story.pt : stop.story.en }}</m-text>
      <m-row gap="sm" wrap>
        <m-button id="voyage-back" icon="arrow-left" :disabled="busy" @click="back">{{
          pt ? 'Voltar aos destinos' : 'Back to destinations'
        }}</m-button>
        <m-button v-if="busy" id="voyage-stop" variant="secondary" @click="flight?.cancel()">{{
          pt ? 'Parar o movimento' : 'Stop the motion'
        }}</m-button>
      </m-row>
      <m-text id="voyage-status" variant="caption" tone="muted" :accessibilityHidden="true">{{
        describeVoyage(lastVoyage)
      }}</m-text>
    </m-column>
  </m-screen>
</template>
