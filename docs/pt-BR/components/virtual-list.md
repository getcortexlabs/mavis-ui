---
title: VirtualList
---

# VirtualList

**Disponível na Mavis RC.25.** Com `rowHeight="auto"`, uma mudança de altura atualiza um índice de somas parciais em tempo logarítmico. Inserir ou reordenar linhas ainda reconstrói o índice. Na Web, a rolagem dentro da mesma janela reaproveita os slots e mantém a linha em edição por chave. Use identificadores estáveis.

**Listas grandes no Vue.** Para coleções imutáveis, guarde os itens em um `shallowRef` e substitua o array a cada alteração. A lista valida as chaves na troca dos dados. Alterar apenas o rótulo não percorre a coleção. Com `ref`, mudanças reativas em uma chave também invalidam a sequência. Use chaves únicas e estáveis.

A célula pode ser reaproveitada ao sair da tela. No Android o conteúdo Vue de uma célula estacionada pode ser desmontado mesmo que o sistema guarde o contêiner. Salve o rascunho no estado da página, indexado por `itemKey`, e leia esse mesmo registro ao voltar. Em uma lista com altura automática no iOS, a posição da chave visível tem prioridade sobre ajustes de altura pendentes ao remover itens acima dela. Esse contrato cobre o componente Vue direto. Templates SDUI continuam fora do escopo.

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

| Propriedade          | Tipo                                      | Padrão                | Descrição                                                         |
| -------------------- | ----------------------------------------- | --------------------- | ----------------------------------------------------------------- |
| `items`              | `readonly T[]`                            | `required`            | Coleção controlada pelo app.                                      |
| `itemKey`            | `keyof T / (item: T) => string or number` | `id`                  | Identidade única estável; índices não servem para reordenação.    |
| `rowHeight`          | `number / 'auto'`                         | `required`            | Altura fixa positiva em px/DIP, ou `auto` para medir.             |
| `estimatedRowHeight` | `number`                                  | —                     | Altura suposta de uma linha ainda não medida. Exigida com `auto`. |
| `height`             | `number`                                  | `required`            | Altura finita da área de rolagem.                                 |
| `overscan`           | `number`                                  | `3`                   | Linhas extras Web; nativo controla o buffer.                      |
| `initialIndex`       | `number`                                  | `0`                   | Destino inicial de rolagem.                                       |
| `animated`           | `boolean`                                 | `true`                | Anima mudanças por chave na Web/NativeScript.                     |
| `label / emptyLabel` | `string`                                  | `required / No items` | Nome da lista e fallback vazio.                                   |

Coleção vertical com altura fixa de linha. Web renderiza a viewport mais overscan; NativeScript usa ListView com reciclagem. O slot padrão tipado recebe `{ item, index, itemKey }`; `empty` substitui o estado vazio. O método público `scrollToIndex(index)` rejeita índices inválidos. `scrollToKey(key, { align })` leva uma linha ao início (`start`, padrão), ao centro (`center`) ou ao fim (`end`) da viewport e devolve `false`, sem rolar, quando nenhum item tem essa chave. Use substituição imutável do array ou itens reativos. Chaves ausentes/duplicadas falham cedo; números e strings mantêm identidades distintas. Inserções, remoções, ordenação e filtros preservam a primeira chave visível e o deslocamento dentro da linha na Web e no NativeScript. Se essa chave for removida, o índice sobrevivente mais próximo vira a âncora; a posição respeita os limites da rolagem.

