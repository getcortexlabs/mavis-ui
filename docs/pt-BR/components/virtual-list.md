---
title: VirtualList
---

# VirtualList

::: info Alpha.10
Disponível no Mavis alpha.11 para Vue Web e NativeScript. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="virtual-list" :height="800" />

```vue
<MVirtualList
  :items="items"
  itemKey="id"
  :rowHeight="72"
  :height="360"
  label="Collections"
><template #default="{ item }">…</template></MVirtualList>
```

| Propriedade          | Tipo                                      | Padrão                | Descrição                                                      |
| -------------------- | ----------------------------------------- | --------------------- | -------------------------------------------------------------- |
| `items`              | `readonly T[]`                            | `required`            | Coleção controlada pelo app.                                   |
| `itemKey`            | `keyof T / (item: T) => string or number` | `id`                  | Identidade única estável; índices não servem para reordenação. |
| `rowHeight`          | `number`                                  | `required`            | Altura fixa positiva em px/DIP.                                |
| `height`             | `number`                                  | `required`            | Altura finita da área de rolagem.                              |
| `overscan`           | `number`                                  | `3`                   | Linhas extras Web; nativo controla o buffer.                   |
| `initialIndex`       | `number`                                  | `0`                   | Destino inicial de rolagem.                                    |
| `animated`           | `boolean`                                 | `true`                | Anima mudanças por chave na Web/NativeScript.                  |
| `label / emptyLabel` | `string`                                  | `required / No items` | Nome da lista e fallback vazio.                                |

Coleção vertical com altura fixa de linha. Web renderiza a viewport mais overscan; NativeScript usa ListView com reciclagem. O slot padrão tipado recebe `{ item, index, itemKey }`; `empty` substitui o estado vazio. O método público `scrollToIndex(index)` rejeita índices inválidos. Use substituição imutável do array ou itens reativos. Chaves ausentes/duplicadas falham cedo; números e strings mantêm identidades distintas. Inserções, remoções, ordenação e filtros preservam a primeira chave visível e o deslocamento dentro da linha na Web e no NativeScript. Se essa chave for removida, o índice sobrevivente mais próximo vira a âncora; a posição respeita os limites da rolagem.

Mantenha drafts, seleção e carregamento no item ou em store pela chave. Estado local da célula não sobrevive à desmontagem; no nativo o filho com chave é recriado ao reciclar para outro item. Na Web a linha focada continua montada ao rolar e, se removida, o foco retorna à lista. Não há promessa de preservar foco de editores nativos arbitrários fora da viewport. Escolha rowHeight que comporte texto e fonte de acessibilidade; altura variável, paginação, arrastar para reordenar e restauração automática entre rotas ficam fora deste primeiro contrato. Dê à lista uma viewport limitada e evite colocá-la dentro de outro scroller vertical. SSR renderiza a mesma janela inicial limitada e hidrata sua posição.

### Mudanças por chave com Jolt

O Mavis RC.15 usa `listChanges` do Jolt RC.17 nas mudanças dos dados. Linhas visíveis mantidas vão para suas novas posições, itens novos visíveis entram e itens visíveis removidos podem sair por cópias visuais limitadas e sem interação. Linhas que chegam à viewport pela rolagem comum não repetem animação de entrada. O `MVirtualList` controla esse movimento: não aplique também `animateLayout` ou outro controlador `listChanges` nas mesmas linhas.

Use `:animated="false"` para atualizar a apresentação imediatamente, preservando as chaves e a âncora de rolagem. Movimento reduzido também finaliza imediatamente. A reciclagem limpa o movimento do item anterior antes de reutilizar a linha; ocultar/desmontar a lista libera o controlador e as cópias de saída. O estado que precisa sobreviver continua nos dados ou numa store por chave.


Para retornar a uma foto por chave, chame `realizeKey({ key, tag, signal })` na lista montada. O resultado é `true` quando a linha atual da chave apresenta uma superfície marcada e estável, e `false` em caso de remoção, interrupção ou expiração do prazo. A chave pode ser um número finito ou uma string. [Exemplo da coleção de fotos](./image-viewer#retorno-a-uma-colecao-virtualizada-de-fotos).

<<< @/../examples/catalog/shared/demos/VirtualListDemo.vue

## Rolagem ligada a uma superfície

Passe uma referência criada por `createMotionScrollSource()` na prop `motionScroll` de uma lista com linhas fixas. Uma superfície declarada pode acompanhar a distância percorrida em pixels CSS na Web ou DIP no nativo. Quando a altura das linhas ou a quantidade de itens muda, o componente atualiza os limites. No iOS e no Android, a lista exige o backend nativo vertical do Jolt. Solicitar o scheduler nessa lista gera uma exceção. O `MScreen` também aceita `scrollAxis="x"` para rolagem horizontal. Use `axis: "x"` ao criar um vínculo numérico com essa tela.

```ts
const indicator = marker.scrollLinked(listSource, { x: [0, 96] }, { range: [0, 240] })
```

<a href="/playground/#/checks/scroll-sources?lang=pt">Abrir o exemplo de rolagem</a>.

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/scroll-sources-ios-pt.mp4"></video>
<figcaption>Simulador iOS 26.2. O catálogo vai à oitava linha, retorna ao início e compara os dois indicadores de rolagem horizontal.</figcaption>
</figure>

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/scroll-sources-android-pt.mp4"></video>
<figcaption>Emulador Android. O catálogo vai à oitava linha, retorna ao início e compara os dois indicadores de rolagem horizontal.</figcaption>
</figure>

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/scroll-sources-web-pt.mp4"></video>
<figcaption>Chromium. O catálogo vai à oitava linha, retorna ao início e compara os dois indicadores de rolagem horizontal.</figcaption>
</figure>

## Desktop

No Mac e no Windows, só as linhas visíveis, mais o `overscan`, existem como views nativas. Cada linha mantém a identidade pela chave enquanto a lista rola, a linha cujo controle está com o teclado fica até o foco sair dela, e `scrollToIndex` move a view de rolagem nativa. `animated` e `motionScroll` são aceitos, mas ainda sem efeito: as linhas vão direto para o lugar. Veja [Componentes de desktop](../guide/desktop-components#mvirtuallist).
