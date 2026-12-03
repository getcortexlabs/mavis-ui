---
title: DonutChart
---

# DonutChart

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="donut-chart" :height="1000" />

```vue
<MDonutChart v-model="selected" :segments="segments" label="Hours" animateNumber />
```

| Prop                                    | Type                       | Default                   | Contract                                                                                |
| --------------------------------------- | -------------------------- | ------------------------- | --------------------------------------------------------------------------------------- |
| `segments`                              | readonly DonutSegment[]    | required                  | ID único, rótulo, valor finito não negativo e cor HEX de seis dígitos opcional. Até 24. |
| `modelValue`                            | string or null             | null                      | ID do segmento selecionado; selecionar novamente limpa.                                 |
| `size / strokeWidth`                    | number                     | 220 / 12                  | Diâmetro 100–800px/DIP, traço 1–20 na caixa de 100 unidades.                            |
| `animated / animateNumber / disabled`   | boolean                    | true / false / false      | Arcos Jolt, apresentação numérica opcional e bloqueio da seleção.                       |
| `formatValue / totalLabel / emptyLabel` | function / string / string | default / Total / No data | Formatação numérica pelo app e textos traduzíveis.                                      |

Botões da legenda mostram valores exatos e percentuais arredondados imediatamente; o anel decorativo interpola com Jolt. IDs estáveis preservam a identidade dos segmentos. Valores todos zero mostram uma trilha vazia, sem divisão inválida. Arrays vazios são válidos. O centro mostra o valor em destaque ou selecionado, ou o total. O SVG SSR é legível antes da ativação; no nativo, o desenho usa camadas Jolt. Movimento reduzido aplica o resultado imediatamente.

## Movimento

Na primeira vez que o gráfico aparece na tela, o anel se fecha num giro contínuo, cada disciplina começando onde a anterior termina. Isso acontece uma vez; novos dados transformam os arcos. Apontar uma fatia, ou focar o botão dela na legenda, traz a fatia para frente, atenua as outras e mostra o valor no centro, sem mudar a seleção. Clicar ou tocar numa fatia do anel seleciona como o botão da legenda, e a fatia selecionada se afasta um pouco do anel. As pontas arredondadas deixam um filete entre as fatias. Com movimento reduzido, o anel aparece completo e o centro muda na hora.

`update:modelValue` → `string | null`.

<<< @/../examples/catalog/shared/demos/DonutChartDemo.vue

Na Web, no iOS e no Android, ao remover um segmento pelo ID, o arco se fecha antes de sair do desenho. A entrada da legenda pode desaparecer junto com ele. Com movimento reduzido, o gráfico é atualizado imediatamente.

## Desktop

O anel é desenhado com arcos nativos: o segmento escolhido se desloca para fora e fica mais grosso, os outros esmaecem, e os botões da legenda selecionam um segmento pelo teclado. No desktop, apontar para o anel não destaca nem seleciona segmentos, e `animateNumber` não tem efeito: o número do centro muda na hora; veja [Componentes de desktop](../guide/desktop-components#mdonutchart).

O arco de um segmento removido se fecha no ponto de encontro dos segmentos que ficam. Com movimento reduzido, ele sai na hora.
