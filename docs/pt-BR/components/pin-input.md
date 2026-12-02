---
title: PinInput
---

# PinInput

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="pin-input" :height="1000" />

```vue
<MPinInput
  v-model="code"
  label="Verification code"
  :length="6"
  autocomplete="one-time-code"
  @complete="checkCode"
/>
```

| Prop                             | Type    | Default          | Contract                                       |
| -------------------------------- | ------- | ---------------- | ---------------------------------------------- |
| `modelValue / label`             | string  | empty / required | Código numérico e nome acessível.              |
| `length`                         | number  | 6                | Inteiro entre 2 e 12.                          |
| `disabled / readonly / required` | boolean | false            | Disponibilidade e validação de formulário Web. |
| `id / name / form`               | string  | —                | Id do editor e associação ao formulário Web.   |
| `error / helperText`             | string  | —                | Mensagem de validação/ajuda associada.         |

Um editor real sob células decorativas preserva seleção, colagem e preenchimento automático. Strings numéricas mantêm zeros à esquerda; dígitos de largura completa e separadores colados são normalizados. complete(value) ocorre quando uma edição do usuário completa o código, não após uma atualização programática. O componente não verifica códigos nem autentica. O preenchimento nativo depende do sistema e da configuração do aplicativo. Na Web, usa one-time-code, um campo de formulário nomeado e validação pattern; focus()/blur() atuam no editor.

<<< @/../examples/catalog/shared/demos/PinInputDemo.vue

## Movimento

Cada dígito surge com um salto na sua célula quando chega, e um código completo é recebido por uma onda curta que passa pelas células em ordem. Um código colado dispensa os saltos individuais e só mostra a onda. Quando um `error` aparece, a fileira de células balança uma vez. As células são decorativas: o editor real que fica sobre elas nunca se move, então digitação, seleção e preenchimento automático seguem intactos. Com movimento reduzido nada se move; um dígito novo apenas aparece em fade.

## Desktop

No desktop, cada dígito tem seu próprio editor: digitar passa para o próximo, Backspace num dígito vazio volta, as setas andam entre os dígitos e um código colado preenche a partir de onde caiu. Os dígitos depois do primeiro vazio esperam que ele seja preenchido, e `name` e `form` não têm efeito fora do navegador; veja [Componentes de desktop](../guide/desktop-components#mpininput).
