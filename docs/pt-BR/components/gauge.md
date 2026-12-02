---
title: Gauge
---

# Gauge

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="gauge" :height="1100" />

```vue
<MGauge :value="balance" label="Weekly balance" suffix="%" semi animateNumber />
```

| Prop                           | Type                       | Default                 | Contrato                                                                                  |
| ------------------------------ | -------------------------- | ----------------------- | ----------------------------------------------------------------------------------------- |
| `value / min / max`            | number                     | required / 0 / 100      | Intervalo finito; valor limitado tanto visualmente quanto na semântica.                   |
| `semi`                         | boolean                    | false                   | Usa semicírculo em vez de anel completo.                                                  |
| `size / strokeWidth`           | number                     | 220 / 7                 | Tamanho >= 80 px/DIP; espessura em unidades do viewBox, (0,18].                           |
| `animated / animateNumber`     | boolean                    | true / false            | Interpolação do arco com Jolt; NumberFlow opcional.                                       |
| `color / suffix / formatValue` | string / string / function | theme / empty / default | Cor, sufixo e formatação do valor canônico.                                               |
| `zones`                        | readonly GaugeZone[]       | []                      | Até seis faixas crescentes `{ from, tone, label? }`; `tone` é success, warning ou danger. |

O medidor expõe o valor final imediatamente enquanto Jolt anima strokeEnd. O backend compartilhado desenha arcos nativos e SVG na Web; o HTML do servidor inclui SVG estático. O valor textual permanece disponível independentemente do desenho decorativo. O componente mede um valor; use Progress para conclusão de tarefas.

## Zonas

```vue
<MGauge
  :value="carga"
  label="Carga do estúdio"
  suffix="%"
  :zones="[
    { from: 50, tone: 'success', label: 'Equilibrado' },
    { from: 80, tone: 'warning', label: 'No limite' },
    { from: 95, tone: 'danger', label: 'Sobrecarregado' },
  ]"
/>
```

Cada zona vai de `from` até a próxima zona ou até `max`, e aparece tingida na trilha. Dentro de uma zona, o arco assume a cor dela e o rótulo entra no valor falado (`98% · Sobrecarregado`), então o sentido nunca depende só da cor. Abaixo da primeira zona, o arco mantém `color`.

## Movimento

Na primeira vez que o medidor aparece na tela, o arco sobe até a leitura. Mudanças seguintes passam um pouco do ponto e assentam com a mola do tema, então um tema calmo continua calmo. Subir para uma zona mais séria gera um breve momento: um pequeno salto na atenção, uma tremida e um toque háptico leve no perigo. Voltar, ou andar dentro da mesma zona, não gera. O valor do medidor muda na hora e o número só rola com `animateNumber`. Com movimento reduzido, o arco assenta imediatamente.

<<< @/../examples/catalog/shared/demos/GaugeDemo.vue

## Desktop

Trilho, zonas e leitura são arcos nativos com as cores do tema, e o valor com o rótulo da zona é lido como um elemento só. O arco não percorre o caminho até um valor novo e entrar numa zona mais séria não tem animação: a leitura aparece na hora, e `animateNumber` não tem efeito; veja [Componentes de desktop](../guide/desktop-components#mgauge).
