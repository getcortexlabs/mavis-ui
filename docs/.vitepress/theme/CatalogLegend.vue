<script setup>
import { useData } from 'vitepress'
import { releaseVersion } from '../catalog.mjs'
const { lang } = useData()
</script>

<template>
  <p class="catalog-legend">
    {{
      lang === 'pt-BR'
        ? `A Mavis ${releaseVersion} permite percorrer cenas, transferir cartões entre colunas e inspecionar movimentos no catálogo. A grade reordenável aceita mouse e teclado na Web. Novo e Atualizado marcam o que muda na próxima versão.`
        : `Mavis ${releaseVersion} adds seekable scenes, drag transfers between columns and motion inspection. The sortable Web grid supports mouse and keyboard. New and Updated mark what the next release changes.`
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
