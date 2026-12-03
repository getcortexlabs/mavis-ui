<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ListDetailKey, ListDetailLayout, ListDetailReason } from '@getcortexlabs/mavis-core'
import { useCatalogLocale } from '../locale'
import ListDetailMessage from './ListDetailMessage.vue'
import { inbox } from './list-detail-inbox'

const props = withDefaults(
  defineProps<{
    lang?: 'en' | 'pt'
    height?: number
    breakpoint?: number
    direction?: 'ltr' | 'rtl'
    /** With `navigate`, the selection lives outside, for example in the route. */
    selected?: ListDetailKey | null
    navigate?: (key: ListDetailKey | null, reason: ListDetailReason) => void
  }>(),
  {
    lang: undefined,
    height: 480,
    breakpoint: 640,
    direction: undefined,
    selected: null,
    navigate: undefined,
  },
)
const { locale } = useCatalogLocale(() => props.lang)
const pt = computed(() => (props.lang ?? locale.value) === 'pt')
const t = (en: string, br: string) => (pt.value ? br : en)

const order = ref(inbox(false).map((message) => message.id))
const archived = ref<string[]>([])
const messages = computed(() => {
  const byId = new Map(inbox(pt.value).map((message) => [message.id, message]))
  return order.value.filter((id) => !archived.value.includes(id)).map((id) => byId.get(id)!)
})
const local = ref<ListDetailKey | null>(null)
const selected = computed(() => (props.navigate ? props.selected : local.value))
function change(key: ListDetailKey | null, reason: ListDetailReason) {
  if (props.navigate) props.navigate(key, reason)
  else local.value = key
}
const layout = ref<ListDetailLayout>('stack')
const requests = ref(0)
const saves = ref(0)
const failNext = ref(false)
const fails = () => {
  const fail = failNext.value
  failNext.value = false
  return fail
}
const open = computed(() => messages.value.find((message) => message.id === selected.value))

function shuffle() {
  order.value = [...order.value.slice(3), ...order.value.slice(0, 3)].reverse()
}
function archive() {
  if (typeof selected.value === 'string') archived.value = [...archived.value, selected.value]
}
</script>
<template>
  <MColumn gap="md">
    <MRow justify="between" align="end" gap="md" wrap
      ><MColumn gap="xs"
        ><MText
          :text="t('INBOX / 12', 'CAIXA DE ENTRADA / 12')"
          variant="overline"
          tone="primary" /><MText
          :text="t('Read, reply, come back.', 'Leia, responda, volte.')"
          variant="title" /></MColumn
      ><MRow gap="sm" wrap
        ><MButton
          id="list-detail-shuffle"
          :text="t('Reorder', 'Reordenar')"
          variant="secondary"
          size="sm"
          @click="shuffle" /><MButton
          id="list-detail-archive"
          :text="t('Archive the open one', 'Arquivar a aberta')"
          variant="secondary"
          size="sm"
          :disabled="!open"
          @click="archive" /><MButton
          id="list-detail-restore"
          :text="t('Restore', 'Restaurar')"
          variant="ghost"
          size="sm"
          :disabled="!archived.length"
          @click="archived = []" /></MRow
    ></MRow>
    <MSwitch
      id="list-detail-fail"
      v-model="failNext"
      :label="t('Fail the next load', 'Falhar o próximo carregamento')"
    />
    <MListDetail
      id="list-detail"
      :selected="selected"
      :label="t('Inbox', 'Caixa de entrada')"
      :listLabel="t('Messages', 'Mensagens')"
      :detailLabel="t('Message', 'Mensagem')"
      :backLabel="t('Back', 'Voltar')"
      :height="height"
      :breakpoint="breakpoint"
      :listWidth="300"
      :direction="direction"
      @update:selected="change"
      @layout="layout = $event"
    >
      <template #list="{ row, select, selected: current }"
        ><MColumn padding="xs"
          ><MListItem
            v-for="message in messages"
            :key="message.id"
            v-bind="row(message.id)"
            :title="message.subject"
            :description="message.from"
            interactive
            @click="select(message.id)"
            ><template v-if="layout === 'split' && current === message.id" #trailing
              ><MBadge :text="t('Open', 'Aberta')" tone="primary" /></template></MListItem></MColumn
      ></template>
      <template #detail="{ back }"
        ><ListDetailMessage
          :message="open"
          :pt="pt"
          :fails="fails"
          @request="requests++"
          @save="saves++"
          @back="back"
      /></template>
      <template #empty
        ><MColumn padding="lg"
          ><MEmptyState
            :title="t('Pick a message', 'Escolha uma mensagem')"
            :description="t('It opens here, next to the list.', 'Ela abre aqui, ao lado da lista.')"
            icon="mail"
            compact /></MColumn
      ></template>
    </MListDetail>
    <MText
      id="list-detail-status"
      :text="
        t(
          `Requests ${requests} · Replies sent ${saves} · ${layout === 'split' ? 'side by side' : 'one at a time'}`,
          `Pedidos ${requests} · Respostas enviadas ${saves} · ${layout === 'split' ? 'lado a lado' : 'uma de cada vez'}`,
        )
      "
      variant="caption"
      tone="muted"
    />
  </MColumn>
</template>
