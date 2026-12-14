---
title: Instalação modular
description: Serviços por aplicação, componentes locais e ícones Web seletivos.
---

# Instalação modular

**Incluído na RC.12.** `createMavisServices` instala os serviços de tema/aparência e Toast por aplicação, sem registrar componentes globais. Importe localmente os componentes usados em cada tela Vue.

```ts
import { createApp } from 'vue'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import '@getcortexlabs/mavis-web/style.css'
import App from './App.vue'

createApp(App).use(createMavisServices()).mount('#app')
```

```vue
<script setup lang="ts">
import { MButton, MColumn, MText } from '@getcortexlabs/mavis-web'
</script>
<template>
  <MColumn gap="md"><MText>Um componente local</MText><MButton>Continuar</MButton></MColumn>
</template>
```

No NativeScript, use `@getcortexlabs/mavis/vue/services` para os serviços e importe componentes de `@getcortexlabs/mavis/vue`. As opções claimSystemBack, aparência, temas e Toast mantêm seus contratos. Cada aplicação/requisição possui seu contexto e o libera ao desmontar. Use MScreen quando as camadas nativas precisarem de um host.

O `createMavis()` existente continua registrando o catálogo completo. `createMavis({ components: false })` desativa o registro; `createMavis({ components: { MButton, MText } })` registra apenas esse mapa. Para permitir ao bundler remover o registro completo, importe createMavisServices da entrada services. Componentes individuais ainda podem incluir suas dependências, como ícones ou Jolt. O Jolt continua sendo um peer obrigatório.

Na Web, a entrada services não inclui a navegação compartilhada, então continua sem Jolt. Para fazer as caixas com `sharedTag` voarem entre rotas, instale também `createMavisSharedNavigation()` de `@getcortexlabs/mavis-web`; ele recebe as mesmas opções de `createMavis({ sharedNavigation })`. Sem ele, `useSharedNavigation()` continua trocando de rota, só que sem voo.

## Projetos Web novos {#web-starters}

**No repositório para a próxima versão.** O projeto inicial de Vite e Nuxt já importa os componentes que a tela usa. Ele instala `createMavisServices`, mantém a escolha de tema e fornece dez ícones SVG. O navegador ainda pode baixar a fonte se o aplicativo adicionar um nome sem SVG. No exemplo inicial testado, alternar o tema, marcar tarefas e salvar não solicitaram a fonte de 309 KB.

No Vite, a entrada inicial do exemplo passou de aproximadamente 404 para 145 KB gzip, incluindo o Vue. A comparação usa a tela de boas-vindas e o registro global anterior. Os números das tabelas abaixo isolam a biblioteca e excluem o Vue.

### Imports automáticos e CSS por controle

O exemplo a seguir cobre uma tela com botão e dois ícones. Em um projeto Nuxt, use `vite: { plugins: [jolt(), mavisWeb()] }` no `nuxt.config.ts`. O Nuxt fornece o plugin Vue. Instale os serviços em um plugin da aplicação para cada requisição.

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { jolt } from '@rafaelaugusto/jolt/vite'
import { mavisWeb } from '@getcortexlabs/mavis-web/vite'

export default defineConfig({ plugins: [jolt(), vue(), mavisWeb()] })
```

```ts
// main.ts
import { createApp } from 'vue'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import { IconCheck, IconSun } from '@getcortexlabs/mavis-web/icons'
import '@getcortexlabs/mavis-web/styles/button.css'
import App from './App.vue'

createApp(App)
  .use(createMavisServices({ icons: { sun: IconSun, check: IconCheck }, iconFallback: 'none' }))
  .mount('#app')
