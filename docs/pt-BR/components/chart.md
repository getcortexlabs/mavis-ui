---
title: Chart
---

# Chart

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="chart" :height="1000" />

```vue
<MChart
  v-model="selection"
  v-model:hiddenSeries="hidden"
  :categories="days"
  :series="series"
  label="Activity"
  type="line"
/>
```

| Prop                                                                     | Type                                                | Default        | Description                                                                           |
| ------------------------------------------------------------------------ | --------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------- |
| `categories / series`                                                    | `readonly ChartCategory[] / readonly ChartSeries[]` | required       | Chaves e rótulos estáveis; cada série tem um número finito ou null por categoria.     |
| `type / height`                                                          | `line or bar / number`                              | line / 240     | Tipo e altura (120–800 px/DIP). Até 100 categorias e 8 séries.                        |
| `domain`                                                                 | `readonly [number, number]`                         | automatic      | Limites finitos crescentes contendo todos os valores. Domínio automático inclui zero. |
| `modelValue / hiddenSeries`                                              | `ChartSelection or null / readonly ChoiceValue[]`   | null / []      | Seleção por chaves { category, series } e visibilidade da legenda controlada.         |
| `formatValue / showData`                                                 | `function / boolean`                                | string / false | Formatação e expansão inicial dos dados textuais.                                     |
| `animated`                                                               | `boolean`                                           | `true`         | Entrada, troca de dados e destaque com Jolt. `false` desenha o gráfico pronto.        |
| `label / description / categoryLabel / seriesLabel`                      | `string`                                            | see source     | Título, contexto e rótulos de seleção acessíveis.                                     |
| `showDataLabel / hideDataLabel / emptyLabel / missingLabel / clearLabel` | `string`                                            | English labels | Ações e estados vazios/ausentes localizáveis.                                         |

Gráficos categóricos de linhas e barras agrupadas compartilham geometria normalizada. Null cria uma lacuna, nunca zero inventado. Valores negativos usam uma linha de zero comum; ocultar séries preserva o domínio. Web usa SVG; nativo usa formas nativas limitadas, sem WebView. Toque/clique escolhe a série próxima, e seletores rotulados oferecem alternativa em todas as plataformas. Mostrar dados expõe todos os valores, inclusive séries ocultas. Os valores mudam de um conjunto de dados para outro por identidade; os eixos não interpolam. Cores são hex de seis dígitos ou do tema; rótulos e valores complementam a cor. Esta versão não inclui eixos temporais, zoom, empilhamento, gráficos financeiros ou telemetria ilimitada.

## Movimento

Na primeira vez que o gráfico aparece na tela, as linhas se desenham da esquerda para a direita, com cada ponto surgindo quando a linha chega nele, e as barras crescem da base, um dia depois do outro. Isso acontece uma vez por gráfico: novos dados, mudança de tamanho, troca de tema ou séries ocultas não repetem a entrada, e alternar entre linhas e barras redesenha só as marcas novas. Um gráfico montado fora da área visível espera até ser rolado para a tela; gráficos renderizados no servidor que já estão visíveis continuam como estão.

Apontar um ponto ou uma barra traz a série para frente: a linha fica mais forte, o ponto cresce e as outras séries recuam. No toque, tocar seleciona como antes, e a seleção recebe o mesmo destaque. O resumo abaixo do gráfico rola para cima quando o valor aumenta e para baixo quando diminui, enquanto o texto e o anúncio mudam na hora. Com movimento reduzido, o gráfico aparece completo e o destaque muda sem deslocamento.

Eventos: `update:modelValue(ChartSelection or null)`, `update:hiddenSeries(ChoiceValue[])`.

<<< @/../examples/catalog/shared/demos/ChartDemo.vue

## Desktop

No Mac e no Windows, o gráfico desenha grade, linhas, barras e pontos com formas vetoriais nativas, a partir da mesma geometria das outras plataformas. A área do gráfico é um controle só: as setas passam de ponto em ponto e anunciam cada um, Return seleciona, levar o foco para outro lugar limpa o ponto que as setas alcançaram, e o ponteiro mostra os valores da categoria num tooltip acima do gráfico. Ele aparece com um fade uma vez em vez de desenhar as linhas, dados novos aparecem na hora, e `categoryLabel` e `seriesLabel` não têm efeito porque não há seletores; veja [Componentes de desktop](../guide/desktop-components#mchart).
