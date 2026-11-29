<script setup lang="ts">
import { useCatalogLocale } from '../locale'
import { computed, onBeforeUnmount, ref } from 'vue'
import { useMavisTheme, useToast } from '@getcortexlabs/mavis-core/vue'

const { t, locale } = useCatalogLocale(() => props.lang)

const props = withDefaults(defineProps<{ lang?: 'en' | 'pt' }>(), { lang: undefined })

const pt = computed(() => (props.lang ?? locale.value) === 'pt')
const { theme } = useMavisTheme()
const toast = useToast()
const open = ref(false)
const danger = ref(false)
const loading = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
function show(destructive: boolean) {
  danger.value = destructive
  open.value = true
}
function confirm() {
  loading.value = true
  timer = setTimeout(() => {
    loading.value = false
    open.value = false
    toast.show({
      title: pt.value ? 'Tudo certo.' : 'All done.',
      message: pt.value ? 'Ação concluída nesta demonstração.' : 'Action completed in this demo.',
      tone: 'success',
    })
  }, 1200)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <m-column gap="lg">
    <m-column padding="lg" gap="lg" radius="lg" :backgroundColor="theme.colors.primarySoft">
      <m-row justify="between" gap="sm">
        <m-text variant="overline" tone="primary">{{
          t(pt ? 'ANTES DO PRÓXIMO PASSO' : 'BEFORE THE NEXT STEP')
        }}</m-text>
        <m-icon name="sparkles" tone="primary" />
      </m-row>
      <m-text variant="title">{{ t(pt ? 'Vale uma pausa.' : 'A moment to decide.') }}</m-text>
      <m-text tone="muted">{{
        t(
          pt
            ? 'Algumas decisões merecem a sua atenção. Duas escolhas claras, no centro da tela.'
            : 'Some decisions deserve your attention. Two clear choices, at the center of the screen.',
        )
      }}</m-text>
      <m-column padding="md" gap="md" radius="md" :backgroundColor="theme.colors.surface">
        <m-row gap="sm"
          ><m-icon name="circle-check" tone="primary" /><m-text :style="{ fontWeight: '600' }">{{
            t(pt ? 'Pronto para publicar?' : 'Ready to publish?')
          }}</m-text></m-row
        >
        <m-text variant="caption" tone="muted">{{
          t(
            pt
              ? 'Sua coleção, pronta para ganhar o mundo.'
              : 'Your collection, ready to meet the world.',
          )
        }}</m-text>
        <m-button @click="show(false)">{{
          t(pt ? 'Publicar coleção' : 'Publish collection')
        }}</m-button>
      </m-column>
    </m-column>
    <m-card gap="md">
      <m-row gap="sm"
        ><m-icon name="triangle-alert" tone="danger" /><m-text variant="heading">{{
          t(pt ? 'Com cuidado.' : 'With care.')
        }}</m-text></m-row
      >
      <m-text tone="muted">{{
        t(
          pt
            ? 'Quando não dá para voltar atrás, a consequência precisa ficar clara.'
            : 'When a choice cannot be undone, make the consequence clear.',
        )
      }}</m-text>
      <m-button variant="secondary" @click="show(true)">{{
        t(pt ? 'Excluir coleção' : 'Delete collection')
      }}</m-button>
    </m-card>
    <m-text variant="caption" tone="muted">{{
      t(
        pt
          ? 'Demonstração local. Nenhuma coleção será publicada ou excluída. Para fechar a primeira, arraste o título para baixo.'
          : 'Local demo. No collection will be published or deleted. Drag the first one down by its title to close it.',
      )
    }}</m-text>
    <m-dialog
      v-model:open="open"
      :interactive="!danger"
      :loading="loading"
      :tone="danger ? 'danger' : 'default'"
      :title="
        t(
          danger
            ? pt
              ? 'Excluir esta coleção?'
              : 'Delete this collection?'
            : pt
              ? 'Compartilhar sua coleção?'
              : 'Share your collection?',
        )
      "
      :description="
        t(
          danger
            ? pt
              ? 'As fotos e anotações desta coleção serão removidas. Esta ação não pode ser desfeita.'
              : 'The photos and notes in this collection will be removed. This cannot be undone.'
            : pt
              ? 'As pessoas que acompanham você poderão ver as fotos e deixar comentários.'
              : 'People who follow you will be able to see the photos and leave comments.',
        )
      "
      :confirmLabel="danger ? (pt ? 'Excluir' : 'Delete') : pt ? 'Publicar' : 'Publish'"
      :cancelLabel="pt ? 'Agora não' : 'Not now'"
      :loadingLabel="t(pt ? 'Aguarde…' : 'Please wait…')"
      @confirm="confirm"
    />
    <m-toast :controller="toast" :closeLabel="t(pt ? 'Fechar aviso' : 'Dismiss notice')" />
  </m-column>
</template>
