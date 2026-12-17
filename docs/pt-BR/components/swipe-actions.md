---
title: SwipeActions
---

# SwipeActions

::: info Adicionado na RC.11.1
Incluído no Mavis 0.1.0-rc.11.1 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="swipe-actions" :height="850" />

```vue
<MSwipeActions
  v-model="side"
  label="Message"
  :start="favorites"
  :end="archive"
  @action="handleAction"
>
  <MText text="Weekend plans" />
</MSwipeActions>
```

| Prop                                   | Tipo                        | Contrato                                                                                                                    |
| -------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`                           | `'start' \| 'end' \| null`  | Lado aberto; padrão null.                                                                                                   |
| `start / end`                          | `readonly SwipeAction[]`    | Ações com value única, label visível e icon, disabled e destructive opcionais.                                              |
| `actionWidth / direction`              | `number / 'ltr' or 'rtl'`   | 96 / ltr. Largura por ação e direção lógica de leitura.                                                                     |
| `disabled / actionsLabel / closeLabel` | `boolean / string / string` | Desativa a interação e traduz os controles.                                                                                 |
| `gesture`                              | `MotionGesture`             | Experimental. Recebe o deslizar da linha, para [relações entre gestos](/pt-BR/guide/platform-motion#relacoes-entre-gestos). |

Arraste horizontalmente para revelar ações. O Jolt acompanha o gesto e acomoda a linha; a velocidade de soltura ajuda a escolher o lado. Deslizar nunca executa uma ação automaticamente. O menu Ações expõe todas as opções ao teclado e à navegação assistiva. Escape e Fechar ações retornam ao repouso. `direction="rtl"` inverte os lados lógicos.

O evento `action` entrega a ação selecionada. A aplicação controla arquivamento, exclusão e desfazer; o componente fecha após uma ação. Use uma ou duas ações curtas por lado para preservar espaço em telas estreitas. Mantenha controles horizontais complexos fora da superfície de deslize.

Durante o arraste, cada grupo de ações cresce a partir de uma pose menor e mais clara conforme a linha o descobre. Quando um lado abre, as ações pulsam uma após a outra a partir da borda do card; no NativeScript a linha abre com um toque háptico leve. O texto da linha não é selecionado durante o deslize.

## Largura das ações

No NativeScript, o deslocamento da linha controla a aparência dos botões por meio de um valor compartilhado. A Mavis evita o toque acidental ao fim do arraste sem precisar de um callback a cada movimento. Um novo toque pode ativar a ação imediatamente.

Cada botão ocupa a largura definida em `actionWidth`, em pixels CSS na Web ou em pixels independentes de densidade no NativeScript. Com a largura padrão, uma ação desloca a linha em 96 e duas ações no mesmo lado a deslocam em 192. Aumente a largura se a palavra mais longa de uma tradução precisar de mais espaço.

Na Mavis RC.25, o deslocamento da linha controla a escala e a opacidade das ações. A largura de toque permanece fixa. As ações fechadas ficam fora do foco do teclado. Um gesto interrompido volta ao lado escolhido pelo aplicativo. [Veja os dois gestos no Chromium](../guide/motion#drag-values).

<video controls playsinline preload="none" aria-label="Gestos de toque revelam Favoritar, Desmarcar e Arquivar no Chromium" src="/media/swipe-actions-web-pt.mp4" style="width:100%;max-width:438px;border-radius:16px"></video>

Chromium com entrada por toque emulada. Deslizar para a direita revela Favoritar e Desmarcar. Deslizar para a esquerda revela Arquivar. Tocar nos botões expostos atualiza a mensagem, e Desfazer a traz de volta.

<video controls playsinline preload="none" aria-label="Gesto de deslizar, arquivamento e restauração no simulador de iOS" src="/media/swipe-actions-ios-pt.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

Simulador de iOS, catálogo NativeScript. Os gestos de deslizar revelam os dois lados da mensagem. Os toques marcam e desmarcam a favorita, arquivam a mensagem e a restauram.

<video controls playsinline preload="none" aria-label="Ações ao deslizar no emulador Android" src="/media/swipe-actions-android-pt.mp4" style="width:100%;max-width:360px;border-radius:16px"></video>

Emulador Android, catálogo NativeScript. Os gestos de deslizar expõem por inteiro os botões Favoritar, Desmarcar e Arquivar. Tocar em Desfazer restaura a mensagem.

<<< @/../examples/catalog/shared/demos/SwipeActionsDemo.vue

## Desktop

No Mac e no Windows, a linha é arrastada para o lado com o ponteiro para mostrar as ações, e um clique secundário nela abre as mesmas ações num menu, como faz o botão de ações. `gesture` não tem efeito no desktop. Veja [Componentes de desktop](../guide/desktop-components#mswipeactions).
