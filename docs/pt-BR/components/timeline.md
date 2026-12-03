---
title: Timeline
---

# Timeline

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="timeline" :height="1000" />

```vue
<MTimeline
  :items="activity"
  label="Project activity"
><template #default="{ item }"><MText :text="item.description" /></template></MTimeline>
```

| Prop                 | Type                             | Default                    | Description                                                                      |
| -------------------- | -------------------------------- | -------------------------- | -------------------------------------------------------------------------------- |
| `items`              | `readonly TimelineItem[]`        | required                   | Key estável, title, description, horário formatado, icon e status opcionais.     |
| `statusLabels`       | `Record<TimelineStatus, string>` | English labels             | complete, current, upcoming e error; o estado pode ser lido sem depender da cor. |
| `label / emptyLabel` | `string`                         | required / No activity yet | Nome acessível da lista e mensagem vazia.                                        |
| `default`            | `slot`                           | —                          | Recebe { item, index }; conteúdo permanece montado durante mudanças de estado.   |

Lista cronológica na ordem do aplicativo, com conectores, ícones de estado e entrada/indicadores Jolt. Não infere progresso nem temporizadores. Horários chegam formatados pelo app; use formatDateTime para locale e fuso. Mantenha chaves estáveis ao substituir ou reordenar dados. Movimento reduzido segue o contexto Mavis.

Cada item chega uma vez, ao entrar na tela, subindo um pouco depois do item de cima; os que já estão visíveis no carregamento chegam em sequência. O conector para o próximo item se desenha de cima para baixo quando aparece, então uma etapa nova estende a linha até ela. Quando uma etapa passa a ser a atual, um anel se espalha a partir do ícone uma vez. O conteúdo fica na árvore de acessibilidade o tempo todo e, com movimento reduzido, todos os itens aparecem na hora.

### Layout nativo

No iOS e no Android, o título quebra no espaço que sobra ao lado do horário. O catálogo mostra o título de uma oficina e o intervalo de horas completo, inclusive o sufixo UTC.

**Simulador de iPhone 17 Pro com iOS 26.2**

<a href="/images/timeline-ios-pt.png"><img alt="Simulador de iPhone 17 Pro com iOS 26.2 · Timeline" src="/images/timeline-ios-pt.png" style="width:100%;max-width:320px" /></a>

<video controls playsinline preload="none" aria-label="Simulador de iPhone 17 Pro com iOS 26.2 · Timeline" src="/media/timeline-ios-pt.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

**Emulador Android API 36**

<a href="/images/timeline-android-pt.png"><img alt="Emulador Android API 36 · Timeline" src="/images/timeline-android-pt.png" style="width:100%;max-width:320px" /></a>

<video controls playsinline preload="none" aria-label="Emulador Android API 36 · Timeline" src="/media/timeline-android-pt.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

O teste nativo aciona Aprovar e continuar e retorna à primeira entrada.

<<< @/../examples/catalog/shared/demos/TimelineDemo.vue

Na Web, no iOS e no Android, ao remover uma etapa, sua cópia visual desaparece aos poucos enquanto as seguintes sobem. Preserve a chave ao editar o texto de uma etapa.

## Desktop

No desktop, cada entrada mostra a marca de status, a linha até a próxima entrada, o horário e o texto do status, com o slot padrão logo abaixo. As entradas aparecem direto: a chegada, o traço da linha e a onda da entrada atual não são animados. Veja [Componentes de desktop](../guide/desktop-components#mtimeline).

Ao remover uma entrada, ela desaparece e as demais ocupam o espaço.
