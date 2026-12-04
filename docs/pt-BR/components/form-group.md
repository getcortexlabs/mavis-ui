---
title: Form Group
description: Agrupa editores sob um título visível e uma descrição opcional. Valores, validação e envio continuam na aplicação.
---

# Form Group

Agrupa editores sob um título visível e uma descrição opcional. Valores, validação e envio continuam na aplicação.

::: info Disponível na alpha.5
Disponível no Mavis alpha.5.
:::

<ComponentPreview component="form-group" :height="900" />

| Prop          | Tipo     | Padrão      | Uso                                                   |
| ------------- | -------- | ----------- | ----------------------------------------------------- |
| `label`       | `string` | obrigatório | Título visível e não vazio.                           |
| `description` | `string` | `''`        | Explicação opcional do grupo.                         |
| `id`          | `string` | gerado      | Identidade estável; a Web associa título e descrição. |

O slot padrão recebe seus campos. O componente não cria um `<form>` HTML, adiciona regras de obrigatoriedade ou intercepta Enter. Na Web, envolva a receita em um formulário nativo e use `type="submit"` no botão. No NativeScript, a ação chama a mesma função de envio. A apresentação nativa usa os mesmos títulos e controles; a semântica de agrupamento segue as primitivas nativas.

Use [Form Errors](./form-errors) para conectar o resumo aos métodos públicos `focus()` de Input, DatePicker, DateRangePicker ou Combobox.

<<< @/../examples/catalog/shared/demos/FormDemo.vue

Ao alterar ou limpar a descrição do grupo, o espaço que ela ocupa acompanha a transição. O leitor de tela recebe a descrição atual.

## Desktop

No desktop, o grupo é lido como um único grupo com o nome do título, e a descrição aparece abaixo na tipografia do tema. Ele não desenha marcas de obrigatório: diga no rótulo do campo que ele é obrigatório; veja [Componentes de desktop](../guide/desktop-components#mformgroup).
