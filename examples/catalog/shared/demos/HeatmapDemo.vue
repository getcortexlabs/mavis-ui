<script setup lang="ts">
import { computed, ref } from 'vue'
import { civilDate, addCivilDays, calendarDayLabel } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { useCatalogLocale } from '../locale'
const props = defineProps<{ lang?: 'en' | 'pt' }>()
const { locale } = useCatalogLocale(() => props.lang)
const t = (en: string, pt: string) => ((props.lang ?? locale.value) === 'pt' ? pt : en)
const animated = ref(true)
const { theme } = useMavisTheme()
const dateLocale = computed(() => t('en-US', 'pt-BR') as 'en-US' | 'pt-BR')
const start = civilDate('2026-09-01'),
  end = civilDate('2026-11-30'),
  selected = ref<ReturnType<typeof civilDate> | null>(civilDate('2026-11-19')),
  week = ref(0)
const values = computed(() =>
  Array.from({ length: 91 }, (_, i) => ({
    date: addCivilDays(start, i),
    value: i % 13 === 0 ? null : (i * 7 + week.value * 3) % 11,
  })),
)
const total = computed(() => values.value.reduce((sum, day) => sum + (day.value ?? 0), 0))
const activeDays = computed(() => values.value.filter((day) => (day.value ?? 0) > 0).length)
const selectedDay = computed(() => values.value.find((day) => day.date === selected.value))
const selectedSummary = computed(() => {
  if (!selected.value)
    return t('Select a square to explore the day.', 'Toque em um quadrado para explorar o dia.')
  const value = selectedDay.value?.value
  return value == null
    ? t('No activity recorded for this day.', 'Sem registro de atividade neste dia.')
    : `${value} ${t(value === 1 ? 'creative session' : 'creative sessions', value === 1 ? 'sessão criativa' : 'sessões criativas')}`
})
</script>
<template>
  <MColumn gap="lg">
    <MColumn gap="sm">
      <MText
        :text="t('THE CREATIVE PRACTICE', 'A PRÁTICA CRIATIVA')"
        variant="overline"
        tone="primary"
      />
      <MText :text="t('A little, every day.', 'Um pouco, todos os dias.')" variant="title" />
      <MText
        :text="
          t(
            'Three months of ideas taking shape. Every square, a day in the studio.',
            'Três meses de ideias tomando forma. Cada quadrado, um dia no estúdio.',
          )
        "
        tone="muted"
      />
    </MColumn>
    <MCard padding="lg" gap="lg">
      <MRow justify="between" align="end" gap="md" wrap>
        <MColumn gap="xs">
          <MText :text="String(total)" variant="display" />
          <MText :text="t('creative sessions', 'sessões criativas')" tone="muted" />
        </MColumn>
        <MColumn gap="xs" align="end">
          <MText :text="t('SEP — NOV 2026', 'SET — NOV 2026')" variant="overline" tone="muted" />
          <MText :text="`${activeDays} ${t('active days', 'dias de atividade')}`" weight="600" />
        </MColumn>
      </MRow>
      <MSeparator />
      <MHeatmap
        id="studio-heatmap"
        v-model="selected"
        :start="start"
        :end="end"
        :values="values"
        :locale="dateLocale"
        :animated="animated"
        :label="t('Your daily rhythm', 'Seu ritmo, dia a dia')"
        :dataLabel="t('View data', 'Ver dados')"
        :missingLabel="t('No data', 'Sem dados')"
        :lessLabel="t('Less', 'Menos')"
        :moreLabel="t('More', 'Mais')"
      />
      <MSeparator />
      <MRow gap="md" align="center">
        <MBox padding="sm" radius="sm" :backgroundColor="theme.colors.primarySoft">
          <MIcon name="calendar" :size="20" tone="primary" />
        </MBox>
        <MColumn gap="xs" :grow="1">
          <MText :text="selectedSummary" weight="600" />
          <MText
            :text="
              selected
                ? calendarDayLabel(selected, dateLocale)
                : t('Choose a day', 'Escolha um dia')
            "
            variant="caption"
            tone="muted"
          />
        </MColumn>
      </MRow>
    </MCard>
    <MRow gap="sm" wrap justify="between" align="center">
      <MButton
        :text="t('Another chapter', 'Outro capítulo')"
        variant="secondary"
        icon="refresh-cw"
        @click="week++"
      />
      <MText id="heatmap-value" :text="selected ?? '—'" variant="caption" tone="muted" />
    </MRow>
    <MCard padding="md" elevation="none">
      <MSwitch v-model="animated" :label="t('Animate changes', 'Animar mudanças')" />
    </MCard>
  </MColumn>
</template>
