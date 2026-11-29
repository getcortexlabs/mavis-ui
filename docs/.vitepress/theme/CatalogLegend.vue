<script setup>
import { useData } from 'vitepress'
import { releaseVersion } from '../catalog.mjs'
const { lang } = useData()
</script>

<template>
  <p class="catalog-legend">
    {{
      lang === 'pt-BR'
        ? `A Mavis ${releaseVersion} dá movimento com o Jolt RC.18.2 à maioria dos componentes e traz, em fase experimental, navegação compartilhada entre rotas, relações entre gestos e zoom de imagem.`
        : `Mavis ${releaseVersion} gives most components motion with Jolt RC.18.2 and adds experimental shared navigation between routes, gesture relations and image zoom.`
    }}
  </p>
</template>

<style scoped>
.catalog-legend {
  margin: 16px 0;
  padding-top: 16px;
  border-top: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-2);
  font-size: 12px;
  line-height: 1.6;
}
</style>
