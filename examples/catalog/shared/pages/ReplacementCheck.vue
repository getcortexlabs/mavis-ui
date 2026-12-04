<script setup lang="ts">
import { computed, ref } from 'vue'
import { createFormController, type StepOption } from '@getcortexlabs/mavis-core'
import { useCatalogLocale } from '../locale'
import { lake, mountains } from '../atlas/photos'
const { locale } = useCatalogLocale()
const pt = computed(() => locale.value === 'pt')
const copy = (en: string, br: string) => (pt.value ? br : en)
const loading = ref(true)
const dial = ref(false)
const form = createFormController()
const steps = computed<StepOption[]>(() => [
  { value: 'photo', label: copy('Photo', 'Foto'), status: loading.value ? 'error' : 'complete' },
  { value: 'review', label: copy('Review', 'Revisão') },
])
const error = computed(() => (loading.value ? '' : copy('Add a caption', 'Adicione uma legenda')))
function change() {
  loading.value = !loading.value
  form.setErrors(error.value ? [{ field: 'title', message: error.value }] : [])
}
</script>
<template>
  <MScreen scrollable contentPadding="none">
    <MColumn padding="md" gap="sm">
      <MText :text="copy('Field journal', 'Diário de campo')" variant="heading" />
      <MRow align="center" gap="sm">
        <MAvatar id="replacement-avatar" name="Ada Reed" :src="loading ? undefined : lake" />
        <MText text="Ada Reed" />
        <MBadge id="replacement-count" :text="loading ? 9 : 10" />
        <MButton
          id="replacement-change"
          :text="loading ? copy('Develop photo', 'Revelar foto') : copy('Reset', 'Recomeçar')"
          @click="change"
        />
      </MRow>
      <MImage
        id="replacement-image"
        :src="loading ? mountains : lake"
        :aspectRatio="3.5"
        :alt="loading ? copy('Mountain ridge', 'Serra') : copy('Lake shore', 'Lago')"
      />
      <MSkeleton id="replacement-skeleton" :loading="loading" :height="28">
        <MText id="replacement-content" :text="copy('Photo ready', 'Foto revelada')" />
      </MSkeleton>
      <MSteps
        id="replacement-steps"
        :label="copy('Photo progress', 'Etapas da foto')"
        modelValue="review"
        :steps="steps"
      />
      <MInput
        id="replacement-input"
        modelValue=""
        :label="copy('Caption', 'Legenda')"
        :helperText="copy('Describe this photo', 'Descreva a foto')"
        :error="error"
      />
      <MFormErrors :form="form" :title="copy('Review the caption', 'Revise a legenda')" />
      <MSpeedDial
        id="replacement-dial"
        v-model:open="dial"
        :label="copy('Actions', 'Ações')"
        :actions="[{ value: 'save', label: copy('Save photo', 'Salvar foto'), icon: 'bookmark' }]"
      />
    </MColumn>
  </MScreen>
</template>
