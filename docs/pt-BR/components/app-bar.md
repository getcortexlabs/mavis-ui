---
title: AppBar
---

# AppBar

::: info Alpha.10
Disponível no Mavis alpha.11 para Vue Web e NativeScript. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="app-bar" :height="800" />

```vue
<MAppBar title="Library" back><template #actions>…</template></MAppBar>
```

| Propriedade        | Tipo                   | Padrão     | Descrição                                                                    |
| ------------------ | ---------------------- | ---------- | ---------------------------------------------------------------------------- |
| `title`            | `string`               | `required` | Título da tela.                                                              |
| `subtitle`         | `string`               | `—`        | Texto complementar.                                                          |
| `back`             | `boolean`              | `false`    | Mostra ação de voltar.                                                       |
| `backLabel`        | `string`               | `Back`     | Nome acessível da ação.                                                      |
| `navigateBack`     | `() => void / Promise` | `—`        | Substitui o voltar do adaptador instalado.                                   |
| `condensed`        | `boolean`              | `—`        | Estado compacto controlado pelo app. Sem ele, a barra fica estática.         |
| `motionScroll`     | `MotionScrollSource`   | `—`        | Compacta conforme a rolagem de uma Screen; tem prioridade sobre `condensed`. |
| `condenseDistance` | `number`               | `64`       | Distância de rolagem, em px/DIP, até a barra ficar compacta.                 |

Cabeçalho com slots `leading` e `actions`. A ação de voltar aguarda a navegação do app e emite `back` ao concluir ou `error` se falhar. Configure `createRouterNavigation` uma vez para Vue Router, Nuxt ou vue-router-ns, ou passe `navigateBack`. O componente não cria Page, roteador, posição fixa nem duplica a área segura; no nativo ela pertence ao MScreen. Posicione o cabeçalho fora da área de rolagem, ou use a receita existente de cabeçalho retido, quando precisar mantê-lo visível. O título quebra linha para acomodar texto ampliado.

## Movimento

Ao compactar, a barra mantém a altura e as áreas de toque. O título encolhe em direção ao início, o subtítulo sobe enquanto some e o título ocupa o espaço que ele deixa; uma sombra suave e uma linha fina separam a barra do conteúdo abaixo. O título continua sendo o cabeçalho da página e o subtítulo continua disponível para tecnologias assistivas o tempo todo; só a apresentação muda. Voltar e as ações mantêm o toque e o gesto de ícone do Button.

Use `condensed` quando o app decidir, por exemplo depois da sua própria verificação de rolagem, e a barra anima entre os dois estados. Passe em `motionScroll` a mesma `createMotionScrollSource()` entregue à Screen que rola, e a barra acompanha a rolagem quadro a quadro ao longo de `condenseDistance`. A barra não fica fixa sozinha: dentro de uma Screen que rola, ela acompanha o conteúdo, e na Web um estilo `position: sticky` a mantém visível enquanto compacta. Sem nenhuma das duas propriedades, a barra é exatamente a de antes.

```vue
<script setup lang="ts">
import { markRaw } from 'vue'
import { createMotionScrollSource } from '@getcortexlabs/mavis-core/experimental'
const scroll = markRaw(createMotionScrollSource())
</script>

<template>
  <MScreen scroll :motionScroll="scroll">
    <MAppBar title="Biblioteca" :motionScroll="scroll" style="position: sticky; top: 0" />
    …
  </MScreen>
</template>
```

<<< @/../examples/catalog/shared/demos/AppBarDemo.vue

## Desktop

No desktop, a barra dá à janela o nome do seu título, e a janela volta ao nome anterior quando a barra sai. `condensed` mostra o título compacto e a sombra de uma vez; `motionScroll` e `condenseDistance` são aceitos e ainda não fazem nada ali, então a barra fica expandida. Veja [Componentes de desktop](../guide/desktop-components#mappbar).
