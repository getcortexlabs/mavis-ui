---
title: Slider
description: 'Slider no Mavis UI. Seleção numérica com limites e passos inteiros ou decimais.'
---

# Slider

`m-slider` · Seleção numérica com limites e passos inteiros ou decimais.

<ComponentPreview component="slider" :height="330" />

## Uso

```vue
<m-slider v-model="temperature" :min="16" :max="28" :step="0.5" label="Temperatura" />
```

Os valores e as funções do trecho pertencem ao seu componente. O exemplo completo abaixo mostra sua inicialização.

## API

| Propriedade            | Tipo                        | Padrão        | Uso                                                                            |
| ---------------------- | --------------------------- | ------------- | ------------------------------------------------------------------------------ |
| `modelValue / v-model` | number                      | `0`           | Valor selecionado.                                                             |
| `min`                  | number                      | `0`           | Limite inferior.                                                               |
| `max`                  | number                      | `100`         | Limite superior.                                                               |
| `step`                 | number                      | `1`           | Passo maior que zero.                                                          |
| `label`                | string                      | `obrigatório` | Nome acessível do controle.                                                    |
| `disabled`             | boolean                     | `false`       | Bloqueia a interação.                                                          |
| `showValue`            | boolean                     | `true`        | Web: mostra o valor em um balão acima do polegar enquanto ele é alterado.      |
| `formatValue`          | `(value: number) => string` | `—`           | Texto do valor, usado no balão e como valor acessível em todos os alvos.       |
| `ticks`                | boolean                     | `false`       | Web: marca cada passo na trilha quando o intervalo tem no máximo vinte passos. |

`update:modelValue` emite o valor numérico ajustado ao passo. `min` deve ser menor que `max`; todos os valores devem ser finitos. Valores externos são limitados e ajustados para exibição, sem alterar o estado do app automaticamente. Quando o intervalo não é divisível pelo passo, o último passo chega a `max`. Na Web, setas, Home e End operam o controle.

Enquanto um slider da Web é arrastado ou movido pelo teclado, o polegar cresce e um balão com o valor atual salta acima dele, inclinando contra a direção do movimento e assentando quando ele para. O balão é decoração: o input de intervalo mantém o texto do valor, o anel de foco e a área de toque, e `showValue="false"` o remove. O NativeScript usa o slider da plataforma, onde o balão e as marcas não são desenhados; `formatValue` continua fornecendo o valor de acessibilidade.

## Exemplo completo

Este arquivo também é executado no catálogo NativeScript e na prévia Web.

<details>
<summary>Ver o código</summary>

<<< @/../examples/catalog/shared/demos/SliderDemo.vue

</details>

## Em contexto

[Veja os componentes em uma tela completa de controles de veículo](../showcase/vehicle).

[Regras de ajuste e valores controlados](../guide/component-contract#valores-controlados).

[Nomes acessíveis, foco e verificações com leitores de tela](../guide/accessibility).

## Desktop

No desktop, o slider é desenhado com as cores do tema, não o slider do sistema: arraste o botão ou use as setas, Page Up, Page Down, Home e End, sempre nos passos definidos. `showValue` mostra o valor como dica do controle em vez de um balão, e um clique no trilho sem arrastar não move o botão; veja [Componentes de desktop](../guide/desktop-components#mslider).
