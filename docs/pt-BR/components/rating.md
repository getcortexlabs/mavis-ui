---
title: Rating
---

# Rating

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="rating" :height="850" />

```vue
<MRating v-model="score" :step="0.5" label="How was your stay?" />
```

| Prop                     | Type                     | Default               | Descrição                                        |
| ------------------------ | ------------------------ | --------------------- | ------------------------------------------------ |
| `modelValue / v-model`   | `number`                 | `0`                   | Avaliação de zero até max.                       |
| `max / step`             | `number / 1 or 0.5`      | `5 / 1`               | De uma a dez estrelas, inteiras ou meias.        |
| `readonly / disabled`    | `boolean`                | `false`               | Resumo sem controles ou controles indisponíveis. |
| `clearable / clearLabel` | `boolean / string`       | `true / Clear rating` | Ação explícita para zerar.                       |
| `formatValue`            | `(value, max) => string` | `—`                   | Texto da avaliação e nomes acessíveis.           |

Estrelas acionáveis escolhem valores inteiros e recebem o feedback Jolt do MButton. Estrelas que acendem juntas sobem uma depois da outra, então escolher quatro a partir de uma parece um gesto só; estrelas que apagam voltam ao repouso sem a cascata. Com step 0.5, um slider permite selecionar meias estrelas com toque, teclado ou leitor de tela. O modo readonly mostra os ícones e a descrição textual, sem ações. Valores são limitados e arredondados; use o modelo numérico, sem extrair texto dos ícones.

<<< @/../examples/catalog/shared/demos/RatingDemo.vue

## Desktop

No desktop, cada estrela é um botão desenhado com as cores do tema, alcançado pelo Tab e escolhido com um clique ou a barra de espaço; meios passos acrescentam um slider, como nas outras plataformas. As estrelas giram e sobem uma depois da outra ao acender, como nas outras plataformas; veja [Componentes de desktop](../guide/desktop-components#mrating).
