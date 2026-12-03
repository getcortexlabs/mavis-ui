---
title: ListDetail
---

# ListDetail

<ComponentPreview component="list-detail" :height="760" />

Uma lista e o detalhe do registro escolhido. A partir de `breakpoint` os dois ficam lado a lado; abaixo dele aparece um painel de cada vez, com um botão Voltar acima do detalhe. A mesma tela roda em Vue + Vite, Nuxt, NativeScript iOS/Android e nos hosts de desktop.

```vue
<MListDetail v-model:selected="selected" label="Inbox" :height="480">
  <template #list="{ row, select }">
    <MListItem
      v-for="message in messages"
      :key="message.id"
      v-bind="row(message.id)"
      :title="message.subject"
      interactive
      @click="select(message.id)"
    />
  </template>
  <template #detail="{ selected }"><Message :id="selected" /></template>
  <template #empty><MEmptyState title="Pick a message" /></template>
</MListDetail>
```

## API

| Prop                                          | Tipo                                                         | Contrato                                                                                                                                             |
| --------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `selected`                                    | `string \| number \| null`                                   | `null`. A chave estável do registro aberto, ligada com `v-model:selected`. Nunca uma posição: `1` e `'1'` são chaves diferentes.                     |
| `label / listLabel / detailLabel / backLabel` | `string`                                                     | O nome obrigatório da composição; `List / Detail / Back` nomeiam os painéis e o botão Voltar.                                                        |
| `layout / initialLayout / breakpoint`         | `'auto' \| 'split' \| 'stack' / 'split' \| 'stack' / number` | `auto / stack / 720`. `auto` mede a caixa do próprio componente, não a janela. `initialLayout` vale até essa primeira medida, inclusive no servidor. |
| `listWidth / height / grow`                   | `number`                                                     | `320 / — / 0`. A largura da lista lado a lado, uma altura fixa ou uma parte da altura do pai.                                                        |
| `direction`                                   | `'ltr' \| 'rtl'`                                             | `—` segue a página. Da direita para a esquerda, a lista vai para a direita e a seta do Voltar se inverte.                                            |
| `animated`                                    | `boolean`                                                    | `true`. Numa pilha, o Jolt desliza o painel que chega.                                                                                               |

| Evento            | Valor                             | Quando                                                                                                              |
| ----------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `update:selected` | `key \| null, 'select' \| 'back'` | Uma linha pede para abrir um registro, ou o Voltar (botão, voltar do sistema, `back()` do slot) pede para fechá-lo. |
| `layout`          | `'split' \| 'stack'`              | A composição mudou de forma.                                                                                        |

Slots: `list` recebe `{ selected, layout, select, row }`, `detail` recebe `{ selected, layout, back }` e `empty` recebe `{ layout }`.

## Um detalhe, qualquer que seja a largura

O detalhe é uma única árvore nos dois layouts. Passar de lado a lado para um painel e voltar nunca o remonta, então um rascunho num campo, um pedido em andamento, um envio em curso ou um diálogo aberto pelo detalhe continuam com o mesmo dono e terminam uma vez só. O painel fora de vista continua no layout, mas inerte: não recebe toque, teclado nem leitor de tela. A lista guarda a rolagem pela chave da primeira linha visível, então volta para onde estava mesmo depois de as linhas se reorganizarem em outra largura.

A seleção é controlada. O componente pede com `update:selected` e mostra o que `selected` diz, então o pai decide como fica um registro que sumiu ou foi arquivado, como ficam o carregamento e a falha e o que fazer quando os dados mudam. Espalhe `row(key)` em cada linha: isso liga a linha à sua chave para o foco e a rolagem, onde quer que ela esteja na lista.

## Foco e voltar

- Abrir um registro numa pilha leva o foco ao primeiro título do detalhe (ou a um elemento marcado com `data-mavis-route-focus`). Lado a lado, o foco fica na linha.
- Quando o painel com o foco some, o foco vai para o painel que fica: o título do detalhe ou o botão Voltar. Ele nunca fica num painel inerte.
- Voltar devolve o foco à linha do registro que estava aberto, pela chave, e rola até ela.
- Um campo em edição mantém o texto e a seleção enquanto o layout muda.

Numa pilha, o botão Voltar, o `back()` do slot e o botão voltar do Android emitem `update:selected(null, 'back')`, uma vez por toque. Um diálogo, sheet ou popover aberto por cima da tela recebe o voltar primeiro. Lado a lado não há botão Voltar e a composição não reivindica o voltar do sistema.

## Rotas

Guarde a chave na rota e a composição segue o roteador: o voltar do navegador, o botão Voltar e um guard passam a concordar sobre o registro.

```vue
<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const selected = computed(() => (route.params.id ? String(route.params.id) : null))
function change(key: ListDetailKey | null, reason: ListDetailReason) {
  if (key !== null) router.push(`/inbox/${key}`)
  else if (reason === 'back' && window.history.state?.back) router.back()
  else router.replace('/inbox')
}
</script>
<template>
  <MListDetail :selected="selected" label="Inbox" @update:selected="change">…</MListDetail>
</template>
```

Um guard que recusa deixa a rota e o detalhe onde estavam, e o detalhe continua usável. O detalhe só muda depois que a rota foi confirmada, então não há transição para desfazer.

## Movimento

Numa pilha, o painel que chega desliza do seu lado com uma mola do Jolt vinda do movimento `layout` do tema: o detalhe pelo fim da linha, a lista pelo início. Uma nova seleção, uma mudança de layout, a desativação dentro de `KeepAlive` ou a desmontagem param o movimento e assentam o painel. Com redução de movimento, o painel simplesmente aparece. Lado a lado, nada se move.

## SSR

O servidor renderiza `initialLayout`, porque não consegue medir a caixa. Com o padrão `stack`, uma página que abre num registro renderiza o detalhe e uma lista inerte; quando o navegador mede uma caixa larga, a mesma árvore do detalhe vai para o lado da lista sem ser criada de novo.

## Plataformas

- **Web**: os painéis são elementos `section` nomeados por `listLabel` e `detailLabel`; o escondido recebe `inert`.
- **NativeScript**: os painéis rolam sozinhos e mantêm um campo em edição acima do teclado, como o MScreen. O painel escondido não é interativo e o TalkBack e o VoiceOver o pulam. Uma pilha mostrando um detalhe responde ao voltar do Android e ao voltar do sistema do roteador.
- **Desktop**: o painel escondido sai das views da janela e da ordem do teclado; o Voltar recebe o teclado quando a lista some e o devolve à linha. Veja [Componentes de desktop](../guide/desktop-components#o-que-existe).

<<< @/../examples/catalog/shared/demos/ListDetailDemo.vue

## Gravações

A caixa de entrada preserva o rascunho da resposta quando os dois painéis passam a ocupar uma única coluna. No modo compacto, Voltar retorna à lista de mensagens.

**Web**

<video controls playsinline preload="none" aria-label="Web" src="/media/list-detail-web-en.mp4" style="width:100%;max-width:900px"></video>

**Simulador iOS**

<video controls playsinline preload="none" aria-label="Simulador iOS" src="/media/list-detail-ios-en.mp4" style="width:100%;max-width:390px"></video>

**Emulador Android**

<video controls playsinline preload="none" aria-label="Emulador Android" src="/media/list-detail-android-en.mp4" style="width:100%;max-width:390px"></video>
