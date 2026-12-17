---
title: Instalação modular
description: Serviços por aplicação, componentes locais e ícones Web seletivos.
---

# Instalação modular

Consulte o [custo dos componentes na 0.1.0](./component-costs) para comparar o carregamento inicial e os recursos sob demanda.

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

## Registro global sob demanda {#lazy-catalog}

Na Mavis RC.25, a entrada `/lazy` registra o catálogo global e os serviços básicos. Cada componente carrega os recursos de movimento que usa.

```ts
import { createMavis } from '@getcortexlabs/mavis-web/lazy'
import '@getcortexlabs/mavis-web/style.css'

app.use(createMavis())
```

Os 100 nomes ficam registrados. A entrada inclui 17 componentes síncronos, entre eles `MButton`, `MCard` e `MInput`. O Vue resolve os outros 83 na primeira renderização. O servidor aguarda o componente durante o SSR. No cliente, espere a montagem antes de usar uma referência. Para acesso síncrono, mantenha o import principal ou importe diretamente o componente da primeira tela.

Para superfícies ou regiões do app, passe `createMavis({ motion: [values, drag] })` com os recursos de `@getcortexlabs/mavis-web/motion`. Para animar `sharedTag` entre telas, instale também `app.use(createMavisSharedNavigation())` com a função da entrada principal. O `createMavis()` da entrada principal continua incluindo todos os recursos síncronos.

O teste abaixo mediu **81307 bytes iniciais** em gzip e 401273 com todos os módulos, contra 360218 e 389508 no registro síncrono. A opção compensa quando a sessão usa só parte do catálogo. Para uma tela pequena com componentes conhecidos, prefira `createMavisServices` e imports locais.

## Projetos Web novos {#web-starters}

**Disponível na Mavis RC.25.** O projeto inicial de Vite e Nuxt já importa os componentes que a tela usa. Ele instala `createMavisServices`, mantém a escolha de tema e fornece dez ícones SVG. O navegador ainda pode baixar a fonte se o aplicativo adicionar um nome sem SVG. No exemplo inicial testado, alternar o tema, marcar tarefas e salvar não solicitaram a fonte de 309 KB.

No Vite, a entrada inicial do exemplo passou de aproximadamente 404 para 146 KB gzip, incluindo o Vue. A comparação usa a tela de boas-vindas e o registro global anterior. Os números das tabelas abaixo isolam a biblioteca e excluem o Vue.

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
- Com `mavisWeb({ iconNames: ['sun', 'check'] })`, o Vite restringe a tabela de códigos da fonte ao empacotar o núcleo. Inclua todos os nomes usados por controles, validações e dados dinâmicos. Um nome omitido pode gerar um erro ao consultar a fonte. Se os nomes vierem de uma API aberta, mantenha `mavisWeb()`. A opção preserva a exportação pública `icons` e o arquivo da fonte. Dependências externas no SSR mantêm a tabela completa.
- `jolt()` compila animações estáticas compatíveis, como `v-motion="'fadeInUp'"`, para CSS. Use os módulos de movimento para valores e gestos definidos em execução. Para navegação compartilhada, instale também `createMavisSharedNavigation()`.
- As entradas em `@getcortexlabs/mavis-web/styles/` são `button.css`, `card.css`, `input.css`, `sheet.css` e `controls.css`. Cada uma inclui as regras comuns e de acessibilidade pertinentes. A última cobre botões, cartões, campos, badges, links, chips e PIN. Inclua estilos para o conteúdo dos slots. Para telas abertas a componentes arbitrários, use `base.css` com SVG ou `style.css` com fallback de fonte. O botão de teste usou 1.988 bytes de CSS minificado contra 31.855 na base completa.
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
| `drag`                                                                       | `drag` (inclui `values` automaticamente desde a Mavis RC.25)                                                                       |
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

