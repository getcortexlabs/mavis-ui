<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useCatalogLocale } from '../../catalog/shared/locale'

const { locale } = useCatalogLocale()
const text = (en: string, pt: string) => (locale.value === 'en' ? en : pt)
const open = ref(false)
const locked = ref(false)
const saved = ref(useRoute().query.saved === '1')
const reviewing = ref(false)
let reopen: ReturnType<typeof setTimeout> | undefined

function edit() {
  locked.value = !saved.value
  reviewing.value = false
  open.value = true
}

function save() {
  saved.value = true
  locked.value = false
  open.value = false
}

async function reviewAgain() {
  open.value = false
  await nextTick()
  reopen = setTimeout(() => {
    reviewing.value = true
    open.value = true
  }, 60)
}

onBeforeUnmount(() => clearTimeout(reopen))
</script>

<template>
  <main class="delivery">
    <m-column gap="lg" padding="lg">
      <m-text as="h1" variant="heading">{{
        text('Delivery instructions', 'Instruções de entrega')
      }}</m-text>
      <m-card>
        <m-column gap="sm">
          <m-text variant="caption" tone="muted">{{
            text('Package delivery', 'Entrega da encomenda')
          }}</m-text>
          <m-text>{{
            saved
              ? text('Leave at reception.', 'Deixar na recepção.')
              : text('Choose where to leave the package.', 'Escolha onde deixar a encomenda.')
          }}</m-text>
        </m-column>
      </m-card>
      <m-button id="delivery-edit" @click="edit">{{
        saved
          ? text('Review instructions', 'Revisar instruções')
          : text('Add instructions', 'Adicionar instruções')
      }}</m-button>
    </m-column>
    <m-sheet
      v-model:open="open"
      :dismissible="!locked"
      :title="text('Delivery instructions', 'Instruções de entrega')"
      :close-label="text('Close', 'Fechar')"
      gap="md"
    >
      <m-text>{{
        reviewing
          ? text(
              'Review resumed. Your instructions are still saved.',
              'Revisão retomada. Suas instruções estão salvas.',
            )
          : text(
              'Leave the package at the reception desk.',
              'Deixar a encomenda no balcão da recepção.',
            )
      }}</m-text>
      <m-button id="delivery-save" @click="save">{{
        saved ? text('Done', 'Concluir') : text('Confirm instructions', 'Confirmar instruções')
      }}</m-button>
      <m-button
        v-if="saved && !reviewing"
        id="delivery-review"
        variant="ghost"
        @click="reviewAgain"
        >{{ text('Close and reopen', 'Fechar e reabrir') }}</m-button
      >
    </m-sheet>
  </main>
</template>

<style scoped>
.delivery {
  max-width: 35rem;
  margin: 3rem auto;
}
.delivery :deep(button:focus-visible) {
  outline: 3px solid #942c63;
  outline-offset: 3px;
}
</style>
