<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useSharedNavigation } from '@getcortexlabs/mavis-core/vue'
import { useCatalogLocale } from '../locale'
import { useCatalog } from '../context'
import ThemeSwitch from '../ThemeSwitch.vue'
import VoyageArt from '../VoyageArt.vue'
import { describeVoyage, lastVoyage, voyageStops, voyageTag } from '../voyage'

const { locale } = useCatalogLocale()
const { navigation, voyage } = useCatalog()
const shared = useSharedNavigation()
const pt = computed(() => locale.value === 'pt')
const busy = ref(false)
const axis = voyage.axis
let alive = true
onBeforeUnmount(() => {
  alive = false
})

function open(id: string) {
  if (busy.value) return
  busy.value = true
  voyage.entry.value?.dispose()
  const entry = shared.entry({
    tag: voyageTag(id),
    axis: axis.value,
    region: voyage.region,
    async back(options) {
      if (options.signal.aborted) return false
      return navigation.back('/showcase/voyage', options)
    },
    onState(state) {
      voyage.state.value = state
    },
  })
  voyage.entry.value = entry
  void entry
    .open((options) => {
      if (options.signal.aborted) return false
      return navigation.push(`/showcase/voyage/${id}`, options)
    })
    .then((result) => {
      lastVoyage.value = result
      if (!alive) return
      busy.value = false
    })
}
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="xl">
      <m-row justify="between" align="center" gap="sm">
        <m-button variant="ghost" @click="navigation.back('/showcase')">← Showcase</m-button>
        <ThemeSwitch />
      </m-row>
      <m-column gap="sm">
        <m-text variant="overline" tone="accent">22 / VOYAGE</m-text>
        <m-text as="h1" variant="display">{{
          pt ? 'Para onde a gente vai?' : 'Where are we going?'
        }}</m-text>
        <m-text tone="muted">{{
          pt
            ? 'Escolha um destino. A imagem do cartão viaja com você até a próxima tela.'
            : 'Pick a destination. The card picture travels with you to the next screen.'
        }}</m-text>
      </m-column>
      <m-segmented-control
        :modelValue="axis"
        @update:modelValue="axis = $event === 'y' ? 'y' : 'x'"
        :label="pt ? 'Gesto de retorno' : 'Return gesture'"
        :options="[
          { value: 'x', label: pt ? 'Da borda' : 'From edge' },
          { value: 'y', label: pt ? 'Para baixo' : 'Pull down' },
        ]"
      />
      <m-column gap="lg">
        <m-card
          v-for="stop in voyageStops"
          :key="stop.id"
          :id="`voyage-card-${stop.id}`"
          :href="navigation.href(`/showcase/voyage/${stop.id}`)"
          :navigate="() => open(stop.id)"
          :disabled="busy"
          :accessibilityLabel="pt ? stop.name.pt : stop.name.en"
          gap="md"
        >
          <VoyageArt :stop="stop" size="card" />
          <m-row justify="between" align="center" gap="sm">
            <m-column gap="xs" :grow="1" :shrink="1">
              <m-text variant="heading">{{ pt ? stop.name.pt : stop.name.en }}</m-text>
              <m-text tone="muted" variant="caption">{{ pt ? stop.line.pt : stop.line.en }}</m-text>
            </m-column>
            <m-icon name="arrow-right" tone="primary" />
          </m-row>
        </m-card>
      </m-column>
      <m-text id="voyage-status" variant="caption" tone="muted" :accessibilityHidden="true">{{
        describeVoyage(lastVoyage)
      }}</m-text>
    </m-column>
  </m-screen>
</template>
