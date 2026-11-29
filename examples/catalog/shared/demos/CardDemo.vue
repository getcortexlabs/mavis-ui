<script setup lang="ts">
import { useCatalogLocale } from '../locale'
import { ref } from 'vue'

const { t } = useCatalogLocale()

withDefaults(defineProps<{ lang?: 'en' | 'pt' }>(), { lang: 'pt' })
const saved = ref(false)
const opened = ref(0)
</script>

<template>
  <m-column gap="lg">
    <m-card gap="md">
      <m-text variant="overline" tone="muted">{{ t('COLLECTION / 01') }}</m-text>
      <m-text variant="heading">{{
        t(lang === 'pt' ? 'Um espaço seu.' : 'A space of your own.')
      }}</m-text>
      <m-text tone="muted">{{
        t(
          lang === 'pt'
            ? 'Texto, ações e conteúdo com o mesmo ritmo.'
            : 'Text, actions and content with a shared rhythm.',
        )
      }}</m-text>
      <m-button variant="secondary" @click="saved = !saved">
        {{
          t(
            saved
              ? lang === 'pt'
                ? 'Salvo na coleção'
                : 'Saved to collection'
              : lang === 'pt'
                ? 'Salvar na coleção'
                : 'Save to collection',
          )
        }}
      </m-button>
    </m-card>
    <m-card
      interactive
      gap="sm"
      id="card-demo-open"
      :accessibilityLabel="
        t(lang === 'pt' ? 'Abrir a coleção Outono' : 'Open the Autumn collection')
      "
      @click="opened++"
    >
      <m-row gap="md" align="center">
        <m-box :width="56" :height="56" radius="md" backgroundColor="#F2A9C8" />
        <m-column gap="xs" :grow="1" :width="0">
          <m-text variant="overline" tone="muted">{{
            t(lang === 'pt' ? 'COLEÇÃO / 02' : 'COLLECTION / 02')
          }}</m-text>
          <m-text variant="heading">{{ t(lang === 'pt' ? 'Outono' : 'Autumn') }}</m-text>
          <m-text variant="caption" tone="muted">{{
            t(
              opened
                ? lang === 'pt'
                  ? `Aberta ${opened}×`
                  : `Opened ${opened}×`
                : lang === 'pt'
                  ? 'Passe o ponteiro, foque ou toque.'
                  : 'Hover, focus or tap it.',
            )
          }}</m-text>
        </m-column>
        <m-icon name="arrow-up-right" tone="muted" />
      </m-row>
    </m-card>
  </m-column>
</template>
