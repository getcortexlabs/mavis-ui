import type { ComponentReference } from './reference'

export const interactiveReferences: Record<string, ComponentReference> = {
  'image-viewer': {
    usage:
      '<MImageViewer v-model="photo" v-model:open="open" :images="images" label="Postcards" />',
    properties: [
      {
        name: 'images',
        type: 'readonly ViewerImage[]',
        defaultValue: '—',
        description:
          'Obrigatório. key única, src completo, alt descritivo; thumbnail, caption e aspectRatio opcionais.',
      },
      {
        name: 'modelValue / open',
        type: 'ChoiceValue / boolean',
        defaultValue: 'null / false',
        description: 'Seleção e apresentação controladas. Seleção removida usa a primeira imagem.',
      },
      {
        name: 'maxZoom / disabled',
        type: 'number / boolean',
        defaultValue: '4 / false',
        description: '4 / false. A escala de zoom começa em 1.',
      },
      {
        name: 'closeLabel / previousLabel / nextLabel / zoomInLabel / zoomOutLabel / resetLabel / errorLabel',
        type: 'string',
        defaultValue: '—',
        description: 'Controles e mensagem de falha traduzíveis.',
      },
    ],
    behavior:
      'Abra uma miniatura para acompanhá-la até a galeria. O shared layout do Jolt conecta as duas apresentações; o controlador de zoom cuida de pinça, arraste, toque duplo e fechamento vertical. Botões oferecem zoom, restauração e navegação sem exigir gestos. Ao fechar com zoom, a imagem retorna primeiro à escala de repouso.\n\nNa Web, o dialog modal contém o foco, fecha com Escape e devolve o foco ao acionador. Na escala inicial, setas na imagem trocam fotos. Com zoom, as setas movem a imagem e Escape primeiro restaura o zoom; outro Escape fecha. +/− ajustam o zoom e 0 restaura. No nativo, use dentro de `MScreen`: sua camada controla a apresentação e o botão Voltar do Android. A transição conectada exige imagens na mesma página/janela e tem fallback quando a origem está indisponível, recortada ou não pode ser capturada. Não é uma transição entre rotas ou células recicladas.\n\nOs eventos `update:modelValue`, `update:open`, `close` e `error` preservam o estado na aplicação. Zoom não modifica o arquivo da imagem.\n\nAo arrastar para fechar, o fundo e a barra superior somem junto com o dedo (na Web, os controles de baixo também). Trocar de foto desliza a próxima a partir do lado pedido.',
  },
  'sortable-list': {
    usage:
      '<MSortableList v-model="tracks" itemKey="id" :itemLabel="track => track.title" label="Playlist">\n  <template #default="{ item }"><MText :text="item.title" /></template>\n</MSortableList>',
    properties: [
      {
        name: 'modelValue / itemKey',
        type: 'readonly T[] / keyof T or function',
        defaultValue: 'required / id',
        description: 'Array controlado; chaves únicas e estáveis, padrão id.',
      },
      {
        name: 'itemLabel',
        type: '(item: T) => string',
        defaultValue: '—',
        description: 'Nome acessível da linha; usa a chave quando omitido.',
      },
      {
        name: 'height / disabled',
        type: 'number / boolean',
        defaultValue: '360 / false',
        description: '360 / false. Área rolável com altura limitada.',
      },
      {
        name: 'handleLabel / moveUpLabel / moveDownLabel / emptyLabel',
        type: 'string',
        defaultValue: '—',
        description: 'Controles traduzíveis.',
      },
    ],
    behavior:
      'Arraste pela alça dedicada. O Jolt cuida da elevação, deslocamento dos vizinhos, rolagem nas bordas e cancelamento; a aplicação aceita a ordem pelo `v-model`. Os botões de mover oferecem a mesma operação sem arraste. `reorder` emite `{ key, beforeKey, fromIndex, toIndex }`; identidades inexistentes e movimentos sem mudança não confirmam. O array recebido não é modificado.\n\nO slot padrão recebe `{ item, index, itemKey }`; filhos com estado mantêm sua identidade ao mover. O slot `empty` substitui a mensagem vazia. Mudanças nos dados ou desativação cancelam o gesto. As linhas ficam montadas: use para playlists, prioridades e etapas, não como lista virtualizada ou Kanban entre colunas.\n\nUma linha movida acende onde chega e volta ao normal, seja por arraste, pelos botões de mover ou pelo teclado. Linhas adicionadas depois da primeira renderização brilham uma vez ao chegar, em sequência. O brilho é uma camada decorativa atrás do conteúdo e só muda a opacidade, por isso também aparece com movimento reduzido. No NativeScript, soltar uma linha gera um toque háptico leve.',
  },
  'swipe-actions': {
    usage:
      '<MSwipeActions v-model="side" label="Message" :start="favorites" :end="archive" @action="handleAction">\n  <MText text="Weekend plans" />\n</MSwipeActions>',
    properties: [
      {
        name: 'modelValue',
        type: "'start' | 'end' | null",
        defaultValue: 'null',
        description: 'Lado aberto; padrão null.',
      },
      {
        name: 'start / end',
        type: 'readonly SwipeAction[]',
        defaultValue: '[] / []',
        description:
          'Ações com value única, label visível e icon, disabled e destructive opcionais.',
      },
      {
        name: 'actionWidth / direction',
        type: "number / 'ltr' or 'rtl'",
        defaultValue: '96 / ltr',
        description: '96 / ltr. Largura por ação e direção lógica de leitura.',
      },
      {
        name: 'disabled / actionsLabel / closeLabel',
        type: 'boolean / string / string',
        defaultValue: '—',
        description: 'Desativa a interação e traduz os controles.',
      },
    ],
    behavior:
      'Arraste horizontalmente para revelar ações. O Jolt acompanha o gesto e acomoda a linha; a velocidade de soltura ajuda a escolher o lado. Deslizar nunca executa uma ação automaticamente. O menu Ações expõe todas as opções ao teclado e à navegação assistiva. Escape e Fechar ações retornam ao repouso. `direction="rtl"` inverte os lados lógicos.\n\nO evento `action` entrega a ação selecionada. A aplicação controla arquivamento, exclusão e desfazer; o componente fecha após uma ação. Use uma ou duas ações curtas por lado para preservar espaço em telas estreitas. Mantenha controles horizontais complexos fora da superfície de deslize.\n\nDurante o arraste, cada grupo de ações cresce a partir de uma pose menor e mais clara conforme a linha o descobre. Quando um lado abre, as ações pulsam uma após a outra a partir da borda do card; no NativeScript a linha abre com um toque háptico leve. O texto da linha não é selecionado durante o deslize.',
  },
  'number-flow': {
    usage:
      '<MNumberFlow :value="revenue" label="Revenue" locale="en-US" :format="{ style: \'currency\', currency: \'USD\' }" />',
    properties: [
      {
        name: 'value',
        type: 'number',
        defaultValue: '—',
        description: 'Valor canônico finito, obrigatório.',
      },
      {
        name: 'locale / format',
        type: 'string / NumberFlowFormat',
        defaultValue: 'en-US / decimal',
        description: 'en-US; formatação consistente no servidor e no cliente.',
      },
      {
        name: 'formatValue',
        type: '(value: number) => string',
        defaultValue: '—',
        description: 'Substitui a formatação por localidade.',
      },
      {
        name: 'duration / animated / announce',
        type: 'number / boolean / boolean',
        defaultValue: '650 / true / false',
        description: '650 / true / false. Anúncios educados são opcionais.',
      },
      {
        name: 'direction / bounce',
        type: 'auto | up | down / number',
        defaultValue: 'auto / Jolt',
        description: 'Sentido da rolagem dos dígitos e mola entre 0 e 1.',
      },
      {
        name: 'trend',
        type: 'boolean',
        defaultValue: 'false',
        description:
          'Mostra uma seta decorativa verde ou vermelha com a direção da última mudança.',
      },
      {
        name: 'variant / tone / label',
        type: 'Text variant / tone / string',
        defaultValue: 'title / default / —',
        description: 'Tipografia e nome acessível. Variante padrão title.',
      },
    ],
    behavior:
      'O Jolt faz os dígitos rolarem enquanto o valor formatado atual continua disponível para tecnologias assistivas. Moeda, agrupamento, casas decimais e mudanças rápidas usam a mesma apresentação. O primeiro render SSR/cliente já mostra o valor final, sem contar a partir de zero. Redução de movimento assenta imediatamente. Desativar a animação interrompe o efeito. Com `trend`, uma seta verde ou vermelha surge com um pop a cada mudança, mostrando se o valor subiu ou desceu; ela é decorativa e o nome acessível continua sendo só o valor. Use `formatValue` para um formatador próprio e mantenha a saída determinística no servidor e no cliente.',
  },
  'resizable-panels': {
    usage:
      '<MResizablePanels v-model="split" label="Notebook layout" collapsible>\n  <template #primary><Notes /></template>\n  <template #secondary><Editor /></template>\n</MResizablePanels>',
    properties: [
      {
        name: 'modelValue / min / max',
        type: 'number',
        defaultValue: '40 / 20 / 80',
        description: 'Percentual do primeiro painel: 40 / 20 / 80.',
      },
      {
        name: 'orientation / direction',
        type: "'horizontal' or 'vertical' / 'ltr' or 'rtl'",
        defaultValue: 'horizontal / ltr',
        description: 'horizontal / ltr.',
      },
      {
        name: 'height / step / snap',
        type: 'number / number / readonly number[]',
        defaultValue: '360 / 2 / [25,50,75]',
        description: '360 / 2 / [25,50,75]. Soltar a até 3 pontos percentuais faz o encaixe.',
      },
      {
        name: 'collapsible / disabled',
        type: 'boolean',
        defaultValue: 'false / false',
        description: 'Ambos false; o primeiro painel recolhido usa valor 0.',
      },
      {
        name: 'primaryLabel / secondaryLabel / collapseLabel / expandLabel',
        type: 'string',
        defaultValue: '—',
        description: 'Nomes dos painéis e controles traduzíveis.',
      },
    ],
    behavior:
      'Os slots `primary` e `secondary` continuam montados ao redimensionar, trocar orientação ou recolher. O arraste responde imediatamente; mudanças programáticas, recolhimento e encaixe usam uma mola Jolt. Cada painel tem sua própria rolagem. O modelo controlado permite persistir a preferência na aplicação.\n\nNa Web, o separador tem nome e limites acessíveis. Use setas, Shift+setas e Home/End; Enter alterna o recolhimento. Cancelamento do ponteiro/Escape restaura o valor anterior ao gesto. No nativo, um slider acessível e botões de ajuste complementam o arraste. Redução de movimento altera o layout imediatamente. São dois painéis; composições aninhadas devem manter tamanhos mínimos utilizáveis.\n\nA alça do divisor se alonga ao longo dele e assume a cor primária enquanto é segurada. Cada passo pelo teclado, botão de ajuste e encaixe dá um pequeno empurrão na alça para o lado em que o divisor se move, inclusive nos limites. A alça é decorativa; o valor e o foco do separador não se movem com ela.',
  },
  'image-compare': {
    usage:
      '<MImageCompare v-model="position" :before="original" :after="edited" label="Photo comparison" beforeLabel="Original" afterLabel="Edited" />',
    properties: [
      {
        name: 'before / after',
        type: 'string',
        defaultValue: '—',
        description: 'Fontes de imagem obrigatórias.',
      },
      {
        name: 'label / beforeLabel / afterLabel',
        type: 'string',
        defaultValue: '—',
        description: 'Nome da comparação obrigatório; rótulos padrão Before / After.',
      },
      {
        name: 'modelValue / step',
        type: 'number',
        defaultValue: '50 / 1',
        description: '50 / 1, limitado a 0–100.',
      },
      {
        name: 'aspectRatio / orientation / disabled',
        type: "number / 'horizontal' or 'vertical' / boolean",
        defaultValue: '1.5 / horizontal / false',
        description: '1.5 / horizontal / false.',
      },
      {
        name: 'hint',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Balança o divisor uma vez depois que as duas imagens carregam.',
      },
    ],
    behavior:
      'As imagens mantêm sua geometria completa: o divisor revela um recorte, sem espremer a imagem. Arrastar acompanha o gesto; botões ou mudanças externas do modelo animam a revelação por um valor numérico Jolt. Na Web, o slider aceita setas, Shift+setas, Home/End e PageUp/PageDown. No nativo, um slider acessível complementa o controle sobre a imagem. Cancelar restaura o valor inicial. Para antes/depois, use imagens com a mesma composição; imagens diferentes também permitem comparar alternativas. MImage fornece os estados de carregamento e erro. A alça se alonga enquanto é segurada e, na Web, cada passo do teclado dá um leve empurrão; `hint` balança o divisor uma vez depois que as imagens carregam, sem mudar o valor.',
  },
  'list-detail': {
    usage:
      '<MListDetail v-model:selected="selected" label="Inbox" :height="480">\n  <template #list="{ row, select }">\n    <MListItem v-for="message in messages" :key="message.id" v-bind="row(message.id)" :title="message.subject" interactive @click="select(message.id)" />\n  </template>\n  <template #detail="{ selected }"><Message :id="selected" /></template>\n  <template #empty><MEmptyState title="Pick a message" /></template>\n</MListDetail>',
    properties: [
      {
        name: 'selected',
        type: 'string | number | null',
        defaultValue: 'null',
        description:
          'Chave estável do registro aberto (`v-model:selected`). Nunca o índice: a seleção acompanha o registro quando a lista muda.',
      },
      {
        name: 'label / listLabel / detailLabel / backLabel',
        type: 'string',
        defaultValue: '— / List / Detail / Back',
        description:
          'Nome obrigatório da composição e nomes traduzíveis dos painéis e do botão Voltar.',
      },
      {
        name: 'layout / initialLayout / breakpoint',
        type: "'auto' | 'split' | 'stack' / 'split' | 'stack' / number",
        defaultValue: 'auto / stack / 720',
        description:
          '`auto` mede a largura do próprio contêiner: lado a lado a partir de `breakpoint`, um painel por vez abaixo. `initialLayout` vale até a primeira medida, inclusive no SSR.',
      },
      {
        name: 'listWidth / height / grow / direction',
        type: "number / number / number / 'ltr' | 'rtl'",
        defaultValue: '320 / — / 0 / —',
        description:
          'Largura da lista lado a lado, altura, crescimento e direção (RTL troca os lados).',
      },
      {
        name: 'animated',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Desliza o painel que aparece numa pilha com o Jolt.',
      },
    ],
    events: [
      {
        name: 'update:selected',
        payload: "key | null, 'select' | 'back'",
        description: 'Pede para abrir um registro ou voltar à lista; o pai decide.',
      },
      {
        name: 'layout',
        payload: "'split' | 'stack'",
        description: 'Quando a composição muda de forma.',
      },
    ],
    behavior:
      "O detalhe é uma única árvore nos dois layouts: mudar a largura não remonta o conteúdo, então rascunhos, pedidos em andamento e diálogos abertos continuam com o mesmo dono. O painel escondido fica inerte (sem toque, teclado ou leitor) em vez de sair da tela, e a lista guarda a rolagem pela chave da primeira linha visível.\n\nNuma pilha, o botão Voltar, o voltar do Android e `back()` do slot emitem `update:selected(null, 'back')`; um diálogo ou sheet aberto por cima recebe o voltar primeiro. Para ligar à rota, guarde a chave na URL e deixe o roteador decidir: um guard que recusa mantém o detalhe atual usável.\n\nO foco vai para o título do detalhe ao abrir, para o botão Voltar quando a lista some e volta para a linha de origem pela chave. Espalhe `row(key)` em cada linha para isso. O Jolt desliza o painel que chega; com redução de movimento ele aparece direto.",
  },
}

