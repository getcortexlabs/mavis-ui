---
title: Atualizações pela rede
description: 'Envie mudanças de JavaScript, CSS e assets ao app NativeScript de um projeto Mavis sem passar pela loja, com pacotes assinados e o Orbit.'
---

# Atualizações pela rede

O criador configura atualizações assinadas pela rede (OTA) para o app NativeScript de um projeto Mavis. Uma atualização leva o JavaScript, o CSS e os assets do app. Plugins, `App_Resources` e o runtime do NativeScript continuam indo pelas lojas: a publicação recusa um release quando o lado nativo mudou desde o binário da loja.

Os comandos usam o SDK [`@getcortexlabs/ota-nativescript`](https://ota-ns.getcortexlabs.com/guide/integration-guide) dentro do app e o CLI `ota-ns`, e enviam para **Mobile updates** no Orbit. Rode a partir da pasta do app, ou da raiz de um projeto com `apps/mobile`.

## Configurar

```sh
export ORBIT_TOKEN=<token de API de admin restrito ao workspace>
npx @getcortexlabs/create-mavis --ota init --orbit https://orbit.example.com --workspace <ID do workspace>
```

O `init`:

- adiciona `@getcortexlabs/ota-nativescript` e `@getcortexlabs/ota-cli` com versões fixas e instala, a não ser que você passe `--no-install`;
- escreve `hooks/after-prepare/ota-nativescript-config.mjs`, que embute o `ota.config.json` em cada build, e um script `postinstall` que o escreve de novo depois de um clone. O npm 11 e o pnpm pulam os scripts de instalação das dependências, e os projetos gerados deixam `hooks/` fora do Git;
- cria a chave que assina os manifestos dos releases em `~/.ota-keys/<ID do app>`. `--keys` escolhe outra pasta; uma pasta dentro do projeto é recusada;
- registra a parte pública dessa chave no Orbit e encontra ou cria a chave com que o Orbit assina as diretivas de entrega;
- escreve o `ota.config.json` com os endereços do Orbit e as duas chaves públicas. Ele não guarda nenhuma chave privada; faça commit dele;
- adiciona `src/ota.ts` e o importa na entrada do app.

O `src/ota.ts` cria o cliente de atualização na inicialização com um ID estável de instalação, para cada aparelho ficar no mesmo grupo do rollout. Quando a primeira tela aparece, ele chama `markReady()` e depois `checkAndStage()` em segundo plano. Nenhum dos dois espera a rede, então uma abertura sem conexão continua confirmada. Uma atualização preparada roda a partir da próxima abertura.

O `ORBIT_TOKEN` é lido do ambiente e não é gravado no projeto. Rodar o `init` de novo mantém a chave, os registros e os contratos já gravados. `--app-id` e `--key-id` substituem o ID do app do `nativescript.config` e o nome de chave `manifest`.

## Registrar o binário da loja

Cada plataforma precisa de uma linha de base do lado nativo do binário que você envia:

```sh
ns build ios --release
npx @getcortexlabs/create-mavis --ota baseline --platform ios
ns build ios --release
```

O `baseline` escreve `ota.baseline.ios.json` e grava o contrato de runtime da plataforma no `ota.config.json`. Faça o build de novo para o binário enviado levar esse contrato, e faça commit dos dois arquivos. Repita no Android com as suas opções de assinatura. Grave uma linha de base nova sempre que publicar um binário novo na loja.

## Publicar

```sh
npx @getcortexlabs/create-mavis --ota publish --platform ios --channel staging
```

O `publish` roda `ns prepare ios --release --env.production` e compara o lado nativo com a linha de base. Se houver diferença, ele para e mostra a seção que mudou: essa mudança precisa de um build de loja. Senão, ele empacota e assina `dist-ota/<ID do release>` com a chave dos manifestos, confere o pacote offline com `ota-ns verify`, envia o ZIP ao Orbit e o atribui ao canal.

| Opção          | Uso                                                                             |
| -------------- | ------------------------------------------------------------------------------- |
| `--channel`    | Entrega o release nesse canal. Sem ele, o release é enviado mas não é oferecido |
| `--rollout`    | Porcentagem das instalações, de 0 a 100; padrão 100                             |
| `--release-id` | Nome do release; padrão `<plataforma>-<data e hora>`                            |
| `--dry-run`    | Prepara, confere, empacota e verifica, mas não envia                            |

Comece por um canal de teste e depois promova ou amplie o rollout em Mobile updates no Orbit, onde também dá para pausar e voltar atrás. Se alguém mudou o canal desde a leitura, o Orbit responde 409 e nada muda.

No CI, guarde a chave privada dos manifestos num secret, restaure-a na pasta de `--keys` antes do `publish` e defina `ORBIT_TOKEN`. `dist-ota/` entra no `.gitignore`.

## Testar na sua máquina

`--local` aponta um build para o `ota-ns serve` em vez do Orbit:

```sh
npx @getcortexlabs/create-mavis --ota init --local
```

O endereço passa a ser `http://127.0.0.1:18787/check`. O build pode falar com esta máquina por HTTP sem TLS: o `Info.plist` do iOS libera a rede local e, no Android, uma network security config libera HTTP sem TLS só para `127.0.0.1` e `localhost`. Faça o build de release, grave a linha de base e faça o build de novo como acima, instale e mude algo visível:

```sh
npx @getcortexlabs/create-mavis --ota publish --platform android
adb reverse tcp:18787 tcp:18787
npx @getcortexlabs/create-mavis --ota serve --platform android
```

O `publish` empacota e verifica sem enviar, e o `serve` oferece o release empacotado mais recente. Abra o app para baixar e preparar a atualização, depois abra de novo, sem o servidor, para ela rodar. `--mode` passa um modo de falha ao `ota-ns serve`, como `tampered-file`. Rode o `init` com `--orbit` antes de fazer os builds para as lojas.
