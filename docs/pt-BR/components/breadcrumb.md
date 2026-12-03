---
title: Breadcrumb
---

# Breadcrumb

::: info Adicionado na alpha.11
Incluído no Mavis 0.1.0-alpha.11 para Vue + Vite, Nuxt e NativeScript iOS/Android. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="breadcrumb" :height="1000" />

```vue
<MBreadcrumb :items="path" :maxItems="3" label="Breadcrumb" />
```

| Prop                  | Type                        | Default                     | Description                                                                              |
| --------------------- | --------------------------- | --------------------------- | ---------------------------------------------------------------------------------------- |
| `items`               | `readonly BreadcrumbItem[]` | required                    | Key única, label e href dos ancestrais; navigate opcional. Último item é a página atual. |
| `maxItems`            | `number`                    | 4                           | No mínimo dois. Ancestrais intermediários ficam acessíveis pelo botão de expansão.       |
| `label / expandLabel` | `string`                    | Breadcrumb / Show full path | Rótulos localizáveis da navegação e expansão.                                            |

O último item é texto com semântica de página atual. Ancestrais usam destinos reais MLink. Expandir mostra o caminho inteiro, sem outro modelo de navegação, e é reiniciado quando as identidades mudam. Caminhos longos quebram linha em telas estreitas. Separadores são decorativos.

Eventos: `error(unknown)`.

## Movimento

Quando o caminho muda, os itens novos entram um depois do outro a partir do fim da trilha, os que saem encolhem e os demais se aproximam. Expandir o meio recolhido traz os ancestrais ocultos do mesmo jeito; o que recebe o foco assenta na hora, para que o anel de foco não viaje. Uma linha de destaque cresce sob a página atual sempre que ela muda. Links, `aria-current` e o caminho acessível mudam na hora. Com movimento reduzido, as entradas e o crescimento da linha são omitidos. Em cores forçadas, a linha usa o destaque do sistema. No NativeScript a trilha mantém a animação de layout, sem a entrada de cada item, e a página atual é sublinhada sem a linha que cresce.

<<< @/../examples/catalog/shared/demos/BreadcrumbDemo.vue

## Desktop

No desktop, cada página acima da atual é um botão de link, e a página atual é texto marcado por um destaque. O meio recolhido é um botão que abre o caminho inteiro e leva o teclado para o primeiro link que apareceu. Veja [Componentes de desktop](../guide/desktop-components#mbreadcrumb).
