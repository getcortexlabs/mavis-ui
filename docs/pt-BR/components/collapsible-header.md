---
title: CollapsibleHeader
---

# CollapsibleHeader

::: info Incluído na RC.12
Disponível no Mavis 0.1.0-rc.12 para Vue + Vite, Nuxt e NativeScript. Mantenha os pacotes Mavis na mesma versão.
:::

<ComponentPreview component="collapsible-header" :height="1000" />

```vue
<MCollapsibleHeader title="Field notes" :image="cover" :height="540">
  <MColumn padding="lg"><Stories /></MColumn>
</MCollapsibleHeader>
```

| Prop                                        | Type             | Default                       | Contract                                                               |
| ------------------------------------------- | ---------------- | ----------------------------- | ---------------------------------------------------------------------- |
| `title / subtitle / image`                  | string           | —                             | Título, texto de apoio e imagem decorativa opcional.                   |
| `height / expandedHeight / collapsedHeight` | number           | 540 / 240 / 64                | Altura finita; expanded deve superar collapsed, que deve ser positivo. |
| `parallax / sectionHeight`                  | number           | 0.35 / 0                      | Fração de parallax entre 0 e 1 e altura da seção fixa.                 |
| `back / backLabel / topLabel`               | boolean / string | false / Go back / Back to top | Ação de retorno opcional e controles traduzíveis.                      |

Cabeçalho com imagem e duas apresentações do título. O conteúdo rola em uma região com altura definida; o componente não cria uma Page nativa. Use dentro de MScreen, evitando dar a esta região e ao pai a mesma responsabilidade de rolagem. Jolt controla colapso, parallax e limpeza. Slots: default, artwork, leading, actions e section. Ao usar section, defina sectionHeight com a altura da composição. O evento back pertence à aplicação; o botão de topo retorna esta região ao início.

Passe chaves de texto estáveis em `itemKeys` e renderize cada linha no slot `#item="{ itemKey, index }"`. Para inserir no início, use `preserveAnchor(change)` na referência do componente. Durante uma atualização, `context.commit(change)` já preserva a linha visível. Ao trocar de feed, mude `sourceKey` para cancelar a requisição anterior e voltar ao topo.

Linhas adicionadas depois da primeira renderização chegam em sequência enquanto a linha visível mantém o lugar; com movimento reduzido, a entrada é omitida. O botão Voltar ao topo fica esmaecido com o cabeçalho expandido e ganha força total à medida que ele recolhe, acompanhando a rolagem só com opacidade.

<<< @/../examples/catalog/shared/demos/CollapsibleHeaderDemo.vue
