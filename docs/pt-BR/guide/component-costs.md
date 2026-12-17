<script setup>
import ComponentCosts from "../../.vitepress/theme/ComponentCosts.vue"
</script>

# Custo dos componentes

Quanto custa importar um componente Web? Filtre por nome e abra uma linha para ver os controles e módulos do Jolt identificados no build. Os números estão em bytes de JavaScript comprimido.

Cada medição usa uma aplicação isolada com os serviços da Mavis. A coluna inicial inclui dependências estáticas. A coluna sob demanda soma todos os módulos opcionais, mesmo que o usuário nunca os solicite. Dois componentes instalados juntos compartilham código. Somar as linhas superestima o custo real.

<ComponentCosts />

## Como reproduzir

Na raiz, execute `npm run release:pack`, `npm run release:check` e `node scripts/component-costs.mjs`. O teste importa os pacotes instalados, usa ES2022 e deixa Vue, CSS e fontes fora da conta. Cada chunk é comprimido separadamente com gzip 9 e Brotli 6. O CI limita o crescimento de cada etapa a 2% ou 256 bytes, o que for maior, e verifica as dependências. Confira o [método e as medições de interação](https://github.com/getcortexlabs/mavis-ui/blob/main/test/performance.md).

Na Mavis 0.1.0, abrir uma `MSheet` automática usa 80.628 bytes gzip acumulados, ante 101.490 na RC.27. A primeira carga isolada subiu de 46.506 para 47.497 bytes. O visualizador adia o zoom e a transição compartilhada até a primeira abertura. O import de `MImageViewer` caiu de 88.018 para 44.688 bytes iniciais. A interação completa pode baixar mais código.
