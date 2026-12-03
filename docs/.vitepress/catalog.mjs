// Shared by the documentation sidebar and component gallery.
import manifest from '../../packages/core/package.json' with { type: 'json' }
export const releaseVersion = manifest.version

export const componentCategories = [
  {
    name: ['Base', 'Base'],
    items: [
      ['accordion', 'Accordion', 'Room for answers.', 'Espaço para respostas.'],
      [
        'avatar-group',
        'AvatarGroup',
        'Show a team and its remaining members.',
        'Mostre a equipe e o total de participantes adicionais.',
      ],
      ['avatar', 'Avatar', 'Identity stays.', 'A identidade permanece.'],
      ['badge', 'Badge', 'Every detail counts.', 'Cada detalhe conta.'],
      ['button', 'Button', 'Actions with character.', 'Ações com personalidade.'],
      ['card', 'Card', 'Give your content a home.', 'Um lugar para seu conteúdo.'],
      ['chip', 'Chip', 'Follow your curiosity.', 'Siga sua curiosidade.'],
      ['icon', 'Icon', 'Say it with a symbol.', 'Diga com um símbolo.'],
      ['image-viewer', 'ImageViewer', 'Open a wider world.', 'Abra um mundo maior.'],
      ['swipe-actions', 'SwipeActions', 'Make room with a gesture.', 'Abra espaço com um gesto.'],
      [
        'image-compare',
        'ImageCompare',
        'Two perspectives, one frame.',
        'Duas perspectivas, um quadro.',
      ],
      ['image', 'Image', 'An image, considered.', 'Uma imagem, bem apresentada.'],
      ['list-item', 'ListItem', 'A place for every row.', 'Cada linha em seu lugar.'],
      ['separator', 'Separator', 'Room between ideas.', 'Espaço entre ideias.'],
    ],
  },
  {
    name: ['Layout', 'Layout'],
    items: [
      ['masonry', 'Masonry', 'Every piece finds its place.', 'Cada peça encontra seu lugar.'],
      [
        'collapsible-header',
        'CollapsibleHeader',
        'A wider view, a smaller header.',
        'A vista cresce. O cabeçalho acompanha.',
      ],
      ['box', 'Box', 'Create another layer.', 'Crie outra camada.'],
      ['column', 'Column', 'A natural flow.', 'Conteúdo que flui.'],
      ['resizable-panels', 'ResizablePanels', 'Room to make it yours.', 'Espaço do seu jeito.'],
      ['grid', 'Grid', 'Columns with room to grow.', 'Colunas com espaço para crescer.'],
      ['row', 'Row', 'Side by side.', 'Lado a lado.'],
      ['screen', 'Screen', 'Your starting point.', 'Seu ponto de partida.'],
      ['stack', 'Stack', 'Space that adapts.', 'Espaço que se adapta.'],
    ],
  },
  {
    name: ['Forms', 'Formulários'],
    items: [
      [
        'image-cropper',
        'ImageCropper',
        'Make room for your point of view.',
        'Espaço para o seu ponto de vista.',
      ],
      [
        'tree-select',
        'TreeSelect',
        'Choose a branch. Find your place.',
        'Escolha um ramo. Encontre seu lugar.',
      ],
      ['transfer-list', 'TransferList', 'Take what matters.', 'Leve o que importa.'],
      ['color-picker', 'ColorPicker', 'Find your signature.', 'Encontre sua assinatura.'],
      ['pin-input', 'PinInput', 'One last step.', 'Só mais um passo.'],
      ['tag-input', 'TagInput', 'Edit a collection of tags.', 'Edite uma coleção de tags.'],
      ['search-bar', 'SearchBar', 'Search by title or location.', 'Busque por título ou lugar.'],
      ['composer', 'Composer', 'Good ideas start here.', 'Boas ideias começam aqui.'],
      ['calendar', 'Calendar', 'Calendar', 'Reserve tempo para algo bom.'],
      ['checkbox', 'Checkbox', 'Choose what belongs.', 'Escolha o que faz parte.'],
      ['combobox', 'Combobox', 'Find your choice.', 'Encontre sua escolha.'],
      ['date-picker', 'DatePicker', 'Choose a day.', 'Escolha um dia.'],
      ['date-range-picker', 'DateRangePicker', 'From start to finish.', 'Do início ao fim.'],
      ['file-picker', 'FilePicker', 'Ready to share.', 'Pronto para enviar.'],
      [
        'form-errors',
        'FormErrors',
        'A clear path to correction.',
        'Um caminho claro para corrigir.',
      ],
      [
        'form-group',
        'FormGroup',
        'Fields that belong together.',
        'Campos que fazem sentido juntos.',
      ],
      ['input', 'Input', 'Make it personal.', 'Do seu jeito.'],
      ['multi-select', 'MultiSelect', 'Choose together.', 'Escolhas juntas.'],
      ['number-input', 'NumberInput', 'Room to edit.', 'Espaço para editar.'],
      ['radio', 'Radio', 'One choice. Your pace.', 'Uma escolha. Seu ritmo.'],
      ['range-slider', 'RangeSlider', 'RangeSlider', 'Encontre seu intervalo.'],
      ['rating', 'Rating', 'Rating', 'Uma experiência que merece estrelas.'],
      [
        'segmented-control',
        'Segmented Control',
        'Change the perspective.',
        'Mude o ponto de vista.',
      ],
      ['select', 'Select', 'A world of choices.', 'Um mundo de escolhas.'],
      ['slider', 'Slider', 'Every value, just right.', 'Cada valor, no ponto.'],
      ['switch', 'Switch', 'Make it your choice.', 'Você escolhe o ritmo.'],
      ['time-picker', 'TimePicker', 'TimePicker', 'Cada encontro no seu horário.'],
    ],
  },
  {
    name: ['Navigation', 'Navegação'],
    items: [
      ['tour', 'Tour', 'A warm welcome.', 'Boas-vindas, de perto.'],
      ['speed-dial', 'SpeedDial', 'Make something happen.', 'Dê espaço a novas ações.'],
      [
        'command-palette',
        'CommandPalette',
        'Your next move, within reach.',
        'Seu próximo passo, à mão.',
      ],
      [
        'navigation-rail',
        'NavigationRail',
        'A place for every destination.',
        'Um lugar para cada destino.',
      ],
      ['breadcrumb', 'Breadcrumb', 'Every path tells a story.', 'O caminho conta uma história.'],
      ['app-bar', 'AppBar', 'AppBar', 'Um começo claro para cada tela.'],
      ['link', 'Link', 'A clear next step.', 'Um próximo passo claro.'],
      ['menu', 'Menu', 'Menu', 'A próxima ação, à mão.'],
      ['pagination', 'Pagination', 'More to discover.', 'Mais para descobrir.'],
      ['steps', 'Steps', 'One step at a time.', 'Um passo de cada vez.'],
      ['tab-bar', 'TabBar', 'TabBar', 'Seus destinos, sempre por perto.'],
      ['tabs', 'Tabs', 'A different perspective.', 'Outra perspectiva.'],
    ],
  },
  {
    name: ['Feedback', 'Feedback'],
    items: [
      [
        'notification-center',
        'NotificationCenter',
        'The things worth your attention.',
        'O que merece sua atenção.',
      ],
      ['refresh-control', 'RefreshControl', 'A fresh perspective.', 'Uma nova perspectiva.'],
      ['alert', 'Alert', 'The right message, in context.', 'A mensagem certa, no contexto.'],
      ['dialog', 'Dialog', 'A moment to decide.', 'Uma pausa para decidir.'],
      ['empty-state', 'Empty State', 'Room for a beginning.', 'Espaço para começar.'],
      ['popover', 'Popover', 'Popover', 'Detalhes no lugar certo.'],
      ['progress', 'Progress', 'Every step, clearer.', 'Cada etapa fica mais clara.'],
      ['sheet', 'Sheet', 'Rise to the occasion.', 'Uma camada acima.'],
      ['skeleton', 'Skeleton', 'Taking shape.', 'Começa a tomar forma.'],
      ['tooltip', 'Tooltip', 'A little context.', 'Um pouco de contexto.'],
      ['toast', 'Toast', 'Right on time.', 'No momento certo.'],
    ],
  },
  {
    name: ['Data & collections', 'Dados e coleções'],
    items: [
      ['scheduler', 'Scheduler', 'Time, thoughtfully arranged.', 'Tempo, bem organizado.'],
      ['kanban', 'Kanban', 'Keep ideas moving.', 'Ideias que avançam.'],
      ['swipe-deck', 'SwipeDeck', 'Where to next?', 'Para onde agora?'],
      ['carousel', 'Carousel', 'Carousel', 'Uma descoberta de cada vez.'],
      ['sortable-list', 'SortableList', 'Find your own order.', 'Encontre sua ordem.'],
      ['data-table', 'DataTable', 'DataTable', 'Dados com clareza.'],
      ['timeline', 'Timeline', 'Every moment belongs.', 'Cada momento faz parte.'],
      ['tree-view', 'TreeView', 'TreeView', 'Espaço para suas ideias crescerem.'],
      ['virtual-list', 'VirtualList', 'VirtualList', 'Mil ideias, espaço para todas.'],
    ],
  },
  {
    name: ['Charts', 'Gráficos'],
    items: [
      ['heatmap', 'Heatmap', 'The shape of everyday progress.', 'A forma do progresso diário.'],
      ['sparkline', 'Sparkline', 'A trend at a glance.', 'Uma tendência, num olhar.'],
      ['donut-chart', 'DonutChart', 'The whole story.', 'O todo em perspectiva.'],
      ['gauge', 'Gauge', 'Make progress visible.', 'Dê forma ao progresso.'],
      ['chart', 'Chart', 'Numbers find perspective.', 'Os números ganham perspectiva.'],
    ],
  },
  {
    name: ['Motion', 'Movimento'],
    items: [
      ['confetti', 'Confetti', 'Celebrate the moment.', 'Celebre o momento.'],
      ['particle-field', 'ParticleField', 'A little wonder.', 'Um pouco de encanto.'],
      ['gradient-background', 'GradientBackground', 'Set the atmosphere.', 'Encontre a atmosfera.'],
      ['marquee', 'Marquee', 'Ideas in motion.', 'Ideias em movimento.'],
      ['reveal', 'Reveal', 'Make an entrance.', 'Uma entrada com presença.'],
    ],
  },
  {
    name: ['Text', 'Texto'],
    items: [
      ['animated-text', 'AnimatedText', 'Words in motion.', 'Palavras em movimento.'],
      ['text', 'Text', 'Set the tone.', 'Encontre o tom.'],
      ['number-flow', 'NumberFlow', 'Numbers with momentum.', 'Números em movimento.'],
    ],
  },
]

