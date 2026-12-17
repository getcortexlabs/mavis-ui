---
title: ImageCropper
---

# ImageCropper

Na Web e no NativeScript, o Jolt combina arraste e pinça. Passe em `gesture` uma referência estável de `createMotionGesture()` para coordenar com a sheet. A rotação continua em passos de 90° porque as coordenadas e os dois exportadores usam retângulos alinhados aos eixos da imagem.

::: info RC.12.1
Incluído na RC.12.1 para Vue + Vite, Nuxt e NativeScript.
:::

<ComponentPreview component="image-cropper" :height="1100" />

```vue
<MImageCropper v-model="crop" :src="image" label="Cover" :aspectRatio="1" @export="saveExport" />
```

| Prop                   | Type                       | Default              | Contract                                                                                                                        |
| ---------------------- | -------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `src / modelValue`     | string / ImageCrop \| null | required / null      | Imagem decodificada e recorte controlado {x,y,width,height,rotation}; coordenadas em pixels após rotação de um quarto de volta. |
| `aspectRatio / output` | number / CropExportOptions | 1 / PNG, quality .92 | Proporção 0.1–10; mimeType PNG/JPEG, quality 0–1 e width opcional. Dimensões de saída entre 1–4096px.                           |
| `animated / disabled`  | boolean                    | true / false         | Acomodação Jolt e bloqueio de edição/exportação.                                                                                |
| `label / id`           | string                     | required / optional  | Nome acessível do componente e ID estável opcional.                                                                             |

Arraste para deslocar, faça pinça para ampliar ou use os botões direcionais, o slider de zoom e a rotação de 90°. Escape/cancelamento do ponteiro restaura o recorte não confirmado na Web. O modelo é canônico; a aplicação precisa aceitar as atualizações emitidas. Um modelo null encaixa a imagem na proporção solicitada. Limpe modelValue ao trocar para uma imagem/proporção incompatível. A Web exporta data URI PNG/JPEG via Canvas; imagens remotas precisam permitir CORS. iOS/Android desenham nativamente e exportam um arquivo temporário. O objeto exportado inclui uri, width, height, mimeType e dispose() assíncrono; o consumidor é dono do resultado e deve chamar dispose() após usar o arquivo temporário nativo. Limite de 40 megapixels decodificados. Recorte raster, sem filtros, ângulos arbitrários ou edição SVG. Falhas emitem error; carregamentos e exportações obsoletos são liberados ao trocar a origem/desativar. Botões explícitos oferecem alternativas aos gestos nativos.

`update:modelValue` → `ImageCrop`; `export` → `CropExport`; `load` → `{width,height}`; `error` → `{stage,message}`. Exposed `export()` returns `Promise<CropExport | undefined>`.

O movimento usa Jolt e respeita movimento reduzido. Use `:animated="false"` para apresentação estática.

As guias da regra dos terços ficam discretas em repouso e se acendem enquanto você arrasta ou faz pinça, voltando a se apagar quando você solta. Os botões de direção, o slider de zoom, girar e redefinir também as acendem por um instante, e com `animated` a foto vai com uma mola até o novo recorte. As guias são decorativas e ficam ocultas para a tecnologia assistiva.

Na Web, o recortador só observa a rolagem da página e o redimensionamento da janela durante um gesto. Ambos cancelam o ajuste em curso. A rotação continua em passos de 90° para manter as coordenadas em pixels do retângulo exportado alinhadas à imagem girada.

Na Web, arraste para mover a foto, faça pinça ou use Ctrl com a roda do mouse para ajustar o zoom. A roda sozinha continua rolando a página. O Jolt move a prévia durante o gesto e a Mavis atualiza o recorte ao soltar.

<<< @/../examples/catalog/shared/demos/ImageCropperDemo.vue

## Desktop

No Mac e no Windows o quadro se move sobre a imagem arrastando ou com as setas, e o controle deslizante e as teclas `+` e `-` ajustam o zoom; o resultado é o retângulo em `modelValue`. Os hosts ainda não codificam nem giram imagens, então não há botões de exportar e girar, `export()` emite `error` com a etapa `export`, e no Mac uma imagem salva com resolução diferente de 72 dpi é medida em pontos. Veja [Componentes de desktop](../guide/desktop-components#mimagecropper).
