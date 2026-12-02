---
title: TagInput
---

# TagInput

Prévia para Vue Web e NativeScript em iOS e Android.

<ComponentPreview component="tag-input" :height="660" />

```vue
<MTagInput
  v-model="tags"
  label="Tags da foto"
  addLabel="Adicionar tag"
  removeLabel="Remover"
  :maxTags="8"
/>
```

Enter ou vírgula confirma uma tag. Cole uma lista separada por vírgulas ou quebras de linha para adicionar várias. O campo remove espaços nas pontas e ignora diferenças de caixa ao verificar duplicatas. Tags acima de `maxTags` ficam no editor. Cada chip tem uma ação de remoção. Na Web, Backspace no campo vazio remove a última tag. Traduza as ações com `addLabel` e `removeLabel`.

Uma tag nova surge com um pequeno salto no lugar onde entra; uma tag removida encolhe enquanto as outras fecham o espaço, e o modelo muda na hora. Digitar uma tag que já existe limpa o editor e faz a tag existente tremer, para deixar claro por que nada foi adicionado. Ao atingir `maxTags`, todas as tags tremem juntas e o texto extra fica no editor. O editor mantém o foco e nunca se move. Com movimento reduzido, o resultado é o mesmo, sem o movimento.

<<< @/../examples/catalog/shared/demos/TagInputDemo.vue

## Desktop

No desktop, vírgula ou Return confirma uma tag e Backspace com o campo vazio remove a última, como na Web. As tags entram e saem sem animação; veja [Componentes de desktop](../guide/desktop-components#mtaginput).
