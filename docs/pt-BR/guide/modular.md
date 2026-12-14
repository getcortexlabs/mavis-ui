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
| MButton                    |      249152 |      106552 |       85829 |       39185 |
| MChip                      |      257556 |      145685 |       88437 |       51411 |
| MCard                      |      165186 |       85088 |       57007 |       30866 |
| MBox · values → coreValues |      175969 |      103838 |       59131 |       36447 |
| MScreen · scroll           |      289914 |      175475 |       97966 |       60074 |
| MScreen · scrollHeader     |      302444 |      271163 |      102768 |       91770 |
| MSheet                     |      332787 |      295090 |      113284 |      101093 |
| createMavis()              |     1108175 |     1135827 |      361613 |      371934 |

O teste de consumo mantém o motor fora da carga inicial das cinco primeiras páginas e exige uma cópia para camadas explícitas, cabeçalho ou folha. O `MSheet` mantém a entrada completa para escolher entre rolagem nativa e gestos. O efeito de luz do botão e do cartão carrega no primeiro hover.

### Quanto custa importar um componente?

As linhas de componentes usam uma página Vite com `createMavisServices` e o componente indicado. A última linha registra a biblioteca inteira. Comparamos a base `0a4f2498` com esta alteração, ambas com Jolt RC.28. Os números são bytes de JavaScript em gzip. O total inclui todos os módulos sob demanda. A linha do botão usa o exemplo com SVG acima.

| Página        | Inicial antes | Inicial agora | Total antes | Total agora |
| ------------- | ------------: | ------------: | ----------: | ----------: |
| MButton       |         51461 |         39185 |       89797 |       94981 |
| MCard         |         30687 |         30866 |       60022 |       69952 |
| MAnimatedText |        157451 |         69814 |      157519 |       69814 |
| MGauge        |        182774 |         85565 |      199488 |       85565 |
| MCarousel     |        161165 |         99155 |      163657 |      106519 |
| MNumberFlow   |        144039 |         79930 |      148140 |       79930 |
| MCalendar     |        161167 |         89831 |      163659 |      105062 |
| MSearchBar    |        157461 |        102969 |      157530 |      116566 |
| MSwipeActions |        144035 |        111036 |      148139 |      117450 |
| MSwipeDeck    |        182776 |        119648 |      199490 |      140426 |
| MSheet        |        111665 |        101093 |      115913 |      117071 |
| createMavis() |        377019 |        371934 |      388535 |      384190 |

O botão carrega menos código ao abrir a página. Se o usuário ativar todos os efeitos, o rastreamento do ponteiro e o suporte às animações aumentam o total do botão e do cartão. O registro completo ficou menor nas duas medições em relação à base, mas ainda supera a RC.24 com Jolt RC.27. O teste `scripts/check-modular-consumer.mjs` registra os módulos e tamanhos em `artifacts/release/modular-consumer.json`. Outros empacotadores podem dividir o código de outra forma.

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
