---
title: ImageViewer
---

# ImageViewer

Com zoom de 100%, arraste na horizontal para visualizar e solicitar a foto vizinha. Com zoom maior, arraste para mover a foto. Em repouso, arraste para baixo para fechar. Mantenha a chave da imagem em `v-model` para voltar à foto anterior se o app recusar a troca. A Web carrega a transição compartilhada e o zoom na primeira abertura.

::: info Adicionado na RC.11.1
Incluído no Mavis 0.1.0-rc.11.1 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="image-viewer" :height="850" />

```vue
<MImageViewer v-model="photo" v-model:open="open" :images="images" label="Postcards" />
```

| Prop                                                                                            | Tipo                     | Contrato                                                                                          |
| ----------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------- |
| `images`                                                                                        | `readonly ViewerImage[]` | Obrigatório. key única, src completo, alt descritivo; thumbnail, caption e aspectRatio opcionais. |
| `modelValue / open`                                                                             | `ChoiceValue / boolean`  | Seleção e apresentação controladas. Seleção removida usa a primeira imagem.                       |
| `maxZoom / disabled`                                                                            | `number / boolean`       | 4 / false. A escala de zoom começa em 1.                                                          |
| `closeLabel / previousLabel / nextLabel / zoomInLabel / zoomOutLabel / resetLabel / errorLabel` | `string`                 | Controles e mensagem de falha traduzíveis.                                                        |

Abra uma miniatura para acompanhá-la até a galeria. O shared layout do Jolt conecta as duas apresentações; o controlador de zoom cuida de pinça, arraste, toque duplo e fechamento vertical. Botões oferecem zoom, restauração e navegação sem exigir gestos. Ao fechar com zoom, a imagem retorna primeiro à escala de repouso.

Na Web, o dialog modal contém o foco, fecha com Escape e devolve o foco ao acionador. Na escala inicial, setas na imagem trocam fotos. Com zoom, as setas movem a imagem e Escape primeiro restaura o zoom; outro Escape fecha. +/− ajustam o zoom e 0 restaura. No nativo, use dentro de `MScreen`: sua camada controla a apresentação e o botão Voltar do Android. A transição conectada exige imagens na mesma página/janela e tem fallback quando a origem está indisponível, recortada ou não pode ser capturada. A galeria independente volta à sua própria grade de miniaturas.

Os eventos `update:modelValue`, `update:open`, `close` e `error` preservam o estado na aplicação. Zoom não modifica o arquivo da imagem.

## Sensação

Enquanto você arrasta a foto para baixo para fechá-la, o fundo e a barra superior somem junto com o dedo, deixando a página aparecer por trás; soltar antes da hora traz tudo de volta. Na Web, os controles de baixo também somem. Ao trocar de foto, a próxima desliza a partir do lado pedido, e o zoom fica disponível assim que ela assenta. Com movimento reduzido, a foto troca no lugar. Abrir e fechar continuam acompanhando a miniatura pelo shared layout do Jolt.

Na Web, a área da foto agora vem depois dos controles na ordem do teclado, e o Tab percorre os controles e a área da foto. As setas na área da foto continuam trocando as fotos.

## Retorno a uma coleção virtualizada de fotos

<a href="/playground/#/showcase/postcards?lang=pt">Cartões-postais</a> abre uma rota a partir de uma linha reciclada da `MVirtualList`. A aplicação controla a coleção, as guardas e a confirmação da rota. Quando a miniatura emitir `load`, atribua ao link `MCard` que a contém a mesma `sharedTag` da `MBox` que envolve a `MImage` ampliável do detalhe. O contêiner do detalhe tem altura fixa enquanto a foto carrega. Os dois contêineres permitem que o NativeScript capture ambas as pontas da transição. O rótulo desse link identifica o destino do foco pelo teclado, VoiceOver e TalkBack. Configure `zoom` acima de 1 e passe `returnEntry` à foto do detalhe. Na escala mínima, o Jolt mantém a imagem onde o usuário soltou o dedo enquanto a aplicação decide se deve voltar. Um veto devolve a foto à posição de leitura. Com a foto ampliada, o arraste vertical percorre a imagem.

Crie a entrada com `gesture: 'photo'`, uma `key` estável e a `region` do detalhe. Em `realize(context)`, use a referência **atual** da lista após a montagem da rota da coleção. A lista localiza o item nos dados atuais, exibe a linha e verifica a identidade e os limites estáveis da superfície marcada. `fallbackFocusId` identifica um controle focável na coleção para o caso de remoção do item ou de expiração do prazo da miniatura. No NativeScript, coordene o cartão e o controle alternativo com o destino de retorno de `useNavigationFocus` do roteador para que o anúncio de página chegue ao mesmo controle. Com exploração por toque ativa no Android, o catálogo mantém a coleção acessível durante o retorno. Ele usa a chave atual e dispensa a captura visual que ocultaria a página do TalkBack. O botão Voltar dá acesso ao mesmo retorno por teclado e tecnologia assistiva. Colocar o app nativo em segundo plano encerra a entrada visual. Ao retomar, Voltar consulta a guarda novamente e restaura a coleção pela chave atual.

O exemplo está no repositório e usa a Mavis RC.19 com o Jolt RC.19.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/postcard-return-web-pt.mp4"></video>

Chromium. A foto volta à posição inicial após um veto. A reordenação muda a linha visível e a remoção leva o foco ao controle da coleção.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/postcard-return-ios-pt.mp4"></video>

Simulador de iPhone. Gestos do sistema demonstram o veto, o retorno à fotografia movida e a volta à coleção após a remoção. Ao retomar o app da tela de início, Voltar respeita o veto e restaura a foto movida.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/postcard-return-android-pt.mp4"></video>

Emulador Android. Toques do sistema arrastam a foto, voltam à sua linha atual e reabrem a coleção após a remoção. O trecho final retoma o app da tela de início, demonstra o veto e restaura a foto movida.

<<< @/../examples/catalog/shared/demos/ImageViewerDemo.vue

## Desktop

No Mac e no Windows o visualizador abre numa camada acima da tela, mantém o teclado dentro dela e o devolve à miniatura que o abriu. `+`, `-` e `0` controlam o zoom, as setas trocam de imagem ou movem a imagem ampliada, e arrastar com o ponteiro faz o mesmo. Veja [Componentes de desktop](../guide/desktop-components#mimageviewer).
