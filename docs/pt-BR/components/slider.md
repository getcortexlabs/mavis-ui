---
title: Slider
description: 'Slider no Mavis UI. Seleção numérica com limites e passos inteiros ou decimais.'
---

# Slider

O retorno tátil é opcional. Com `hapticOnStep`, mudar de passo pode solicitar uma vibração leve. O suporte do navegador, a interação do usuário e o movimento reduzido influenciam a resposta. O valor e os controles de teclado funcionam sem vibração.

`m-slider` · Seleção numérica com limites e passos inteiros ou decimais.

<ComponentPreview component="slider" :height="330" />

## Uso

```vue
<m-slider v-model="temperature" :min="16" :max="28" :step="0.5" label="Temperatura" />
```

Os valores e as funções do trecho pertencem ao seu componente. O exemplo completo abaixo mostra sua inicialização.

## API

| Propriedade            | Tipo                        | Padrão        | Uso                                                                       |
| ---------------------- | --------------------------- | ------------- | ------------------------------------------------------------------------- |
| `modelValue / v-model` | number                      | `0`           | Valor selecionado.                                                        |
| `min`                  | number                      | `0`           | Limite inferior.                                                          |
| `max`                  | number                      | `100`         | Limite superior.                                                          |
| `step`                 | number                      | `1`           | Passo maior que zero.                                                     |
| `label`                | string                      | `obrigatório` | Nome acessível do controle.                                               |
| `disabled`             | boolean                     | `false`       | Bloqueia a interação.                                                     |
| `showValue`            | boolean                     | `true`        | Mostra o valor em um balão acima do polegar enquanto ele é alterado.      |
| `formatValue`          | `(value: number) => string` | `—`           | Texto do valor, usado no balão e como valor acessível em todos os alvos.  |
| `ticks`                | boolean                     | `false`       | Marca cada passo na trilha quando o intervalo tem no máximo vinte passos. |
| `hapticOnStep`         | boolean                     | `false`       | Solicita um pulso leve ao mudar de passo por interação.                   |

`update:modelValue` emite o valor numérico ajustado ao passo. `min` deve ser menor que `max`; todos os valores devem ser finitos. Valores externos são limitados e ajustados para exibição, sem alterar o estado do app automaticamente. Quando o intervalo não é divisível pelo passo, o último passo chega a `max`. Na Web, setas, Home e End operam o controle.

Na Web, no iOS e no Android, segure ou mova o controle para ver o balão. Use `:show-value="false"` para removê-lo. As marcas de `ticks` aparecem em intervalos de até 20 passos. Ambas as decorações ficam fora da navegação assistiva. O controle do sistema mantém o foco e as ações de ajuste. `formatValue` fornece o texto do valor.

No iOS e no Android, o controle só escuta toques para mostrar o balão enquanto está carregado e habilitado. Ao sair da tela, o balão desaparece e o temporizador é cancelado.

Uma alteração pelo aplicativo move o controle sem emitir outro evento. `hapticOnStep` depende do suporte do aparelho ou navegador. Mudanças programáticas e movimento reduzido não solicitam vibração. No desktop essa opção não tem efeito.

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

Clique no trilho para levar o botão ao passo mais próximo. No desktop, você também pode arrastar o botão ou usar as setas, Page Up, Page Down, Home e End. Use `showValue` para mostrar o valor em uma dica. [Componentes de desktop](../guide/desktop-components#mslider).
