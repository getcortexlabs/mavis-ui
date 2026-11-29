<script setup lang="ts">
import { useCatalogLocale } from '../locale'
import { ref, onBeforeUnmount } from 'vue'
import { useActionOutcome } from '@getcortexlabs/mavis-core/vue'

const { t } = useCatalogLocale()

const props = withDefaults(defineProps<{ lang?: 'en' | 'pt' }>(), { lang: 'pt' })
const clicks = ref(0)
const loading = ref(false)
const saved = ref(false)
const coupon = ref<'idle' | 'checking' | 'expired' | 'applied'>('idle')
const outcome = useActionOutcome()
const timers = new Set<ReturnType<typeof setTimeout>>()
function later(work: () => void, delay: number) {
  const timer = setTimeout(() => {
    timers.delete(timer)
    work()
  }, delay)
  timers.add(timer)
}
function save() {
  loading.value = true
  later(() => {
    loading.value = false
    saved.value = !saved.value
  }, 900)
}
// Demonstration only: the first attempt is refused, the next one is accepted.
function apply() {
  const refused = coupon.value !== 'expired'
  coupon.value = 'checking'
  later(() => {
    coupon.value = refused ? 'expired' : 'applied'
    if (refused) outcome.refuse()
    else outcome.confirm()
  }, 700)
}
const pt = () => props.lang === 'pt'
onBeforeUnmount(() => timers.forEach(clearTimeout))
</script>

<template>
  <m-column gap="lg">
    <m-row gap="sm" wrap>
      <m-button @click="clicks++">{{ t('Primary') }}</m-button>
      <m-button variant="secondary" @click="clicks++">{{ t('Secondary') }}</m-button>
      <m-button variant="ghost" @click="clicks++">{{ t('Ghost') }}</m-button>
    </m-row>
    <m-text variant="caption" tone="muted"
      >{{ t(clicks) }}
      {{
        t(lang === 'pt' ? (clicks === 1 ? 'clique' : 'cliques') : clicks === 1 ? 'click' : 'clicks')
      }}</m-text
    >
    <m-row gap="sm" align="center" wrap>
      <m-button size="sm" variant="secondary">{{ t('Small') }}</m-button>
      <m-button size="md" variant="secondary">{{ t('Medium') }}</m-button>
      <m-button size="lg" variant="secondary">{{ t('Large') }}</m-button>
    </m-row>
    <m-row gap="sm" align="center" wrap>
      <m-button icon="plus">{{ t(lang === 'pt' ? 'Adicionar' : 'Add') }}</m-button>
      <m-button variant="secondary" trailingIcon="arrow-right">{{
        t(lang === 'pt' ? 'Avançar' : 'Next')
      }}</m-button>
      <m-button
        variant="ghost"
        icon="heart"
        :accessibilityLabel="t(lang === 'pt' ? 'Favoritar' : 'Favorite')"
      />
    </m-row>
    <m-row gap="sm" wrap>
      <m-button
        :loading="loading"
        loadingIndicator="dots"
        :loadingText="t(lang === 'pt' ? 'Salvando…' : 'Saving…')"
        @click="save"
      >
        {{ t(saved ? (lang === 'pt' ? 'Salvo' : 'Saved') : lang === 'pt' ? 'Salvar' : 'Save') }}
      </m-button>
      <m-button disabled variant="secondary">{{
        t(lang === 'pt' ? 'Indisponível' : 'Unavailable')
      }}</m-button>
    </m-row>
    <m-column gap="sm">
      <m-row gap="sm" align="center" wrap>
        <m-button
          variant="secondary"
          :motionSurface="outcome.surface"
          :loading="coupon === 'checking'"
          :loadingText="t(pt() ? 'Conferindo…' : 'Checking…')"
          :disabled="coupon === 'applied'"
          @click="apply"
        >
          {{ t(pt() ? 'Aplicar cupom' : 'Apply coupon') }}
        </m-button>
        <m-button v-if="coupon === 'applied'" variant="ghost" @click="coupon = 'idle'">{{
          t(pt() ? 'Recomeçar' : 'Start over')
        }}</m-button>
      </m-row>
      <m-text
        variant="caption"
        :tone="coupon === 'expired' ? 'danger' : coupon === 'applied' ? 'success' : 'muted'"
        >{{
          t(
            coupon === 'expired'
              ? pt()
                ? 'Cupom expirado. Tente de novo.'
                : 'Coupon expired. Try again.'
              : coupon === 'applied'
                ? pt()
                  ? 'Cupom aplicado: 10% de desconto.'
                  : 'Coupon applied: 10% off.'
                : pt()
                  ? 'A primeira tentativa recusa; a seguinte confirma.'
                  : 'The first attempt is refused; the next one confirms.',
          )
        }}</m-text
      >
    </m-column>
  </m-column>
</template>
