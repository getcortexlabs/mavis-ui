---
title: SpeedDial
---

# SpeedDial

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="speed-dial" :height="1000" />

```vue
<MSpeedDial
  v-model:open="open"
  label="Create something"
  :actions="actions"
  @select="handleAction"
/>
```

| Prop                           | Type                        | Default                      | Contract                                                                                                          |
| ------------------------------ | --------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `material`                     | `solid / glass`             | tema                         | Define o material deste componente. Veja [Material das barras e ações](../guide/platform-motion#chrome-material). |
| `label / actions`              | string / SpeedDialAction[]  | required                     | Acionador visível e ações nomeadas.                                                                               |
| `open`                         | boolean                     | false                        | Controlado por v-model:open.                                                                                      |
| `direction`                    | up or down                  | up                           | Direção preferencial.                                                                                             |
| `disabled / icon / closeLabel` | boolean / IconName / string | false / plus / Close actions | Disponibilidade, ícone e ação explícita de fechar.                                                                |

Ações rápidas controladas usando o ciclo de vida de Popover. Cada ação tem value único, label, icon e disabled opcionais. A seleção emite select(value, action) e solicita fechamento. A operação pertence à aplicação. Jolt anima o painel e a entrada sequencial; teclado e foco continuam sob responsabilidade de Popover. Escape, clique externo e Voltar nativo seguem as regras da camada existente. direction escolhe abertura preferencial para cima/baixo; na Web, ajusta ao viewport. No nativo, usa a camada de popover existente.

As ações se abrem a partir do acionador: a mais próxima chega primeiro e cada uma das seguintes percorre um pouco mais com uma mola. A primeira ação, que recebe o foco quando o painel abre, apenas aparece em fade, para que o controle focado nunca se mova.

<<< @/../examples/catalog/shared/demos/SpeedDialDemo.vue

Ao abrir ou fechar o menu, o ícone do acionador gira até o próximo estado. O acionador mantém o nome acessível e informa o estado expandido durante a troca.

No iOS e no Android, o painel se alinha ao botão visível mesmo quando a linha ocupa a largura da tela.

## Desktop

O MSpeedDial é um botão principal que abre, dentro da janela, um menu com as suas ações, igual no Mac e no Windows e com o teclado de um menu. `direction` coloca o menu abaixo ou acima do botão. Veja [Componentes de desktop](../guide/desktop-components#mspeeddial).
