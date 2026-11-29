<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCatalogLocale } from '../locale'
import { formaImage } from '../assets/forma-image'
const props = defineProps<{ lang?: 'en' | 'pt' }>()
const { locale } = useCatalogLocale(() => props.lang)
const pt = computed(() => (props.lang ?? locale.value) === 'pt')
const broken = ref(false)
const reveal = ref<'fade' | 'settle' | 'none'>('settle')
const replay = ref(0)
const reveals = computed(() => [
  { value: 'fade', label: 'Fade' },
  { value: 'settle', label: pt.value ? 'Assentar' : 'Settle' },
  { value: 'none', label: pt.value ? 'Nenhuma' : 'None' },
])
</script>
<template>
  <m-column gap="md">
    <m-image
      id="image-demo"
      :key="replay"
      :src="broken ? 'data:image/png;base64,broken' : formaImage"
      :alt="
        pt
          ? 'Gravura Forma com arcos azuis e círculos rosa'
          : 'Forma art print with blue arches and pink circles'
      "
      :aspectRatio="4 / 3"
      :reveal="reveal"
      :loadingLabel="pt ? 'Carregando imagem' : 'Loading image'"
      :errorLabel="pt ? 'Imagem indisponível' : 'Image unavailable'"
    />
    <m-segmented-control
      :modelValue="reveal"
      :options="reveals"
      :label="pt ? 'Revelação' : 'Reveal'"
      @update:modelValue="(value) => (reveal = value as typeof reveal)"
    />
    <m-row gap="sm" wrap align="center" justify="between">
      <m-switch v-model="broken" :label="pt ? 'Simular erro' : 'Simulate error'" />
      <m-button
        id="image-demo-replay"
        variant="secondary"
        icon="rotate-ccw"
        :text="pt ? 'Revelar de novo' : 'Reveal again'"
        @click="replay++"
      />
    </m-row>
  </m-column>
</template>
