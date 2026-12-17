---
title: ImageCompare
---

# ImageCompare

Na Web e no NativeScript, o divisor usa Jolt e aceita uma referência em `gesture`. A velocidade de soltura ajuda a encaixar o divisor perto do ponto central.

::: info Adicionado na RC.11.1
Incluído no Mavis 0.1.0-rc.11.1 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="image-compare" :height="850" />

```vue
<MImageCompare
  v-model="position"
  :before="original"
  :after="edited"
  label="Photo comparison"
  beforeLabel="Original"
  afterLabel="Edited"
/>
```

| Prop                                   | Tipo                                            | Contrato                                                                |
| -------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------- |
| `before / after`                       | `string`                                        | Fontes de imagem obrigatórias.                                          |
| `label / beforeLabel / afterLabel`     | `string`                                        | Nome da comparação obrigatório; rótulos padrão Before / After.          |
| `modelValue / step`                    | `number`                                        | 50 / 1, limitado a 0–100.                                               |
| `aspectRatio / orientation / disabled` | `number / 'horizontal' or 'vertical' / boolean` | 1.5 / horizontal / false.                                               |
| `hint`                                 | `boolean`                                       | `false`. Balança o divisor uma vez depois que as duas imagens carregam. |

As imagens mantêm sua geometria completa: o divisor revela um recorte, sem espremer a imagem. Arrastar acompanha o gesto; botões ou mudanças externas do modelo animam a revelação por um valor numérico Jolt. Na Web, o slider aceita setas, Shift+setas, Home/End e PageUp/PageDown. No nativo, um slider acessível complementa o controle sobre a imagem. Cancelar restaura o valor inicial. Para antes/depois, use imagens com a mesma composição; imagens diferentes também permitem comparar alternativas. MImage fornece os estados de carregamento e erro.

## Sensação

A alça se ergue e se alonga ao longo do divisor enquanto você a segura, e volta com uma mola ao soltar. Na Web, cada passo do teclado dá um leve empurrão para o lado em que ela se move, e insistir em uma das pontas gera um pequeno tranco. Com `hint`, o divisor balança uma vez depois que as duas imagens carregam, para que as pessoas descubram que ele se move. A dica nunca muda `modelValue`, o valor do slider nem o que a tecnologia assistiva lê; ela para assim que alguém arrasta, aperta uma tecla ou desativa o controle, e é dispensada com movimento reduzido.

Na Web, a importação local compartilha a decodificação, a troca de imagens e o tratamento de erros com `MImage`. A comparação usa um indicador estático de carregamento e deixa o zoom e o brilho animado fora do pacote.

<<< @/../examples/catalog/shared/demos/ImageCompareDemo.vue

## Desktop

No Mac e no Windows o divisor se move arrastando, com as setas, Page Up, Page Down, Home e End, e Escape desfaz um arraste em andamento. No Windows a primeira imagem é recortada por um scroll viewer, então os cantos não ficam arredondados onde o corte passa. Veja [Componentes de desktop](../guide/desktop-components#mimagecompare).