export const interactiveEnglishReferences: Record<string, ComponentReference> = {
  'image-viewer': {
    usage:
      '<MImageViewer v-model="photo" v-model:open="open" :images="images" label="Postcards" />',
    properties: [
      {
        name: 'images',
        type: 'readonly ViewerImage[]',
        defaultValue: '—',
        description:
          'Required. Unique `key`, full `src`, descriptive `alt`; optional `thumbnail`, `caption`, `aspectRatio`.',
      },
      {
        name: 'modelValue / open',
        type: 'ChoiceValue / boolean',
        defaultValue: 'null / false',
        description:
          'Controlled selection and presentation. Removed selection falls back to the first image.',
      },
      {
        name: 'maxZoom / disabled',
        type: 'number / boolean',
        defaultValue: '4 / false',
        description: '4 / false. Zoom range starts at 1.',
      },
      {
        name: 'closeLabel / previousLabel / nextLabel / zoomInLabel / zoomOutLabel / resetLabel / errorLabel',
        type: 'string',
        defaultValue: '—',
        description: 'Localizable controls and failure message.',
      },
    ],
    behavior:
      'Open a thumbnail to follow it into the viewer. Jolt shared layout connects the two presentations; its zoom controller owns pinch, pan, double tap and vertical dismissal. Buttons provide zoom/reset/navigation without requiring a gesture. At zoom greater than 1, closing first returns to the resting scale. Rapid selection, interrupted closing and unloading release the previous controller.\n\nWeb uses a modal dialog with Escape, contained Tab navigation and return focus. At base scale, arrow keys on the image area change photos. While zoomed, Jolt uses arrows to pan and Escape first resets the zoom; another Escape closes. +/− zoom and 0 resets. Native uses the `MScreen` layer host and handles Android back. Keep the viewer inside an `MScreen` on NativeScript. Images must fit in one page/window for the connected transition; Jolt safely falls back when the source is unavailable, clipped or cannot be captured. No cross-route or recycled-cell return is claimed.\n\n`update:modelValue`, `update:open`, `close` and `error` let the app own state and respond to unavailable images. Source values never change as a side effect of zoom.\n\nDragging to dismiss fades the background and top bar with the finger (on the Web, the bottom controls too). Changing photos slides the next one in from the side you asked for.',
  },
  'sortable-list': {
    usage:
      '<MSortableList v-model="tracks" itemKey="id" :itemLabel="track => track.title" label="Playlist">\n  <template #default="{ item }"><MText :text="item.title" /></template>\n</MSortableList>',
    properties: [
      {
        name: 'modelValue / itemKey',
        type: 'readonly T[] / keyof T or function',
        defaultValue: 'required / id',
        description: 'Controlled array; unique stable keys, default `id`.',
      },
      {
        name: 'itemLabel',
        type: '(item: T) => string',
        defaultValue: '—',
        description: 'Accessible row name; defaults to its key.',
      },
      {
        name: 'height / disabled',
        type: 'number / boolean',
        defaultValue: '360 / false',
        description: '360 / false. Bounded scrolling viewport.',
      },
      {
        name: 'handleLabel / moveUpLabel / moveDownLabel / emptyLabel',
        type: 'string',
        defaultValue: '—',
        description: 'Localizable controls.',
      },
    ],
    behavior:
      "Drag the dedicated handle. Jolt owns lifting, neighboring item placement, edge scrolling and cancellation; the app accepts the new order through `v-model`. Move buttons provide the same operation without dragging. `reorder` emits `{ key, beforeKey, fromIndex, toIndex }` after a valid move. Unknown identities and unchanged moves do not commit. The input array is never mutated.\n\nThe default slot receives `{ item, index, itemKey }`; stateful children stay keyed while moving. An `empty` slot replaces the empty message. Changing data or disabling cancels the current gesture. All rows are mounted: this is intended for editable playlists, priorities and steps, not a virtualized large dataset or cross-column Kanban.\n\nA moved row lights up where it lands and fades back, whether it moved by drag, by the move buttons or by keyboard. Rows added after the first render glow once as they arrive, in sequence. The glow is a decorative layer behind the row's content and only changes opacity, so it also plays with reduced motion. On NativeScript a drop adds a light haptic.",
  },
  'swipe-actions': {
    usage:
      '<MSwipeActions v-model="side" label="Message" :start="favorites" :end="archive" @action="handleAction">\n  <MText text="Weekend plans" />\n</MSwipeActions>',
    properties: [
      {
        name: 'modelValue',
        type: "'start' | 'end' | null",
        defaultValue: 'null',
        description: 'Open side; default `null`.',
      },
      {
        name: 'start / end',
        type: 'readonly SwipeAction[]',
        defaultValue: '[] / []',
        description:
          'Actions with unique `value`, visible `label`, optional `icon`, `disabled`, `destructive`.',
      },
      {
        name: 'actionWidth / direction',
        type: "number / 'ltr' or 'rtl'",
        defaultValue: '96 / ltr',
        description: '96 / ltr. Width per action and logical reading direction.',
      },
      {
        name: 'disabled / actionsLabel / closeLabel',
        type: 'boolean / string / string',
        defaultValue: '—',
        description: 'Disable input and localize controls.',
      },
    ],
    behavior:
      'Drag horizontally to reveal actions. Jolt follows the gesture and settles the row; release velocity contributes to choosing a side. Swiping never executes an action automatically. The Actions menu exposes every action to keyboard and assistive input. Escape and Close actions return the row to rest. Supply `direction="rtl"` to mirror logical start/end.\n\nThe `action` event supplies the selected action. The application owns archiving/deletion and undo; the component closes after an action. Place one or two short actions per side so the row remains usable on narrow screens. Keep complex horizontal controls outside the swipe surface.\n\nWhile dragging, each action group grows from a faint, smaller pose as the row uncovers it. When a side opens, its actions bump one after another from the edge of the card; on NativeScript the row settles open with a light haptic. Text in the row is not selected while swiping.',
  },
  'number-flow': {
    usage:
      '<MNumberFlow :value="revenue" label="Revenue" locale="en-US" :format="{ style: \'currency\', currency: \'USD\' }" />',
    properties: [
      {
        name: 'value',
        type: 'number',
        defaultValue: '—',
        description: 'Required finite canonical value.',
      },
      {
        name: 'locale / format',
        type: 'string / NumberFlowFormat',
        defaultValue: 'en-US / decimal',
        description: 'en-US; consistent server/client formatting.',
      },
      {
        name: 'formatValue',
        type: '(value: number) => string',
        defaultValue: '—',
        description: 'Overrides locale formatting.',
      },
      {
        name: 'duration / animated / announce',
        type: 'number / boolean / boolean',
        defaultValue: '650 / true / false',
        description: '650 / true / false. Polite announcements are opt-in.',
      },
      {
        name: 'direction / bounce',
        type: 'auto | up | down / number',
        defaultValue: 'auto / Jolt',
        description: 'Which way digits roll, and spring bounce from 0 to 1.',
      },
      {
        name: 'trend',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Shows a decorative green or red arrow for the direction of the last change.',
      },
      {
        name: 'variant / tone / label',
        type: 'Text variant / tone / string',
        defaultValue: 'title / default / —',
        description: 'Typography and accessible label. Default variant `title`.',
      },
    ],
    behavior:
      'Jolt rolls the changing digits while the canonical formatted value remains available to assistive technology. Currency, grouping, decimal changes and rapidly replaced values use the same presentation. The first SSR/client paint is the final value, with no entrance from zero. Reduced motion settles immediately. Disabling animation stops the active effect. With `trend`, a green or red arrow pops in on each change to show whether the value went up or down; it is decorative and the accessible name stays the value alone. Use `formatValue` for an application-specific formatter, and keep its output deterministic between server and client.',
  },
  'resizable-panels': {
    usage:
      '<MResizablePanels v-model="split" label="Notebook layout" collapsible>\n  <template #primary><Notes /></template>\n  <template #secondary><Editor /></template>\n</MResizablePanels>',
    properties: [
      {
        name: 'modelValue / min / max',
        type: 'number',
        defaultValue: '40 / 20 / 80',
        description: 'First panel percentage: `40 / 20 / 80`.',
      },
      {
        name: 'orientation / direction',
        type: "'horizontal' or 'vertical' / 'ltr' or 'rtl'",
        defaultValue: 'horizontal / ltr',
        description: 'horizontal / ltr.',
      },
      {
        name: 'height / step / snap',
        type: 'number / number / readonly number[]',
        defaultValue: '360 / 2 / [25,50,75]',
        description: '360 / 2 / [25,50,75]. Release within 3 percentage points snaps.',
      },
      {
        name: 'collapsible / disabled',
        type: 'boolean',
        defaultValue: 'false / false',
        description: 'Both `false`; collapsed first panel uses value `0`.',
      },
      {
        name: 'primaryLabel / secondaryLabel / collapseLabel / expandLabel',
        type: 'string',
        defaultValue: '—',
        description: 'Localizable panel names and controls.',
      },
    ],
    behavior:
      "The primary and secondary slots remain mounted when resizing, switching orientation or collapsing. Dragging updates immediately; programmatic changes, collapse and snap use a Jolt spring. Each panel scrolls independently. The controlled model owns persistence.\n\nWeb exposes a named separator with current bounds. Use arrows, Shift+arrows, Home/End; Enter toggles collapse when enabled. Pointer cancellation/Escape restores the gesture's original value. Native adds an accessible slider and explicit adjustment buttons alongside direct dragging. Reduced motion changes layout immediately. Two panels are supported; nested panel systems must manage their own minimum usable sizes.\n\nThe divider grip stretches along the divider and takes the primary color while it is held. Each keyboard step, adjustment button and snap nudges the grip toward the side the divider moves to, including at the limits. The grip is decorative; the separator's value and focus never move with it.",
  },
  'image-compare': {
    usage:
      '<MImageCompare v-model="position" :before="original" :after="edited" label="Photo comparison" beforeLabel="Original" afterLabel="Edited" />',
    properties: [
      {
        name: 'before / after',
        type: 'string',
        defaultValue: '—',
        description: 'Required image sources.',
      },
      {
        name: 'label / beforeLabel / afterLabel',
        type: 'string',
        defaultValue: '—',
        description: 'Required comparison name; default side labels `Before / After`.',
      },
      {
        name: 'modelValue / step',
        type: 'number',
        defaultValue: '50 / 1',
        description: '50 / 1, clamped to 0–100.',
      },
      {
        name: 'aspectRatio / orientation / disabled',
        type: "number / 'horizontal' or 'vertical' / boolean",
        defaultValue: '1.5 / horizontal / false',
        description: '1.5 / horizontal / false.',
      },
      {
        name: 'hint',
        type: 'boolean',
        defaultValue: 'false',
        description: 'Sways the divider once after both images load.',
      },
    ],
    behavior:
      'Both images keep their full geometry: the divider reveals a clipped image instead of squeezing it. Direct dragging follows input; buttons or external model changes animate the reveal through a Jolt numeric value. The Web slider supports arrows, Shift+arrows, Home/End and PageUp/PageDown. Native provides an accessible slider in addition to the on-image handle. Cancellation restores the starting value. Use images with matching composition for before/after comparisons; different images work for comparing alternatives. Image loading/error placeholders come from MImage. The handle stretches while held and, on the Web, each keyboard step nudges it; `hint` sways the divider once after both images load, without changing the value.',
  },
  'list-detail': {
    usage:
      '<MListDetail v-model:selected="selected" label="Inbox" :height="480">\n  <template #list="{ row, select }">\n    <MListItem v-for="message in messages" :key="message.id" v-bind="row(message.id)" :title="message.subject" interactive @click="select(message.id)" />\n  </template>\n  <template #detail="{ selected }"><Message :id="selected" /></template>\n  <template #empty><MEmptyState title="Pick a message" /></template>\n</MListDetail>',
    properties: [
      {
        name: 'selected',
        type: 'string | number | null',
        defaultValue: 'null',
        description:
          'Stable key of the open record (`v-model:selected`). Never an index: the selection follows the record when the list changes.',
      },
      {
        name: 'label / listLabel / detailLabel / backLabel',
        type: 'string',
        defaultValue: '— / List / Detail / Back',
        description:
          'Required name of the composition and translatable names of the panes and the Back button.',
      },
      {
        name: 'layout / initialLayout / breakpoint',
        type: "'auto' | 'split' | 'stack' / 'split' | 'stack' / number",
        defaultValue: 'auto / stack / 720',
        description:
          '`auto` measures its own container: side by side from `breakpoint`, one pane at a time below it. `initialLayout` holds until the first measurement, SSR included.',
      },
      {
        name: 'listWidth / height / grow / direction',
        type: "number / number / number / 'ltr' | 'rtl'",
        defaultValue: '320 / — / 0 / —',
        description: 'List width side by side, height, growth and direction (RTL swaps the sides).',
      },
      {
        name: 'animated',
        type: 'boolean',
        defaultValue: 'true',
        description: 'Slides the pane a stack turns to in with Jolt.',
      },
    ],
    events: [
      {
        name: 'update:selected',
        payload: "key | null, 'select' | 'back'",
        description: 'Asks to open a record or to go back to the list; the parent decides.',
      },
      {
        name: 'layout',
        payload: "'split' | 'stack'",
        description: 'When the composition changes shape.',
      },
    ],
    behavior:
      "The detail is one tree in both layouts: a width change never remounts it, so drafts, requests in flight and open dialogs keep the same owner. The hidden pane stays laid out and inert (no touch, keyboard or screen reader) instead of leaving, and the list keeps its scroll position by the key of its first visible row.\n\nIn a stack, the Back button, Android back and the slot's `back()` emit `update:selected(null, 'back')`; a dialog or sheet open above gets the back press first. To tie it to a route, keep the key in the URL and let the router decide: a guard that refuses keeps the current detail usable.\n\nFocus moves to the detail heading when it opens, to Back when the list hides, and back to the row it came from by key. Spread `row(key)` on each row for that. Jolt slides the arriving pane in; with reduced motion it simply appears.",
  },
}
