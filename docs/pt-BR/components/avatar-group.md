---
title: AvatarGroup
---

# AvatarGroup

Prévia para Vue Web e NativeScript em iOS e Android.

<ComponentPreview component="avatar-group" :height="660" />

```vue
<MAvatarGroup :members="contributors" :maxVisible="3" size="lg" />
```

Passe as pessoas em ordem de exibição, cada uma com `id` de texto único, `name` e uma imagem `src` opcional. Os primeiros `maxVisible` retratos aparecem sobrepostos, seguidos pela contagem das pessoas adicionais. O padrão é quatro retratos. Cada retrato usa a imagem ou as iniciais do Avatar. Os tamanhos são `sm`, `md`, `lg` e `xl`.

Na Web, ao passar o ponteiro sobre a pilha, a sobreposição se abre um pouco a partir do meio, mostrando cada rosto por inteiro, e volta quando o ponteiro sai. Nada no grupo recebe foco, então não há variante de foco; telas de toque e o NativeScript mantêm a pilha parada. Quando muda o número de pessoas ocultas, a contagem dá um pulo nos dois renderizadores. O grupo nunca muda o próprio tamanho: a pilha se abre alguns pixels para cada lado, então deixe esse espaço livre em layouts apertados. Com movimento reduzido, a pilha abre e fecha sem deslocamento, e a contagem muda sem o pulo.

<<< @/../examples/catalog/shared/demos/AvatarGroupDemo.vue

Na Web, no iOS e no Android, preserve o ID de cada pessoa ao atualizar o grupo. Quando alguém sai da pilha visível, seu avatar desaparece aos poucos enquanto os demais se reposicionam.

## Desktop

No Mac e no Windows os avatares se sobrepõem numa linha e os que passam de `maxVisible` viram um contador. Ao passar o ponteiro sobre o grupo, os avatares se afastam. Veja [Componentes de desktop](../guide/desktop-components#mavatargroup).

Ao remover um membro visível, sua célula desaparece enquanto os outros avatares ocupam o espaço. A abertura da pilha com o ponteiro funciona durante esse movimento.
