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

**No repositório para a próxima versão.** Na Web, uma superfície ou região de motion se conecta quando o componente monta, já com poses e playback: `set`, `animate`, `use`, `refresh` e `supports` nas superfícies, `sequence` nas regiões. Uma pose tomada quando a superfície se conecta já vale antes do primeiro quadro. Cada outra capacidade é um recurso com o próprio código Jolt. Cada componente instala os recursos que usa, então a página só empacota o motion de que seus componentes precisam.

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

`allMotionFeatures` reúne todos. Os recursos valem para o documento: um recurso instalado depois que a superfície se conectou já fica disponível para ela, e nada espera um download. Um método cujo recurso não foi instalado lança um erro que diz qual é o recurso e de onde importá-lo. `inspectMavisMotion` instala `diagnostics`.

Uma página com um `MButton`, instalada com `createMavisServices`, `base.css` e um mapa de ícones SVG, carrega **85,7 KB** de JavaScript gzip, contra 165,4 KB quando toda superfície levava todas as capacidades. Ela mantém a camada de press do motor do Jolt e o shimmer e o loader da decoração de carregamento, sem arrastar, scroll, layout nem efeitos. `createMavis()` cresce 3,9 KB, de 356,0 KB para 359,9 KB, para instalar cada recurso. Medido com `scripts/check-modular-consumer.mjs` sobre os pacotes empacotados: Vite 6.4.5, minificação esbuild, Vue externo, Jolt 0.1.0-rc.24. A verificação falha quando a página de um Button passa de 90 KB ou carrega outro recurso. Cerca de 14 KB disso é a tabela de consulta da fonte de ícones, descrita em [Ícones Web seletivos](#icones-web-seletivos).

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
