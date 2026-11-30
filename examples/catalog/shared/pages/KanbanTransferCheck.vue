<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCatalogLocale } from '../locale'
import type { KanbanCard, KanbanMove } from '@getcortexlabs/mavis-core'
const { locale } = useCatalogLocale()
const pt = computed(() => locale.value === 'pt')
const original = () => [
  { id: 'cover', title: pt.value ? 'Capa da edição' : 'Cover proof', column: 'drafts' },
  ...Array.from({ length: 12 }, (_, i) => ({
    id: 'p' + (i + 1),
    title: (pt.value ? 'Página ' : 'Page ') + (i + 1),
    column: 'print',
  })),
]
const cards = ref<KanbanCard[]>(original())
const destination = ref(true)
const moves = ref(0)
const updates = ref(0)
const last = ref<KanbanMove>()
const columns = computed(() => [
  { id: 'drafts', title: pt.value ? 'Originais' : 'Drafts' },
  ...(destination.value
    ? [{ id: 'print', title: pt.value ? 'Impressão' : 'Press', scrollHeight: 270 }]
    : []),
])
function update(next: KanbanCard[]) {
  updates.value++
  cards.value = next
}
function moved(event: KanbanMove) {
  moves.value++
  last.value = event
}
function remove() {
  cards.value = cards.value.filter((c) => c.column !== 'print')
  destination.value = false
}
</script>
<template>
  <MScreen scroll>
    <MColumn padding="sm" gap="sm">
      <MKanban
        :modelValue="cards"
        :columns="columns"
        :animated="false"
        :label="pt ? 'Fila de impressão' : 'Print queue'"
        :moveLabel="pt ? 'Mover cartão' : 'Move card'"
        :upLabel="pt ? 'Subir' : 'Move up'"
        :downLabel="pt ? 'Descer' : 'Move down'"
        :emptyLabel="pt ? 'Sem cartões' : 'No cards'"
        @update:modelValue="update"
        @move="moved"
      />
      <MText id="transfer-result">{{ moves }} / {{ updates }} · {{ last?.before ?? '—' }}</MText>
      <MRow gap="xs" wrap>
        <MButton
          id="transfer-replace"
          :text="pt ? 'Atualizar cartões' : 'Replace cards'"
          @click="cards = cards.map((c) => ({ ...c }))"
        />
        <MButton
          id="transfer-remove"
          :text="pt ? 'Remover coluna' : 'Remove column'"
          @click="remove"
        />
        <MButton
          id="transfer-empty"
          :text="pt ? 'Esvaziar' : 'Empty press'"
          @click="cards = cards.filter((c) => c.column !== 'print')"
        />
      </MRow>
    </MColumn>
  </MScreen>
</template>
