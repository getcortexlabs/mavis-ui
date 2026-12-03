<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { InboxMessage } from './list-detail-inbox'

const props = defineProps<{
  message?: InboxMessage
  pt: boolean
  /** Asked once per load: true makes this load fail, to show the retry path. */
  fails: () => boolean
}>()
const emit = defineEmits<{ request: []; save: []; back: [] }>()
const t = (en: string, br: string) => (props.pt ? br : en)

const status = ref<'loading' | 'ready' | 'error'>('loading')
const draft = ref('')
const saving = ref(false)
const sent = ref(0)
const confirming = ref(false)
const timers = new Set<ReturnType<typeof setTimeout>>()
const later = (ms: number, run: () => void) => {
  const timer = setTimeout(() => {
    timers.delete(timer)
    run()
  }, ms)
  timers.add(timer)
}

// The detail loads once per record. A layout change keeps this component, so no second request.
function load() {
  if (!props.message) return
  status.value = 'loading'
  emit('request')
  const fail = props.fails()
  later(700, () => {
    status.value = fail ? 'error' : 'ready'
  })
}
function save() {
  if (saving.value || !draft.value.trim()) return
  saving.value = true
  emit('save')
  later(600, () => {
    saving.value = false
    sent.value++
    draft.value = ''
  })
}
onMounted(load)
onBeforeUnmount(() => {
  for (const timer of timers) clearTimeout(timer)
  timers.clear()
})
</script>
<template>
  <MColumn v-if="!message" padding="lg" gap="md">
    <MEmptyState
      :title="t('This message is gone', 'Esta mensagem não existe mais')"
      :description="
        t(
          'It was archived somewhere else. Pick another one from the list.',
          'Ela foi arquivada em outro lugar. Escolha outra na lista.',
        )
      "
      icon="archive"
      compact
    >
      <template #actions
        ><MButton :text="t('Back to the list', 'Voltar para a lista')" @click="emit('back')"
      /></template>
    </MEmptyState>
  </MColumn>
  <MColumn v-else padding="lg" gap="md">
    <MColumn gap="xs"
      ><MText :text="message.from" variant="overline" tone="primary" /><MText
        id="list-detail-subject"
        :text="message.subject"
        variant="title"
        as="h2"
    /></MColumn>
    <MProgress
      v-if="status === 'loading'"
      id="list-detail-loading"
      :label="t('Opening the message', 'Abrindo a mensagem')"
      :indeterminateLabel="t('Loading', 'Carregando')"
      indeterminate
      size="sm"
    />
    <MAlert
      v-else-if="status === 'error'"
      id="list-detail-error"
      tone="error"
      :title="t('The message did not load', 'A mensagem não carregou')"
      :description="t('The connection dropped on the way.', 'A conexão caiu no caminho.')"
    >
      <template #actions
        ><MButton id="list-detail-retry" :text="t('Try again', 'Tentar de novo')" @click="load"
      /></template>
    </MAlert>
    <MText v-else id="list-detail-body" :text="message.body" />
    <MInput
      id="list-detail-reply"
      v-model="draft"
      :label="t('Reply', 'Resposta')"
      :helperText="
        t(
          'Your draft stays while the layout changes.',
          'Seu rascunho fica aqui enquanto o layout muda.',
        )
      "
      multiline
      :rows="3"
    />
    <MRow gap="sm" wrap
      ><MButton
        id="list-detail-send"
        :text="t('Send reply', 'Enviar resposta')"
        :loading="saving"
        :loadingText="t('Sending…', 'Enviando…')"
        :disabled="!draft.trim()"
        @click="save" /><MButton
        :text="t('Discard', 'Descartar')"
        variant="ghost"
        :disabled="!draft || saving"
        @click="confirming = true"
    /></MRow>
    <MText
      v-if="sent"
      id="list-detail-sent"
      :text="t(`Sent ${sent}`, `Enviadas ${sent}`)"
      variant="caption"
      tone="muted"
    />
    <MDialog
      v-model:open="confirming"
      :title="t('Discard this reply?', 'Descartar esta resposta?')"
      :description="t('The text you wrote goes away.', 'O texto que você escreveu some.')"
      :confirmLabel="t('Discard', 'Descartar')"
      :cancelLabel="t('Keep writing', 'Continuar escrevendo')"
      tone="danger"
      @confirm="((draft = ''), (confirming = false))"
    />
  </MColumn>
</template>
