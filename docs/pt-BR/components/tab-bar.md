---
title: TabBar
---

# TabBar

::: info Alpha.10
Disponível no Mavis alpha.11 para Vue Web e NativeScript. Mantenha core e renderizadores na mesma versão.
:::

<ComponentPreview component="tab-bar" :height="800" />

```vue
<MTabBar :modelValue="currentRoute" :items="destinations" label="Main navigation" />
```

| Propriedade  | Tipo                     | Padrão     | Descrição                                                                                                         |
| ------------ | ------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------- |
| `material`   | `solid / glass`          | tema       | Define o material deste componente. Veja [Material das barras e ações](../guide/platform-motion#chrome-material). |
| `items`      | `NavigationItem[]`       | `required` | value estável, label, href e opcionais icon, badge, disabled, navigate.                                           |
| `modelValue` | `string / number / null` | `null`     | Identidade da rota atual fornecida pelo app.                                                                      |
| `label`      | `string`                 | `required` | Nome da região de navegação.                                                                                      |
| `disabled`   | `boolean`                | `false`    | Desabilita todos os destinos.                                                                                     |
| `safeArea`   | `boolean`                | `false`    | Inset inferior opcional na Web; nativo já usa MScreen.                                                            |

Navegação por rotas com links reais na Web e ações nativas usando o serviço instalado. Derive `modelValue` da rota confirmada; não há seleção otimista nem evento `update:modelValue` que contorne guards. Cliques modificados na Web preservam o comportamento do link. `error` encaminha falhas de navegação. O link atual tem `aria-current="page"`; no nativo o nome inclui `currentLabel`. Badges entram no nome acessível. Cada destino empilha o ícone sobre o rótulo. Uma pílula suave desliza até o destino atual por layout compartilhado, o ícone atual dá um pulo ao se tornar atual e os selos pulam quando a contagem muda. Na Web o texto visível segue a ordem do nome da ação. Use MTabs para painéis locais. A barra participa do layout normal; o app decide a posição. Use poucos destinos e nomes curtos; não há menu de overflow. No nativo mantenha a área segura do MScreen; ative o inset Web somente quando posicionar a barra no limite inferior da viewport.

<<< @/../examples/catalog/shared/demos/TabBarDemo.vue

## Desktop

No desktop, cada destino é um botão de link e a barra é uma parada só de Tab: as setas para a esquerda e para a direita, Home e End movem o teclado entre os destinos, e a ativação do sistema segue o destino pela navegação do aplicativo. `safeArea` é aceito e não faz nada, porque a janela não tem área de recuo própria. Veja [Componentes de desktop](../guide/desktop-components#mtabbar).
