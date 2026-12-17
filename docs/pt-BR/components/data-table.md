---
title: DataTable
---

# DataTable

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="data-table" :height="850" />

```vue
<MDataTable
  :items="rows"
  :columns="columns"
  v-model:sort="sort"
  v-model:selected="selected"
  label="Collections"
  selectable
/>
```

| Prop                                  | Type                                     | Default         | Descrição                                                                                    |
| ------------------------------------- | ---------------------------------------- | --------------- | -------------------------------------------------------------------------------------------- |
| `items / itemKey`                     | `readonly object[] / string or function` | `required / id` | Dados da página e identidade estável.                                                        |
| `columns`                             | `readonly DataColumn[]`                  | `required`      | Chave, título, largura, alinhamento e acesso ao valor.                                       |
| `sort / v-model:sort`                 | `DataSort or null`                       | `null`          | Emite ascendente, descendente e sem ordem; o app ordena os dados.                            |
| `selected / v-model:selected`         | `readonly ChoiceValue[]`                 | `[]`            | Chaves selecionadas; preserva seleção fora da página atual.                                  |
| `selectable / rowDisabled / rowLabel` | `boolean / function / function`          | `false / — / —` | Seleção opcional, indisponibilidade por linha e rótulo acessível.                            |
| `disabled / loading`                  | `boolean`                                | `false`         | Bloqueiam edição; loading apresenta indicador.                                               |
| `selectionLabel`                      | `(count) => string`                      | `—`             | Texto com a quantidade de linhas selecionadas, ao lado do título de uma tabela selecionável. |

