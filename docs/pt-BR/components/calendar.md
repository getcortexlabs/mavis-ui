---
title: Calendar
---

# Calendar

Na Web e no NativeScript, arraste a grade de dias na horizontal para ver o mês anterior ou seguinte. A navegação respeita `min`, `max` e RTL e preserva a seleção. Toque em um dia para escolher a data. Em telas estreitas com rolagem horizontal, role a grade e use os botões de mês.

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="calendar" :height="850" />

```vue
<MCalendar v-model="dates" mode="range" label="Your next escape" initialMonth="2026-11" locale="en-US" />
```

| Prop | Type | Default | Descrição |
| --- | --- | --- | --- |
| `modelValue / v-model` | `CivilDate or DateRange or null` | `null` | Data ISO no modo single, objeto start/end no modo range. |
| `mode` | `single or range` | `single` | Seleção simples ou intervalo inclusivo. |
| `min / max / unavailableDates` | `CivilDate / CivilDate / readonly CivilDate[]` | `— / — / []` | Limites e dias indisponíveis. |
| `initialMonth / locale / firstDayOfWeek` | `string / en-US or pt-BR / number` | `2000-01 / en-US / locale` | Mês vazio determinístico; sem leitura implícita do relógio. |
| `today` | `CivilDate or null` | `null` | Data atual do app, marcada com um ponto discreto e `aria-current="date"`. |
| `disabled / readonly` | `boolean` | `false` | Bloqueia seleção; readonly permite explorar meses. |

Calendário embutido, com a mesma aritmética civil dos date pickers. Não converte datas em timestamps nem aplica fuso. O primeiro clique define start; o segundo completa o intervalo e pode preceder start. Intervalos que atravessam dias indisponíveis emitem invalid e preservam o início. Um clique após um intervalo completo inicia outro. Não toma foco ao montar. Web oferece uma parada de Tab, setas, Home/End e PageUp/PageDown; nativo oferece botões e rolagem horizontal para fontes grandes. Use footer para legenda e ações.

## Movimento

O calendário se move com Jolt. Ao trocar de mês, a grade entra pelo lado para onde você está indo (espelhado em layouts da direita para a esquerda) e o título do mês rola para cima ou para baixo. O dia escolhido dá um pequeno salto, e completar um intervalo preenche a faixa a partir da primeira data escolhida até a nova. Com o início definido, passar o mouse ou mover o foco pelos dias mostra uma prévia da faixa na Web. Um intervalo recusado sacode o calendário uma vez.

A Mavis nunca lê o relógio do aparelho; para marcar o dia de hoje, informe `today`. Valores, foco e anúncios mudam na hora: o movimento é decoração e respeita a preferência de movimento reduzido.

Na Web, basta usar `createMavisServices()` para o calendário avisar quando o intervalo cruza um dia indisponível. Escolha outra data final para concluir o intervalo a partir do mesmo início.

<<< @/../examples/catalog/shared/demos/CalendarDemo.vue

## Desktop

No Mac e no Windows, o mês é uma grade de botões nativos com uma única parada de Tab: as setas mudam o dia, Home e End levam ao começo e ao fim da semana, Page Up e Page Down trocam o mês (com Shift, o ano) e Enter ou Espaço escolhe a data. Intervalos, dias indisponíveis, `today`, o idioma e o primeiro dia da semana funcionam como na Web, e o ponteiro mostra a prévia do intervalo. Veja [Componentes desktop](../guide/desktop-components#mcalendar).
