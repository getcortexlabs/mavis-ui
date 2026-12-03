<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCatalogLocale } from '../locale'
import { mountains, lake, coast } from '../atlas/photos'
import { useCatalog } from '../context'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import {
  midnight,
  type ChoiceValue,
  type NavigationItem,
  type SpeedDialAction,
} from '@getcortexlabs/mavis-core'

const { locale } = useCatalogLocale()
const { theme, setAppearance } = useMavisTheme()
const { navigation } = useCatalog()
const t = (en: string, pt: string) => (locale.value === 'pt' ? pt : en)
const tab = ref<string>('all')
const open = ref(false)
const saved = ref(new Set([1]))
const walks = [
  [
    'Ridge trail',
    'Trilha da crista',
    '5.2 km',
    '#304E43',
    'Rocky switchbacks climb to an open ridge.',
    'A trilha sobe em zigue-zague até a crista.',
  ],
  [
    'Evening garden',
    'Jardim ao entardecer',
    '1.4 km',
    '#665065',
    'A level path past the herb beds and the old fountain.',
    'Um passeio plano entre os canteiros e a antiga fonte.',
  ],
  [
    'Coastal path',
    'Caminho da costa',
    '3.8 km',
    '#345165',
    'Follow the headland down to the pebble beach.',
    'Contorne o promontório e desça até a praia de pedras.',
  ],
  [
    'Forest loop',
    'Circuito da mata',
    '2.7 km',
    '#44583E',
    'The return leg follows the creek under tall pines.',
    'O caminho de volta acompanha o riacho sob os pinheiros.',
  ],
] as const
const tabs = computed<NavigationItem[]>(() => [
  {
    value: 'all',
    label: t('Walks', 'Trilhas'),
    icon: 'compass',
    href: '#all',
    navigate: () => {
      tab.value = 'all'
    },
  },
  {
    value: 'saved',
    label: t('Saved', 'Salvas'),
    icon: 'bookmark',
    href: '#saved',
    navigate: () => {
      tab.value = 'saved'
    },
  },
])
const actions = computed<SpeedDialAction[]>(() => [
  {
    value: 'save',
    label: t('Save ridge trail', 'Salvar trilha da crista'),
    icon: 'bookmark',
    disabled: saved.value.has(0),
  },
  { value: 'show', label: t('View saved walks', 'Ver trilhas salvas'), icon: 'map' },
])
function select(value: ChoiceValue) {
  if (value === 'save') saved.value = new Set([...saved.value, 0])
  else tab.value = 'saved'
}
</script>

<template>
  <MScreen scroll>
    <MColumn id="walks" paddingY="2xl">
      <template v-for="(walk, index) in walks" :key="walk[0]">
        <MColumn
          v-if="tab === 'all' || saved.has(index)"
          :backgroundColor="walk[3]"
          gap="md"
          paddingX="lg"
          paddingY="2xl"
        >
          <MImage
            v-if="index < 3"
            :src="[mountains, lake, coast][index]!"
            :alt="''"
            :height="160"
            fit="cover"
          />
          <MThemeProvider :theme="midnight" appearance="dark"
            ><MColumn gap="xs"
              ><MText :text="t(walk[0], walk[1])" variant="title" /><MText
                :text="walk[2]"
                variant="overline" /><MText :text="t(walk[4], walk[5])" /></MColumn
          ></MThemeProvider>
        </MColumn>
      </template>
      <MBox :height="128" />
    </MColumn>
    <template #overlay>
      <MColumn justify="between">
        <MAppBar
          id="walks-bar"
          style="pointer-events: auto"
          material="glass"
          :title="t('Field notes', 'Caderno de trilhas')"
          back
          :navigateBack="
            async () => {
              await navigation.back('/showcase')
            }
          "
        >
          <template #actions
            ><MButton
              id="walks-theme"
              variant="ghost"
              :icon="theme.appearance === 'dark' ? 'sun' : 'moon'"
              :accessibilityLabel="t('Switch theme', 'Trocar tema')"
              @click="setAppearance(theme.appearance === 'dark' ? 'light' : 'dark')"
          /></template>
        </MAppBar>
        <MColumn gap="sm">
          <MRow paddingX="md" justify="end">
            <MSpeedDial
              id="walks-actions"
              style="pointer-events: auto"
              v-model:open="open"
              material="glass"
              :actions="actions"
              :label="t('Actions', 'Ações')"
              :closeLabel="t('Close', 'Fechar')"
              @select="select"
            />
          </MRow>
          <MTabBar
            id="walks-tabs"
            style="pointer-events: auto"
            material="glass"
            :items="tabs"
            :modelValue="tab"
            :label="t('Trail lists', 'Listas de trilhas')"
            safeArea
          />
        </MColumn>
      </MColumn>
    </template>
  </MScreen>
</template>