A tabela recebe os dados da página atual. Ordenação, filtros, requisições e paginação pertencem ao app; use MPagination no slot footer. Os slots cell e cell:chave recebem item, itemKey, column, value e index; actions e empty também estão disponíveis. Web usa tabela HTML com cabeçalhos e aria-sort; no nativo, as colunas têm rolagem horizontal e cada célula mantém o título da coluna. Chaves numéricas e strings são distintas. As células podem virar editáveis coluna a coluna (veja [Edição de células](#edicao-de-celulas)).

As linhas mantêm a identidade, então uma nova ordenação leva cada linha ao seu lugar em vez de redesenhar a tabela. A seta de ordenação gira com uma mola quando a direção muda e surge com um pequeno salto na coluna que acabou de virar a chave; `aria-sort` e o nome do botão mudam na hora. Na Web, o fundo da linha selecionada aparece aos poucos, e a contagem de `selectionLabel` dá um leve pulo a cada mudança. A contagem é texto comum, não uma região viva: os checkboxes já informam cada mudança. Com movimento reduzido, todos os estados continuam e o movimento sai.

<<< @/../examples/catalog/shared/demos/DataTableDemo.vue

## Edição de células

Dê um `editor` à coluna e uma função `commitCell` à tabela. A tabela guarda o rascunho de uma célula por vez, identificado pela chave da linha e pela chave da coluna; as linhas continuam sendo do app. `commitCell` salva o valor, atualiza as linhas e responde o que aconteceu.

<a href="/playground/#/showcase/orders" target="_blank" rel="noopener">Abrir a tela de pedidos editável ↗</a>

<<< @/../examples/catalog/shared/pages/Orders.vue#columns

<<< @/../examples/catalog/shared/pages/Orders.vue#commit

| Editor   | Opções                                  | O rascunho é                                  |
| -------- | --------------------------------------- | --------------------------------------------- |
| `text`   | `multiline`, `maxLength`, `placeholder` | o texto, como foi digitado                    |
| `number` | `min`, `max`, `step`, `locale`          | texto lido como no MNumberInput; vazio é null |
| `choice` | `options` (como no MSelect)             | o valor escolhido; escolher já salva          |

Todo editor também aceita `value(item)` (de onde a edição parte; por padrão, o campo com o nome da chave da coluna, e não o `value` de exibição), `readonly(item)` (a célula daquela linha continua só texto) e `validate(value, item)` (uma mensagem recusa o rascunho antes de chamar `commitCell`).

`commitCell(change)` recebe `item`, `itemKey`, `column`, `value`, `previous` (o que a célula mostrava quando a edição começou), `current` (o que a linha tem agora) e `signal`. Ela devolve, ou resolve para:

| Resultado                         | A tabela                                                                       |
| --------------------------------- | ------------------------------------------------------------------------------ |
| `{ status: 'saved' }`             | fecha o editor e mostra as suas linhas; atualize-as antes de responder         |
| `{ status: 'rejected', message }` | mantém o rascunho num campo inválido, com a mensagem                           |
| `{ status: 'failed', message? }`  | mantém o rascunho e mostra a mensagem (ou `failedLabel`) com Tentar e Cancelar |
| qualquer outra coisa, ou um erro  | conta como falha, nunca como salvo                                             |

### Teclado e toque

| Tecla ou gesto           | Onde                        | O que faz                                                            |
| ------------------------ | --------------------------- | -------------------------------------------------------------------- |
| Enter, Espaço, F2, toque | uma célula editável         | abre o editor                                                        |
| Enter (tecla de retorno) | um campo de texto ou número | salva; o teclado volta para a célula                                 |
| Mod+Enter                | um campo de várias linhas   | salva; Enter quebra a linha                                          |
| Tab, Shift+Tab           | um editor (Web, desktop)    | salva e vai para a célula editável seguinte ou anterior, sem abri-la |
| Esc                      | um editor                   | cancela; com um salvamento em andamento, aborta o `signal`           |

As teclas que um método de entrada está compondo pertencem a ele: Enter e Tab durante a composição não salvam nem mudam de célula. A seleção do texto e as setas dentro do campo continuam como são. Os botões Salvar e Cancelar ficam ao lado do campo, para o ponteiro e para telas de toque.

### O que acontece com o rascunho

- **Uma célula por vez.** Abrir outra célula fecha um editor intocado; um editor com mudanças, com rascunho recusado ou salvando continua aberto, e o teclado volta para ele.
- **Sem salvamento duplicado.** Durante o salvamento o campo fica somente leitura, e Enter, Tab e Salvar não fazem nada.
- **Ordenação e filtro.** O rascunho segue a chave da linha, não a posição. Na Web, o campo mantém o teclado e a seleção do texto depois que a linha muda de lugar.
- **Atualizações de fora.** Quando o valor da célula em edição muda nas suas linhas, um editor intocado acompanha; um rascunho com mudanças fica e mostra `changedLabel: <novo valor>`, e `commitCell` recebe `previous` e `current` para você decidir.
- **Linhas e colunas que saem.** Se a linha sai (filtro, troca de página, exclusão) ou a coluna perde o editor, o rascunho é descartado, o `signal` do salvamento pendente é abortado e a resposta dele é ignorada. O teclado vai para a mesma coluna na linha que ocupou o lugar, ou para a tabela.
- **Cancelar durante o salvamento.** O `signal` é abortado e a tabela espera a sua resposta: `saved` quer dizer que a gravação chegou, então a célula mostra o valor; qualquer outra resposta descarta o rascunho. Cancelar nunca finge desfazer uma gravação que já aconteceu.
- **Desmontagem.** Salvamentos pendentes são abortados e as respostas, ignoradas.
- Seleção, ordenação e paginação não mudam com a edição. Com `disabled` ou `loading`, as células mostram os valores sem o botão de edição, e um editor aberto não salva.

Uma célula editável é um botão com o nome do valor e a descrição de `editLabel`; o editor tem o nome da coluna e da linha (`Total, Pedido 1041`), informa rascunho inválido e fica somente leitura enquanto salva (na Web, a célula fica com `aria-busy`). Uma linha de status ao lado do título diz `savingLabel`, `savedLabel` ou o motivo de o salvamento não ter dado certo (`role="status"` na Web, região viva educada no Android). Colunas sem editor, e tabelas sem nenhuma coluna editável, continuam como antes.

Um sinal de confirmação surge ao lado do valor salvo, e um alerta balança ao lado de um rascunho recusado. O campo e a célula com foco nunca se movem nem mudam de escala, o texto do resultado já está lá antes do movimento, e o movimento reduzido o dispensa.

A edição vale para uma célula por vez. Faixas copiadas, fórmulas e sincronização offline ficam de fora. No iOS e no Android, Tab e Esc de um teclado físico não têm função; a tecla de retorno salva os campos de uma linha e os botões fazem o resto.

Na Web, no iOS e no Android, ao filtrar ou excluir uma linha com chave, as linhas restantes ocupam o espaço. A tabela também anima a troca entre o estado vazio e o de carregamento. Com movimento reduzido, o novo estado aparece imediatamente.

## Janela virtual na Web {#window}

Acrescente `:virtual="{ height: 430, estimatedRowHeight: 60, overscan: 3 }"` ao `MDataTable`. Defina uma altura positiva em pixels CSS e mantenha chaves estáveis. A tabela começa com uma estimativa de 60 px, mede as linhas e mantém três linhas extras de cada lado por padrão. A célula em edição e a linha com foco podem ficar montadas fora da janela para preservar o rascunho e a navegação com Tab.

Com o foco na área de rolagem, pressione **End** uma vez para chegar à última linha, mesmo enquanto a tabela troca as alturas estimadas pelas medidas. **Home** volta à primeira linha. Dentro do editor, essas teclas movem o cursor no texto. **Tab** e **Shift+Tab** param na próxima célula editável na ordem atual das linhas e pulam as de leitura.

O índice dos slots, a posição anunciada ao leitor de tela e a seleção de todos consideram os itens recebidos, inclusive os que estão fora da janela. O app continua responsável por buscar e ordenar os dados. Em outras plataformas, use paginação para conjuntos grandes.

<video controls playsinline preload="none" aria-label="Tabela com 10.000 linhas na Web" src="https://media.rafaelaugusto.dev/jolt/mavis-table-window-web.mp4" style="width:100%;border-radius:16px"></video>

Chromium no macOS, com mouse e teclado automatizados. Com 10.000 linhas de teste, a edição avança com Tab e a rolagem chega à última linha para selecioná-la.

## Desktop

No Mac e no Windows, o cabeçalho fica acima das linhas, que rolam quando a tabela recebe menos altura do que precisa; uma coluna ordenável é um botão nativo, e arrastar a borda de uma coluna muda a largura dela durante a sessão. Numa tabela selecionável, as caixas de seleção das linhas aceitam as setas, Home e End para ir de uma linha a outra, e Espaço ou Enter para selecionar. Todas as linhas ficam montadas (não há janela virtual), e a largura definida no arraste não é informada ao app. Veja [Componentes de desktop](../guide/desktop-components#mdatatable).

Ao filtrar ou excluir uma linha, ela desaparece enquanto as vizinhas ocupam o espaço.

Uma célula editável é um botão nativo, com a dica de edição como tooltip; Return, Espaço, F2 ou um clique abrem um campo nativo no lugar (um `NSTextField` no Mac, um `TextBox` no Windows; uma escolha abre o select de desktop). Return salva um campo de uma linha, Command-Return (Control-Enter no Windows) salva um de várias linhas, Tab e Shift-Tab salvam e vão para a célula editável seguinte ou anterior, e Esc cancela. A janela entrega Tab, Esc e o Return com modificador à tabela antes do campo, então o campo nunca os recebe; no Mac, as teclas que um método de entrada está compondo continuam com ele. O resto do contrato (uma célula por vez, os resultados, nova tentativa, cancelar durante o salvamento, linhas que mudam de lugar ou saem) é o mesmo da Web e do celular.

## Gravações

No exemplo de pedidos, uma célula entra em edição dentro da tabela. Depois de salvar, o valor volta a aparecer na própria linha.

**Web**

<video controls playsinline preload="none" aria-label="Web" src="/media/orders-edit-web-en.mp4" style="width:100%;max-width:900px"></video>

**Simulador iOS**

<video controls playsinline preload="none" aria-label="Simulador iOS" src="/media/orders-edit-ios-en.mp4" style="width:100%;max-width:390px"></video>

**Emulador Android**

<video controls playsinline preload="none" aria-label="Emulador Android" src="/media/orders-edit-android-en.mp4" style="width:100%;max-width:390px"></video>
