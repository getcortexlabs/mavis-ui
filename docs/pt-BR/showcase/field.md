---
title: Field
description: Gravidade, resposta tátil e sensores do aparelho compartilhados na Web, no iOS e no Android.
---

# Field

Uma tela compartilhada para movimento físico. Uma bola cai com gravidade de verdade, quica e pode mudar de rota no ar sem perder a velocidade, enquanto a sombra segue um valor numérico com a mesma física. Três botões pedem um toque em três intensidades e dizem exatamente o que a plataforma fez com o pedido. Um bloco gira com a rotação, desliza com a gravidade e respira com o giroscópio, com cada tipo de sensor, sua unidade e seu estado listados com honestidade.

<a href="/playground/#/showcase/field?lang=pt">Abrir Field</a> · [Requisitos, unidades e limites](../guide/platform-motion#gravidade-sensores-e-galeria-web)

- **Gravidade** usa o compilador finito do Jolt com pause, `progress`, stop, mudança de rota, recriação e movimento reduzido. O toque opcional ao pousar acontece uma vez por queda concluída.
- **Resposta tátil** retorna `native-impact`, `vibration` ou `none` com `requested`, `disabled`, `blocked` ou `unavailable`. Um toque aceito nunca é apresentado como sentido.
- **Sensores** só começam enquanto estão ligados a algo, acompanham a rotação da tela e ficam parados onde o aparelho não tem dados. _Tocar uma inclinação de exemplo_ reproduz amostras sintéticas e avisa: a origem diz _amostra, não este aparelho_.

Sem sensores, como na maioria dos navegadores de computador, a cena continua útil: a gravidade e a inclinação de exemplo funcionam, e as linhas de sensor dizem qual entrada falta.

<<< @/../examples/catalog/shared/field/FieldScene.vue
