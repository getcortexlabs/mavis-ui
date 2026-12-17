---
title: Tabs
description: Abas de conteúdo com seleção controlada, indicador animado e uma API para NativeScript e Web.
---

# Tabs

Ative `swipe` para mudar de painel com um arraste horizontal ou o trackpad na Web. O padrão é `false`. O indicador acompanha o movimento, pula opções desabilitadas e respeita RTL. O app controla `modelValue`. Se recusar a troca, o painel volta à seleção atual. O painel vizinho pode montar durante o arraste. Evite iniciar ações irreversíveis na montagem. No desktop, use o teclado e os botões. Com `keepAlive`, a prévia mostra o nome da aba para evitar que editores ou diálogos sejam montados em duplicidade.

```vue
<MTabs v-model="active" :tabs="sections" label="Seções" swipe />
```

`MTabs` · Um espaço, várias perspectivas.

<ComponentPreview component="tabs" :height="920" />

## Uso

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { ChoiceValue, TabOption } from '@getcortexlabs/mavis-core'

const active = ref<ChoiceValue | null>('profile')
const tabs: TabOption[] = [
  { value: 'profile', label: 'Profile' },
  { value: 'activity', label: 'Activity' },
  { value: 'upcoming', label: 'Coming soon', disabled: true },
]
</script>

<template>
  <m-tabs v-model="active" :tabs="tabs" label="Your space">
    <template #default="{ value }">
      <m-column v-if="value === 'profile'" gap="md">
        <m-text variant="heading">About you</m-text>
        <m-text>Your profile content.</m-text>
      </m-column>
      <m-text v-else>Recent activity.</m-text>
    </template>
  </m-tabs>
</template>
```

## Props

| Prop                  | Tipo                       | Padrão         | Comportamento                                                     |
| --------------------- | -------------------------- | -------------- | ----------------------------------------------------------------- |
| `modelValue`          | `string \| number \| null` | `null`         | Valor controlado. Use `v-model` e escolha o valor inicial no app. |
| `tabs`                | `readonly TabOption[]`     | obrigatório    | Lista ordenada de abas.                                           |
| `label`               | `string`                   | obrigatório    | Nome não vazio do conjunto, usado por tecnologia assistiva.       |
| `disabled`            | `boolean`                  | `false`        | Impede ativação pelo usuário; o pai ainda pode alterar a seleção. |
| `keepAlive`           | `boolean`                  | `false`        | Preserva painéis visitados até a remoção da aba.                  |
| `id`                  | `string`                   | —              | Identificador do contêiner.                                       |
| `width`               | `number \| % \| auto`      | `auto`         | Largura do contêiner, não de cada aba.                            |
| `grow / shrink`       | `number`                   | `0 / contexto` | Participação no layout pai.                                       |
| `accessibilityHidden` | `boolean`                  | `false`        | Oculta o conjunto para tecnologia assistiva.                      |

`TabOption`: `{ value: string | number; label: string; disabled?: boolean }`.

Os valores devem ser únicos e os números finitos. `0` e `'0'` são valores distintos; rótulos não vazios podem mudar com o idioma. O tipo e `TabPanelProps` são exportados pelo core.

## Seleção e painel

`update:modelValue(value)` solicita uma mudança para uma aba habilitada e diferente. Repetir a seleção, rolar a barra ou focar outra aba não emite alteração. O pai pode rejeitar o pedido. Não há seleção automática: inicialize o modelo no app.

O slot `default` recebe `{ value }` e só é chamado quando o valor corresponde a uma aba. Por padrão, apenas esse painel fica montado; mudar de aba desmonta o anterior, liberando seus componentes e efeitos. Guarde formulários, filtros e dados compartilhados no pai, como na [Biblioteca](../showcase/library). O cache de painéis é opcional, como descrito abaixo.

`null`, uma lista vazia ou um valor ausente removem painel e indicador, sem alterar o modelo ou emitir eventos. Reinserir a aba restaura seu painel. Desabilitar a aba selecionada mantém o conteúdo atual: `disabled` limita a interação, não reescreve a decisão do app.

## Interação e movimento

A barra tem largura intrínseca e rolagem horizontal. Os rótulos ficam em uma linha; a seleção externa revela a aba sem rolar verticalmente a página. Redimensionamento e mudança do tamanho de texto reposicionam o indicador. Arrastar a barra apenas rola; não troca painéis.

Na Web, o conjunto usa `tablist`, botões `tab` e um `tabpanel` nomeado pela aba ativa. Tab entra em uma única aba; setas, Home e End movem foco entre as habilitadas. Enter/Espaço ativam. Esquerda/direita acompanham a direção RTL do documento. O painel também pode receber foco pelo teclado.

No nativo, cada aba é um botão rotulado com estado de seleção; os controles acompanham o tamanho de texto do sistema. Android tem navegação de foco com setas/Home/End e ativação padrão do botão. A primeira implementação nativa dispõe a barra da esquerda para a direita; não promete espelhamento RTL ou navegação de teclado iOS auditados.

O indicador viaja com Jolt nos dois renderizadores: a borda da frente chega primeiro à nova aba, a de trás acompanha e assenta com o bounce do tema. O novo painel entra pelo lado para onde a seleção andou (espelhado em RTL); o `tabpanel` focável fica parado e só um invólucro interno se move, liberado ao chegar. Os rótulos encolhem levemente enquanto pressionados. Movimento reduzido posiciona o indicador direto e pula a entrada do painel. Unload/unmount libera animações, listeners, medições pendentes e observadores; páginas nativas retidas refazem a medição ao voltar. Isso é comportamento básico, não uma auditoria completa de leitores de tela.

Tabs organiza conteúdo local. Rotas, deep links, tab bar de navegação, orientação vertical, cabeçalhos livres ficam fora deste contrato.

## Exemplo completo

<details>
<summary>Ver código</summary>

<<< @/../examples/catalog/shared/demos/TabsDemo.vue

</details>

## Preservar formulários

Use `keepAlive` (boolean, padrão `false`) para guardar o estado dos componentes filhos ao trocar de aba:

```vue
<m-tabs v-model="active" :tabs="tabs" label="Sua conta" keepAlive>
  <template #default="{ value }"><AccountForm :signup="value === 'signup'" /></template>
