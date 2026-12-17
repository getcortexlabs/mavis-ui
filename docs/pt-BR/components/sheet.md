---
title: Sheet
description: 'Sheet no Mavis UI. Apresente conteúdo e ações em uma camada acima da tela, com gestos nativos no NativeScript e um diálogo modal na Web.'
---

# Sheet

Na Web, o controlador automático usa o núcleo do Jolt 0.1.0 na primeira abertura. Veja o JavaScript inicial e sob demanda no [relatório de custo](../guide/component-costs).

`m-sheet` · Conteúdo e ações em uma camada acima da tela.

<ComponentPreview component="sheet" :height="440" />

## Uso

```vue
<m-button @click="open = true">Filtros</m-button>
<m-sheet v-model:open="open" title="Filtros" closeLabel="Fechar" @close="ultimo = $event">
  <m-text>Escolha o que mostrar.</m-text>
  <m-button @click="open = false">Aplicar</m-button>
</m-sheet>
```

Os valores e as funções do trecho pertencem ao seu componente. O exemplo completo abaixo mostra sua inicialização.

## Carregamento na Web {#sheet-loading}

**Na Mavis RC.25**, o `MSheet` padrão carrega o controlador de movimento na primeira abertura. O diálogo já recebe foco e responde ao teclado durante o download. Se a espera passar de 120 ms, o painel aparece na parte inferior e o controlador assume sem repetir a entrada. Se a rede falhar, o diálogo permanece estático e pode ser fechado pelos controles habilitados. Fechar ou desmontar cancela a ativação pendente. A entrada automática continua sendo a indicada para relações de gesto, movimento reduzido e navegadores com recursos diferentes.

Em um ambiente conhecido com rolagem nativa, scroll snap e `scrollend`, use a entrada dedicada para iniciar o controlador de rolagem sem baixar o controlador de gestos. Ela não oferece relações de gesto nem troca de execução. Evite-a no WebKit de toque que exige um fundo separado. Prefira a entrada padrão se precisar de fallback. O estado controlado, o foco, as unidades e os motivos de fechamento continuam os mesmos.

```ts
import { MSheet } from '@getcortexlabs/mavis-web/scroll-sheet'
```

## API

