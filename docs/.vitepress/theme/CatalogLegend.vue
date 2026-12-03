<script setup>
import { useData } from 'vitepress'
import { releaseVersion } from '../catalog.mjs'
const { lang } = useData()
</script>

<template>
  <p class="catalog-legend">
    {{
      lang === 'pt-BR'
        ? `A Mavis ${releaseVersion} leva 99 componentes aos hosts de desktop para Mac e Windows, pelo novo pacote mavis-desktop, e passa a usar o Jolt RC.19. Novo e Atualizado marcam o que muda na próxima versão.`
        : `Mavis ${releaseVersion} brings 99 components to the Mac and Windows desktop hosts through the new mavis-desktop package, and moves to Jolt RC.19. New and Updated mark what the next release changes.`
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