**Na Mavis RC.25**, com Jolt RC.29, `MButton`, `MChip` e `MCard` simples usam o núcleo do Jolt. Para valores e rolagem, use `createMavisServices({ motion: [coreValues, scroll] })` com os recursos de `@getcortexlabs/mavis-web/motion`. Use `values` se precisar de `playbackProgress`. Para usar camadas próprias ou opções avançadas já no primeiro quadro, inclua `engine` ao instalar os serviços.

Os controles locais de data e hora validam rascunhos com `createMavisServices()`. Na Web, uma recusa ou um passo do controle deslizante com `hapticOnStep` pode solicitar resposta tátil no próprio gesto, sem carregar o motor completo. O controle funciona mesmo que o navegador bloqueie a vibração. Para chamar `haptic()` diretamente, instale `haptics`. Para programar uma resposta dentro de uma animação personalizada, use `engine`.

Em builds de produção do Vite, alguns erros de configuração usam um código curto. Procure códigos `MC` em `mavis-core` e `MW` em `mavis-web`, sempre na versão instalada. No desenvolvimento, a mensagem continua por extenso.

```sh
node -p "require('./node_modules/@getcortexlabs/mavis-core/dist/validation-messages.json').MC0B26E7"
```

Ao declarar uma `motionSurface` em um controle pressionável, a Mavis carrega o motor para compor a escala da aplicação com a do toque. Durante o carregamento, o controle responde imediatamente à entrada e só mostra o efeito se ainda estiver pressionado. A decoração de carregamento do botão, a transição de largura e a primeira notificação da tela carregam seus módulos quando usados. A região conserva os valores em movimento e libera o contexto com o último componente.

A tabela compara o JavaScript inicial em bytes na RC.24 com Jolt RC.27 e na Mavis RC.25 com Jolt RC.29. A medição usa Vite 6.4.5 com esbuild e Vue externo. O botão inclui um mapa SVG e `base.css`. CSS, fontes e módulos adiados ficam fora da contagem.

| Página                     | Antes, min. | Agora, min. | Antes, gzip | Agora, gzip |
| -------------------------- | ----------: | ----------: | ----------: | ----------: |
| MButton                    |      249152 |      106943 |       85829 |       39295 |
| MChip                      |      257556 |      146139 |       88437 |       51530 |
| MCard                      |      165186 |       85479 |       57007 |       30944 |
| MBox · values → coreValues |      175969 |      103908 |       59131 |       36477 |
| MScreen · scroll           |      289914 |      175602 |       97966 |       60120 |
| MScreen · scrollHeader     |      302444 |      271294 |      102768 |       91811 |
| MSheet                     |      332787 |      128155 |      113284 |       46462 |
| createMavis()              |     1108175 |     1096875 |      361613 |      360218 |

