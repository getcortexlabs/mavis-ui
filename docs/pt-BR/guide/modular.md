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
| `drag`                                                                       | `drag`                                                                                                                             |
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
| MButton                    |      249152 |      144532 |       85829 |       51568 |
| MChip                      |      257556 |      159357 |       88437 |       56554 |
| MCard                      |      165186 |       85050 |       57007 |       30869 |
| MBox · values → coreValues |      175969 |      103812 |       59131 |       36447 |
| MScreen · scroll           |      289914 |      189151 |       97966 |       65258 |
| MScreen · scrollHeader     |      302444 |      284839 |      102768 |       96977 |
| MSheet                     |      332787 |      331531 |      113284 |      113106 |
| createMavis()              |     1108175 |     1148849 |      361613 |      377066 |

O relatório de `scripts/check-modular-consumer.mjs` inclui módulos iniciais, módulos adiados e tamanhos totais em `artifacts/release/modular-consumer.json`. O teste impede que o motor entre no carregamento inicial das cinco primeiras páginas e verifica uma única cópia com camadas explícitas, cabeçalho ou folha. `MSheet` mantém a entrada completa para escolher entre rolagem nativa e gestos, inclusive quando há relações ou movimento reduzido. Adiar o carregamento do executor de grafos até montar um deck reduziu o JavaScript inicial do registro completo de 388.599 para 377.066 bytes gzip nesta branch. Com o código adiado, o mesmo consumidor mede 388.877 bytes gzip. O acompanhamento do ponteiro é carregado no primeiro hover. Somando todos os módulos, a página com um botão mede 99.376 bytes gzip. Outros empacotadores podem dividir os módulos de outra forma.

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
