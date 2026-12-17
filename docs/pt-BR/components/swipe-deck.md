---
title: SwipeDeck
---

# SwipeDeck

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="swipe-deck" :height="1100" />

```vue
<MSwipeDeck
  v-model="currentId"
  :items="cards"
  label="Discover"
  :canUndo="history.length > 0"
  @decide="history.push($event)"
  @undo="undo"
/>
```

| Prop                                                 | Type                     | Default      | Contrato                                                           |
| ---------------------------------------------------- | ------------------------ | ------------ | ------------------------------------------------------------------ |
| `items`                                              | readonly SwipeCard[]     | required     | Id único, título e descrição/imagem opcionais.                     |
| `modelValue`                                         | string \| number \| null | null         | Identidade do card atual. null ou id ausente exibe o estado vazio. |
| `threshold / height`                                 | number                   | 90 / 340     | Distância para decidir e altura do card em px/DIP.                 |
| `animated / disabled`                                | boolean                  | true / false | Movimento de saída/retorno e disponibilidade.                      |
| `canUndo`                                            | boolean                  | false        | Habilita desfazer; o histórico pertence à aplicação.               |
| `acceptLabel / rejectLabel / undoLabel / emptyLabel` | string                   | English      | Ações e estado vazio traduzíveis.                                  |

Jolt controla arraste, retorno com mola e saída rotacionada. Botões oferecem as mesmas decisões sem gesto. decide({item, decision}) emite accept/reject; update:modelValue propõe o próximo item. Desfazer só emite undo; restaure o id anterior na aplicação. Atualizações rejeitadas acomodam o mesmo card. O slot item recebe {item, index}; mantenha ações fora da superfície de arraste.

Com `animated`, o card se inclina para o lado em que é arrastado e um carimbo com o rótulo de aceitar ou recusar aparece conforme se aproxima do limite, enquanto os cards de trás sobem em direção à frente. Depois de uma decisão, o próximo card sobe para o lugar. Quando a aplicação restaura o card anterior após `undo`, ele volta pelo lado por onde saiu. No NativeScript, as decisões têm um toque háptico. `animated: false` mantém o card reto e remove os carimbos.

## Ao soltar o cartão

Na Web, importe `MSwipeDeck` pelo nome e habilite [`mavisWeb()`](../guide/modular). Neste checkout com Jolt RC.30, o cartão e seu grafo de interação dispensam o motor completo. A animação de largura dos botões ainda pode carregá-lo sob demanda. O grafo usa o limiar e a quantidade de cartões visíveis no momento da montagem.

A RC.26 publicada usava Jolt RC.29. Por padrão, Web e NativeScript usam o mesmo grafo de interação do Jolt para mover juntos o cartão, os carimbos e a pilha. No iOS e no Android, o executor nativo envia um evento ao JavaScript quando o arraste termina, sem chamar o componente a cada quadro. Na Web, o grafo roda no navegador. Se o aplicativo ativar a [predição do toque](../guide/motion#touch-prediction) com `touchPrediction: true`, o componente mantém a sessão de arraste com previsão. O plugin nativo do Jolt precisa aceitar programas de interação no formato 2. Recompile o aplicativo ao atualizar o plugin.

Solte o cartão ao atingir `threshold` ou arraste mais de 12 unidades a uma velocidade superior a 600 unidades por segundo. A unidade é o pixel CSS na Web e o DIP no NativeScript. O componente projeta a posição 80 ms à frente. A direita aceita e a esquerda recusa, inclusive em telas com escrita da direita para a esquerda. Um arraste curto e lento devolve o cartão ao centro. Cancelar o arraste ou desativar o componente não gera decisão. Os botões também permitem escolher sem arrastar, inclusive pelo teclado na Web.

Na Web, o primeiro deck carrega o executor quando o cartão é conectado. Se o toque chegar antes do código, o cartão preserva a sessão de arraste até a próxima conexão para não interromper o gesto. A sessão também funciona se a rede falhar. SSR e a primeira renderização mantêm o conteúdo do cartão.

Quando a previsão está ativa ou o interpretador ainda está carregando, o deslocamento alimenta os mesmos mapas de inclinação, carimbo e altura da pilha. A decisão ao soltar usa a posição e a velocidade reais. [Veja os dois gestos no Chromium](../guide/motion#drag-values).

<video controls playsinline preload="none" aria-label="SwipeDeck · Simulador iOS" src="/media/swipe-deck-graph-ios.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

**Simulador iOS** — XCTest em um iPhone 18 Pro simulado, com a tela em inglês. O aplicativo recusa a primeira mudança e um arraste à esquerda avança a pilha. Os contadores mostram 166 quadros do grafo, duas solturas e nenhuma chamada de movimento. O primeiro retorno é breve.

<video controls playsinline preload="none" aria-label="SwipeDeck · Emulador Android" src="/media/swipe-deck-graph-android.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

**Emulador Android** — Android 16 com entrada do sistema via adb e tela em inglês. O aplicativo recusa a mudança após Keep e aceita a próxima após Pass. Os contadores mostram 39 quadros do grafo, duas solturas e nenhuma chamada de movimento. O total de quadros varia conforme o tempo do gesto e a carga do computador.

<video controls playsinline preload="none" aria-label="SwipeDeck · Chromium" src="/media/swipe-deck-graph-chromium.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

**Chromium** — Mouse controlado pelo Playwright na demonstração Web em inglês. O cartão volta ao centro após um arraste curto. Arrastar à direita escolhe Keep, Undo restaura o cartão e arrastar à esquerda escolhe Pass.

## Exemplo

<<< @/../examples/catalog/shared/demos/SwipeDeckDemo.vue

## Desktop

No desktop, o cartão é arrastado para o lado com o ponteiro e decidido quando passa de `threshold`; um clique secundário nele oferece as mesmas escolhas dos botões num menu. O cartão sai deslizando e sumindo, sem girar, e não há resposta tátil. Veja [Componentes de desktop](../guide/desktop-components#mswipedeck).
