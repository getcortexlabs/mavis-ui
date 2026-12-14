---
title: Kanban
---

# Kanban

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="kanban" :height="1000" />

```vue
<MKanban v-model="cards" :columns="columns" label="Studio" :query="query" />
```

| Prop | Type | Default | Contract |
| --- | --- | --- | --- |
| `columns` | readonly KanbanColumn[] | required | ID único, título e limite inteiro positivo opcional. |
| `modelValue` | readonly KanbanCard[] | required | ID único, coluna, título e description/disabled opcionais. Metadados do consumidor são preservados. |
| `query` | string | '' | Filtra título/descrição sem remover cartões ocultos. |
| `animated / draggable / disabled` | boolean | true / true / false | Acomodação Jolt do cartão solto, alça de arraste e bloqueio de edição. |
| `moveLabel / upLabel / downLabel / emptyLabel / fullLabel` | string | English | Rótulos dos controles e estados traduzíveis. |

As colunas empilham em contêineres estreitos e ficam lado a lado a partir de 760px/DIP. Arraste a alça para ordenar ou transferir; setas do teclado na alça, menu e botões de subir/descer oferecem alternativas. Colunas cheias rejeitam entradas, inclusive ao filtrar. Mudanças externas no modelo/filtro cancelam o arraste; atualizações controladas rejeitadas mantêm o modelo original. O quadro aceita 12 colunas e até 500 cartões. Na Web, a janela virtual permite mais cartões. O arraste usa os drop zones do Jolt: só a alça o inicia, então o resto do cartão mantém seus controles e a rolagem por toque. Um vão mostra onde o cartão vai cair, e um cartão solto até 60px/DIP abaixo de uma coluna ainda entra nela. Soltar em qualquer outro lugar, Escape, rolagem, a janela perder o foco ou travar o quadro devolvem o cartão. O arraste usa destinos visíveis: use o menu para colunas distantes. Na Web você pode pegar um cartão enquanto as colunas se movem após o redimensionamento. O ponto da alça sob o ponteiro se mantém durante o arraste e o cartão vai para a coluna sob o ponteiro ao soltar. Para ancestrais transformados pelo aplicativo, use as setas na alça, o menu ou os botões de mover. O título de cada coluna fica ao lado de uma pílula de contagem que pulsa quando a contagem muda e balança enquanto um cartão passa sobre uma coluna cheia. O cartão seguro se inclina no movimento lateral; um cartão que chega ao destino, por arraste, teclado ou menu, dá um pequeno pulo; o vão de destino se abre com um pop; cartões adicionados depois da montagem chegam de cima. Movimento reduzido ou `:animated="false"` mantêm tudo parado. O slot `card` recebe `{ card, column }`; persistência, edição e navegação pertencem ao app.

`update:modelValue` → `KanbanCard[]`; `move` → `{ id, from, to, before }`.

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · 1024 por 720 pixels CSS" src="/media/kanban-drop-web-pt.mp4" style="width:100%;border-radius:16px"></video>

Chromium, mouse real: um cartão reordenado pela alça, movido para outra coluna, recusado por uma coluna no limite, solto logo abaixo de uma coluna curta, e um arraste cancelado com Escape.

O arraste durante a reorganização das colunas na Web requer Jolt **0.1.0-rc.29** neste checkout. Redimensionar a janela do navegador cancela um arraste em andamento. Assim que a janela muda de tamanho, já é possível pegar o cartão enquanto as colunas ainda se movem.

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · 680–1440 CSS px" src="https://media.rafaelaugusto.dev/jolt/layout-drag-mavis-web.mp4" style="width:100%;border-radius:16px"></video>

Vue Web no Chromium com mouse. O quadro encolhe para 680 pixels CSS e volta a 1440. O ponteiro pega Studio website enquanto a coluna Making ainda se move e solta o cartão em Published.

<video controls playsinline preload="none" aria-label="WebKit no macOS · entrada real de mouse" src="https://media.rafaelaugusto.dev/jolt/mavis-grip-webkit.mp4" style="width:100%;border-radius:16px"></video>

