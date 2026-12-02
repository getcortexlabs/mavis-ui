---
title: Pagination
description: Navegação controlada de páginas para resultados pequenos ou grandes.
---

# Pagination

Navegação controlada de páginas para resultados pequenos ou grandes.

::: info Disponível na alpha.5
Disponível no Mavis alpha.5.
:::

<ComponentPreview component="pagination" :height="900" />

| Prop | Tipo | Padrão | Uso |
| --- | --- | --- | --- |
| `modelValue` | `number` | `1` | Página começando em 1. |
| `total` | `number` | obrigatório | Quantidade inteira segura e não negativa. |
| `pageSize` | `number` | `20` | Tamanho inteiro seguro e positivo. |
| `siblingCount` | `0 \| 1 \| 2` | `1` | Vizinhas ao redor da página atual. |
| `loading / disabled` | `boolean` | `false` | Impede pedidos de mudança. |
| `label` | `string` | `Result pages` | Nome da navegação. |

`update:modelValue(page)` pede outra página válida. Anterior/próxima são desabilitadas nos limites. Uma coleção vazia mantém a página 1 do pai sem inventar páginas numeradas. A quantidade de controles é limitada independentemente do total, com reticências inertes. Na Web, a página selecionada recebe `aria-current="page"`.

Se um filtro ou exclusão invalidar a página do pai, o controle mostra `invalidPageLabel` e deixa a aplicação decidir como recuperar; não altera seleção durante o render. `pagination(total, pageSize, page)` e `pageCount(total, pageSize)` expõem os mesmos cálculos neutros.

Traduza `previousLabel`, `nextLabel`, `pageLabel`, `currentLabel`, `emptyLabel` e `invalidPageLabel`. A aplicação controla carregamento, anúncios dos resultados, cancelamento, erro/repetição e sincronização com rota/query. Mantenha controles e resultados montados durante pedidos para preservar foco. A receita usa dados locais, volta à página 1 ao filtrar e verifica identidade da requisição contra respostas antigas. Paginação por cursor tem outro contrato e não é inferida a partir do total.

Uma pequena barra embaixo da página atual a destaca. Quando o pai aceita uma nova página, a barra viaja da página anterior até a nova, atravessando linhas quando o controle quebra. Na Web, os botões podem deslizar quando a janela de páginas muda e o foco está fora da paginação. Ao receber foco, a paginação encerra esse movimento imediatamente. No NativeScript os botões assumem suas posições de imediato, inclusive quando o sistema gerencia o foco do teclado ou de acessibilidade. Nas duas plataformas a barra decorativa pode se mover até a nova página atual. A barra é decorativa e fica fora das tecnologias assistivas; a página atual continua anunciada por `aria-current` na Web e por `currentLabel` no nativo. Com movimento reduzido, ela vai direto ao lugar.

`statusText` recebe o anúncio educado dos resultados, definido pela aplicação, como página carregada e quantidade. Os rótulos continuam disponíveis durante o carregamento. Se a plataforma mover o foco ao desabilitar um botão, a paginação pode restaurá-lo à página atual ao concluir a solicitação. Mover o foco para outro controle durante a espera tem prioridade.

<video controls playsinline preload="none" aria-label="Chromium · Teclado" src="/media/pagination-focus-web-pt.mp4" style="width:100%;border-radius:16px"></video>

Chromium no macOS. Tab leva o foco às páginas 2 e 5. Enter seleciona cada página. Quando a janela de páginas muda, a página 5 mantém o contorno de foco e a barra termina embaixo dela.

<video controls playsinline preload="none" aria-label="Simulador iOS · Paginação" src="/media/pagination-ios-pt.mp4" style="width:100%;border-radius:16px"></video>

Simulador de iPhone. A ação nativa passa da página 2 à página 5. O botão assume a nova posição sem deslizar. O UIKit não concedeu foco de teclado nesta configuração do simulador.

<video controls playsinline preload="none" aria-label="Emulador Android · Paginação" src="/media/pagination-android-pt.mp4" style="width:100%;border-radius:16px"></video>

Emulador Android. A página 5 tem foco de teclado na ativação e volta a tê-lo ao concluir a solicitação. A linha atualiza os botões imediatamente enquanto o marcador indica a seleção.

<<< @/../examples/catalog/shared/demos/PaginationDemo.vue

## Desktop

No desktop, as páginas e as ações de anterior e próxima são botões nativos, `statusText` é anunciado, e uma página que tinha o teclado e saiu passa o teclado para a página atual quando o pedido termina. Veja [Componentes de desktop](../guide/desktop-components#mpagination).
