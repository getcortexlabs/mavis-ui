---
title: Marquee
---

# Marquee

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="marquee" :height="1100" />

```vue
<MMarquee :items="reminders" label="Small reminders" v-model:paused="paused" :speed="35" />
```

| Prop                     | Type                   | Default       | Contrato                                                                    |
| ------------------------ | ---------------------- | ------------- | --------------------------------------------------------------------------- |
| `items`                  | readonly MarqueeItem[] | required      | Id único, label e imagem opcional; conteúdo não interativo.                 |
| `autoplay / paused`      | boolean                | false / false | Início automático é opcional. paused pode usar v-model:paused.              |
| `speed / direction`      | number / left \| right | 35 / left     | Pixels/DIPs por segundo, em (0,500].                                        |
| `itemWidth / gap`        | number                 | 180 / 16      | Largura fixa >=80 e espaçamento não negativo.                               |
| `playLabel / pauseLabel` | string                 | English       | Rótulos do controle de movimento sempre visível.                            |
| `fade`                   | boolean                | true          | Web: suaviza as duas bordas enquanto a faixa se move. Sem efeito no nativo. |

Jolt controla a reprodução linear e pausa/retomada. Cópias decorativas ficam ocultas da acessibilidade. Movimento inicia somente por escolha; movimento reduzido sempre produz uma lista estática com quebra de linha. Na Web pausa ao passar o cursor, focar, ocultar a página ou sair da área visível; no nativo pausa ao suspender o app ou descarregar a view. KeepAlive/descarte liberam observadores e reprodução. Não duplica links nem slots interativos.

Enquanto a faixa se move na Web, as duas bordas somem suavemente com uma máscara CSS, e os itens deslizam para dentro e para fora em vez de serem cortados; uma lista parada ou com movimento reduzido não tem máscara. Use `fade` como `false` para manter bordas retas. No NativeScript as bordas continuam retas. O botão de reproduzir/pausar mostra um ícone correspondente que surge com um pop ao alternar; o nome acessível continua sendo o rótulo.

<<< @/../examples/catalog/shared/demos/MarqueeDemo.vue

A faixa repete o percurso em uma única animação linear. Os controles de reprodução e pausa valem para a faixa inteira, inclusive nas voltas seguintes.

## Desktop

A faixa anda pelos drivers de movimento do Jolt dentro de uma linha recortada, para enquanto o ponteiro está em cima e vira uma lista parada que quebra linha com movimento reduzido. A faixa também para com a janela minimizada ou coberta no Mac, ou escondida no Windows, e segue de onde estava. As bordas continuam retas (`fade` não tem efeito) e o Windows ainda não recorta, então lá a faixa em movimento pode aparecer além das bordas da linha. Veja [Componentes de desktop](../guide/desktop-components#mmarquee).
