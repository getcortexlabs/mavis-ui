---
title: Tour
---

# Tour

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="tour" :height="1100" />

```vue
<MTour v-model="step" :steps="steps" label="Getting started">
  <MTourTarget name="editor"><MInput v-model="name" label="Name" /></MTourTarget>
</MTour>
```

| Prop                                              | Type                | Default  | Contrato                                                         |
| ------------------------------------------------- | ------------------- | -------- | ---------------------------------------------------------------- |
| `steps`                                           | readonly TourStep[] | required | Id único, título e descrição. id corresponde a MTourTarget.name. |
| `modelValue`                                      | string \| null      | null     | Id do passo atual; null encerra o tour.                          |
| `animated`                                        | boolean             | true     | Feedback opcional das instruções, junto ao movimento do Popover. |
| `spotlight`                                       | boolean             | false    | Esmaece os outros alvos enquanto um passo é exibido.             |
| `nextLabel / backLabel / skipLabel / finishLabel` | string              | English  | Ações de navegação traduzíveis.                                  |
| `MTourTarget.name`                                | string              | required | Alvo único dentro do tour que o contém.                          |

Envolva conteúdo existente em MTourTarget; ele permanece montado durante todo o tour. Os alvos são componentes compartilhados explícitos, sem seletores do document. O alvo ativo recebe contorno, é revelado na rolagem e ancora um Popover. Alvos ausentes emitem missing(id) e propõem o próximo passo registrado. finish(reason) distingue complete, skip, missing e o fechamento do Popover. Ao encerrar, restaura o foco anterior quando a plataforma permite. Na Web não é modal; o Popover nativo usa sua camada nativa. Não há máscara escura com recorte: `spotlight` apenas reduz a opacidade dos outros alvos, que continuam utilizáveis.

Com `animated`, o contorno é um anel que aparece e se acomoda no alvo atual, o título e a descrição do passo chegam um depois do outro, e pontos ao lado da contagem marcam o progresso. Só a opacidade e o anel se movem, então um alvo com foco fica parado. Com movimento reduzido, os esmaecimentos continuam, sem deslocamento.

### Layout nativo

Um alvo personalizado usa a largura disponível no cartão para seu conteúdo. O título pode quebrar em várias linhas e o campo do nome da viagem fica dentro do cartão. Cada par de capturas mostra Mavis à esquerda e Midnight à direita.

**Simulador de iPhone 17 Pro com iOS 26.2**

<a href="/images/tour-ios-pt.png"><img alt="Simulador de iPhone 17 Pro com iOS 26.2 · Tour" src="/images/tour-ios-pt.png" style="width:100%;max-width:600px" /></a>

<video controls playsinline preload="none" aria-label="Simulador de iPhone 17 Pro com iOS 26.2 · Tour" src="/media/tour-ios-pt.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

**Emulador Android API 36**

<a href="/images/tour-android-pt.png"><img alt="Emulador Android API 36 · Tour" src="/images/tour-android-pt.png" style="width:100%;max-width:600px" /></a>

<video controls playsinline preload="none" aria-label="Emulador Android API 36 · Tour" src="/media/tour-android-pt.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

O teste nativo abre o tour, avança uma etapa e o encerra nos dois temas.

<<< @/../examples/catalog/shared/demos/TourDemo.vue

## Desktop

O MTour mostra cada etapa num painel ao lado do MTourTarget, rolando o alvo até ele aparecer, e devolve o teclado para onde estava quando o tour termina, igual no Mac e no Windows. Veja [Componentes de desktop](../guide/desktop-components#mtour).