O teste mede todas as dependências de cada entrada. O controlador do `MSheet` carrega na primeira abertura e o efeito de luz carrega no primeiro hover. Veja [as opções de execução do Sheet](../components/sheet#sheet-loading).

### Quanto custa importar um componente?

As linhas de componentes usam uma página Vite com `createMavisServices` e o componente indicado. A última linha registra a biblioteca inteira. Comparamos a base `0a4f2498` com Jolt RC.28 e a Mavis RC.25 com Jolt RC.29. Os números são bytes de JavaScript em gzip. O total inclui todos os módulos sob demanda. A linha do botão usa o exemplo com SVG acima.

| Página                           | Inicial antes | Inicial agora | Total antes | Total agora |
| -------------------------------- | ------------: | ------------: | ----------: | ----------: |
| MButton                          |         51461 |         39295 |       89797 |       95064 |
| MCard                            |         30687 |         30944 |       60022 |       70044 |
| MIcon                            |         67951 |         32204 |       67951 |       63980 |
| MInput                           |         91624 |         53225 |       97502 |      106417 |
| MButton + MCard                  |         56037 |         44302 |       90553 |       95605 |
| MButton + MCard + MIcon + MInput |         93992 |         58003 |       97940 |      109017 |
| MAnimatedText                    |        157451 |         69839 |      157519 |       69839 |
| MGauge                           |        182774 |         86540 |      199488 |       86638 |
| MCarousel                        |        161165 |         99186 |      163657 |      106472 |
| MNumberFlow                      |        144039 |         79767 |      148140 |       81063 |
| MCalendar                        |        161167 |         60343 |      163659 |      105839 |
| MSearchBar                       |        157461 |         99895 |      157530 |      117421 |
| MKanban                          |        173827 |         72395 |      176453 |      133733 |
| MDataTable                       |        161156 |         76047 |      163650 |      151880 |
| MVirtualList                     |         78994 |         30215 |       78994 |       80908 |
| MSwipeActions                    |        144035 |        108010 |      148139 |      117610 |
| MSwipeDeck                       |        182776 |        105705 |      199490 |      141353 |
| MSheet                           |        111665 |         46462 |      115913 |      117944 |
| createMavis()                    |        377019 |        360218 |      388535 |      389508 |

O teste com `<m-button>`, `IconSun`, CSS do botão e `iconNames: ['sun']` usa 30437 bytes iniciais de JavaScript em gzip. O par de controles e o grupo de quatro têm suas próprias medições, pois compartilham dependências.

- O `MSwipeDeck` modular só busca o componente de imagem quando precisa de uma foto. A imagem HTML ocupa o espaço do cartão enquanto o módulo carrega. O primeiro gesto continua disponível.
- O `MIcon` modular baixa os efeitos ao receber uma superfície. A troca de desenho respeita o nome mais recente. Para efeitos imediatos, instale `symbolEffects` com os serviços.
- O `MInput` prepara a animação de altura ao receber foco ou exibir uma mensagem. Se o código ainda estiver chegando, o texto aparece imediatamente e a transição de altura fica para uma mudança posterior.
- Botões e cartões escutam a soltura global apenas durante uma pressão. O Kanban prepara a superfície de arrasto no primeiro contato com a alça e inclui cartões filtrados nos limites da coluna.

Carregar todos os efeitos pode aumentar o total de um botão, cartão ou campo isolado. O registro completo com Jolt RC.29 agora inicia abaixo da Mavis RC.24 com Jolt RC.27. O teste `scripts/check-modular-consumer.mjs` registra módulos e tamanhos em `artifacts/release/modular-consumer.json`. Outros empacotadores podem dividir o código de outra forma.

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

### Quando o restante chega

Na entrada modular, a lista carrega o suporte a mudanças ou reordenação quando ativado. O quadro prepara os destinos de arraste na montagem quando habilitados. Enquanto o módulo chega, use o teclado ou o menu. A tabela prepara a transição das linhas ao receber foco, ao entrar com o ponteiro ou na primeira mudança. Uma alteração anterior ao carregamento entra imediatamente e pode ficar sem animação. Para habilitar tudo na primeira interação, use a entrada síncrona.

Na medição anterior com `mavisWeb()` e o Jolt RC.29, `MSwipeActions` e `MSwipeDeck` podem usar `./web/value-drag` no primeiro contato. No teste com o plugin, começam com 81982 e 79730 bytes gzip, respectivamente. Ambos continuam funcionando se o grafo opcional do deck não carregar. A tabela de componentes acima usa imports diretos sem o plugin.

No teste isolado com Vite 8.3.5, Jolt RC.30 e `mavisWeb()`, o deck inicia com 76.981 bytes gzip e chega a 96.049 com o grafo montado. Sem o plugin, o total foi de 118.753 bytes. Esses valores incluem o JavaScript do deck e do grafo, com Vue externo. A animação de largura do botão continua sob demanda.

### Instalação

Os pacotes `core` e `web` incluem JavaScript e declarações públicas. O pacote Web mantém os estilos e a fonte. Os dois arquivos npm comprimidos somam 1047256 bytes neste teste, sem dependências. Para depurar com mapas de código e declarações, rode `npm run build:debug` no diretório de cada pacote do repositório, primeiro no `core`.
