<script setup lang="ts">
import { useCatalogLocale } from '../locale'
import { computed, ref } from 'vue'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'

const { t, locale } = useCatalogLocale(() => props.lang)

const props = withDefaults(defineProps<{ lang?: 'en' | 'pt' }>(), { lang: undefined })

const pt = computed(() => (props.lang ?? locale.value) === 'pt')
const { theme } = useMavisTheme()
const loading = ref(true)
const animated = ref(true)
</script>

<template>
  <m-column gap="lg">
    <m-column padding="lg" gap="md" radius="lg" :backgroundColor="theme.colors.accentSoft">
      <m-row justify="between" gap="sm">
        <m-text variant="overline" tone="accent">{{
          t(pt ? 'UMA PRÉVIA DO QUE VEM' : 'A GLIMPSE OF WHAT IS NEXT')
        }}</m-text>
        <m-icon name="book-open" tone="accent" />
      </m-row>
      <m-text variant="title">{{ t(pt ? 'O próximo capítulo.' : 'The next chapter.') }}</m-text>
      <m-text tone="muted">{{
        t(
          pt
            ? 'A espera também faz parte da experiência.'
            : 'Waiting is part of the experience, too.',
        )
      }}</m-text>
    </m-column>
    <m-text variant="caption" tone="muted">{{
      t(
        loading
          ? pt
            ? 'Preparando sua leitura…'
            : 'Preparing your reading…'
          : pt
            ? 'Sua leitura está pronta.'
            : 'Your reading is ready.',
      )
    }}</m-text>
    <m-card gap="lg">
      <m-row gap="md">
        <m-skeleton
          :loading="loading"
          :width="48"
          :height="48"
          radius="full"
          :shrink="0"
          effect="wave"
          :animated="animated"
        >
          <m-column
            :width="48"
            :height="48"
            radius="full"
            align="center"
            justify="center"
            :backgroundColor="theme.colors.primarySoft"
          >
            <m-icon name="sparkles" tone="primary" />
          </m-column>
        </m-skeleton>
        <m-column :width="0" :grow="1" :gap="loading ? 'sm' : 'xs'">
          <m-skeleton :loading="loading" width="70%" effect="wave" :animated="animated" :index="1">
            <m-text variant="heading">{{ t('Mavis Studio') }}</m-text>
          </m-skeleton>
          <m-skeleton
            :loading="loading"
            width="45%"
            :height="12"
            effect="wave"
            :animated="animated"
            :index="1"
          >
            <m-text variant="caption" tone="muted">{{
              t(pt ? '4 minutos de inspiração' : '4 minutes of inspiration')
            }}</m-text>
          </m-skeleton>
        </m-column>
      </m-row>
      <m-skeleton
        :loading="loading"
        :height="152"
        radius="md"
        effect="wave"
        :animated="animated"
        :index="2"
      >
        <m-column
          :height="152"
          padding="lg"
          radius="md"
          justify="between"
          :backgroundColor="theme.colors.primarySoft"
        >
          <m-text variant="overline" tone="primary"
            >01 / {{ t(pt ? 'PERSPECTIVAS' : 'PERSPECTIVES') }}</m-text
          >
          <m-text variant="title" tone="primary">{{
            t(pt ? 'Menos ruído.\nMais espaço.' : 'Less noise.\nMore space.')
          }}</m-text>
        </m-column>
      </m-skeleton>
      <m-column gap="sm">
        <m-skeleton
          :loading="loading"
          width="85%"
          :height="24"
          effect="wave"
          :animated="animated"
          :index="3"
        >
          <m-text variant="heading">{{
            t(pt ? 'Ideias precisam respirar.' : 'Ideas need room to breathe.')
          }}</m-text>
        </m-skeleton>
        <m-skeleton :loading="loading" effect="wave" :animated="animated" :index="4">
          <m-text tone="muted">{{
            t(
              pt
                ? 'Uma pausa, um novo olhar e espaço para descobrir o que importa.'
                : 'A pause, a fresh perspective and room to discover what matters.',
            )
          }}</m-text>
        </m-skeleton>
        <m-skeleton :loading="loading" width="65%" effect="wave" :animated="animated" />
      </m-column>
    </m-card>
    <m-button @click="loading = !loading">{{
      t(
        loading
          ? pt
            ? 'Mostrar conteúdo'
            : 'Show content'
          : pt
            ? 'Carregar novamente'
            : 'Load again',
      )
    }}</m-button>
    <m-switch v-model="animated" :label="t(pt ? 'Animar placeholders' : 'Animate placeholders')" />
  </m-column>
</template>