| Propriedade          | Tipo                   | Padrão            | Uso                                                                                                                                                            |
| -------------------- | ---------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `open`               | boolean                | `false`           | Apresenta ou recolhe a sheet. Use `v-model:open`.                                                                                                              |
| `title`              | string                 | —                 | Cabeçalho e nome acessível. Sem ele, `accessibilityLabel` é obrigatório.                                                                                       |
| `accessibilityLabel` | string                 | —                 | Obrigatório quando o título está ausente ou em branco; não adiciona cabeçalho visível.                                                                         |
| `dismissible`        | boolean                | `true`            | Permite fechar pelo fundo, Escape, gesto de voltar, arrasto para baixo e botão de fechar.                                                                      |
| `fullscreen`         | boolean                | `false`           | Ocupa a altura útil em vez da altura do conteúdo.                                                                                                              |
| `closeLabel`         | string                 | `Close`           | Nome acessível do botão de fechar.                                                                                                                             |
| `padding`            | token \| number        | `lg`              | Espaço interno do painel.                                                                                                                                      |
| `gap`, `align`       | propriedades de Column | `none`, `stretch` | Aplicam-se à coluna de conteúdo.                                                                                                                               |
| `gesture`            | `MotionGesture`        | —                 | Experimental. Vaga de `createMotionGesture()` que recebe o arraste da folha, para [relações entre gestos](/pt-BR/guide/platform-motion#relacoes-entre-gestos). |

| Evento        | Payload                                                              | Quando                                                                                            |
| ------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `update:open` | boolean                                                              | A sheet pede para abrir ou fechar.                                                                |
| `close`       | `button` \| `backdrop` \| `escape` \| `back` \| `swipe` \| `program` | Cada pedido de fechamento, com o motivo. `program` significa que o app definiu `open` como false. |

A sheet é controlada: uma dispensa emite `update:open` com `false` e `close` com o motivo, e o painel sai quando `open` muda. O conteúdo é montado ao abrir e removido depois que a sheet termina de recolher. Uma sheet sem `title` ou `accessibilityLabel` lança RangeError. `dismissible` e `fullscreen` são lidos quando a sheet abre.

## Alturas de parada

```vue
<MSheet
  v-model:open="aberta"
  v-model:snap="altura"
  :snap-points="['40%', 'content', '100%']"
  title="Filtros"
  expand-label="Ampliar"
  collapse-label="Recolher"
  :format-snap="(valor) => (valor === 'content' ? 'Ajustar ao conteúdo' : String(valor))"
/>
```

Inicialize `altura` com `'40%'`. O valor é o próprio ponto, sem índice. Use números positivos em pixels CSS ou DIP, porcentagens acima de zero e até 100%, ou `'content'`. A lista precisa de ao menos um ponto e não aceita repetições. O ponto controlado deve pertencer à lista. Sem `snapPoints`, o painel usa o conteúdo ou `100%` com `fullscreen`.

Na Web e no NativeScript, `update:snap` solicita uma altura ao arrastar ou usar a alça. Se o pai mantiver `snap`, a folha volta ao valor aceito. Omita `snap` para o Jolt escolher a menor altura na abertura e controlar as mudanças. O conteúdo rola na altura máxima. Com várias alturas, `:dismissible="false"` preserva o ajuste pela alça. Na Web use as setas, Home e End. `expandLabel` e `collapseLabel` descrevem as ações e `formatSnap` dá o valor falado. O desktop mantém uma altura.

Na Web e no NativeScript, um arraste só pode fechar uma folha com várias alturas se começar na menor. Com `['40%', '100%']`, um puxão longo a partir de 100% para em 40%. Solte e puxe de novo para fechar. A ordem dos pontos na lista não muda essa regra.

## Nome do Sheet

Um Sheet sempre exige nome, mesmo com `open=false`. O `title` sem espaços nas extremidades tem precedência e aparece como cabeçalho. Quando o título está ausente ou contém apenas espaços, o `accessibilityLabel` sem espaços nas extremidades fornece o nome sem cabeçalho. Se nenhum contém texto, o render lança `RangeError`.

Imports diretos e componentes registrados globalmente exigem `title` ou `accessibilityLabel` nos tipos públicos. Tipos não determinam se uma string dinâmica está em branco, então a validação continua no setup/render e nas atualizações. Para um título carregado de forma assíncrona, forneça um `accessibilityLabel` estável durante a carga ou monte o Sheet com `v-if` quando o nome estiver disponível; apenas definir `open=false` não adia a validação.

## NativeScript

O painel fica dentro da página, acima do conteúdo da Screen, movido pelo [bottom sheet do Jolt](https://jolt.rafaelaugusto.dev/guide/bottom-sheet): alça arrastável com ações de acessibilidade Expand, Collapse e Dismiss, mola que acompanha o dedo, rolagem interna que continua o gesto, fundo escurecido, acompanhamento do teclado e voltar do Android. Por padrão, o conteúdo encaixa na própria altura, ou na altura útil com `fullscreen`. `MSheet` exige uma `MScreen` como ancestral. Enquanto a sheet está aberta, a Screen esconde o conteúdo coberto das tecnologias assistivas e o VoiceOver trata o painel como modal; o foco volta ao elemento anterior depois que a sheet recolhe.

No iOS, o fundo escurecido cobre toda a janela e a superfície do painel chega à borda inferior. O conteúdo fica acima do indicador de início e fora do recorte da câmera em paisagem; os espaçamentos acompanham a rotação com a sheet aberta. Isso também vale dentro de uma Screen com rolagem.

No Android 14 em diante, num app cujo manifest define `android:enableOnBackInvokedCallback="true"`, o painel acompanha o gesto de voltar do sistema antes de confirmar: desce em direção à posição fechada enquanto o dedo avança e volta se o gesto for cancelado. O gesto concluído e a tecla de voltar informam `back`. A ação de acessibilidade Dismiss da alça informa `swipe`, como o arrasto que ela representa. Uma sheet com `dismissible` em `false` não mostra a prévia e continua aberta. Apps criados com `create-mavis` já definem o flag no manifest.

A navegação por Frame do Core respeita o evento de voltar cancelado. Um router que controla o voltar do Android, como o vue-router-ns, consulta um reivindicante primeiro:

```ts
app.use(
  createMavis({
    theme: mavis,
    darkTheme: midnight,
    claimSystemBack: (claimant) => router.claimSystemBack(claimant),
  }),
)
```

Modais com rota e pilha própria continuam sendo um recurso do vue-router-ns; `MSheet` é um componente dentro de uma página.

## Web

O renderizador Web mantém um `<dialog>` modal para conter o foco, tratar Escape/fundo e restaurar o acionador que estava focado. O Jolt move o painel interno, incluindo entrada, interrupção e saída. Com `snapPoints`, o Jolt escurece o fundo à medida que o painel sobe. A folha padrão mantém a transição CSS.

**Disponível desde a Mavis 0.1.0-rc.24, com o Jolt 0.1.0.** No Chromium e no Safari a folha roda sobre a [rolagem nativa](#rolagem-nativa): o navegador move o painel na sua própria thread de composição ou de rolagem, então a folha continua se movendo enquanto a thread principal da página está ocupada. O Firefox, uma folha com o slot `gesture` e o movimento reduzido mantêm os [gestos de ponteiro](#gestos-de-ponteiro) do Jolt. O Mavis escolhe a cada abertura, e o atributo `data-execution` do diálogo informa `scroll` ou `gestures`.

O movimento espacial segue a preferência de movimento reduzido em tempo real; a transição CSS do fundo também é removida nessa preferência. O navegador ainda pode forçar o fechamento de um diálogo não dispensável após Escape repetido; o estado vinculado acompanha.

A barra da alça se estica para os lados enquanto é segurada e volta com uma mola ao soltar, na Web e no NativeScript, então a pegada fica visível antes de o painel se mover. Ela fica parada num Sheet não dispensável e com movimento reduzido. A barra é decoração: nome, ações de teclado e gesto da alça não mudam.

### Rolagem nativa

Enquanto a folha está aberta, o diálogo vira o contêiner de rolagem, e a [rolagem nativa do Jolt](https://jolt.rafaelaugusto.dev/pt-BR/guide/web-native-scrolling#sheet) dá a ele as paradas configuradas e uma posição fechada quando a folha permite dispensa. Arrastos por toque no painel, rodas de mouse e trackpads movem a folha com a inércia e o encaixe do navegador. Arrastos de mouse e caneta são acompanhados por script, porque os navegadores não rolam ao arrastá-los. Chamadas como abrir e fechar iniciam uma rolagem suave que o navegador também executa fora da thread principal.

A folha cresce com o conteúdo que chega ou muda de tamanho no corpo enquanto está aberta, até a posição mais alta; a partir daí o corpo rola. O conteúdo que rola dentro da folha rola primeiro; quando chega ao topo, o gesto seguinte move a folha, porque o navegador mantém um único elemento rolando por gesto. Um arrasto de mouse sobre o conteúdo move a folha e deixa o conteúdo onde estava. As curvas de encaixe e de rolagem suave do navegador assentam o painel, então o tempo varia entre navegadores e em relação à mola dos gestos de ponteiro.

O próprio diálogo deixa de receber ponteiro; o painel e o fundo continuam recebendo. Escape, fundo, botão de fechar, contenção e retorno de foco, `dismissible=false` e os motivos de fechamento funcionam como nos gestos de ponteiro. Um arrasto ou lançamento que dispensa a folha informa `swipe` quando a rolagem assenta.

<video controls playsinline preload="none" src="/media/sheet-native-scrolling-chromium-pt.mp4" aria-label="Gravação no Chromium de uma folha sobre a rolagem nativa, com e sem a thread principal bloqueada"></video>

Chromium 156 headless no macOS, em velocidade original, com toque sintetizado pelo protocolo do DevTools; não é um celular. Um toque abre a folha, um arrasto curto na alça volta ao ponto aberto e um lançamento a dispensa. Depois a página bloqueia a thread principal por 2 s duas vezes: logo depois de a folha começar a abrir e 60 ms depois do início de um lançamento por toque. O relógio do script no topo para durante cada bloqueio enquanto o painel continua se movendo; o fundo e o motivo do fechamento se atualizam quando o bloqueio termina. O relógio e o rótulo são desenhados pelo script de gravação.

<video controls playsinline preload="none" src="/media/sheet-native-scrolling-webkit-pt.mp4" aria-label="Gravação no WebKit de uma folha sobre a rolagem nativa, com e sem a thread principal bloqueada"></video>

WebKit 27.2 headless, o motor do Safari, no macOS, em velocidade original, com mouse e roda do Playwright; não é um celular. Um arrasto de mouse na alça volta ao ponto aberto, o fundo fecha a folha e um giro da roda sobre o painel a dispensa. O último fechamento parte do botão de fechar, e a página então bloqueia a thread principal por 2 s: o painel continua descendo na thread de rolagem do WebKit enquanto o relógio do script está parado. Nesta versão do WebKit a folha chega ao ponto aberto sem o movimento de entrada. O relógio e o rótulo são desenhados pelo script de gravação.

### Gestos de ponteiro

O Firefox não tem animações guiadas por rolagem, então mantém os gestos de ponteiro. Uma folha com o slot `gesture` os mantém em qualquer navegador, porque as [relações entre gestos](/pt-BR/guide/platform-motion#relacoes-entre-gestos) precisam dos reconhecedores do Jolt; suas relações se conectam como antes. Com movimento reduzido a folha também os mantém, então uma soltura salta para o ponto de encaixe em vez de seguir o encaixe do navegador.

Arraste a alça. A posição e a velocidade definem a próxima parada. A dispensa por arraste emite `swipe`. Ao segurar uma folha em movimento, o gesto continua da posição visível. A página para de rolar enquanto a folha está aberta.

A origem da transformação fica fixa no canto superior esquerdo. Mudanças de altura do conteúdo, janela ou viewport visual do teclado cancelam o contato, medem novamente os dois destinos e retomam a intenção atual de abrir/fechar. Zoom por pinça mantém a geometria atual. Essa política limitada evita recalcular a âncora; não oferece transferência de rolagem aninhada nem suporte a ancestrais transformados/com zoom. Uma conclusão antiga não fecha uma apresentação reaberta. O nativo mantém sua própria implementação de geometria e gestos.

### Interrupção do fechamento pelo aplicativo

O aplicativo pode permitir a dispensa e definir `open=false` na mesma atualização do Vue. Quando a folha fecha, o foco volta ao botão que a abriu. Se o documento ficar oculto durante a saída, o Mavis libera o modal imediatamente. Se outro layout assumir o painel e o Jolt perder a capacidade de avisar que a animação terminou, o Mavis conclui o fechamento após uma espera limitada. Se o aplicativo definir `open=true` durante essa espera, a nova apresentação continua aberta e volta a responder aos gestos.

<video controls playsinline preload="none" src="/media/sheet-close-chromium-pt.mp4" aria-label="Demonstração no Chromium do fechamento e da reabertura de uma folha controlada pelo teclado"></video>

Chromium no macOS, com teclado. Confirmar as instruções libera a dispensa e fecha a folha na mesma atualização. Enter abre a folha novamente a partir do botão que recuperou o foco. Ao acionar **Fechar e reabrir**, um segundo layout assume o painel durante a saída. A revisão é retomada, continua aberta e Esc devolve o foco a **Revisar instruções**.

## Desktop

No Mac e no Windows, o MSheet abre dentro da janela, centralizado sobre um fundo escurecido, segura o teclado enquanto está aberto e o devolve ao controle que o abriu; Escape, o fundo e o botão de fechar o fecham com os motivos do contrato. Não há detents: ele ocupa a altura do conteúdo até a janela e rola além disso, `fullscreen` ocupa a janela, e `gesture` e `returnFocus` não têm efeito. Veja [Componentes de desktop](../guide/desktop-components#msheet).

## Limites

- Uma sheet nativa segurada no meio da dispensa volta a abrir e emite `update:open` com `true`.
- Na rolagem nativa da Web, o WebKit encaixa uma rolagem de roda no próximo ponto na sua direção, então um giro curto da roda em direção à posição fechada sobre o painel dispensa a folha; o Chromium volta ao ponto mais próximo. Isso foi observado com eventos de roda do WebKit do Playwright, não com um trackpad físico.
- Na rolagem nativa da Web no WebKit 27.2 do Playwright, a folha aparece no ponto aberto sem o movimento de entrada; o Chromium a faz subir rolando. Fechar e dispensar se movem nos dois.
- Na rolagem nativa da Web no WebKit 27.2 do Playwright, redimensionar a janela enquanto o mouse arrasta a alça pode deixar a folha no ponto fechado e dispensá-la; o Chromium a devolve ao ponto aberto. Como o Jolt documenta, o WebKit no Linux não rola a folha com a roda sobre o painel, porque o diálogo deixa de receber ponteiro; toque, teclado e chamadas continuam movendo a folha.
- Na rolagem nativa da Web, o conteúdo passa a vez para a folha no gesto seguinte, e não no mesmo contato, e arrastos de mouse e caneta continuam na thread principal.

## Exemplo completo

Este arquivo também é executado no catálogo NativeScript e na prévia Web.

<details>
<summary>Ver o código</summary>

<<< @/../examples/catalog/shared/demos/SheetDemo.vue

</details>

## Em contexto

[Nomes acessíveis, foco e verificações com leitores de tela](../guide/accessibility).

[Bottom sheet do Jolt](https://jolt.rafaelaugusto.dev/guide/bottom-sheet) · [Jolt Web · #236](https://github.com/rafaelaugustos/jolt/issues/236)

[Veja as gravações compartilhadas do Kinetic, incluindo Sheet](../showcase/kinetic).

O Mavis alpha.5 com Jolt RC.7 permite overlays dentro de cards animados. Veja os [limites de composição e o fallback estático](../guide/motion-regions#sheets-dentro-de-conteudo-animado).

As integrações experimentais de imagem, ícone, Sheet e Dialog estão descritas em [Imagens e física](../guide/platform-motion). Exigem Jolt RC.11 e estão incluídas no Mavis alpha.8.

## Retorno de foco na Web

**Incluído na alpha.11.** `returnFocus` recebe o ID do elemento ou uma função `(reason: SheetCloseReason) => HTMLElement | null | undefined`. Quando omitido, usa o elemento focado ao abrir. A função roda após o fechamento nativo do dialog; o clique no Safari não precisa focar o acionador antes da abertura.

```vue
<m-button id="tools-trigger" @click="open = true">Ferramentas</m-button>
<m-sheet v-model:open="open" title="Ferramentas" return-focus="tools-trigger">
  <!-- conteúdo -->
</m-sheet>
```

O evento `close` existente informa o pedido de fechamento, não o fim da saída. O retorno espera o evento nativo `close`, ignora eventos antigos após reabertura e não foca destinos removidos, ocultos, desabilitados ou inert. Preserva o foco já colocado em outro controle. Na navegação, use uma função que retorne null quando a aplicação cuidar do foco, ou `returnFocus=false` para desativar o retorno feito pelo Mavis. O navegador ainda pode aplicar seu próprio retorno padrão. A opção é exclusiva da Web; a apresentação de acessibilidade nativa permanece igual.