Mantenha drafts, seleção e carregamento no item ou em store pela chave. Estado local da célula não sobrevive à desmontagem; no nativo o filho com chave é recriado ao reciclar para outro item. Na Web a linha focada continua montada ao rolar e, se removida, o foco retorna à lista. Não há promessa de preservar foco de editores nativos arbitrários fora da viewport. Com `rowHeight` fixo, escolha uma altura que comporte o texto e a fonte de acessibilidade, ou [meça as linhas](#linhas-de-alturas-diferentes). Paginação, arrastar para reordenar e restauração automática entre rotas ficam fora deste contrato. Dê à lista uma viewport limitada e evite colocá-la dentro de outro scroller vertical. SSR renderiza a mesma janela inicial limitada e hidrata sua posição.

### Mudanças por chave com Jolt

O Mavis RC.15 usa `listChanges` do Jolt RC.17 nas mudanças dos dados. Linhas visíveis mantidas vão para suas novas posições, itens novos visíveis entram e itens visíveis removidos podem sair por cópias visuais limitadas e sem interação. Linhas que chegam à viewport pela rolagem comum não repetem animação de entrada. O `MVirtualList` controla esse movimento: não aplique também `animateLayout` ou outro controlador `listChanges` nas mesmas linhas.

Use `:animated="false"` para atualizar a apresentação imediatamente, preservando as chaves e a âncora de rolagem. Movimento reduzido também finaliza imediatamente. A reciclagem limpa o movimento do item anterior antes de reutilizar a linha; ocultar/desmontar a lista libera o controlador e as cópias de saída. O estado que precisa sobreviver continua nos dados ou numa store por chave.

Para retornar a uma foto por chave, chame `realizeKey({ key, tag, signal })` na lista montada. O resultado é `true` quando a linha atual da chave apresenta uma superfície marcada e estável, e `false` em caso de remoção, interrupção ou expiração do prazo. A chave pode ser um número finito ou uma string. [Exemplo da coleção de fotos](./image-viewer#retorno-a-uma-colecao-virtualizada-de-fotos).

<<< @/../examples/catalog/shared/demos/VirtualListDemo.vue

## Linhas de alturas diferentes

Com `rowHeight="auto"`, cada linha fica com a altura do seu conteúdo: texto que quebra, uma imagem cujo tamanho só se sabe depois de carregar, respostas que se abrem. Passe em `estimatedRowHeight` a altura de uma linha típica; as linhas ainda não medidas contam com essa altura, então a barra de rolagem pode mudar de tamanho enquanto você rola. No WebKit, o salto até uma linha medida usa a posição de rolagem mais próxima que o navegador consegue representar, mesmo quando as linhas anteriores têm alturas fracionárias.

```vue
<MVirtualList
  ref="list"
  :items="posts"
  itemKey="id"
  rowHeight="auto"
  :estimatedRowHeight="96"
  :height="420"
  label="Posts"
><template #default="{ item }">…</template></MVirtualList>
```

```ts
list.value?.scrollToKey(7777, { align: 'center' })
```

Só existem as linhas visíveis, mais o `overscan` na Web, sejam quais forem as alturas. A lista mantém no lugar a linha que você está lendo:

- Quando linhas são inseridas, removidas, reordenadas ou filtradas acima dela, a primeira linha visível mantém a chave e a distância entre o seu topo e o topo da lista.
- Quando uma linha acima cresce ou encolhe, porque uma imagem carregou, um texto foi editado ou respostas se abriram, as linhas que você vê não se mexem.
- Quando a lista muda de largura ou o tamanho do texto muda, todas as linhas são medidas de novo e a primeira linha visível fica onde estava.
- Se essa linha for removida, outra linha que estava visível ocupa o lugar dela; se nenhuma sobrou, a próxima linha da ordem anterior vai para o topo, depois a anterior.
- Enquanto você rola, a lista nunca escreve a posição de rolagem. As alturas novas movem as linhas, e a posição é corrigida quando você solta.

`scrollToKey` e `scrollToIndex` chegam a linhas que nunca apareceram: a linha é posicionada pela estimativa e de novo à medida que ela e as vizinhas são medidas, até você rolar.

As alturas ficam guardadas pela chave. São esquecidas quando a chave sai da lista ou quando o item dela vira outro objeto, e todas quando a largura muda. Uma linha reciclada nunca mostra a altura, os rascunhos ou o movimento da chave que mostrava antes: guarde rascunhos e seções abertas nos seus dados ou num store pela identidade, como no exemplo abaixo. Esconder a lista, `KeepAlive` e movimento reduzido funcionam como nas linhas fixas.

No iOS, uma nova largura ou tamanho de texto pode mostrar as alturas anteriores por um quadro antes de a primeira linha voltar ao lugar. No Android, `center` e `end` levam um segundo quadro para chegar depois que a linha é medida. Uma lista medida no iOS e no Android não aceita `motionScroll`: a Web acompanha a rolagem dela, as plataformas nativas precisam de linhas fixas.

<a href="/playground/#/checks/virtual-feed?lang=pt">Abrir o exemplo com dez mil posts</a>.

<<< @/../examples/catalog/shared/pages/VirtualFeedCheck.vue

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

## Verificações no simulador e no emulador

No catálogo com 10 mil publicações, após a sequência de saltos e rolagem, o simulador de iPhone 15 Pro (iOS 17.5) manteve oito views de linha e 53 a 54 alturas em cache em duas execuções. O emulador Android (API 36) manteve de seis a sete views de linha. São contagens desse cenário e dessa janela. As 26 verificações por plataforma incluem o alinhamento de uma linha ainda não visitada, dez inserções consecutivas no início e a preservação de um rascunho após reciclagem.

No catálogo de 10 mil posts, o VoiceOver do simulador iOS 27 leu as três publicações inseridas no início, na ordem, e depois a que antes era a primeira. No Android API 36, deslizar para a direita com o TalkBack a partir do post 7777 levou ao 7778 e ao 7779, passando pelos textos e botões de resposta. Nos dois sistemas, a resposta digitada continuou na publicação original depois de inserir mais posts acima. Os testes usaram teclados de simulador e emulador. Layouts de teclado físico e composição com IMEs de terceiros ainda precisam de validação.

## Reordenar mil linhas na Web

No renderizador Web, passe um objeto estável em `reorder` e atualize sua lista em `onCommit`. O evento contém `key`, `beforeKey` (ou `null` ao mover para o fim), `fromIndex` e `toIndex`. A linha arrastada permanece montada enquanto as demais entram e saem da janela. O foco pelo teclado e o arraste usam a mesma ordem lógica, inclusive em linhas de altura medida.

```vue
<MVirtualList
  :items="stops"
  itemKey="id"
  rowHeight="auto"
  :height="300"
  label="Stops"
  :reorder="sort"
>
  <template #default="{ item }">
    <span>{{ item.name }}</span>
    <button class="grip" :aria-label="item.name">↕</button>
  </template>
</MVirtualList>
```

Defina `sort = { handle: ".grip", onCommit }`. Segure a alça para arrastar. Pelo teclado, Espaço pega a linha, as setas ou Home/End a movem, e Escape cancela. A referência Web expõe `moveUp(key)`, `moveDown(key)` e `cancelReorder()`. Um item fora da tela pode mudar de posição sem ser montado. <a href="/playground/#/checks/windowed-order?lang=pt">Experimentar com mil paradas</a>.

## Desktop

No Mac e no Windows, só as linhas visíveis, mais o `overscan`, existem como views nativas. Cada linha mantém a identidade pela chave enquanto a lista rola, a linha cujo controle está com o teclado fica até o foco sair dela, e `scrollToIndex` e `scrollToKey` movem a view de rolagem nativa. Com `rowHeight="auto"`, a linha fica com a altura que o layout do Mavis dá ao seu conteúdo, e a linha que você está lendo fica no lugar com mudanças acima dela e numa nova largura, como na Web. `animated` e `motionScroll` são aceitos, mas ainda sem efeito: as linhas vão direto para o lugar. Veja [Componentes de desktop](../guide/desktop-components#mvirtuallist).

## Gravações

O mesmo feed tem 10 mil publicações. A gravação mostra um salto para uma publicação distante e o que acontece com a primeira linha visível quando o conteúdo muda.

**Web**

<video controls playsinline preload="none" aria-label="Web" src="/media/virtual-feed-web-en.mp4" style="width:100%;max-width:900px"></video>

**Simulador iOS**

<video controls playsinline preload="none" aria-label="Simulador iOS" src="/media/virtual-feed-ios-en.mp4" style="width:100%;max-width:390px"></video>

**Emulador Android**

<video controls playsinline preload="none" aria-label="Emulador Android" src="/media/virtual-feed-android-en.mp4" style="width:100%;max-width:390px"></video>
