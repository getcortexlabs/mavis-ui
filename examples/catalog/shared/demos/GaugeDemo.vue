<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCatalogLocale } from '../locale'
const props = defineProps<{ lang?: 'en' | 'pt' }>()
const { locale } = useCatalogLocale(() => props.lang)
const pt = computed(() => (props.lang ?? locale.value) === 'pt')
const t = (en: string, br: string) => (pt.value ? br : en)
const value = ref(72),
  semi = ref(true),
  animated = ref(true),
  animateNumber = ref(true),
  zoned = ref(true)
const zones = computed(() =>
  zoned.value
    ? [
        { from: 50, tone: 'success' as const, label: t('Balanced', 'Equilibrado') },
        { from: 80, tone: 'warning' as const, label: t('Stretched', 'No limite') },
        { from: 95, tone: 'danger' as const, label: t('Overbooked', 'Sobrecarregado') },
      ]
    : [],
)
</script>
<template>
  <MColumn gap="lg"
    ><MText text="PULSE / A LITTLE PROGRESS" variant="overline" tone="primary" /><MCard
      padding="lg"
      gap="lg"
      ><MText
        :text="t('Make space for what matters.', 'Abra espaço para o que importa.')"
        variant="title" /><MGauge
        id="balance-gauge"
        :value="value"
        :label="t('Weekly balance', 'Equilíbrio da semana')"
        suffix="%"
        :semi="semi"
        :animated="animated"
        :animateNumber="animateNumber"
        :zones="zones" /><MSlider v-model="value" :label="t('Balance', 'Equilíbrio')" /><MRow
        gap="sm"
        wrap
        ><MButton
          :text="t('Slow day', 'Dia tranquilo')"
          variant="secondary"
          @click="value = 24" /><MButton
          :text="t('In the flow', 'No ritmo')"
          variant="secondary"
          @click="value = 68" /><MButton
          :text="t('Say yes to everything', 'Dizer sim a tudo')"
          @click="value = 98" /></MRow></MCard
    ><MRow gap="md" wrap
      ><MSwitch v-model="semi" :label="t('Half circle', 'Semicírculo')" /><MSwitch
        v-model="animated"
        :label="t('Animate arc', 'Animar arco')" /><MSwitch
        v-model="animateNumber"
        :label="t('Animate number', 'Animar número')" /><MSwitch
        v-model="zoned"
        :label="t('Show zones', 'Mostrar zonas')" /></MRow
  ></MColumn>
</template>