// Badges describe changes introduced in the current release, or in the next one for the ids
// listed as upcoming. Clear both lists when a release is published.
// Components whose pages changed in this release.
export const upcomingComponents = []
export const componentUpdates = Object.fromEntries(
  [
    'text',
    'grid',
    'input',
    'stack',
    'separator',
    'masonry',
    'resizable-panels',
    'virtual-list',
    'collapsible-header',
    'refresh-control',
    'image',
    'avatar',
    'avatar-group',
    'image-viewer',
    'image-compare',
    'image-cropper',
    'carousel',
    'badge',
    'chip',
    'progress',
    'skeleton',
    'toast',
    'tooltip',
    'notification-center',
    'checkbox',
    'switch',
    'radio',
    'segmented-control',
    'slider',
    'range-slider',
    'number-input',
    'rating',
    'pin-input',
    'form-group',
    'form-errors',
    'app-bar',
    'tab-bar',
    'tabs',
    'navigation-rail',
    'breadcrumb',
    'pagination',
    'steps',
    'sheet',
    'dialog',
    'popover',
    'menu',
    'command-palette',
    'tour',
    'speed-dial',
    'select',
    'multi-select',
    'combobox',
    'tree-select',
    'tag-input',
    'search-bar',
    'color-picker',
    'file-picker',
    'composer',
    'transfer-list',
    'chart',
    'donut-chart',
    'sparkline',
    'heatmap',
    'gauge',
    'calendar',
    'date-picker',
    'date-range-picker',
    'time-picker',
    'scheduler',
    'list-item',
    'accordion',
    'timeline',
    'data-table',
    'tree-view',
    'kanban',
    'sortable-list',
    'swipe-actions',
    'swipe-deck',
    'animated-text',
    'number-flow',
    'marquee',
    'confetti',
    'particle-field',
    'gradient-background',
  ].map((id) => [id, 'updated']),
)
// The same for guide pages, by the last segment of their path.
export const upcomingGuides = ['ota-updates']
export const guideUpdates = {
  'ota-updates': 'new',
  'native-desktop': 'updated',
  'desktop-components': 'new',
  'macos-appkit': 'updated',
  create: 'updated',
  'adopt-platforms': 'updated',
  typography: 'updated',
  motion: 'updated',
  'motion-regions': 'updated',
}
const statusText = (status, pt) =>
  status === 'new'
    ? pt
      ? 'Novo'
      : 'New'
    : status === 'updated'
      ? pt
        ? 'Atualizado'
        : 'Updated'
      : ''
export function guideStatus(id, pt = false) {
  const status = guideUpdates[id]
  if (!status) return undefined
  const label = statusText(status, pt)
  return {
    status,
    label,
    description: upcomingGuides.includes(id)
      ? `${label} · ${pt ? 'Próxima versão · em desenvolvimento' : 'Next release · in development'}`
      : `${label} · Mavis ${releaseVersion}`,
  }
}
export function statusLabel(id, pt = false) {
  const status = componentUpdates[id]
  return status === 'new'
    ? pt
      ? 'Novo'
      : 'New'
    : status === 'updated'
      ? pt
        ? 'Atualizado'
        : 'Updated'
      : ''
}
export function statusDescription(id, pt = false) {
  if (!componentUpdates[id]) return ''
  if (upcomingComponents.includes(id))
    return `${statusLabel(id, pt)} · ${pt ? 'Próxima versão · em desenvolvimento' : 'Next release · in development'}`
  return `${statusLabel(id, pt)} · Mavis ${releaseVersion}`
}
