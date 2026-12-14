---
title: Card
description: 'Card no Mavis UI. Uma superfície do tema para reunir conteúdo relacionado.'
---

# Card

`m-card` · Uma superfície do tema para reunir conteúdo relacionado.

<ComponentPreview component="card" :height="320" />

## Uso

```vue
<m-card gap="md">
  <m-text variant="heading">Seu espaço</m-text>
  <m-text tone="muted">Conteúdo que pertence ao mesmo contexto.</m-text>
</m-card>
```

## API

| Propriedade          | Tipo           | Padrão  | Uso                                                         |
| -------------------- | -------------- | ------- | ----------------------------------------------------------- |
| `gap`                | token / number | `none`  | Espaço entre os filhos.                                     |
| `padding`            | token / number | `lg`    | Espaçamento interno.                                        |
| `radius`             | token / number | `lg`    | Cantos da superfície.                                       |
| `interactive`        | boolean        | `false` | Toda a superfície funciona como uma ação.                   |
| `disabled`           | boolean        | `false` | Bloqueia um cartão interativo.                              |
| `accessibilityLabel` | string         | `—`     | Nome acessível da ação, ou de um cartão que só mostra algo. |

Os filhos são organizados verticalmente. A superfície e a borda vêm do tema. Ative `interactive` para uma única ação em toda a área, com feedback de pressão. Na Web, o cartão recebe foco e responde a Enter e Espaço. `@click` não envia payload e não é emitido quando `disabled` está ativo. Informe `accessibilityLabel` para descrever a ação. Um cartão interativo pode conter botões ou campos: cada filho mantém sua própria ação, e `disabled` bloqueia apenas a ação do cartão. Cartões com `href` devem ficar sem controles aninhados.

Um cartão com `accessibilityLabel` e sem ação, como um bloco que mostra um número e sua legenda, é lido como um único elemento com esse nome: o conteúdo fica oculto para tecnologias assistivas, então não use o rótulo em um cartão que contém controles. No NativeScript, um atributo `accessible` explícito decide no lugar disso; na Web, um `role` explícito. Também aceita as propriedades de composição abaixo.

### Propriedades de composição

`padding`, `paddingX`, `paddingY`, `radius`, `grow`, `shrink`, `width`, `height` e `backgroundColor` também são aceitos. `paddingX` e `paddingY` sobrescrevem os lados correspondentes. Row, Column e Box começam sem padding; Card começa em `lg`. `grow` começa em 0; `shrink` segue o contexto do pai.

## Exemplo completo

Este arquivo também é executado no catálogo NativeScript e na prévia Web.

<details>
<summary>Ver o código</summary>

<<< @/../examples/catalog/shared/demos/CardDemo.vue

</details>

## Em contexto

[Veja os componentes em uma tela completa de controles de veículo](../showcase/vehicle).

[Nomes acessíveis, foco e verificações com leitores de tela](../guide/accessibility).

## Personalização

O tema oferece padrões por componente e variáveis CSS para a Web. Veja [Tipografia e personalização](../guide/typography) para os tokens, pontos de ajuste e precedência.

`elevation="none | sm | md | lg"` escolhe a sombra; sem a prop, usa `components.card.elevation`. O padrão Mavis é `none`.

A alpha.4 adiciona `motionSurface` experimental para valores contínuos, molas e drag/snap junto do press. [Veja o contrato de movimento](../guide/motion).

Em um card interativo na Web, use `:aria-pressed="selecionado"` para expor a seleção no botão que recebe foco. Defina `accessibilityLabel` para dar um nome estável a cada opção.

## Movimento

Um card comum fica parado. Um card interativo (ou com `href`) responde ao ponteiro na Web: um brilho suave na cor primária acompanha o cursor e a superfície sobe um nível de sombra no hover e no foco pelo teclado. A pressão afunda o card com a mola compartilhada nos dois renderizadores; em telas de toque, esse é todo o efeito. O brilho e a sombra elevada são camadas decorativas criadas no primeiro hover, então conteúdo, papéis e um `motionSurface` da aplicação mantêm seus próprios transforms. Cores forçadas os escondem e o movimento reduzido assenta a pressão na hora.

**Na próxima versão**, o brilho aparece no primeiro contato e o Jolt carrega o acompanhamento do ponteiro durante o hover. A camada decorativa usa as coordenadas locais do controle. Ao sair ou desmontar o controle, a Mavis libera o vínculo. O brilho fica na posição inicial com movimento reduzido ou se o módulo não carregar.

**Chromium no macOS, interface em inglês.** O brilho acompanha o mouse nos botões e no card interativo. A pressão e a saída do ponteiro mudam a sombra do card.

<video controls playsinline preload="none" aria-label="Luz do ponteiro no Chromium" src="/media/pointer-light-chromium-en.mp4" style="width:100%;max-width:390px;border-radius:16px"></video>

## Navegação

Declare `href` para renderizar uma única âncora Web. `navigate`, `target` e `rel` seguem o [contrato de Link](./link), incluindo slots customizados de RouterLink/NuxtLink, cliques com modificadores e rotas do app nativo. `error` informa falhas de navegação. Um card com link não deve conter outros controles.

Um cartão usado como link pode fornecer a `sharedTag` e o rótulo para o [retorno à foto em uma coleção virtualizada](./image-viewer#retorno-a-uma-colecao-virtualizada-de-fotos). Na Web, a transição compartilhada controla a transformação do cartão marcado durante a ativação.
