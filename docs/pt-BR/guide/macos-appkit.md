---
outline: deep
---

# Exemplo AppKit

O [`examples/appkit`](https://github.com/getcortexlabs/mavis-ui/tree/main/examples/appkit) executa as telas Vue do Directory, as rotas, a store reativa e o serviço assíncrono de persistência da CLI como JavaScript, com views AppKit nativas e sem WebView. Ele começou como o experimento que provou a abordagem ([#367](https://github.com/getcortexlabs/mavis-ui/issues/367)). Hoje ele empacota o [`@getcortexlabs/mavis-desktop`](./desktop-components) a partir do código-fonte e é onde o host do Mac é aceito antes de uma release.

## Executar pelo checkout

Use macOS em Apple Silicon, Node 22.23.3 e as ferramentas de linha de comando do Xcode:

```sh
npm ci
npm ci --prefix examples/appkit
npm run build --prefix examples/appkit
npm start --prefix examples/appkit
```

Busque por nome ou cidade, abra os detalhes, edite um lugar e salve. Os menus nativos oferecem voltar/avançar, atalhos de edição e a troca de tema. Os dados ficam em `~/Library/Application Support/Mavis AppKit Experiment/directory.json`, isolados neste exemplo.

Os componentes, o motor de layout e o host AppKit vêm do pacote de desktop; `src/main.ts` é o host inteiro do app. As fontes compartilhadas do Directory são importadas diretamente, sem alterações. Código que depende do DOM e módulos arbitrários do Nuxt não se tornam nativos apenas porque JavaScript roda no app.

## Movimento e distribuição

O MReveal usa o driver público `@rafaelaugusto/jolt/appkit` para aparecer gradualmente e assentar no lugar com o Core Animation. Ocultar o conteúdo ou remover a view interrompe a animação. Com Reduzir Movimento ativado, o conteúdo aparece com a opacidade final.

O mesmo driver move a `motionRegion` de um componente de layout. A Mavis conhece cada quadro que calcula, então os filhos com chave deslizam de onde estavam, os novos aparecem com fade, um removido some no lugar antes de a view sair, e as superfícies que aparecem juntas na janela chegam uma depois da outra. A verificação da galeria lê essas trilhas e a opacidade apresentada direto das camadas. [Regiões](./desktop-components#regioes) mostra o que cada método de região faz no desktop.

`npm run package --prefix examples/appkit` gera `examples/appkit/artifacts/Mavis AppKit.app`, incluindo Node, JavaScript do Vue/Directory/Jolt, runtime NativeScript e licenças. O app inicia sem Edge, npm, Node instalado ou servidor de preview. O empacotador restaura links do framework omitidos pelo npm e verifica a assinatura ad hoc. Developer ID, configuração de hardened runtime, notarização e distribuição pública ficam para uma etapa própria.

O runtime fixado é `@nativescript/macos-node-api@0.5.0-beta.0`. Seu binário arm64 declara macOS 13.3 como mínimo. Ainda não há aceite nessa versão mínima, em Intel ou Windows. A PR [#105](https://github.com/NativeScript/runtimes/pull/105) serve como referência; este build usa o pacote publicado.

`node scripts/check-appkit.mjs` empacota e move o app para fora do checkout, depois usa eventos AppKit para verificar mouse/teclado, edição, persistência, movimento e descarte. Exige uma sessão WindowServer funcional. O diagnóstico separado `--host-only` usa ações dos controles e o editor nativo; ele não substitui o aceite visual e, com `MAVIS_DESKTOP_OFFSCREEN=1`, roda sem janela na tela. `node scripts/check-desktop-gallery.mjs` renderiza pelo host AppKit, também sem janela, uma tela que usa todas as propriedades aceitas, confere as views nativas e grava uma imagem em `artifacts/desktop-gallery`. Nenhum dos dois declara paridade de ponteiro físico ou acessibilidade. As evidências ficam em `artifacts/appkit` e são coletadas pelo job `AppKit packaged native acceptance` do CI.

Adapter do Jolt: [rafaelaugustos/jolt#516](https://github.com/rafaelaugustos/jolt/issues/516).