</m-tabs>
```

Somente abas visitadas são criadas. O painel inativo sai da árvore visível; não fica escondido atrás de outro painel nem participa do foco/leitura. O Vue preserva a instância e chama `onDeactivated`/`onActivated`; no NativeScript, as views são retiradas e recebem unload/load. O contrato padrão continua desmontando o painel.

A identidade usa `value`, distinguindo número e string. Reordenar ou renomear a aba mantém o rascunho. Remover a aba descarta seu cache; reinseri-la cria um painel novo. `null` ou um valor ausente desativa o painel atual e mantém os caches das abas ainda listadas. Desativar `keepAlive` ou desmontar Tabs descarta todos. Há no máximo um painel por aba listada, sem pré-carregar abas não visitadas: dimensione a lista conforme o custo dos seus formulários.

Mavis libera o feedback de pressão e suspende seus hosts/overlays ao desativar o painel. Modais abertos recebem fechamento programático; um Toast local é limpo, enquanto a fila do app permanece. Timers, requests e observadores criados pelo app precisam de pausa/cancelamento em `onDeactivated`, além do cleanup em `onBeforeUnmount`. Não é uma suspensão automática de todos os efeitos Vue. A referência de movimento fica indisponível enquanto a view está destacada; reaplique estado imperativo em `onActivated` quando necessário.

Veja os formulários independentes em [Morrow](../showcase/morrow) e o [ciclo de vida do KeepAlive](https://vuejs.org/guide/built-ins/keep-alive.html).

## Desktop

No desktop, a lista de abas é uma parada só de Tab: as setas para a esquerda e para a direita, Home e End movem o teclado entre as abas sem escolher nenhuma, e a ativação do sistema escolhe a aba. Com `keepAlive`, os painéis visitados passam pelo KeepAlive do Vue como nos outros hosts: um painel sai da janela com as views e o estado guardados, e `onActivated` e `onDeactivated` são chamados. Uma tela compartilhada também pode usar `<KeepAlive>` diretamente no desktop. Veja [Componentes de desktop](../guide/desktop-components#mtabs).

No Windows, o host usa o padrão de automação `SelectionItem` para expor o estado. A validação com o Narrador segue na [#489](https://github.com/getcortexlabs/mavis-ui/issues/489).
