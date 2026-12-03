---
title: Heatmap
---

# Heatmap

::: info RC.12.1
Incluído na RC.12.1 para Vue + Vite, Nuxt e NativeScript.
:::

<ComponentPreview component="heatmap" :height="1100" />

```vue
<MHeatmap v-model="selected" :start="start" :end="end" :values="values" label="Practice" />
```

| Prop                                | Type                         | Default               | Contract                                                                                              |
| ----------------------------------- | ---------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------- |
| `start / end`                       | CivilDate                    | required              | Datas civis ISO inclusivas; intervalo de 1–366 dias. Sem conversão de fuso.                           |
| `values`                            | readonly HeatmapValue[]      | required              | Data única, valor finito não negativo ou null; label e disabled opcionais. Ausente difere de zero.    |
| `modelValue`                        | CivilDate \| null            | null                  | Dia selecionado controlado.                                                                           |
| `colors / cellSize / weekStartsOn`  | string[] / number / 0\|1     | theme / 28 / 1        | Escala do tema ou 2–8 cores HEX de seis dígitos; células de 28–80px/DIP; domingo ou segunda primeiro. |
| `locale`                            | en-US \| pt-BR               | en-US                 | Idioma dos meses e dias da semana. `weekStartsOn` controla o primeiro dia.                            |
| `animated / disabled / formatValue` | boolean / boolean / function | true / false / String | Interpolação de cor Jolt, bloqueio de seleção e formatação do valor.                                  |
| `label / id`                        | string                       | required / optional   | Nome acessível do componente e ID estável opcional.                                                   |

As datas formam colunas semanais, com meses e dias da semana identificados. A escala padrão de cinco cores acompanha `elevated` e `primary` do tema ativo, inclusive ao trocar o tema; use `colors` para definir uma paleta explícita. Cada dia é um controle nomeado com seu valor exato; Ver dados expõe uma alternativa textual linear. As setas navegam por dia/semana, Home/End ao primeiro/último dia. A primeira cor é reservada para zero; valores positivos usam as demais cores; valores ausentes ou null ficam sem preenchimento. Jolt interpola a cor enquanto os valores acessíveis são atualizados imediatamente. Movimento reduzido assenta imediatamente. Períodos longos rolam horizontalmente dentro do componente.

`update:modelValue` → `CivilDate`.

## Movimento

Na primeira vez que o calendário aparece na tela, os dias acendem numa onda ao longo das semanas, descendo levemente em cada coluna. Isso acontece uma vez; troca de tema ou novos valores apenas repintam as células. Um heatmap fora da área visível espera até ser rolado para a tela. Apontar um dia o ergue um pouco, e o dia recém-selecionado dá um pequeno salto. O movimento usa Jolt e respeita movimento reduzido, que mostra o calendário completo. Use `:animated="false"` para apresentação estática.

<<< @/../examples/catalog/shared/demos/HeatmapDemo.vue

## Desktop

No desktop, o calendário é um controle só: as setas andam um dia ou uma semana por vez e anunciam o dia, Return seleciona, levar o foco para outro lugar limpa o dia que as setas alcançaram, e o ponteiro mostra o dia num tooltip. Dias que não podem ser escolhidos são pulados, a lista de dados mantém todos os dias acessíveis como botões, e o calendário aparece com um fade uma vez em vez de acender em onda; veja [Componentes de desktop](../guide/desktop-components#mheatmap).
