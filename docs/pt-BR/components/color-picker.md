---
title: ColorPicker
---

# ColorPicker

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="color-picker" :height="1100" />

```vue
<MColorPicker v-model="color" label="Signature color" alpha />
```

| Prop                                                                                                   | Type              | Default      | Contrato                                                                  |
| ------------------------------------------------------------------------------------------------------ | ----------------- | ------------ | ------------------------------------------------------------------------- |
| `modelValue`                                                                                           | string            | #9C5270      | Entrada HEX ou RGB(A); eventos emitem #RRGGBB ou #RRGGBBAA em maiúsculas. |
| `alpha / animated`                                                                                     | boolean           | false / true | Canal alfa e transição opcional da prévia com Jolt.                       |
| `palette`                                                                                              | readonly string[] | six colors   | Cores HEX/RGB válidas, oferecidas como botões.                            |
| `disabled / readonly`                                                                                  | boolean           | false        | Impedem mudanças por campos, controles e paleta.                          |
| `colorLabel / hueLabel / saturationLabel / brightnessLabel / alphaLabel / paletteLabel / invalidLabel` | string            | English      | Rótulos e validação podem ser traduzidos.                                 |

Rascunhos inválidos ficam visíveis sem alterar o modelo. Sliders controlam HSV e opacidade; a matiz é preservada quando a saturação está zerada. A prévia grande anima um gradiente decorativo opaco; a cor canônica preserva o alfa. Não interpreta variáveis CSS arbitrárias.

A prévia mostra uma amostra `Aa` e o código da cor em quase preto ou branco, o que for mais legível sobre as duas cores do gradiente, e o ângulo do gradiente acompanha a matiz enquanto você a arrasta. Escolher uma cor da paleta dá um pequeno impulso na prévia e faz o ponto da amostra escolhida surgir com um pop. A prévia continua oculta das tecnologias assistivas; com `animated` desligado ou movimento reduzido, ela apenas muda.

<video controls playsinline preload="none" aria-label="Chromium · Paleta do ColorPicker" src="/media/color-picker-outline-web-pt.mp4" style="width:100%;border-radius:16px"></video>

Chromium, com mouse. Ao selecionar uma cor, o fundo do botão muda e a amostra mantém a borda de um pixel do tema ativo.

<<< @/../examples/catalog/shared/demos/ColorPickerDemo.vue

## Desktop

No desktop, cada canal é uma trilha que segue o arraste e as setas, com Page Up e Page Down para passos de dez e Home e End para os extremos. A prévia muda na hora, então `animated` não tem efeito ali; veja [Componentes de desktop](../guide/desktop-components#mcolorpicker).