WebKit no macOS. O ponto laranja mostra onde o mouse pegou a alça de Studio website. A medição compara a posição da alça imediatamente antes e depois do início do arraste. O ponteiro então leva o cartão até Published.

## Transferência para uma coluna com rolagem

Defina uma altura para a coluna de destino com `{ id: "press", title: "Impressão", scrollHeight: 270 }`. A unidade é o pixel CSS na Web e o DIP no nativo. Segure um cartão junto à borda superior ou inferior da coluna para rolá-la. O marcador de inserção acompanha as linhas que aparecem. A aplicação continua responsável pelos dados, pelos limites e pelos filtros. Ao aceitar a soltura, o quadro emite um `update:modelValue` e um `move` com as chaves da coluna e do próximo cartão. Substituir o modelo, remover a coluna ou cancelar o contato desfaz a prévia.

<video controls playsinline preload="none" aria-label="Simulador iPhone 17 Pro, iOS 26.2" src="/media/kanban-transfer-ios-pt.mp4" style="width:100%;max-height:600px;border-radius:16px"></video>

Simulador iPhone 17 Pro, iOS 26.2. Um toque via XCTest segura a capa na borda enquanto o destino rola. Ao soltar, ela entra antes da página 8.

<video controls playsinline preload="none" aria-label="Emulador Android API 36" src="/media/kanban-transfer-android-pt.mp4" style="width:100%;max-height:600px;border-radius:16px"></video>

Emulador Android API 36. Eventos de toque do Android mantêm a capa parada enquanto a coluna revela outras páginas. Os contadores finais mostram uma atualização do modelo e um movimento.

<video controls playsinline preload="none" aria-label="Chromium com mouse automatizado" src="/media/kanban-transfer-web-pt.mp4" style="width:100%;max-height:600px;border-radius:16px"></video>

Chromium com mouse automatizado. O ponto acompanha o ponteiro. A coluna rola por baixo da capa e a soltura a posiciona antes da página 7.

<<< @/../examples/catalog/shared/demos/KanbanDemo.vue

Na Web, no iOS e no Android, os cartões vizinhos abrem espaço durante o arraste e ocupam a posição nova quando um cartão muda de coluna. O mesmo vale para uma mudança pelo menu ou pelos dados do app. Preserve os IDs dos cartões entre atualizações. Com movimento reduzido, eles assumem a posição final imediatamente.

## Janela virtual por coluna na Web {#window}

Acrescente `:virtual="{ height: 430, estimatedRowHeight: 156, overscan: 3 }"` ao `MKanban`. Cada coluna tem sua própria rolagem. O `scrollHeight` da coluna tem precedência sobre `height`. As alturas são em pixels CSS. A estimativa de um cartão exclui o espaço entre cartões e é substituída pela altura medida. `overscan` inclui cartões extras de cada lado da janela. Mantenha os IDs estáveis.

O filtro, a contagem e os limites continuam considerando o modelo inteiro. Role o destino antes de arrastar. A posição de inserção considera também os cartões fora da janela. As setas revelam o destino do teclado. Os demais backends mantêm o limite de 500 cartões.

<video controls playsinline preload="none" aria-label="Quadro com 2.000 cartões na Web" src="https://media.rafaelaugusto.dev/jolt/mavis-kanban-window-web.mp4" style="width:100%;border-radius:16px"></video>

Chromium no macOS, com mouse e teclado automatizados. Com 2.000 cartões de teste, o ponteiro rola a coluna, transfere um cartão e o filtro reduz o quadro.

## Desktop

Arraste um cartão ou use o menu de mover ou as setas. Os cartões de cada coluna afetada deslizam quando abre espaço, quando outro cartão chega ou quando o app muda a ordem. Com `animated` desativado ou movimento reduzido, a mudança é imediata. Colunas cheias recusam o cartão. Veja [Componentes de desktop](../guide/desktop-components#mkanban).
