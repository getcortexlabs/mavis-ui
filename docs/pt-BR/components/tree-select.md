---
title: TreeSelect
---

# TreeSelect

::: info RC.12.1
Incluído na RC.12.1 para Vue + Vite, Nuxt e NativeScript.
:::

<ComponentPreview component="tree-select" :height="1100" />

```vue
<MTreeSelect
  v-model="selected"
  v-model:expanded="expanded"
  :nodes="nodes"
  multiple
  label="Disciplines"
/>
```

| Prop                             | Type                      | Default              | Contract                                                                                  |
| -------------------------------- | ------------------------- | -------------------- | ----------------------------------------------------------------------------------------- |
| `nodes`                          | readonly TreeSelectNode[] | required             | ID único, label, children/disabled/selectable opcionais; até 2000 nós e 32 níveis.        |
| `modelValue / expanded`          | readonly string[]         | [] / []              | IDs selecionados e expandidos, ambos controlados. Seleção simples aceita no máximo um ID. |
| `multiple / disabled / animated` | boolean                   | false / false / true | Seleção múltipla, bloqueio de edição e entrada por opacidade com Jolt.                    |
| `label / id`                     | string                    | required / optional  | Nome acessível do componente e ID estável opcional.                                       |

A busca revela descendentes correspondentes e seus ancestrais sem alterar a expansão controlada. Pais desabilitados desabilitam seus descendentes. A seleção é explícita por nó, sem cascata nem estados parciais implícitos. IDs selecionados desconhecidos são preservados. Limpar remove apenas IDs habilitados e selecionáveis. Botões e checkboxes usam Tab, Enter e Espaço; Escape fecha o popover e devolve o foco ao acionador. Os rótulos dos controles são traduzíveis. Não inclui virtualização nem carregamento assíncrono da árvore.

`update:modelValue` → `string[]`; `update:expanded` → `string[]`.

Novas linhas se acomodam nas posições finais com Jolt, uma após a outra, descendo alguns pixels a partir da linha que as revelou. Opções que já estão na tela nunca se movem, então expandir ou filtrar não desloca outra opção sobre o alvo de um clique. O controle de expansão é uma seta que gira com uma mola; o nome acessível continua dizendo Expandir ou Recolher. Na seleção simples, a opção escolhida mostra um check que surge com um pequeno salto. A seleção não reinicia a animação das linhas. Use `:animated="false"` para apresentação estática; com movimento reduzido, as novas linhas aparecem na hora.

<<< @/../examples/catalog/shared/demos/TreeSelectDemo.vue

Na Web, as linhas de um ramo recolhido podem desaparecer gradualmente no mesmo lugar. No iOS e no Android, a remoção é imediata até o [Jolt oferecer suporte à saída isolada](https://github.com/rafaelaugustos/jolt/issues/710). As opções restantes ficam paradas durante a saída para preservar o alvo do mouse ou do toque.

## Desktop

A árvore abre abaixo do campo. Use a busca ou expanda um ramo com as setas ou com seu botão. As linhas removidas desaparecem gradualmente e os controles que ficam assumem a nova posição na hora. Veja [Componentes de desktop](../guide/desktop-components#mtreeselect).
