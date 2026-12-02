---
title: Componentes de desktop
description: Os componentes da Mavis que rodam nos hosts NativeScript de Mac e Windows, como são dispostos e desenhados e as propriedades que cada um aceita.
outline: [2, 3]
---

# Componentes de desktop

O `@getcortexlabs/mavis-desktop` desenha os componentes da Mavis com views nativas: AppKit no Mac e XAML no Windows. Uma tela compartilhada importa os componentes de `#mavis`, o mesmo alias dos hosts Web e mobile, então o arquivo não é reescrito para o desktop.

::: info Disponibilidade
O pacote faz parte da próxima versão e ainda está em desenvolvimento. Os hosts gerados pelo `@getcortexlabs/create-mavis@0.1.0-rc.18` levam uma cópia própria de um conjunto anterior, menor, com doze componentes.
:::

O [guia de desktop](./native-desktop) trata de criar, executar e empacotar um host. Esta página trata do que uma tela pode usar quando roda nele.

## O que existe

MScreen, MColumn, MRow, MBox, MGrid, MText, MSpan, MIcon, MInput, MReveal, MButton, MLink, MCard, MAlert, MEmptyState e MThemeProvider. Um componente da Mavis fora dessa lista ainda não tem implementação de desktop; o [índice de paridade](https://github.com/getcortexlabs/mavis-ui/issues/461) acompanha o restante por família.

Os componentes são escritos uma vez para os dois sistemas. Cada host fornece seis primitivas nativas (uma view, uma view com rolagem, um controle pressionável, texto, um editor de texto e um indicador de progresso), e os componentes são montados a partir delas. O layout é calculado por um único motor, então uma linha, uma coluna ou uma grade têm os mesmos quadros no Mac e no Windows.

## Layout

Linhas, colunas, caixas e grades seguem as regras dos [renderizadores Web e mobile](./layout):

- Uma coluna estica os filhos na largura e mantém a altura natural de cada um. Uma linha dimensiona cada filho pelo conteúdo; ela não divide a largura em partes iguais.
- `gap`, `padding`, `paddingX`, `paddingY`, `justify`, `align`, `wrap`, `grow`, `shrink`, `width` e `height` têm o mesmo significado dos outros hosts. Tokens de espaço e números são aceitos; a largura pode ser uma porcentagem.
- O texto quebra na largura que recebe. Numa linha, dê ao texto `width="0"` e `grow` (ou `shrink`) para ele ocupar o espaço restante e quebrar.
- O MBox sobrepõe os filhos. Uma camada sem tamanho preenche a caixa; uma camada com tamanho fica no canto superior esquerdo.
- O MGrid usa `columns`, `minColumnWidth` ou os dois. Um filho pode ocupar mais de uma coluna com `columnSpan`.
- O MScreen com `scroll` rola na vertical; `scrollAxis="horizontal"` rola para os lados. O slot `overlay` fica acima do conteúdo e não recebe o ponteiro.

A janela pode ser redimensionada à vontade. O layout roda de novo para a nova largura e as views nativas mantêm a identidade, então um editor com foco conserva o texto e a seleção.

## Atributos só do desktop

| Atributo     | Em            | O que faz                                                                                 |
| ------------ | ------------- | ----------------------------------------------------------------------------------------- |
| `shortcut`   | MButton       | `mod+s`, `mod+shift+k`, `f5`, `enter`. `mod` é Command no Mac e Control no Windows.       |
| `maxLines`   | MText         | Limita o texto a esse número de linhas e termina a última com reticências.                |
| `selectable` | MText         | Permite selecionar e copiar o texto com o ponteiro.                                       |
| `columnSpan` | item do MGrid | Quantas colunas o filho ocupa.                                                            |
| `testId`     | qualquer      | Um identificador para uma verificação achar a view nativa quando o elemento não tem `id`. |
| `@escape`    | MInput        | Escape pressionado no editor.                                                             |

Os renderizadores Web e mobile ainda não implementam esses atributos. A [#476](https://github.com/getcortexlabs/mavis-ui/issues/476) acompanha a entrada deles no contrato publicado, para uma tela compartilhada poder usá-los em todos os hosts.

## O que um arquivo compartilhado pode manter

- `class` e atributos `data-*` são ignorados. Uma tela estilizada para a Web continua funcionando; as classes não têm efeito aqui.
- Blocos `<style>` não são aplicados. Cores, tipografia, espaçamento e raios vêm do tema e das propriedades dos componentes. O `create-mavis --add-macos` informa cada bloco, para a diferença aparecer antes de o host existir.
- Propriedades que só fazem sentido em outro lugar são aceitas e não fazem nada: atributos de formulário (`name`, `form`, `type` no botão), dicas do teclado virtual (`inputmode`, `returnKey`, `autocapitalize`, `dismissKeyboard`), `target` e `rel`. A tabela abaixo marca cada uma.
- Elementos HTML (`<div>`, `<span>`, `<img>`) não são controles de desktop. Uma tela que renderiza um deles para com um erro que diz qual é o elemento.
- Um atributo que o componente não tem interrompe a tela com um erro que cita o componente e o atributo, em vez de ser descartado em silêncio.

## Temas e aparência

O host instala os mesmos objetos de tema dos outros renderizadores:

```ts
app.use(createMavis({ host, theme: mavis, darkTheme: midnight }))
```

`appearance` tem `system` como padrão: o app segue o sistema operacional e troca enquanto está aberto. `useMavisTheme()` e `MThemeProvider` funcionam como na Web, inclusive um tema local para parte de uma tela. Cores, tipografia (família, tamanho, peso, altura de linha, espaçamento entre letras), tamanhos de controle, raios e os tokens de componente `button`, `input` e `card` são lidos do tema. A elevação do card vira sombra no Mac; por enquanto o Windows desenha a borda sem a sombra ([#478](https://github.com/getcortexlabs/mavis-ui/issues/478)).

`useMavisPlatform()` informa `macos` no host do Mac. O Windows ainda não tem um valor de plataforma, e o `MPlatform` não faz parte do pacote de desktop ([#477](https://github.com/getcortexlabs/mavis-ui/issues/477)).

## Movimento

O MReveal e uma [superfície de movimento](./motion) declarada em MBox, MText, MIcon, MButton ou MCard rodam pelos drivers de desktop do Jolt: Core Animation no Mac e storyboards XAML no Windows. Uma superfície anima opacidade, translação, escala e rotação no plano. Com a redução de movimento ligada no sistema, a mudança assenta de uma vez.

Os drivers escalam e giram em torno do canto superior esquerdo do elemento, não do centro ([jolt#570](https://github.com/rafaelaugustos/jolt/issues/570)). Por isso botões e cards interativos esmaecem enquanto pressionados, em vez de reduzir de tamanho.

Movimento de região (`motionRegion`), movimento ligado à rolagem, voos de navegação compartilhada e reordenação retida ainda não têm driver de desktop. As propriedades são aceitas para a tela continuar sendo um arquivo só; a [#472](https://github.com/getcortexlabs/mavis-ui/issues/472) acompanha esse trabalho.

## Contrato por componente

As tabelas vêm de `desktopComponents` em `@getcortexlabs/mavis-desktop/contract`, a descrição que os componentes, a verificação de adoção e o `create-mavis --capabilities --json` leem. As observações vêm do contrato e estão em inglês.

<DesktopContract locale="pt" />

## Verificar uma tela antes de rodar

```sh
create-mavis --add-macos --entry src/shared/Home.vue          # prévia, não grava nada
create-mavis --capabilities --json                            # o contrato como dados
```

A prévia lê a entrada e os arquivos que ela importa e informa componentes, propriedades, slots e imports que o desktop não tem, agrupados por arquivo, com as linhas. Uma propriedade recusada vem com o motivo. Veja [Adicionar um host desktop](./native-desktop#adicionar-um-host-desktop).
