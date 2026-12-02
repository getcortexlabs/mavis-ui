---
title: CommandPalette
---

# CommandPalette

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="command-palette" :height="1000" />

```vue
<MCommandPalette v-model:open="open" :items="commands" label="Commands" @select="run" />
```

| Prop                                                                         | Type                     | Default         | Description                                                                                      |
| ---------------------------------------------------------------------------- | ------------------------ | --------------- | ------------------------------------------------------------------------------------------------ |
| `items`                                                                      | `readonly CommandItem[]` | required        | Comandos com value, label, description, group, keywords, icon, disabled e atalho apenas visual.  |
| `open / query`                                                               | `boolean / string`       | false / local   | Apresentação controlada e busca opcionalmente controlada. Busca local é limpa ao fechar.         |
| `shortcut / loading / disabled`                                              | `boolean`                | false           | Cmd/Ctrl+K opcional na Web; loading bloqueia seleção enquanto o app busca.                       |
| `label / searchLabel / placeholder / emptyLabel / loadingLabel / closeLabel` | `string`                 | see source      | Título, busca e mensagens localizáveis.                                                          |
| `returnFocus`                                                                | `SheetReturnFocus`       | captured opener | Destino de foco Web ao fechar: ID do elemento (sem `#`), callback ou `false`, herdado de MSheet. |

A busca ignora acentos e combina todos os termos com rótulos, descrições, grupos e palavras-chave. Setas percorrem ações disponíveis; Home/End funcionam nos resultados, Enter seleciona e Escape fecha. O atalho Web é opcional, ignora editores, composição e outros diálogos, e é removido ao desmontar. No nativo, uma Sheet apresenta busca e ações explícitas. O aplicativo executa comandos e controla requisições; selecionar fecha a paleta. Atalhos dos itens são dicas visuais.

Eventos: `update:open(boolean)`, `update:query(string)`, `select(ChoiceValue, CommandItem)`.

## Movimento

Ao abrir, os resultados chegam numa cascata curta abaixo da busca. Quando a consulta estreita ou amplia a lista, os resultados novos entram em sequência, os que deixaram de combinar somem e os demais deslizam para o lugar. Um destaque marca o resultado da próxima ação: o que tem o foco do teclado ou, enquanto você digita, o primeiro resultado disponível, que o Enter executaria. Ele desliza entre as linhas conforme isso muda. Quando nada combina, um ícone de busca aparece acima da mensagem e dá uma pequena sacudida a cada consulta que continua sem resultado. A mensagem de `status`, a ordem de foco e todos os nomes acessíveis mudam na hora; uma linha que recebe o foco enquanto chega assenta imediatamente. Com movimento reduzido, as entradas são omitidas e o destaque assenta direto. Em cores forçadas, o destaque vira um contorno.

<<< @/../examples/catalog/shared/demos/CommandPaletteDemo.vue

## Desktop

O MCommandPalette abre dentro da janela com o teclado no campo de busca, onde as setas movem o comando destacado e Enter o executa; `shortcut` abre a paleta com Command-K no Mac e Control-K no Windows. `returnFocus` não tem efeito: o teclado sempre volta ao controle que o tinha. Veja [Componentes de desktop](../guide/desktop-components#mcommandpalette).
