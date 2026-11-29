<script setup lang="ts">
import { computed, ref } from 'vue'
import { coast, mountains } from '../atlas/photos'
import { useCatalogLocale } from '../locale'
const props = defineProps<{ lang?: 'en' | 'pt' }>()
const { locale } = useCatalogLocale(() => props.lang)
const pt = computed(() => (props.lang ?? locale.value) === 'pt')
const t = (en: string, br: string) => (pt.value ? br : en)
type Route = 'mountains' | 'coast'
const routes = {
  mountains: {
    title: ['Above the everyday.', 'Acima da rotina.'],
    subtitle: ['A slower kind of escape', 'Uma pausa em outro ritmo'],
    image: mountains,
    names: [
      ['First light', 'Primeira luz'],
      ['The hidden trail', 'A trilha escondida'],
      ['Lunch with a view', 'Almoço com vista'],
      ['An afternoon outside', 'Uma tarde lá fora'],
      ['The blue hour', 'A hora azul'],
      ['A place to return', 'Um lugar para voltar'],
    ],
  },
  coast: {
    title: ['Where the tide turns.', 'Onde a maré vira.'],
    subtitle: ['Salt air and slow mornings', 'Maresia e manhãs sem pressa'],
    image: coast,
    names: [
      ['Low tide walk', 'Caminhada na maré baixa'],
      ['The lighthouse path', 'O caminho do farol'],
      ['Fish market lunch', 'Almoço no mercado de peixe'],
      ['A swim before sunset', 'Um mergulho antes do pôr do sol'],
      ['Harbour lights', 'Luzes do porto'],
      ['A place to return', 'Um lugar para voltar'],
    ],
  },
} as const
const route = ref<Route>('mountains')
const current = computed(() => routes[route.value])
const large = ref(false)
const header = ref<{ preserveAnchor(change: () => void): Promise<void> }>()
const stops = ref(['1', '2', '3', '4', '5', '6'])
const inserting = ref(false)
function choose(value: Route) {
  route.value = value
  stops.value = ['1', '2', '3', '4', '5', '6']
}
async function prepend() {
  if (!header.value || inserting.value) return
  inserting.value = true
  try {
    await header.value.preserveAnchor(() => {
      stops.value = [String(stops.value.length + 1), ...stops.value]
    })
  } finally {
    inserting.value = false
  }
}
const name = (key: string) => {
  const [en, br] = current.value.names[(Number(key) - 1) % 6]!
  return t(en, br)
}
</script>
<template>
  <MColumn gap="md">
    <MText text="FIELD NOTES / 01" variant="overline" tone="primary" />
    <MSegmentedControl
      :modelValue="route"
      :options="[
        { value: 'mountains', label: t('Mountains', 'Montanhas') },
        { value: 'coast', label: t('Coast', 'Litoral') },
      ]"
      :label="t('Itinerary', 'Roteiro')"
      @update:modelValue="(value) => choose(value as Route)"
    />
    <MCollapsibleHeader
      ref="header"
      :itemKeys="stops"
      :sourceKey="route"
      :title="t(current.title[0], current.title[1])"
      :subtitle="t(current.subtitle[0], current.subtitle[1])"
      :image="current.image"
      :height="560"
      :expandedHeight="large ? 310 : 240"
      :sectionHeight="48"
      :topLabel="t('Back to top', 'Voltar ao topo')"
    >
      <template #section
        ><MRow paddingX="md" align="center" justify="between"
          ><MText :text="t('THE ITINERARY', 'O ROTEIRO')" variant="overline" /><MBadge
            :text="String(stops.length).padStart(2, '0')" /></MRow
      ></template>
      <template #default
        ><MColumn padding="lg" gap="lg">
          <MText
            :text="t('Less rush. More horizon.', 'Menos pressa. Mais horizonte.')"
            variant="heading"
          /> </MColumn
      ></template>
      <template #item="{ itemKey }"
        ><MColumn paddingX="lg" paddingY="sm"
          ><MCard :id="'stop-' + itemKey" gap="sm">
            <MText
              :text="`${itemKey.padStart(2, '0')} / ${t('EXPLORE', 'EXPLORAR')}`"
              variant="overline"
              tone="primary"
            />
            <MText :text="name(itemKey)" variant="heading" />
            <MText
              :text="
                t(
                  'Leave a little room for whatever the day brings.',
                  'Deixe um espaço para o que o dia trouxer.',
                )
              "
              tone="muted"
            />
          </MCard> </MColumn
      ></template>
    </MCollapsibleHeader>
    <MButton
      :text="t('Insert a stop', 'Inserir uma parada')"
      :disabled="inserting"
      variant="secondary"
      @click="prepend"
    />
    <MButton
      :text="t('Change header size', 'Mudar tamanho do cabeçalho')"
      variant="secondary"
      @click="large = !large"
    />
  </MColumn>
</template>
