<script setup lang="ts">
import { computed } from 'vue'
import { useCatalogLocale } from '../locale'
import { useCatalog } from '../context'
import FieldScene from '../field/FieldScene.vue'
const { locale } = useCatalogLocale(),
  { navigation } = useCatalog()
const pt = computed(() => locale.value === 'pt')
</script>
<template>
  <m-screen scroll
    ><m-column padding="lg" gap="lg">
      <m-button variant="ghost" @click="navigation.back('/showcase')">← Showcase</m-button>
      <m-text variant="overline" tone="accent">21 / FIELD</m-text>
      <m-text variant="display">{{ pt ? 'Em movimento.' : 'In motion.' }}</m-text>
      <m-text>{{
        pt
          ? 'Gravidade de verdade, um toque que você pode sentir e sensores que seguem a sua mão.'
          : 'Real gravity, a tap you can feel and sensors that follow your hand.'
      }}</m-text>
      <FieldScene /> </m-column
  ></m-screen>
</template>
