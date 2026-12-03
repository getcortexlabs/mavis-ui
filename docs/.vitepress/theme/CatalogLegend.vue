<script setup>
import { useData } from 'vitepress'
import { releaseVersion } from '../catalog.mjs'
const { lang } = useData()
</script>

<template>
  <p class="catalog-legend">
    {{
      lang === 'pt-BR'
        ? `A Mavis ${releaseVersion} traz ao criador as atualizações pela rede: JavaScript, CSS e assets assinados para o app NativeScript, publicados pelo Orbit. Novo e Atualizado marcam o que muda nesta versão.`
        : `Mavis ${releaseVersion} adds over-the-air updates to the creator: signed JavaScript, CSS and assets for the NativeScript app, published through Orbit. New and Updated mark what this release changes.`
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
