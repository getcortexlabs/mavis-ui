---
title: Componentes de desktop
description: Os componentes da Mavis que rodam nos hosts NativeScript de Mac e Windows, como são dispostos e desenhados e as propriedades que cada um aceita.
outline: [2, 3]
---

# Componentes de desktop

O `@getcortexlabs/mavis-desktop` desenha os componentes da Mavis com views nativas: AppKit no Mac e XAML no Windows. Uma tela compartilhada importa os componentes de `#mavis`, o mesmo alias dos hosts Web e mobile, então o arquivo não é reescrito para o desktop.

::: info Disponibilidade
O pacote é publicado a partir da Mavis 0.1.0-rc.19 e é experimental. Os hosts gerados pelo `@getcortexlabs/create-mavis@0.1.0-rc.18` ou anterior levam uma cópia própria de um conjunto anterior, menor, com doze componentes.
:::

O [guia de desktop](./native-desktop) trata de criar, executar e empacotar um host. Esta página trata do que uma tela pode usar quando roda nele.

## O que existe

MScreen, MColumn, MRow, MBox, MGrid, MText, MSpan, MIcon, MInput, MReveal, MButton, MLink, MCard, MAlert, MEmptyState, MThemeProvider, MStack, MSeparator, MPlatform, MMasonry, MResizablePanels, MListDetail, MVirtualList, MCollapsibleHeader, MRefreshControl, MImage, MAvatar, MAvatarGroup, MImageViewer, MImageCompare, MImageCropper, MCarousel, MBadge, MChip, MProgress, MSkeleton, MToast, MTooltip, MNotificationCenter, MSheet, MDialog, MPopover, MMenu, MCommandPalette, MTour, MTourTarget, MSpeedDial, MCheckbox, MSwitch, MRadioGroup, MSegmentedControl, MSlider, MRangeSlider, MNumberInput, MRating, MPinInput, MFormGroup, MFormErrors, MSelect, MMultiSelect, MCombobox, MTreeSelect, MTagInput, MSearchBar, MColorPicker, MFilePicker, MComposer, MTransferList, MAppBar, MTabBar, MTabs, MNavigationRail, MBreadcrumb, MPagination, MSteps, MListItem, MAccordion, MTimeline, MDataTable, MTreeView, MKanban, MSortableList, MSwipeActions, MSwipeDeck, MCalendar, MDatePicker, MDateRangePicker, MTimePicker, MScheduler, MChart, MDonutChart, MSparkline, MHeatmap, MGauge, MAnimatedText, MNumberFlow, MMarquee, MConfetti, MParticleField e MGradientBackground. Um componente da Mavis fora dessa lista ainda não tem implementação de desktop; o [índice de paridade](https://github.com/getcortexlabs/mavis-ui/issues/461) acompanha o restante por família.

Os componentes são escritos uma vez para os dois sistemas. Cada host fornece algumas primitivas nativas (uma view, uma view com rolagem, um controle pressionável, texto, um editor de texto, um indicador de progresso, uma imagem e uma forma vetorial), e os componentes são montados a partir delas. O que abre acima da tela, como um aviso, uma dica ou um visualizador de imagens, é desenhado dentro da janela e fica com o teclado enquanto está aberto. O layout é calculado por um único motor, então uma linha, uma coluna ou uma grade têm os mesmos quadros no Mac e no Windows.

## Layout

Linhas, colunas, caixas e grades seguem as regras dos [renderizadores Web e mobile](./layout):

- Uma coluna estica os filhos na largura e mantém a altura natural de cada um. Uma linha dimensiona cada filho pelo conteúdo; ela não divide a largura em partes iguais.
- `gap`, `padding`, `paddingX`, `paddingY`, `justify`, `align`, `wrap`, `grow`, `shrink`, `width` e `height` têm o mesmo significado dos outros hosts. Tokens de espaço e números são aceitos; a largura pode ser uma porcentagem.
- O texto quebra na largura que recebe. Numa linha, dê ao texto `width="0"` e `grow` (ou `shrink`) para ele ocupar o espaço restante e quebrar.
- O MBox sobrepõe os filhos. Uma camada sem tamanho preenche a caixa; uma camada com tamanho fica no canto superior esquerdo.
- O MGrid usa `columns`, `minColumnWidth` ou os dois. Um filho pode ocupar mais de uma coluna com `columnSpan`.
- O MListDetail mede a própria largura: lista e detalhe lado a lado a partir de `breakpoint`, um painel com o botão Voltar abaixo dele. O detalhe mantém as views na mudança, o painel escondido sai da ordem do teclado, o Voltar recebe o teclado quando a lista some e o devolve à linha de onde ele veio.
- O MScreen com `scroll` rola na vertical; `scrollAxis="horizontal"` rola para os lados. O slot `overlay` fica acima do conteúdo e não recebe o ponteiro.

A janela pode ser redimensionada à vontade. O layout roda de novo para a nova largura e as views nativas mantêm a identidade, então um editor com foco conserva o texto e a seleção.

### MVirtualList

Só as linhas visíveis, mais o `overscan`, existem como views nativas, identificadas pela chave do item. Com `rowHeight` fixo, cada linha é recortada nessa altura. Com `rowHeight="auto"` e um `estimatedRowHeight`, a linha fica com a altura que o layout dá ao seu conteúdo na largura da lista, e essa altura fica guardada pela chave. Inserir, remover ou reordenar linhas acima da que você está lendo, uma linha acima dela crescer ou uma nova largura da janela mantêm essa linha e o deslocamento dela no lugar; enquanto você rola, as alturas novas movem as linhas e a posição de rolagem é corrigida quando você para. `scrollToKey(key, { align })` chega a uma linha que nunca apareceu e a deixa no início (`start`), no centro (`center`) ou no fim (`end`) depois que as vizinhas são medidas. `animated` e `motionScroll` são aceitos e ainda não têm efeito.

## Atributos só do desktop

| Atributo     | Em       | O que faz                                                                                 | Por que só aqui                                                                                                                                   |
| ------------ | -------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shortcut`   | MButton  | `mod+s`, `mod+shift+k`, `f5`, `enter`. `mod` é Command no Mac e Control no Windows.       | Celular não tem teclado para recebê-lo, e na Web um ouvinte de teclas na página toda disputaria com o navegador e os atalhos da própria página.   |
| `selectable` | MText    | Permite selecionar e copiar o texto com o ponteiro.                                       | Texto na Web já é selecionável, e o rótulo do iOS não seleciona texto sem virar uma view de texto.                                                |
| `testId`     | qualquer | Um identificador para uma verificação achar a view nativa quando o elemento não tem `id`. | `id` já identifica um elemento nos três hosts; a Web e o NativeScript têm seus próprios atributos de teste (`data-testid`, `testID`) no elemento. |

`maxLines` no MText, `columnSpan` num filho do MGrid e `@escape` no MInput começaram aqui e agora fazem parte do contrato compartilhado: veja [Text](../components/text), [Grid](../components/grid) e [Input](../components/input).

## Uma tela para Web, mobile e desktop

Uma tela escrita com componentes da Mavis e as propriedades deles roda em todos os hosts como está. Esta não tem elemento, classe nem estilo próprios, e cada host a desenha com os seus controles: HTML no navegador, views NativeScript no celular, AppKit e XAML aqui.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { MScreen, MColumn, MRow, MText, MInput, MButton, MCard } from '#mavis'

const name = ref('')
const guests = ref<string[]>([])
function add() {
  if (!name.value.trim()) return
  guests.value.push(name.value.trim())
  name.value = ''
}
</script>

<template>
  <MScreen scroll>
    <MColumn padding="lg" gap="md">
      <MText variant="title" as="h1">Convidados</MText>
      <MRow gap="sm" align="end">
        <MInput v-model="name" label="Nome" :grow="1" :width="0" @submit="add" />
        <MButton text="Adicionar" icon="plus" :disabled="!name.trim()" @click="add" />
      </MRow>
      <MCard v-for="guest in guests" :key="guest" padding="md" elevation="sm">
        <MText>{{ guest }}</MText>
      </MCard>
    </MColumn>
  </MScreen>
</template>
```

`#mavis` resolve para o renderizador do app que empacota o arquivo: `@getcortexlabs/mavis-web`, `@getcortexlabs/mavis/vue` ou `@getcortexlabs/mavis-desktop`. Para criar todos de uma vez: `create-mavis meu-app --targets web,native,macos,windows`.

## Estilos, classes e HTML num arquivo compartilhado

Não há motor de CSS no desktop. A decisão para o que um arquivo compartilhado já carrega é esta:

| No arquivo                                 | No desktop                         | O que as verificações informam                                                                         |
| ------------------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Propriedades de componente, tokens do tema | Aplicados                          | Nada                                                                                                   |
| `class`, `:class`, `data-*`                | Ignorados                          | Uma nota com a contagem; não bloqueia o host                                                           |
| Bloco `<style>`                            | Não é aplicado                     | Uma nota com as propriedades que substituem as declarações                                             |
| `style` e `:style` inline                  | Recusados                          | Um achado com as propriedades que dizem a mesma coisa                                                  |
| Elementos HTML                             | Recusados: não há controle desktop | Um achado que diz qual componente da Mavis usar                                                        |
| Componente fora da lista acima             | Recusado até ser renderizado       | Um achado; o [índice](https://github.com/getcortexlabs/mavis-ui/issues/461) diz em qual issue ele está |

Assim, uma tela estilizada para a Web mantém as classes e o bloco `<style>` e ainda abre no desktop, onde recebe a aparência do tema. Um estilo inline ou um elemento HTML interrompe a adoção, porque ignorar qualquer um dos dois mudaria o layout da tela, e não só a pintura.

As declarações que têm substituto direto:

| CSS                                               | Escreva no lugar                              |
| ------------------------------------------------- | --------------------------------------------- |
| `padding`, `padding-inline`, `padding-block`      | `padding`, `paddingX`, `paddingY`             |
| `gap`                                             | `gap`                                         |
| `display: flex`, `flex-direction`                 | MRow ou MColumn                               |
| `justify-content`, `align-items`, `flex-wrap`     | `justify`, `align`, `wrap`                    |
| `flex-grow`, `flex-shrink`, `width`, `height`     | `grow`, `shrink`, `width`, `height`           |
| `grid-template-columns`, `grid-column`            | `columns` ou `minColumnWidth`, `columnSpan`   |
| `background-color`, `border-radius`               | `backgroundColor`, `radius`                   |
| `border-width`, `border-color`                    | `borderWidth`, `borderColor` no MBox          |
| `box-shadow`                                      | `elevation` no MCard                          |
| `color`, `font-size`, `font-weight`, `text-align` | `tone`, `variant`, `weight`, `align` no MText |
| `-webkit-line-clamp`, `user-select`               | `maxLines`, `selectable` no MText             |

O que sobrar vai para o tema (`defineTheme`) ou continua na classe, como um refinamento só da Web.

O `create-mavis --check-portability` informa os mesmos casos para uma pasta compartilhada inteira, cada um com o substituto, para um arquivo poder migrar um passo de cada vez. O `create-mavis --add-macos` informa os casos da entrada e do que ela importa.

Duas regras valem em tempo de execução:

- Propriedades que só fazem sentido em outro lugar são aceitas e não fazem nada: atributos de formulário (`name`, `form`, `type` no botão), dicas do teclado virtual (`inputmode`, `returnKey`, `autocapitalize`, `dismissKeyboard`), `target` e `rel`. As tabelas abaixo marcam cada uma.
- Um atributo que o componente não tem interrompe a tela com um erro que cita o componente e o atributo, em vez de ser descartado em silêncio.

## Temas e aparência

O host instala os mesmos objetos de tema dos outros renderizadores:

```ts
app.use(createMavis({ host, theme: mavis, darkTheme: midnight }))
```

`appearance` tem `system` como padrão: o app segue o sistema operacional e troca enquanto está aberto. `useMavisTheme()` e `MThemeProvider` funcionam como na Web, inclusive um tema local para parte de uma tela. Cores, tipografia (família, tamanho, peso, altura de linha, espaçamento entre letras), tamanhos de controle, raios e os tokens de componente `button`, `input` e `card` são lidos do tema. A elevação do card vira sombra no Mac; por enquanto o Windows desenha a borda sem a sombra ([#478](https://github.com/getcortexlabs/mavis-ui/issues/478)).

Um tema feito com `defineTheme` é instalado do mesmo jeito, e o app fica sabendo quando o sistema ou a escolha dele muda: os valores que `useMavisTheme()` devolve são reativos.

```ts
const brand = defineTheme({ name: 'brand', colors: { primary: '#0055AA' }, radius: { md: 9 } })
const brandNight = defineTheme({ name: 'brand-night', appearance: 'dark' })
app.use(createMavis({ host, theme: brand, darkTheme: brandNight }))

// Num componente:
const { theme, appearance, systemAppearance, setAppearance } = useMavisTheme()
watch(systemAppearance, (next) => console.log('o sistema agora está em', next))
setAppearance('dark') // 'light', 'dark' ou 'system' para voltar a seguir o sistema
```

Uma família de fonte escrita por plataforma também pode citar o desktop: `{ web, ios, android, macos, windows }`. Sem `macos`, o Mac usa o nome de `ios`; sem `windows`, o Windows usa a fonte do sistema. Veja [Tipografia](./typography#carregamento-de-fontes-e-unidades).

`useMavisPlatform()` informa `macos` no host do Mac e `windows` no Windows; `isDesktop` vale true nos dois, e `MPlatform only="desktop"` atende os dois sistemas.

## Navegação e comandos

`createDesktopNavigation(host, router, opções)` envolve um Vue Router para `createMavis({ navigation })`. A janela recebe o `meta.title` da rota (ou `opções.title(rota)`), o título de um MAppBar ou de `useWindowTitle(título)` quando houver um na tela, e `opções.name` nos outros casos. Voltar e Avançar são Command-[ e Command-] num menu Navegar no Mac e Alt com as setas no Windows; `history: false` desliga os dois.

`useDesktopCommands(menu, comandos)` declara comandos enquanto um componente está montado; `addDesktopCommands(host, menu, comandos)` faz o mesmo a partir da entrada do host e devolve `{ update, remove }`. Um comando é `{ label, shortcut?, disabled?, action }`. No Mac os comandos entram na barra de menus; o Windows não tem barra de menus neste host e chega a eles pelos atalhos. Um atalho que os dois hosts não conseguem ler, ou repetido, gera erro.

`useSharedNavigation().navigate()` executa a rota e resolve `{ status: 'unavailable', reason: 'unsupported' }`, como a Web faz sem suporte: não há voo de elemento compartilhado no desktop.

## Movimento

O MReveal e uma [superfície de movimento](./motion) declarada em MBox, MText, MIcon, MButton ou MCard rodam pelos drivers de desktop do Jolt: Core Animation no Mac e storyboards XAML no Windows. Uma superfície anima opacidade, translação, escala e rotação no plano. Com a redução de movimento ligada no sistema, a mudança assenta de uma vez.

Desde o Jolt 0.1.0-rc.19 os drivers escalam e giram em torno do centro do elemento, tocam molas que partem do valor apresentado e da velocidade, e movem várias propriedades num só controle. Botões e cards interativos diminuem enquanto pressionados e voltam com mola, pelos tokens de pressão do tema; um controle cuja `motionSurface` pertence ao app esmaece no lugar disso, para a pressão não brigar com o movimento do app. As barras de progresso e do toast crescem a partir da borda inicial.

### Regiões

Uma [região de movimento](./motion-regions) declarada com `motionRegion` em MScreen, MColumn, MRow, MBox, MGrid ou MStack fica disponível no desktop, então o código compartilhado que espera `region.onAvailable` ou `whenMotionAvailable` passa a rodar lá. A Mavis calcula o layout da janela e sabe onde cada filho estava e onde está, e a região toca pelos mesmos drivers:

- **`animateLayout(change, options)`.** Depois da mudança síncrona, os filhos diretos com chave deslizam do quadro anterior para o novo. Com `size: 'scale'`, o padrão, um filho que mudou de tamanho parte do tamanho anterior, em torno do centro; com `size: false`, ele mantém a borda de cima e assume o novo tamanho na hora. Filhos novos aparecem com fade (`enter`, ligado por padrão). Com `exit`, um filho removido fica onde estava, fora do layout, sem receber ponteiro, teclado nem leitor de tela, e some ou se desloca antes de a view ser liberada; `maxSnapshotPixels` limita a área, em pontos, que sai ao mesmo tempo, e o que passar disso sai na hora. Uma mudança que interrompe um deslize parte da pose que o driver está mostrando.
- **`viewportEnter(surfaces, options)`.** As superfícies declaradas com `motionSurface` dentro da região entram quando o quadro delas aparece na janela, recortado pelas views de rolagem ao redor. O host avalia isso depois de cada layout e sempre que um MScreen com `scroll` rola. Os padrões são os mesmos dos outros renderizadores: `frames` `{ opacity: [0, 1], y: [20, 0] }`, 450 ms e `stagger` de 70 ms. Superfícies que aparecem juntas entram uma depois da outra, na ordem do grupo; uma que entra sozinha pela rolagem aparece na hora. `once`, `threshold`, `margin`, `disabled`, `update`, `refresh`, `pending` e `completed` funcionam como nos outros hosts, e `execution` é `native-layout`. Uma view de rolagem que não seja o MScreen ainda não avisa quando rola: chame `refresh()` depois de movê-la. `root` precisa de uma origem de rolagem (`motionScroll`), que ainda não tem driver de desktop.
- **`sequence`, `timeline` e `states`.** Um passo cujo início já é conhecido vai para o driver na hora, com esse atraso; um passo que vem depois de uma mola sem duração, ou de uma reprodução, começa quando ela chega. Uma view de um passo posterior já assume o primeiro quadro-chave. Uma timeline pausa e retoma, e sabe sua duração quando todos os passos sabem. Os estados nomeados movem cada alvo com a própria transição, e uma superfície conectada assume o estado atual.
- **O que fica parado.** `sharedLayout` executa a mudança e resolve `{ status: 'unavailable', reason: 'unsupported-target' }`; `seekableTimeline` coloca cada trilha no último quadro-chave e não navega no tempo; `physicsWorld` fica pausado, com os corpos onde foram declarados; `onKeyboard` informa que não há teclado; `scrollHeader` fica expandido, e `reorder` não move nada, mas `moveUp`, `moveDown` e `move` ainda confirmam a mudança; `diagnostics` responde `lifecycle-only`.

Com a redução de movimento ligada, nenhuma entrada toca e a mudança de layout é aplicada de uma vez. Ainda não há entrada de ponteiro nem motor contínuo no desktop, então o mesmo setup roda e fica em repouso: `pointerFollow` informa `available: false` e `execution: 'static'`, com `x` e `y` no repouso e `presence` em 0, e chama `onAvailabilityChange(false)`. Um `motionValue` pode ser lido e alterado, um `springValue` assume a origem na hora, mapeamentos e operações escalares são lidos da origem, e `animateValue` vai direto para o último quadro-chave. `bind` posiciona a view na hora sempre que um valor ligado muda, para opacidade, translação, escala e rotação; as outras propriedades ligadas, cores incluídas, ficam como estão. O movimento de layout que os componentes prontos declaram para as próprias partes continua parado no desktop por enquanto.

Movimento ligado à rolagem, voos de navegação compartilhada e reordenação retida ainda não têm driver de desktop. As propriedades são aceitas para a tela continuar sendo um arquivo só; a [#472](https://github.com/getcortexlabs/mavis-ui/issues/472) acompanha esse trabalho.

## Contrato por componente

As tabelas vêm de `desktopComponents` em `@getcortexlabs/mavis-desktop/contract`, a descrição que os componentes, a verificação de adoção e o `create-mavis --capabilities --json` leem. As observações vêm do contrato e estão em inglês.

<DesktopContract locale="pt" />

## Verificar uma tela antes de rodar

```sh
create-mavis --add-macos --entry src/shared/Home.vue          # prévia, não grava nada
create-mavis --capabilities --json                            # o contrato como dados
```

A prévia lê a entrada e os arquivos que ela importa e informa componentes, propriedades, slots e imports que o desktop não tem, agrupados por arquivo, com as linhas. Uma propriedade recusada vem com o motivo. Veja [Adicionar um host desktop](./native-desktop#adicionar-um-host-desktop).
