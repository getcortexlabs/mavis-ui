<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCatalogLocale } from '../locale'
const props = defineProps<{ lang?: 'en' | 'pt' }>()
const { locale } = useCatalogLocale(() => props.lang)
const pt = computed(() => (props.lang ?? locale.value) === 'pt')
const t = (en: string, br: string) => (pt.value ? br : en)
const visits = ref(0)
const condensed = ref(false)
</script>

<template>
  <MColumn gap="md">
    <MAppBar
      :title="t('Collections', 'Coleções')"
      :subtitle="t('Keep what inspires you', 'Guarde o que inspira você')"
      back
      :condensed="condensed"
      :backLabel="t('Back', 'Voltar')"
      :navigateBack="
        () => {
          visits++
        }
      "
    >
      <template #actions
        ><MButton
          icon="plus"
          variant="ghost"
          :accessibilityLabel="t('New collection', 'Nova coleção')"
          @click="visits++"
      /></template>
    </MAppBar>
    <MSwitch
      id="app-bar-condensed"
      v-model="condensed"
      :label="t('Scrolled past the top', 'Conteúdo rolado')"
      :helperText="
        t(
          'The title shrinks toward its leading edge and the bar lifts.',
          'O título encolhe em direção ao início e a barra ganha elevação.',
        )
      "
    />
    <MText id="app-bar-visits" :text="`${t('Actions', 'Ações')}: ${visits}`" tone="muted" />
  </MColumn>
</template>
