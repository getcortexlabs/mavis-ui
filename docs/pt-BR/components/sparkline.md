---
title: Sparkline
---

# Sparkline

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="sparkline" :height="1000" />

```vue
<MSparkline :points="points" label="Conversations" :height="64" />
```

| Prop                                   | Type                       | Default                       | Contract                                                                                                         |
| -------------------------------------- | -------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `points`                               | readonly SparklinePoint[]  | required                      | ID único, rótulo e valor finito ou null; até 100.                                                                |
| `domain`                               | readonly [number, number]  | automatic                     | Domínio compartilhado dos gráficos, incluindo zero por padrão; limites explícitos devem conter todos os valores. |
| `height / color`                       | number / string            | 64 / theme                    | 24–240px/DIP e cor da linha.                                                                                     |
| `animated / showData`                  | boolean                    | true / false                  | Apresentação da linha por Jolt e dados sempre expandidos.                                                        |
| `marker`                               | boolean                    | true                          | Um ponto na leitura mais recente.                                                                                |
| `formatValue / dataLabel / emptyLabel` | function / string / string | default / View data / No data | Números personalizados e rótulos traduzíveis.                                                                    |

A apresentação compacta reutiliza o domínio e as convenções de null dos gráficos. Null cria uma lacuna; não vira zero. Caminhos compatíveis interpolam; mudanças na quantidade de pontos/lacunas aplicam o novo caminho. Resumo e lista expansível de dados permanecem canônicos e acessíveis, sem depender de hover. Dados vazios ou todos null mostram o resumo vazio. Um único ponto permanece visível. Sem eixos ou controles pesados.

## Movimento

Na primeira vez que o sparkline aparece na tela, a linha se desenha até a leitura mais recente e o marcador surge onde ela termina. Isso acontece uma vez: novas leituras movem a linha e o marcador juntos, e mudanças de tamanho ou de tema redesenham no lugar. Sparklines fora da área visível esperam até serem rolados para a tela. O marcador é decoração, posicionado no cliente; o resumo e a lista de dados trazem os valores. Com movimento reduzido, a linha e o marcador aparecem completos.

<<< @/../examples/catalog/shared/demos/SparklineDemo.vue

## Desktop

A linha é uma forma nativa que ocupa a largura dada pelo layout, com a leitura mais recente marcada, e o resumo e a lista de dados são o mesmo texto das outras plataformas. Ela aparece com um fade uma vez; leituras novas aparecem na hora; veja [Componentes de desktop](../guide/desktop-components#msparkline).
