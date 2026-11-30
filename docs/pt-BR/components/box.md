---
title: Box
description: 'Box no Mavis UI. Sobreponha conteúdo em uma única área.'
---

# Box

A alpha.8 adiciona `motionSurface` experimental para efeitos e alvos de coleções retidas. Pode coexistir com `motionRegion`, cada um com seu lifetime. Veja [efeitos visuais](../guide/visual-motion): requer Jolt RC.11 e está incluído na alpha.8.

`m-box` · Sobreponha conteúdo em uma única área.

<ComponentPreview component="box" :height="240" />

## Uso

```vue
<m-box :height="160" radius="lg" backgroundColor="#202C25">
  <m-column padding="lg"><m-text>Camada de fundo</m-text></m-column>
  <m-column justify="end" align="end" padding="md">
    <m-button size="sm">Abrir</m-button>
  </m-column>
</m-box>
```

## API

| Propriedade       | Tipo              | Padrão | Uso                                                                                                                                                                                                                            |
| ----------------- | ----------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `radius`          | token / number    | `none` | Cantos da área.                                                                                                                                                                                                                |
| `backgroundColor` | string            | `—`    | Cor de fundo opcional.                                                                                                                                                                                                         |
| `borderWidth` | número | `—` | Espessura da borda sólida em unidades de layout. |
| `borderColor` | string | `—` | Cor da borda. |
| `perspective`     | número            | `—`    | Distância de projeção para `rotateX`/`rotateY` dos filhos diretos. Veja [trajetórias, profundidade e sombras](../guide/motion-depth).                                                                                          |
| `sharedTag`       | string            | `—`    | Experimental. Identidade para a [navegação compartilhada](../guide/platform-motion#navegacao-compartilhada-entre-rotas): uma por tela, uma letra e até 99 letras, dígitos, `_`, `.` ou `-`. Não use junto com `motionSurface`. |
| `width / height`  | number / auto / % | `auto` | Dimensões da área.                                                                                                                                                                                                             |

Todos os filhos compartilham a mesma área; o último filho é desenhado por cima. Use Row e Column dentro de cada camada para posicionar seu conteúdo. Box não fornece um sistema de linhas e colunas de tabela.

Sem `height`, Box assume a altura da camada mais alta, permitindo um fundo atrás de controles com a altura do conteúdo. Com `height` explícito, ou quando uma Row o estica, camadas sem tamanho próprio preenchem o Box. Uma camada com `width` ou `height` próprios começa no canto superior esquerdo da área de conteúdo, dentro do padding; porcentagens usam essa área. Um `GridLayout` do NativeScript sem `rows` preenche a altura disponível; defina `rows="auto"` ou use Box.

Um Text diretamente dentro de Box começa no topo da camada. Para centralizar o texto verticalmente, coloque-o numa Column com `justify="center"`; use Row ou Column para posicionar controles dentro de uma camada.

### Propriedades de composição

`padding`, `paddingX`, `paddingY`, `radius`, `grow`, `shrink`, `width`, `height` e `backgroundColor` também são aceitos. `paddingX` e `paddingY` sobrescrevem os lados correspondentes. Row, Column e Box começam sem padding; Card começa em `lg`. `grow` começa em 0; `shrink` segue o contexto do pai. Uma propriedade não informada deixa o estilo correspondente em paz, então um atributo simples como `paddingTop` ou `borderRadius`, ou CSS na Web, continua valendo a cada renderização; ao informar a propriedade, ela passa a controlar esse estilo.

No código da próxima versão, `borderWidth` e `borderColor` também desenham a borda do Box na Web. A [paleta do ColorPicker](./color-picker) mostra a borda de cada amostra.

## Exemplo completo

Este arquivo também é executado no catálogo NativeScript e na prévia Web.

<details>
<summary>Ver o código</summary>

<<< @/../examples/catalog/shared/demos/BoxDemo.vue

</details>

## Em contexto

[Veja os componentes em uma tela completa de controles de veículo](../showcase/vehicle).