```

- `mavisWeb()` resolve tags literais como `<m-button>` e `<MButton>` em templates Vue compilados no cliente e no servidor. Imports locais têm prioridade. Mantenha imports explícitos em telas compartilhadas com NativeScript, para checagem de tipos e em componentes dinâmicos. Use o próprio componente em `:is` ou registre o nome no app. O registro global continua disponível com `createMavis()`.
- `jolt()` compila animações estáticas compatíveis, como `v-motion="'fadeInUp'"`, para CSS. Use os módulos de movimento para valores e gestos definidos em execução. Para navegação compartilhada, instale também `createMavisSharedNavigation()`.
- As entradas em `@getcortexlabs/mavis-web/styles/` são `button.css`, `card.css`, `input.css`, `sheet.css` e `controls.css`. Cada uma inclui as regras comuns e de acessibilidade pertinentes. A última cobre botões, cartões, campos, badges, links, chips e PIN. Inclua estilos para o conteúdo dos slots. Para telas abertas a componentes arbitrários, use `base.css` com SVG ou `style.css` com fallback de fonte. O botão de teste usou 1.988 bytes de CSS minificado contra 31.555 na base completa.
- Os nomes dos SVGs seguem `Icon` + PascalCase, por exemplo `arrow-right` vira `IconArrowRight`. Com `iconFallback: 'none'`, forneça todos os ícones, inclusive os usados internamente, ou os ausentes ficarão vazios. Um botão só com ícone continua precisando de `accessibilityLabel`.

## Recursos de motion na Web

**Disponível desde a Mavis 0.1.0-rc.23.** Na Web, uma superfície ou região de motion se conecta quando o componente monta, já com poses e playback: `set`, `animate`, `use`, `refresh` e `supports` nas superfícies, `sequence` nas regiões. Uma pose tomada quando a superfície se conecta já vale antes do primeiro quadro. Cada outra capacidade é um recurso com o próprio código Jolt. Cada componente instala os recursos que usa, então a página só empacota o motion de que seus componentes precisam.

`createMavis()` instala todos os recursos. Com `createMavisServices`, passe os recursos que as suas superfícies e regiões chamam:

```ts
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import { drag, values } from '@getcortexlabs/mavis-web/motion'

createApp(App)
  .use(createMavisServices({ motion: [values, drag] }))
  .mount('#app')
