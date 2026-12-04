<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  MVirtualList,
  type WebVirtualListHandle,
  type WebVirtualReorderOptions,
} from '@getcortexlabs/mavis-web'
import { useCatalogLocale } from '../../catalog/shared/locale'
const { locale } = useCatalogLocale()
const pt = computed(() => locale.value === 'pt')
const initialStops = () => Array.from({ length: 1000 }, (_, i) => i + 1)
const stops = ref(initialStops())
const list = ref<WebVirtualListHandle>()
const commits = ref(0)
function resetOrder() {
  stops.value = initialStops()
  commits.value = 0
}
const label = (n: number) => (pt.value ? 'Parada ' : 'Stop ') + n
const options: WebVirtualReorderOptions = {
  handle: '.route-grip',
  accessibility: { label: (key) => label(Number(key)) },
  edge: { size: 70, speed: 12000 },
  onCommit({ key, beforeKey }) {
    const next = stops.value.filter((n) => n !== key)
    next.splice(beforeKey === null ? next.length : next.indexOf(Number(beforeKey)), 0, Number(key))
    stops.value = next
    commits.value++
  },
}
</script>
<template>
  <main class="route-check">
    <h1>{{ pt ? 'Ordem de visita' : 'Visit order' }}</h1>
    <p>
      {{
        pt
          ? 'Segure a alça e arraste até a borda. Pelo teclado, use Espaço, as setas e Enter.'
          : 'Hold a handle and drag to the edge. On a keyboard, use Space, the arrow keys and Enter.'
      }}
    </p>
    <MVirtualList
      ref="list"
      id="visit-order"
      :label="pt ? 'Paradas' : 'Stops'"
      :height="300"
      rowHeight="auto"
      :estimatedRowHeight="44"
      :overscan="2"
      :items="stops"
      :itemKey="(n) => n"
      :reorder="options"
    >
      <template #default="{ item }">
        <div class="route-stop" :style="{ minHeight: item % 3 === 0 ? '55px' : '38px' }">
          <span>{{ label(item) }}</span
          ><button type="button" class="route-grip" :aria-label="(pt ? 'Mover ' : 'Move ') + item">
            ↕
          </button>
        </div>
      </template>
    </MVirtualList>
    <p>
      <output id="route-order">{{ stops[0] }} … {{ stops.slice(-3).join(', ') }}</output> ·
      <output id="route-commits">{{ commits }}</output> {{ pt ? 'alterações' : 'moves' }}
    </p>
    <button type="button" id="advance-last" @click="list?.moveUp(stops.at(-1)!)">
      {{ pt ? 'Antecipar última parada' : 'Move last stop up' }}
    </button>
    <button type="button" id="reset-order" @click="resetOrder">
      {{ pt ? 'Restaurar ordem' : 'Restore order' }}
    </button>
  </main>
</template>
<style scoped>
.route-check {
  max-width: 38rem;
  margin: 1.5rem auto;
  padding: 1rem;
}
.route-stop {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 1rem;
  border-bottom: 1px solid currentColor;
}
.route-grip {
  min-width: 42px;
  min-height: 38px;
  cursor: grab;
}
</style>
