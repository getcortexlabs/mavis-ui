---
title: Menu
---

# Menu

::: info Alpha.10
Disponível no Mavis alpha.11 para Vue Web e NativeScript. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="menu" :height="800" />

```vue
<MMenu
  v-model:open="open"
  label="Actions"
  triggerLabel="Actions"
  :items="actions"
  @select="onAction"
/>
```

| Propriedade            | Tipo            | Padrão               | Descrição                                                                            |
| ---------------------- | --------------- | -------------------- | ------------------------------------------------------------------------------------ |
| `items`                | `MenuItem[]`    | `required`           | Ações com value, label, icon, disabled e destructive; grupo/separador com key única. |
| `open / v-model:open`  | `boolean`       | `false`              | Visibilidade controlada.                                                             |
| `label / triggerLabel` | `string`        | `required`           | Nome do menu e texto do acionador.                                                   |
| `placement / width`    | `Popover props` | `bottom-start / 280` | Apresentação ancorada compartilhada.                                                 |

Menu de ações de um nível, composto sobre Popover. `select(value, item)` emite apenas para ação habilitada e solicita fechamento com motivo `select`. Números e strings mantêm identidades distintas. Na Web suporta Enter/Espaço, setas, Home/End, busca pela primeira letra e Escape com retorno de foco. Setas pulam ações desabilitadas. Grupos são títulos visuais; separadores não são ações. No nativo usa botões Mavis acessíveis em camada ancorada. Submenus, seleção checkbox/radio e execução assíncrona não fazem parte deste contrato; tarefas e confirmações pertencem à aplicação.

## Movimento

O menu nasce do acionador como o Popover, e as ações chegam uma depois da outra pelo lado do acionador, poucos pixels cada, então um menu longo não espera pelo fim. A ação escolhida dá um salto e o menu espera cerca de um sétimo de segundo antes de fechar, tempo suficiente para ver o que foi escolhido. `select` continua sendo emitido na hora; só `update:open` e `close` esperam. Com movimento reduzido o menu fecha na hora. Foco, busca por letra e setas funcionam enquanto as ações ainda estão chegando.

<<< @/../examples/catalog/shared/demos/MenuDemo.vue

## Desktop

O MMenu abre abaixo do gatilho, ou no ponteiro com o clique secundário, e navega com as setas, Home, End e as primeiras letras de um item; Enter escolhe e Tab sai, igual no Mac e no Windows. Os itens não têm campo de atalho no contrato, então nenhum atalho aparece. Veja [Componentes de desktop](../guide/desktop-components#mmenu).
