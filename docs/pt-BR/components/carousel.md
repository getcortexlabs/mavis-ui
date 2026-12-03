---
title: Carousel
---

# Carousel

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="carousel" :height="850" />

```vue
<MCarousel
  v-model="current"
  :items="slides"
  itemKey="id"
  label="Stories"
><template #default="{ item }">…</template></MCarousel>
```

| Prop                                                  | Type                                | Default                                           | Descrição                                                                                                                         |
| ----------------------------------------------------- | ----------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `items / itemKey`                                     | `readonly T[] / string or function` | `required / id`                                   | Slides com chaves únicas e estáveis.                                                                                              |
| `modelValue / v-model`                                | `ChoiceValue or null`               | `null`                                            | Chave do slide ativo. Ausente ou removida mostra o primeiro.                                                                      |
| `loop / disabled`                                     | `boolean`                           | `false`                                           | Permite retornar ao começo; bloqueia a interação.                                                                                 |
| `previousLabel / nextLabel / slideLabel / emptyLabel` | `string`                            | `Previous slide / Next slide / Slide / No slides` | Rótulos traduzíveis.                                                                                                              |
| `gesture`                                             | `MotionGesture`                     | —                                                 | Experimental. Recebe o deslizar do slide atual, para [relações entre gestos](/pt-BR/guide/platform-motion#relacoes-entre-gestos). |

Botões, indicadores, setas do teclado Web e swipe horizontal mudam o slide. Jolt anima a entrada e respeita movimento reduzido. Não há autoplay. Somente o slide ativo é montado; mantenha drafts no app por chave. O slot recebe item, index e itemKey. Interações Web em controles dentro do slide não iniciam swipe; a rolagem vertical continua disponível. Uma largura e conteúdo com altura estável evitam saltos. Os indicadores são destinados a coleções pequenas, como onboarding e destaques.

## Sensação

O slide acompanha o dedo e, ao soltar depois do limite, o próximo entra por aquele lado com um pouco de profundidade: começa um pouco menor e cresce até o lugar. Um gesto mais rápido o traz de mais longe, então um swipe veloz parece mais veloz que um lento. Sem `loop`, o primeiro e o último slides resistem quando puxados na direção de um slide que não existe, e voltam com uma mola. O contador rola no sentido em que você se moveu. Tudo isso segue a direção de leitura em layouts da direita para a esquerda, e com movimento reduzido o slide e o contador mudam sem deslocamento. A chave ativa, o texto do contador e o anúncio mudam na hora; o movimento é decoração.

Continua sem autoplay. Somente o slide ativo é montado, por isso os vizinhos não aparecem durante o arraste.

<<< @/../examples/catalog/shared/demos/CarouselDemo.vue

No desktop, o arraste horizontal pode começar sobre um botão do slide. Um clique aciona o botão normalmente. Quando o gesto vira arraste, soltar troca o slide e cancela o clique.

## Desktop

No Mac e no Windows os slides mudam pelos botões, por um arraste lateral de pelo menos 40 pontos ou pelas setas, Home e End nos indicadores de página. `gesture` é aceito, mas não tem efeito lá. Veja [Componentes de desktop](../guide/desktop-components#mcarousel).