```

| Recurso                                                                      | Métodos                                                                                                                            |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `coreValues`                                                                 | Valores, mapeamentos e vínculos de `values`, exceto `playbackProgress`                                                             |
| `engine`                                                                     | Camadas da aplicação, caminhos, gravidade e sombras                                                                                |
| `values`                                                                     | `motionValue`, `springValue`, `bind`, `map`, `mapColor`, `scalar`, `readVelocity`, `animateValue`, `stopValue`, `playbackProgress` |
| `drag`                                                                       | `drag` (na próxima versão inclui `values` automaticamente)                                                                         |
| `pointer`                                                                    | `pointerFollow`; instala `values`                                                                                                  |
| `decay`                                                                      | `decay`                                                                                                                            |
| `sensors`                                                                    | `sensor`; instala `values`                                                                                                         |
| `haptics`                                                                    | `haptic`                                                                                                                           |
| `scroll`                                                                     | `scrollLinked`, `scrollSection`                                                                                                    |
| `particles`                                                                  | `particles`, `confetti`                                                                                                            |
| `blur`, `glass`, `liquid`, `drawing`, `gradient`, `gradientText`, `circular` | O método de mesmo nome                                                                                                             |
| `shapes`                                                                     | `shape`                                                                                                                            |
| `imageEffects`                                                               | `imageEffect`                                                                                                                      |
| `symbolEffects`                                                              | `symbolEffect`                                                                                                                     |
| `text`                                                                       | `animateText`, `rollTo`                                                                                                            |
| `loading`                                                                    | `shimmer`, `loader`                                                                                                                |
| `keyboard`                                                                   | `followKeyboard`; `onKeyboard` da região                                                                                           |
| `layout`                                                                     | `animateLayout` da região                                                                                                          |
| `sharedLayout`, `states`, `reorder`, `scrollHeader`, `diagnostics`           | O método de mesmo nome da região                                                                                                   |
| `viewport`                                                                   | `viewportEnter` da região                                                                                                          |
| `timeline`                                                                   | `timeline` e `seekableTimeline` da região                                                                                          |
| `physics`                                                                    | `physicsWorld` da região                                                                                                           |

`allMotionFeatures` reúne todos os recursos. Um recurso instalado depois da conexão da superfície fica disponível para ela. Se faltar um recurso, o erro informa qual importar. `inspectMavisMotion` instala `diagnostics`.

### Custo inicial da página

**No repositório para a próxima versão**, com Jolt RC.28, `MButton`, `MChip` e `MCard` simples usam o núcleo do Jolt. Para valores e rolagem, use `createMavisServices({ motion: [coreValues, scroll] })` com os recursos de `@getcortexlabs/mavis-web/motion`. Use `values` se precisar de `playbackProgress`. Para usar camadas próprias ou opções avançadas já no primeiro quadro, inclua `engine` ao instalar os serviços.

Ao declarar uma `motionSurface` em um controle pressionável, a Mavis carrega o motor para compor a escala da aplicação com a do toque. Durante o carregamento, o controle responde imediatamente à entrada e só mostra o efeito se ainda estiver pressionado. A decoração de carregamento do botão, a transição de largura e a primeira notificação da tela carregam seus módulos quando usados. A região conserva os valores em movimento e libera o contexto com o último componente.

A tabela compara o JavaScript inicial em bytes na RC.24 com Jolt RC.27 e no repositório com Jolt RC.28. A medição usa Vite 6.4.5 com esbuild e Vue externo. O botão inclui um mapa SVG e `base.css`. CSS, fontes e módulos adiados ficam fora da contagem.

| Página                     | Antes, min. | Agora, min. | Antes, gzip | Agora, gzip |
| -------------------------- | ----------: | ----------: | ----------: | ----------: |
| MButton                    |      249152 |      106552 |       85829 |       39191 |
| MChip                      |      257556 |      145679 |       88437 |       51416 |
| MCard                      |      165186 |       85088 |       57007 |       30865 |
| MBox · values → coreValues |      175969 |      103838 |       59131 |       36447 |
| MScreen · scroll           |      289914 |      175469 |       97966 |       60077 |
| MScreen · scrollHeader     |      302444 |      271163 |      102768 |       91768 |
| MSheet                     |      332787 |      127616 |      113284 |       46337 |
| createMavis()              |     1108175 |     1086449 |      361613 |      355035 |

O teste mede todas as dependências de cada entrada. O controlador do `MSheet` carrega na primeira abertura e o efeito de luz carrega no primeiro hover. Veja [as opções de execução do Sheet](../components/sheet#sheet-loading).

### Quanto custa importar um componente?

As linhas de componentes usam uma página Vite com `createMavisServices` e o componente indicado. A última linha registra a biblioteca inteira. Comparamos a base `0a4f2498` com esta alteração, ambas com Jolt RC.28. Os números são bytes de JavaScript em gzip. O total inclui todos os módulos sob demanda. A linha do botão usa o exemplo com SVG acima.

| Página        | Inicial antes | Inicial agora | Total antes | Total agora |
| ------------- | ------------: | ------------: | ----------: | ----------: |
| MButton       |         51461 |         39191 |       89797 |       94988 |
| MCard         |         30687 |         30865 |       60022 |       69951 |
| MAnimatedText |        157451 |         69814 |      157519 |       69814 |
| MGauge        |        182774 |         85565 |      199488 |       85565 |
| MCarousel     |        161165 |         99120 |      163657 |      106484 |
| MNumberFlow   |        144039 |         79930 |      148140 |       79930 |
| MCalendar     |        161167 |         89830 |      163659 |      105061 |
| MSearchBar    |        157461 |        102979 |      157530 |      116579 |
| MSwipeActions |        144035 |        111024 |      148139 |      117440 |
| MSwipeDeck    |        182776 |        119866 |      199490 |      140652 |
| MSheet        |        111665 |         46337 |      115913 |      117777 |
| createMavis() |        377019 |        355035 |      388535 |      384177 |

Carregar todos os efeitos pode aumentar o total de um botão ou cartão isolado. O registro completo com RC.28 agora inicia abaixo da RC.24 com Jolt RC.27. O teste `scripts/check-modular-consumer.mjs` registra módulos e tamanhos em `artifacts/release/modular-consumer.json`. Outros empacotadores podem dividir o código de outra forma.

## Ícones Web seletivos

Passe um mapa de componentes SVG Vue pelas chaves dos ícones Mavis. Importe apenas os ícones necessários; Mavis não exige outro pacote de ícones.

```ts
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import SearchIcon from './icons/SearchIcon.vue'
import CloseIcon from './icons/CloseIcon.vue'
import '@getcortexlabs/mavis-web/base.css'

const services = createMavisServices({
  icons: { search: SearchIcon, x: CloseIcon },
  iconFallback: 'none',
})
```

MIcon e os adornos de Button usam o mesmo mapa por aplicação. Os SVGs recebem width/height e atributos de acessibilidade decorativos; MIcon mantém o rótulo no contêiner. Prefira currentColor nos SVGs. Entradas ausentes usam a fonte existente por padrão; `iconFallback: 'none'` não desenha um glifo para elas. Inclua ícones internos dos controles, como `x` do Sheet, ou preserve o fallback de fonte.

`style.css` inclui os estilos existentes e a definição da fonte Lucide. `base.css` contém os mesmos estilos dos componentes, sem URL de fonte. Adicione `icons.css` para carregar a fonte separadamente. Usar base.css com o mapa SVG completo e sem fallback evita incluir/baixar a fonte inteira. O JavaScript do fallback ainda pode permanecer no bundle; fornecer um mapa não garante eliminar sua tabela. O NativeScript mantém a fonte embutida; seleção de SVGs é exclusiva da Web.
