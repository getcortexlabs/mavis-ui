---
title: Current
description: Uma coleção retida com header recolhível, updates ancorados e reordenação por chave.
---

# Current

Um lugar para ideias de tamanhos diferentes. Uma única fonte de scroll do MScreen controla header, controles fixos, inserção por chave e refresh. O Jolt reordena as linhas retidas; o app confirma suas chaves estáveis. Erro, retry, cancelamento, mudança de tamanho e botões explícitos de movimento continuam como estado Vue compartilhado.

**Experimental no Mavis alpha.8.** Veja [requisitos, limites e ownership](../guide/visual-motion). É uma pequena coleção montada, sem virtualização ou serviço remoto de dados.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/visuals-current-web-pt.mp4"></video>

Gravado no Chromium 156 em 390 × 844 pixels CSS com o candidato Jolt `cc8f467`. Interações automatizadas em velocidade original; o vídeo não valida gestos nativos nem desempenho de frames.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-current-ios-pt.mp4"></video>

Simulador de iPhone. Puxar a coleção no topo insere uma nota e atualiza o contador. A rolagem seguinte recolhe o cabeçalho e mantém os controles fixos.

<video controls playsinline preload="metadata" style="max-width: 390px; width: 100%; border-radius: 16px" src="/media/adoption-current-android-pt.mp4"></video>

Emulador Android. Puxar a coleção no topo insere uma nota e atualiza o contador. A rolagem seguinte recolhe o cabeçalho e mantém os controles fixos.

<<< @/../examples/catalog/shared/pages/Current.vue
