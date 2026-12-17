import { usePreferredDark, useDark } from "@vueuse/core";
import { shallowRef, inject, computed, ref, watch, onUnmounted, reactive, markRaw, readonly, nextTick, defineComponent, h } from "vue";
function deserializeFunctions(r) {
  return Array.isArray(r) ? r.map(deserializeFunctions) : typeof r == "object" && r !== null ? Object.keys(r).reduce((t, n) => (t[n] = deserializeFunctions(r[n]), t), {}) : typeof r == "string" && r.startsWith("_vp-fn_") ? new Function(`return ${r.slice(7)}`)() : r;
}
const siteData = deserializeFunctions(JSON.parse('{"lang":"en-US","dir":"ltr","title":"Mavis UI","description":"Thoughtful Vue components for Web, iOS and Android, with an experimental Mac target. Interfaces with character.","base":"/","head":[],"router":{"prefetchLinks":true},"appearance":true,"themeConfig":{"logo":"/favicon.svg","socialLinks":[{"icon":"github","link":"https://github.com/getcortexlabs/mavis-ui"}],"search":{"provider":"local","options":{"locales":{"pt-BR":{"translations":{"button":{"buttonText":"Buscar","buttonAriaLabel":"Buscar na documentação"},"modal":{"noResultsText":"Nenhum resultado para","resetButtonTitle":"Limpar busca","displayDetails":"Exibir detalhes","footer":{"selectText":"selecionar","navigateText":"navegar","closeText":"fechar"}}}}}}}},"locales":{"root":{"label":"English","lang":"en-US","link":"/","themeConfig":{"nav":[{"text":"Studio","link":"/#studio"},{"text":"Guide","link":"/guide/","activeMatch":"/guide/"},{"text":"Components","link":"/components/","activeMatch":"/components/"},{"text":"Compositions","link":"/compositions/","activeMatch":"/compositions/"},{"text":"Showcase","link":"/showcase/","activeMatch":"/showcase/"}],"sidebar":[{"text":"<span class=\\"catalog-category\\">Start here</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">23</span>","items":[{"text":"Introduction","link":"/guide/"},{"text":"<span class=\\"catalog-name\\">Getting started</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Getting started","link":"/guide/foundation"},{"text":"<span class=\\"catalog-name\\">Direct native frameworks</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Direct native frameworks","link":"/guide/native-adapters"},{"text":"<span class=\\"catalog-name\\">Create a project</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Create a project","link":"/guide/create"},{"text":"Add a platform","docFooterText":"Add a platform","link":"/guide/adopt-platforms"},{"text":"Share screens","link":"/guide/sharing"},{"text":"<span class=\\"catalog-name\\">Stability and upgrades</span><span class=\\"catalog-status new\\" title=\\"New · Mavis 0.1.0\\" aria-label=\\"New · Mavis 0.1.0\\">New</span>","docFooterText":"Stability and upgrades","link":"/guide/stability"},{"text":"<span class=\\"catalog-name\\">Component costs</span><span class=\\"catalog-status new\\" title=\\"New · Mavis 0.1.0\\" aria-label=\\"New · Mavis 0.1.0\\">New</span>","docFooterText":"Component costs","link":"/guide/component-costs"},{"text":"<span class=\\"catalog-name\\">Modular installation</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Modular installation","link":"/guide/modular"},{"text":"App icons","link":"/guide/app-icons"},{"text":"Push notifications","link":"/guide/push-notifications"},{"text":"Over-the-air updates","docFooterText":"Over-the-air updates","link":"/guide/ota-updates"},{"text":"Component contract","docFooterText":"Component contract","link":"/guide/component-contract"},{"text":"Layout and text","link":"/guide/layout"},{"text":"Accessibility","link":"/guide/accessibility"},{"text":"Themes","link":"/guide/themes"},{"text":"Jolt Web capabilities","docFooterText":"Jolt Web capabilities","link":"/guide/web-motion"},{"text":"<span class=\\"catalog-name\\">Sharing with the Web</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Sharing with the Web","link":"/guide/web"},{"text":"Nuxt, SSR & SSG","docFooterText":"Nuxt, SSR & SSG","link":"/guide/nuxt"},{"text":"<span class=\\"catalog-name\\">Native Mac and Windows</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Native Mac and Windows","link":"/guide/native-desktop"},{"text":"Desktop components","docFooterText":"Desktop components","link":"/guide/desktop-components"},{"text":"AppKit example","docFooterText":"AppKit example","link":"/guide/macos-appkit"},{"text":"Architecture and support","link":"/guide/architecture"}],"collapsed":true},{"text":"All components","link":"/components/"},{"text":"<span class=\\"catalog-category\\">Base</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">14</span>","items":[{"text":"<span class=\\"catalog-name\\">Accordion</span>","docFooterText":"Accordion","link":"/components/accordion"},{"text":"<span class=\\"catalog-name\\">AvatarGroup</span>","docFooterText":"AvatarGroup","link":"/components/avatar-group"},{"text":"<span class=\\"catalog-name\\">Avatar</span>","docFooterText":"Avatar","link":"/components/avatar"},{"text":"<span class=\\"catalog-name\\">Badge</span>","docFooterText":"Badge","link":"/components/badge"},{"text":"<span class=\\"catalog-name\\">Button</span>","docFooterText":"Button","link":"/components/button"},{"text":"<span class=\\"catalog-name\\">Card</span>","docFooterText":"Card","link":"/components/card"},{"text":"<span class=\\"catalog-name\\">Chip</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Chip","link":"/components/chip"},{"text":"<span class=\\"catalog-name\\">Icon</span>","docFooterText":"Icon","link":"/components/icon"},{"text":"<span class=\\"catalog-name\\">ImageViewer</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"ImageViewer","link":"/components/image-viewer"},{"text":"<span class=\\"catalog-name\\">SwipeActions</span>","docFooterText":"SwipeActions","link":"/components/swipe-actions"},{"text":"<span class=\\"catalog-name\\">ImageCompare</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"ImageCompare","link":"/components/image-compare"},{"text":"<span class=\\"catalog-name\\">Image</span>","docFooterText":"Image","link":"/components/image"},{"text":"<span class=\\"catalog-name\\">ListItem</span>","docFooterText":"ListItem","link":"/components/list-item"},{"text":"<span class=\\"catalog-name\\">Separator</span>","docFooterText":"Separator","link":"/components/separator"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Layout</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">10</span>","items":[{"text":"<span class=\\"catalog-name\\">Masonry</span>","docFooterText":"Masonry","link":"/components/masonry"},{"text":"<span class=\\"catalog-name\\">CollapsibleHeader</span>","docFooterText":"CollapsibleHeader","link":"/components/collapsible-header"},{"text":"<span class=\\"catalog-name\\">Box</span>","docFooterText":"Box","link":"/components/box"},{"text":"<span class=\\"catalog-name\\">Column</span>","docFooterText":"Column","link":"/components/column"},{"text":"<span class=\\"catalog-name\\">ResizablePanels</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"ResizablePanels","link":"/components/resizable-panels"},{"text":"<span class=\\"catalog-name\\">ListDetail</span>","docFooterText":"ListDetail","link":"/components/list-detail"},{"text":"<span class=\\"catalog-name\\">Grid</span>","docFooterText":"Grid","link":"/components/grid"},{"text":"<span class=\\"catalog-name\\">Row</span>","docFooterText":"Row","link":"/components/row"},{"text":"<span class=\\"catalog-name\\">Screen</span>","docFooterText":"Screen","link":"/components/screen"},{"text":"<span class=\\"catalog-name\\">Stack</span>","docFooterText":"Stack","link":"/components/stack"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Forms</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">27</span>","items":[{"text":"<span class=\\"catalog-name\\">ImageCropper</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"ImageCropper","link":"/components/image-cropper"},{"text":"<span class=\\"catalog-name\\">TreeSelect</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"TreeSelect","link":"/components/tree-select"},{"text":"<span class=\\"catalog-name\\">TransferList</span>","docFooterText":"TransferList","link":"/components/transfer-list"},{"text":"<span class=\\"catalog-name\\">ColorPicker</span>","docFooterText":"ColorPicker","link":"/components/color-picker"},{"text":"<span class=\\"catalog-name\\">PinInput</span>","docFooterText":"PinInput","link":"/components/pin-input"},{"text":"<span class=\\"catalog-name\\">TagInput</span>","docFooterText":"TagInput","link":"/components/tag-input"},{"text":"<span class=\\"catalog-name\\">SearchBar</span>","docFooterText":"SearchBar","link":"/components/search-bar"},{"text":"<span class=\\"catalog-name\\">Composer</span>","docFooterText":"Composer","link":"/components/composer"},{"text":"<span class=\\"catalog-name\\">Calendar</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Calendar","link":"/components/calendar"},{"text":"<span class=\\"catalog-name\\">Checkbox</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Checkbox","link":"/components/checkbox"},{"text":"<span class=\\"catalog-name\\">Combobox</span>","docFooterText":"Combobox","link":"/components/combobox"},{"text":"<span class=\\"catalog-name\\">DatePicker</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"DatePicker","link":"/components/date-picker"},{"text":"<span class=\\"catalog-name\\">DateRangePicker</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"DateRangePicker","link":"/components/date-range-picker"},{"text":"<span class=\\"catalog-name\\">FilePicker</span>","docFooterText":"FilePicker","link":"/components/file-picker"},{"text":"<span class=\\"catalog-name\\">FormErrors</span>","docFooterText":"FormErrors","link":"/components/form-errors"},{"text":"<span class=\\"catalog-name\\">FormGroup</span>","docFooterText":"FormGroup","link":"/components/form-group"},{"text":"<span class=\\"catalog-name\\">Input</span>","docFooterText":"Input","link":"/components/input"},{"text":"<span class=\\"catalog-name\\">MultiSelect</span>","docFooterText":"MultiSelect","link":"/components/multi-select"},{"text":"<span class=\\"catalog-name\\">NumberInput</span>","docFooterText":"NumberInput","link":"/components/number-input"},{"text":"<span class=\\"catalog-name\\">Radio</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Radio","link":"/components/radio"},{"text":"<span class=\\"catalog-name\\">RangeSlider</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"RangeSlider","link":"/components/range-slider"},{"text":"<span class=\\"catalog-name\\">Rating</span>","docFooterText":"Rating","link":"/components/rating"},{"text":"<span class=\\"catalog-name\\">Segmented Control</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Segmented Control","link":"/components/segmented-control"},{"text":"<span class=\\"catalog-name\\">Select</span>","docFooterText":"Select","link":"/components/select"},{"text":"<span class=\\"catalog-name\\">Slider</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Slider","link":"/components/slider"},{"text":"<span class=\\"catalog-name\\">Switch</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Switch","link":"/components/switch"},{"text":"<span class=\\"catalog-name\\">TimePicker</span>","docFooterText":"TimePicker","link":"/components/time-picker"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Navigation</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">12</span>","items":[{"text":"<span class=\\"catalog-name\\">Tour</span>","docFooterText":"Tour","link":"/components/tour"},{"text":"<span class=\\"catalog-name\\">SpeedDial</span>","docFooterText":"SpeedDial","link":"/components/speed-dial"},{"text":"<span class=\\"catalog-name\\">CommandPalette</span>","docFooterText":"CommandPalette","link":"/components/command-palette"},{"text":"<span class=\\"catalog-name\\">NavigationRail</span>","docFooterText":"NavigationRail","link":"/components/navigation-rail"},{"text":"<span class=\\"catalog-name\\">Breadcrumb</span>","docFooterText":"Breadcrumb","link":"/components/breadcrumb"},{"text":"<span class=\\"catalog-name\\">AppBar</span>","docFooterText":"AppBar","link":"/components/app-bar"},{"text":"<span class=\\"catalog-name\\">Link</span>","docFooterText":"Link","link":"/components/link"},{"text":"<span class=\\"catalog-name\\">Menu</span>","docFooterText":"Menu","link":"/components/menu"},{"text":"<span class=\\"catalog-name\\">Pagination</span>","docFooterText":"Pagination","link":"/components/pagination"},{"text":"<span class=\\"catalog-name\\">Steps</span>","docFooterText":"Steps","link":"/components/steps"},{"text":"<span class=\\"catalog-name\\">TabBar</span>","docFooterText":"TabBar","link":"/components/tab-bar"},{"text":"<span class=\\"catalog-name\\">Tabs</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Tabs","link":"/components/tabs"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Feedback</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">11</span>","items":[{"text":"<span class=\\"catalog-name\\">NotificationCenter</span>","docFooterText":"NotificationCenter","link":"/components/notification-center"},{"text":"<span class=\\"catalog-name\\">RefreshControl</span>","docFooterText":"RefreshControl","link":"/components/refresh-control"},{"text":"<span class=\\"catalog-name\\">Alert</span>","docFooterText":"Alert","link":"/components/alert"},{"text":"<span class=\\"catalog-name\\">Dialog</span>","docFooterText":"Dialog","link":"/components/dialog"},{"text":"<span class=\\"catalog-name\\">Empty State</span>","docFooterText":"Empty State","link":"/components/empty-state"},{"text":"<span class=\\"catalog-name\\">Popover</span>","docFooterText":"Popover","link":"/components/popover"},{"text":"<span class=\\"catalog-name\\">Progress</span>","docFooterText":"Progress","link":"/components/progress"},{"text":"<span class=\\"catalog-name\\">Sheet</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Sheet","link":"/components/sheet"},{"text":"<span class=\\"catalog-name\\">Skeleton</span>","docFooterText":"Skeleton","link":"/components/skeleton"},{"text":"<span class=\\"catalog-name\\">Tooltip</span>","docFooterText":"Tooltip","link":"/components/tooltip"},{"text":"<span class=\\"catalog-name\\">Toast</span>","docFooterText":"Toast","link":"/components/toast"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Data &amp; collections</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">9</span>","items":[{"text":"<span class=\\"catalog-name\\">Scheduler</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Scheduler","link":"/components/scheduler"},{"text":"<span class=\\"catalog-name\\">Kanban</span>","docFooterText":"Kanban","link":"/components/kanban"},{"text":"<span class=\\"catalog-name\\">SwipeDeck</span>","docFooterText":"SwipeDeck","link":"/components/swipe-deck"},{"text":"<span class=\\"catalog-name\\">Carousel</span>","docFooterText":"Carousel","link":"/components/carousel"},{"text":"<span class=\\"catalog-name\\">SortableList</span>","docFooterText":"SortableList","link":"/components/sortable-list"},{"text":"<span class=\\"catalog-name\\">DataTable</span>","docFooterText":"DataTable","link":"/components/data-table"},{"text":"<span class=\\"catalog-name\\">Timeline</span>","docFooterText":"Timeline","link":"/components/timeline"},{"text":"<span class=\\"catalog-name\\">TreeView</span>","docFooterText":"TreeView","link":"/components/tree-view"},{"text":"<span class=\\"catalog-name\\">VirtualList</span>","docFooterText":"VirtualList","link":"/components/virtual-list"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Compositions</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">6</span>","items":[{"text":"Overview","link":"/compositions/"},{"text":"Auth form","link":"/showcase/morrow"},{"text":"Step form","link":"/showcase/gather"},{"text":"Search & filters","link":"/showcase/library"},{"text":"Profile editor","link":"/showcase/profile"},{"text":"Team directory","link":"/showcase/team"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Charts</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">5</span>","items":[{"text":"<span class=\\"catalog-name\\">Heatmap</span>","docFooterText":"Heatmap","link":"/components/heatmap"},{"text":"<span class=\\"catalog-name\\">Sparkline</span>","docFooterText":"Sparkline","link":"/components/sparkline"},{"text":"<span class=\\"catalog-name\\">DonutChart</span>","docFooterText":"DonutChart","link":"/components/donut-chart"},{"text":"<span class=\\"catalog-name\\">Gauge</span>","docFooterText":"Gauge","link":"/components/gauge"},{"text":"<span class=\\"catalog-name\\">Chart</span>","docFooterText":"Chart","link":"/components/chart"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Motion</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">11</span>","items":[{"text":"<span class=\\"catalog-name\\">Confetti</span>","docFooterText":"Confetti","link":"/components/confetti"},{"text":"<span class=\\"catalog-name\\">ParticleField</span>","docFooterText":"ParticleField","link":"/components/particle-field"},{"text":"<span class=\\"catalog-name\\">GradientBackground</span>","docFooterText":"GradientBackground","link":"/components/gradient-background"},{"text":"<span class=\\"catalog-name\\">Marquee</span>","docFooterText":"Marquee","link":"/components/marquee"},{"text":"<span class=\\"catalog-name\\">Reveal</span>","docFooterText":"Reveal","link":"/components/reveal"},{"text":"<span class=\\"catalog-name\\">Motion recipes</span><span class=\\"catalog-status updated\\" title=\\"Updated · Mavis 0.1.0\\" aria-label=\\"Updated · Mavis 0.1.0\\">Updated</span>","docFooterText":"Motion recipes","link":"/guide/motion"},{"text":"Regions & interactions","docFooterText":"Regions & interactions","link":"/guide/motion-regions"},{"text":"Paths, depth & shadows","link":"/guide/motion-depth"},{"text":"Reordering","link":"/guide/visual-motion#reordering-the-same-rows"},{"text":"Images & physics","docFooterText":"Images & physics","link":"/guide/platform-motion"},{"text":"Effects and collections","docFooterText":"Effects and collections","link":"/guide/visual-motion"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Text</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">5</span>","items":[{"text":"<span class=\\"catalog-name\\">AnimatedText</span>","docFooterText":"AnimatedText","link":"/components/animated-text"},{"text":"<span class=\\"catalog-name\\">Text</span>","docFooterText":"Text","link":"/components/text"},{"text":"<span class=\\"catalog-name\\">NumberFlow</span>","docFooterText":"NumberFlow","link":"/components/number-flow"},{"text":"Typography","docFooterText":"Typography","link":"/guide/typography"},{"text":"Animated text & numbers","link":"/guide/visual-motion#text-and-numbers"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Backgrounds</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">2</span>","items":[{"text":"Gradients","link":"/guide/visual-motion#gradients"},{"text":"Lustre · surfaces","link":"/showcase/lustre"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Showcase</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">18</span>","items":[{"text":"Complete examples","link":"/showcase/"},{"text":"Atlas","link":"/showcase/atlas"},{"text":"Lustre","link":"/showcase/lustre"},{"text":"Current","link":"/showcase/current"},{"text":"Field","link":"/showcase/field"},{"text":"Vehicle controls","link":"/showcase/vehicle"},{"text":"Focus session","link":"/showcase/focus"},{"text":"Profile","link":"/showcase/profile"},{"text":"Team","link":"/showcase/team"},{"text":"Library","link":"/showcase/library"},{"text":"Help center","link":"/showcase/help"},{"text":"Atelier","link":"/showcase/studio"},{"text":"Morrow","link":"/showcase/morrow"},{"text":"Kinetic","link":"/showcase/kinetic"},{"text":"Forma","link":"/showcase/forma"},{"text":"Gather","link":"/showcase/gather"},{"text":"Field Guide","link":"/showcase/field-guide"},{"text":"Afterglow","link":"/showcase/afterglow"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">The project</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">3</span>","collapsed":true,"items":[{"text":"Design principles","link":"/guide/design"},{"text":"Roadmap","link":"/guide/roadmap"},{"text":"Ecosystem","link":"/guide/ecosystem"}]}],"outline":{"level":[2,3],"label":"On this page"},"editLink":{"pattern":"https://github.com/getcortexlabs/mavis-ui/edit/main/docs/:path","text":"Edit this page on GitHub"},"footer":{"message":"Components for NativeScript and Web. Starting with Vue.","copyright":"Maintained by Rafael Augusto and <a href=\\"https://getcortexlabs.com/\\">Cortex Labs</a>"}}},"pt-BR":{"label":"Português","lang":"pt-BR","link":"/pt-BR/","description":"Componentes Vue para Web, iOS e Android, com Mac em fase experimental. Interfaces com personalidade.","themeConfig":{"nav":[{"text":"Estúdio","link":"/pt-BR/#studio"},{"text":"Guia","link":"/pt-BR/guide/","activeMatch":"/pt-BR/guide/"},{"text":"Componentes","link":"/pt-BR/components/","activeMatch":"/pt-BR/components/"},{"text":"Composições","link":"/pt-BR/compositions/","activeMatch":"/pt-BR/compositions/"},{"text":"Showcase","link":"/pt-BR/showcase/","activeMatch":"/pt-BR/showcase/"}],"sidebar":[{"text":"<span class=\\"catalog-category\\">Comece aqui</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">23</span>","items":[{"text":"Introdução","link":"/pt-BR/guide/"},{"text":"<span class=\\"catalog-name\\">Começar</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Começar","link":"/pt-BR/guide/foundation"},{"text":"<span class=\\"catalog-name\\">Outros frameworks nativos</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Outros frameworks nativos","link":"/pt-BR/guide/native-adapters"},{"text":"<span class=\\"catalog-name\\">Criar um projeto</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Criar um projeto","link":"/pt-BR/guide/create"},{"text":"Adicionar uma plataforma","docFooterText":"Adicionar uma plataforma","link":"/pt-BR/guide/adopt-platforms"},{"text":"Compartilhar telas","link":"/pt-BR/guide/sharing"},{"text":"<span class=\\"catalog-name\\">Estabilidade e atualização</span><span class=\\"catalog-status new\\" title=\\"Novo · Mavis 0.1.0\\" aria-label=\\"Novo · Mavis 0.1.0\\">Novo</span>","docFooterText":"Estabilidade e atualização","link":"/pt-BR/guide/stability"},{"text":"<span class=\\"catalog-name\\">Custo dos componentes</span><span class=\\"catalog-status new\\" title=\\"Novo · Mavis 0.1.0\\" aria-label=\\"Novo · Mavis 0.1.0\\">Novo</span>","docFooterText":"Custo dos componentes","link":"/pt-BR/guide/component-costs"},{"text":"<span class=\\"catalog-name\\">Instalação modular</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Instalação modular","link":"/pt-BR/guide/modular"},{"text":"Ícones do aplicativo","link":"/pt-BR/guide/app-icons"},{"text":"Notificações push","link":"/pt-BR/guide/push-notifications"},{"text":"Atualizações pela rede","docFooterText":"Atualizações pela rede","link":"/pt-BR/guide/ota-updates"},{"text":"Contrato dos componentes","docFooterText":"Contrato dos componentes","link":"/pt-BR/guide/component-contract"},{"text":"Layout e texto","link":"/pt-BR/guide/layout"},{"text":"Acessibilidade","link":"/pt-BR/guide/accessibility"},{"text":"Temas","link":"/pt-BR/guide/themes"},{"text":"Capacidades Jolt Web","docFooterText":"Capacidades Jolt Web","link":"/pt-BR/guide/web-motion"},{"text":"<span class=\\"catalog-name\\">Compartilhar com a Web</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Compartilhar com a Web","link":"/pt-BR/guide/web"},{"text":"Nuxt, SSR & SSG","docFooterText":"Nuxt, SSR & SSG","link":"/pt-BR/guide/nuxt"},{"text":"<span class=\\"catalog-name\\">Mac e Windows nativos</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Mac e Windows nativos","link":"/pt-BR/guide/native-desktop"},{"text":"Componentes de desktop","docFooterText":"Componentes de desktop","link":"/pt-BR/guide/desktop-components"},{"text":"Exemplo AppKit","docFooterText":"Exemplo AppKit","link":"/pt-BR/guide/macos-appkit"},{"text":"Arquitetura e suporte","link":"/pt-BR/guide/architecture"}],"collapsed":true},{"text":"Todos os componentes","link":"/pt-BR/components/"},{"text":"<span class=\\"catalog-category\\">Base</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">14</span>","items":[{"text":"<span class=\\"catalog-name\\">Accordion</span>","docFooterText":"Accordion","link":"/pt-BR/components/accordion"},{"text":"<span class=\\"catalog-name\\">AvatarGroup</span>","docFooterText":"AvatarGroup","link":"/pt-BR/components/avatar-group"},{"text":"<span class=\\"catalog-name\\">Avatar</span>","docFooterText":"Avatar","link":"/pt-BR/components/avatar"},{"text":"<span class=\\"catalog-name\\">Badge</span>","docFooterText":"Badge","link":"/pt-BR/components/badge"},{"text":"<span class=\\"catalog-name\\">Button</span>","docFooterText":"Button","link":"/pt-BR/components/button"},{"text":"<span class=\\"catalog-name\\">Card</span>","docFooterText":"Card","link":"/pt-BR/components/card"},{"text":"<span class=\\"catalog-name\\">Chip</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Chip","link":"/pt-BR/components/chip"},{"text":"<span class=\\"catalog-name\\">Icon</span>","docFooterText":"Icon","link":"/pt-BR/components/icon"},{"text":"<span class=\\"catalog-name\\">ImageViewer</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"ImageViewer","link":"/pt-BR/components/image-viewer"},{"text":"<span class=\\"catalog-name\\">SwipeActions</span>","docFooterText":"SwipeActions","link":"/pt-BR/components/swipe-actions"},{"text":"<span class=\\"catalog-name\\">ImageCompare</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"ImageCompare","link":"/pt-BR/components/image-compare"},{"text":"<span class=\\"catalog-name\\">Image</span>","docFooterText":"Image","link":"/pt-BR/components/image"},{"text":"<span class=\\"catalog-name\\">ListItem</span>","docFooterText":"ListItem","link":"/pt-BR/components/list-item"},{"text":"<span class=\\"catalog-name\\">Separator</span>","docFooterText":"Separator","link":"/pt-BR/components/separator"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Layout</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">10</span>","items":[{"text":"<span class=\\"catalog-name\\">Masonry</span>","docFooterText":"Masonry","link":"/pt-BR/components/masonry"},{"text":"<span class=\\"catalog-name\\">CollapsibleHeader</span>","docFooterText":"CollapsibleHeader","link":"/pt-BR/components/collapsible-header"},{"text":"<span class=\\"catalog-name\\">Box</span>","docFooterText":"Box","link":"/pt-BR/components/box"},{"text":"<span class=\\"catalog-name\\">Column</span>","docFooterText":"Column","link":"/pt-BR/components/column"},{"text":"<span class=\\"catalog-name\\">ResizablePanels</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"ResizablePanels","link":"/pt-BR/components/resizable-panels"},{"text":"<span class=\\"catalog-name\\">ListDetail</span>","docFooterText":"ListDetail","link":"/pt-BR/components/list-detail"},{"text":"<span class=\\"catalog-name\\">Grid</span>","docFooterText":"Grid","link":"/pt-BR/components/grid"},{"text":"<span class=\\"catalog-name\\">Row</span>","docFooterText":"Row","link":"/pt-BR/components/row"},{"text":"<span class=\\"catalog-name\\">Screen</span>","docFooterText":"Screen","link":"/pt-BR/components/screen"},{"text":"<span class=\\"catalog-name\\">Stack</span>","docFooterText":"Stack","link":"/pt-BR/components/stack"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Formulários</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">27</span>","items":[{"text":"<span class=\\"catalog-name\\">ImageCropper</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"ImageCropper","link":"/pt-BR/components/image-cropper"},{"text":"<span class=\\"catalog-name\\">TreeSelect</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"TreeSelect","link":"/pt-BR/components/tree-select"},{"text":"<span class=\\"catalog-name\\">TransferList</span>","docFooterText":"TransferList","link":"/pt-BR/components/transfer-list"},{"text":"<span class=\\"catalog-name\\">ColorPicker</span>","docFooterText":"ColorPicker","link":"/pt-BR/components/color-picker"},{"text":"<span class=\\"catalog-name\\">PinInput</span>","docFooterText":"PinInput","link":"/pt-BR/components/pin-input"},{"text":"<span class=\\"catalog-name\\">TagInput</span>","docFooterText":"TagInput","link":"/pt-BR/components/tag-input"},{"text":"<span class=\\"catalog-name\\">SearchBar</span>","docFooterText":"SearchBar","link":"/pt-BR/components/search-bar"},{"text":"<span class=\\"catalog-name\\">Composer</span>","docFooterText":"Composer","link":"/pt-BR/components/composer"},{"text":"<span class=\\"catalog-name\\">Calendar</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Calendar","link":"/pt-BR/components/calendar"},{"text":"<span class=\\"catalog-name\\">Checkbox</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Checkbox","link":"/pt-BR/components/checkbox"},{"text":"<span class=\\"catalog-name\\">Combobox</span>","docFooterText":"Combobox","link":"/pt-BR/components/combobox"},{"text":"<span class=\\"catalog-name\\">DatePicker</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"DatePicker","link":"/pt-BR/components/date-picker"},{"text":"<span class=\\"catalog-name\\">DateRangePicker</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"DateRangePicker","link":"/pt-BR/components/date-range-picker"},{"text":"<span class=\\"catalog-name\\">FilePicker</span>","docFooterText":"FilePicker","link":"/pt-BR/components/file-picker"},{"text":"<span class=\\"catalog-name\\">FormErrors</span>","docFooterText":"FormErrors","link":"/pt-BR/components/form-errors"},{"text":"<span class=\\"catalog-name\\">FormGroup</span>","docFooterText":"FormGroup","link":"/pt-BR/components/form-group"},{"text":"<span class=\\"catalog-name\\">Input</span>","docFooterText":"Input","link":"/pt-BR/components/input"},{"text":"<span class=\\"catalog-name\\">MultiSelect</span>","docFooterText":"MultiSelect","link":"/pt-BR/components/multi-select"},{"text":"<span class=\\"catalog-name\\">NumberInput</span>","docFooterText":"NumberInput","link":"/pt-BR/components/number-input"},{"text":"<span class=\\"catalog-name\\">Radio</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Radio","link":"/pt-BR/components/radio"},{"text":"<span class=\\"catalog-name\\">RangeSlider</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"RangeSlider","link":"/pt-BR/components/range-slider"},{"text":"<span class=\\"catalog-name\\">Rating</span>","docFooterText":"Rating","link":"/pt-BR/components/rating"},{"text":"<span class=\\"catalog-name\\">Segmented Control</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Segmented Control","link":"/pt-BR/components/segmented-control"},{"text":"<span class=\\"catalog-name\\">Select</span>","docFooterText":"Select","link":"/pt-BR/components/select"},{"text":"<span class=\\"catalog-name\\">Slider</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Slider","link":"/pt-BR/components/slider"},{"text":"<span class=\\"catalog-name\\">Switch</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Switch","link":"/pt-BR/components/switch"},{"text":"<span class=\\"catalog-name\\">TimePicker</span>","docFooterText":"TimePicker","link":"/pt-BR/components/time-picker"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Navegação</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">12</span>","items":[{"text":"<span class=\\"catalog-name\\">Tour</span>","docFooterText":"Tour","link":"/pt-BR/components/tour"},{"text":"<span class=\\"catalog-name\\">SpeedDial</span>","docFooterText":"SpeedDial","link":"/pt-BR/components/speed-dial"},{"text":"<span class=\\"catalog-name\\">CommandPalette</span>","docFooterText":"CommandPalette","link":"/pt-BR/components/command-palette"},{"text":"<span class=\\"catalog-name\\">NavigationRail</span>","docFooterText":"NavigationRail","link":"/pt-BR/components/navigation-rail"},{"text":"<span class=\\"catalog-name\\">Breadcrumb</span>","docFooterText":"Breadcrumb","link":"/pt-BR/components/breadcrumb"},{"text":"<span class=\\"catalog-name\\">AppBar</span>","docFooterText":"AppBar","link":"/pt-BR/components/app-bar"},{"text":"<span class=\\"catalog-name\\">Link</span>","docFooterText":"Link","link":"/pt-BR/components/link"},{"text":"<span class=\\"catalog-name\\">Menu</span>","docFooterText":"Menu","link":"/pt-BR/components/menu"},{"text":"<span class=\\"catalog-name\\">Pagination</span>","docFooterText":"Pagination","link":"/pt-BR/components/pagination"},{"text":"<span class=\\"catalog-name\\">Steps</span>","docFooterText":"Steps","link":"/pt-BR/components/steps"},{"text":"<span class=\\"catalog-name\\">TabBar</span>","docFooterText":"TabBar","link":"/pt-BR/components/tab-bar"},{"text":"<span class=\\"catalog-name\\">Tabs</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Tabs","link":"/pt-BR/components/tabs"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Feedback</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">11</span>","items":[{"text":"<span class=\\"catalog-name\\">NotificationCenter</span>","docFooterText":"NotificationCenter","link":"/pt-BR/components/notification-center"},{"text":"<span class=\\"catalog-name\\">RefreshControl</span>","docFooterText":"RefreshControl","link":"/pt-BR/components/refresh-control"},{"text":"<span class=\\"catalog-name\\">Alert</span>","docFooterText":"Alert","link":"/pt-BR/components/alert"},{"text":"<span class=\\"catalog-name\\">Dialog</span>","docFooterText":"Dialog","link":"/pt-BR/components/dialog"},{"text":"<span class=\\"catalog-name\\">Empty State</span>","docFooterText":"Empty State","link":"/pt-BR/components/empty-state"},{"text":"<span class=\\"catalog-name\\">Popover</span>","docFooterText":"Popover","link":"/pt-BR/components/popover"},{"text":"<span class=\\"catalog-name\\">Progress</span>","docFooterText":"Progress","link":"/pt-BR/components/progress"},{"text":"<span class=\\"catalog-name\\">Sheet</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Sheet","link":"/pt-BR/components/sheet"},{"text":"<span class=\\"catalog-name\\">Skeleton</span>","docFooterText":"Skeleton","link":"/pt-BR/components/skeleton"},{"text":"<span class=\\"catalog-name\\">Tooltip</span>","docFooterText":"Tooltip","link":"/pt-BR/components/tooltip"},{"text":"<span class=\\"catalog-name\\">Toast</span>","docFooterText":"Toast","link":"/pt-BR/components/toast"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Dados e coleções</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">9</span>","items":[{"text":"<span class=\\"catalog-name\\">Scheduler</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Scheduler","link":"/pt-BR/components/scheduler"},{"text":"<span class=\\"catalog-name\\">Kanban</span>","docFooterText":"Kanban","link":"/pt-BR/components/kanban"},{"text":"<span class=\\"catalog-name\\">SwipeDeck</span>","docFooterText":"SwipeDeck","link":"/pt-BR/components/swipe-deck"},{"text":"<span class=\\"catalog-name\\">Carousel</span>","docFooterText":"Carousel","link":"/pt-BR/components/carousel"},{"text":"<span class=\\"catalog-name\\">SortableList</span>","docFooterText":"SortableList","link":"/pt-BR/components/sortable-list"},{"text":"<span class=\\"catalog-name\\">DataTable</span>","docFooterText":"DataTable","link":"/pt-BR/components/data-table"},{"text":"<span class=\\"catalog-name\\">Timeline</span>","docFooterText":"Timeline","link":"/pt-BR/components/timeline"},{"text":"<span class=\\"catalog-name\\">TreeView</span>","docFooterText":"TreeView","link":"/pt-BR/components/tree-view"},{"text":"<span class=\\"catalog-name\\">VirtualList</span>","docFooterText":"VirtualList","link":"/pt-BR/components/virtual-list"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Composições</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">6</span>","items":[{"text":"Visão geral","link":"/pt-BR/compositions/"},{"text":"Formulário de autenticação","link":"/pt-BR/showcase/morrow"},{"text":"Formulário por etapas","link":"/pt-BR/showcase/gather"},{"text":"Busca e filtros","link":"/pt-BR/showcase/library"},{"text":"Editor de perfil","link":"/pt-BR/showcase/profile"},{"text":"Diretório de equipe","link":"/pt-BR/showcase/team"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Gráficos</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">5</span>","items":[{"text":"<span class=\\"catalog-name\\">Heatmap</span>","docFooterText":"Heatmap","link":"/pt-BR/components/heatmap"},{"text":"<span class=\\"catalog-name\\">Sparkline</span>","docFooterText":"Sparkline","link":"/pt-BR/components/sparkline"},{"text":"<span class=\\"catalog-name\\">DonutChart</span>","docFooterText":"DonutChart","link":"/pt-BR/components/donut-chart"},{"text":"<span class=\\"catalog-name\\">Gauge</span>","docFooterText":"Gauge","link":"/pt-BR/components/gauge"},{"text":"<span class=\\"catalog-name\\">Chart</span>","docFooterText":"Chart","link":"/pt-BR/components/chart"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Movimento</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">11</span>","items":[{"text":"<span class=\\"catalog-name\\">Confetti</span>","docFooterText":"Confetti","link":"/pt-BR/components/confetti"},{"text":"<span class=\\"catalog-name\\">ParticleField</span>","docFooterText":"ParticleField","link":"/pt-BR/components/particle-field"},{"text":"<span class=\\"catalog-name\\">GradientBackground</span>","docFooterText":"GradientBackground","link":"/pt-BR/components/gradient-background"},{"text":"<span class=\\"catalog-name\\">Marquee</span>","docFooterText":"Marquee","link":"/pt-BR/components/marquee"},{"text":"<span class=\\"catalog-name\\">Reveal</span>","docFooterText":"Reveal","link":"/pt-BR/components/reveal"},{"text":"<span class=\\"catalog-name\\">Receitas de movimento</span><span class=\\"catalog-status updated\\" title=\\"Atualizado · Mavis 0.1.0\\" aria-label=\\"Atualizado · Mavis 0.1.0\\">Atualizado</span>","docFooterText":"Receitas de movimento","link":"/pt-BR/guide/motion"},{"text":"Regiões e interações","docFooterText":"Regiões e interações","link":"/pt-BR/guide/motion-regions"},{"text":"Trajetórias e profundidade","link":"/pt-BR/guide/motion-depth"},{"text":"Reordenação","link":"/pt-BR/guide/visual-motion#reordenar-as-mesmas-linhas"},{"text":"Imagens e física","docFooterText":"Imagens e física","link":"/pt-BR/guide/platform-motion"},{"text":"Efeitos e coleções","docFooterText":"Efeitos e coleções","link":"/pt-BR/guide/visual-motion"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Texto</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">5</span>","items":[{"text":"<span class=\\"catalog-name\\">AnimatedText</span>","docFooterText":"AnimatedText","link":"/pt-BR/components/animated-text"},{"text":"<span class=\\"catalog-name\\">Text</span>","docFooterText":"Text","link":"/pt-BR/components/text"},{"text":"<span class=\\"catalog-name\\">NumberFlow</span>","docFooterText":"NumberFlow","link":"/pt-BR/components/number-flow"},{"text":"Tipografia","docFooterText":"Tipografia","link":"/pt-BR/guide/typography"},{"text":"Texto e números animados","link":"/pt-BR/guide/visual-motion#texto-e-numeros"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Fundos</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">2</span>","items":[{"text":"Gradientes","link":"/pt-BR/guide/visual-motion#gradientes"},{"text":"Lustre · superfícies","link":"/pt-BR/showcase/lustre"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">Showcase</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">18</span>","items":[{"text":"Exemplos completos","link":"/pt-BR/showcase/"},{"text":"Atlas","link":"/pt-BR/showcase/atlas"},{"text":"Lustre","link":"/pt-BR/showcase/lustre"},{"text":"Current","link":"/pt-BR/showcase/current"},{"text":"Field","link":"/pt-BR/showcase/field"},{"text":"Controles de veículo","link":"/pt-BR/showcase/vehicle"},{"text":"Sessão de foco","link":"/pt-BR/showcase/focus"},{"text":"Perfil","link":"/pt-BR/showcase/profile"},{"text":"Equipe","link":"/pt-BR/showcase/team"},{"text":"Biblioteca","link":"/pt-BR/showcase/library"},{"text":"Central de ajuda","link":"/pt-BR/showcase/help"},{"text":"Atelier","link":"/pt-BR/showcase/studio"},{"text":"Morrow","link":"/pt-BR/showcase/morrow"},{"text":"Kinetic","link":"/pt-BR/showcase/kinetic"},{"text":"Forma","link":"/pt-BR/showcase/forma"},{"text":"Gather","link":"/pt-BR/showcase/gather"},{"text":"Field Guide","link":"/pt-BR/showcase/field-guide"},{"text":"Afterglow","link":"/pt-BR/showcase/afterglow"}],"collapsed":true},{"text":"<span class=\\"catalog-category\\">O projeto</span><span class=\\"catalog-count\\" aria-hidden=\\"true\\">3</span>","collapsed":true,"items":[{"text":"Princípios de design","link":"/pt-BR/guide/design"},{"text":"Roadmap","link":"/pt-BR/guide/roadmap"},{"text":"Ecossistema","link":"/pt-BR/guide/ecosystem"}]}],"outline":{"level":[2,3],"label":"Nesta página"},"editLink":{"pattern":"https://github.com/getcortexlabs/mavis-ui/edit/main/docs/:path","text":"Editar esta página no GitHub"},"footer":{"message":"Componentes para NativeScript e Web. Começando por Vue.","copyright":"Mantido por Rafael Augusto e <a href=\\"https://getcortexlabs.com/\\">Cortex Labs</a>"},"docFooter":{"prev":"Anterior","next":"Próxima"},"darkModeSwitchLabel":"Aparência","lightModeSwitchTitle":"Mudar para o tema claro","darkModeSwitchTitle":"Mudar para o tema escuro","sidebarMenuLabel":"Menu","returnToTopLabel":"Voltar ao topo","langMenuLabel":"Mudar o idioma","notFound":{"title":"Página não encontrada","quote":"Esta página ainda não está aqui.","linkText":"Voltar ao início"}}}},"scrollOffset":134,"cleanUrls":true}'));
const __vite_import_meta_env__ = {};
const EXTERNAL_URL_RE = /^(?:[a-z]+:|\/\/)/i;
const APPEARANCE_KEY = "vitepress-theme-appearance";
const HASH_RE = /#.*$/;
const HASH_OR_QUERY_RE = /[?#].*$/;
const INDEX_OR_EXT_RE = /(?:(^|\/)index)?\.(?:md|html)$/;
const inBrowser = typeof document !== "undefined";
const notFoundPageData = {
  relativePath: "404.md",
  filePath: "",
  title: "404",
  description: "Not Found",
  headers: [],
  frontmatter: { sidebar: false, layout: "page" },
  lastUpdated: 0,
  isNotFound: true
};
function isActive(currentPath, matchPath, asRegex = false) {
  if (matchPath === void 0) {
    return false;
  }
  currentPath = normalize(`/${currentPath}`);
  if (asRegex) {
    return new RegExp(matchPath).test(currentPath);
  }
  if (normalize(matchPath) !== currentPath) {
    return false;
  }
  const hashMatch = matchPath.match(HASH_RE);
  if (hashMatch) {
    return (inBrowser ? location.hash : "") === hashMatch[0];
  }
  return true;
}
function normalize(path) {
  return decodeURI(path).replace(HASH_OR_QUERY_RE, "").replace(INDEX_OR_EXT_RE, "$1");
}
function isExternal(path) {
  return EXTERNAL_URL_RE.test(path);
}
function getLocaleForPath(siteData2, relativePath) {
  return Object.keys((siteData2 == null ? void 0 : siteData2.locales) || {}).find((key) => key !== "root" && !isExternal(key) && isActive(relativePath, `/${key}/`, true)) || "root";
}
function resolveSiteDataByRoute(siteData2, relativePath) {
  var _a, _b, _c, _d, _e, _f, _g;
  const localeIndex = getLocaleForPath(siteData2, relativePath);
  return Object.assign({}, siteData2, {
    localeIndex,
    lang: ((_a = siteData2.locales[localeIndex]) == null ? void 0 : _a.lang) ?? siteData2.lang,
    dir: ((_b = siteData2.locales[localeIndex]) == null ? void 0 : _b.dir) ?? siteData2.dir,
    title: ((_c = siteData2.locales[localeIndex]) == null ? void 0 : _c.title) ?? siteData2.title,
    titleTemplate: ((_d = siteData2.locales[localeIndex]) == null ? void 0 : _d.titleTemplate) ?? siteData2.titleTemplate,
    description: ((_e = siteData2.locales[localeIndex]) == null ? void 0 : _e.description) ?? siteData2.description,
    head: mergeHead(siteData2.head, ((_f = siteData2.locales[localeIndex]) == null ? void 0 : _f.head) ?? []),
    themeConfig: {
      ...siteData2.themeConfig,
      ...(_g = siteData2.locales[localeIndex]) == null ? void 0 : _g.themeConfig
    }
  });
}
function createTitle(siteData2, pageData) {
  const title = pageData.title || siteData2.title;
  const template = pageData.titleTemplate ?? siteData2.titleTemplate;
  if (typeof template === "string" && template.includes(":title")) {
    return template.replace(/:title/g, title);
  }
  const templateString = createTitleTemplate(siteData2.title, template);
  if (title === templateString.slice(3)) {
    return title;
  }
  return `${title}${templateString}`;
}
function createTitleTemplate(siteTitle, template) {
  if (template === false) {
    return "";
  }
  if (template === true || template === void 0) {
    return ` | ${siteTitle}`;
  }
  if (siteTitle === template) {
    return "";
  }
  return ` | ${template}`;
}
function hasTag(head, tag) {
  const [tagType, tagAttrs] = tag;
  if (tagType !== "meta")
    return false;
  const keyAttr = Object.entries(tagAttrs)[0];
  if (keyAttr == null)
    return false;
  return head.some(([type, attrs]) => type === tagType && attrs[keyAttr[0]] === keyAttr[1]);
}
function mergeHead(prev, curr) {
  return [...prev.filter((tagAttrs) => !hasTag(curr, tagAttrs)), ...curr];
}
const INVALID_CHAR_REGEX = /[\u0000-\u001F"#$&*+,:;<=>?[\]^`{|}\u007F]/g;
const DRIVE_LETTER_REGEX = /^[a-z]:/i;
function sanitizeFileName(name) {
  const match = DRIVE_LETTER_REGEX.exec(name);
  const driveLetter = match ? match[0] : "";
  return driveLetter + name.slice(driveLetter.length).replace(INVALID_CHAR_REGEX, "_").replace(/(^|\/)_+(?=[^/]*$)/, "$1");
}
const KNOWN_EXTENSIONS = /* @__PURE__ */ new Set();
function treatAsHtml(filename) {
  var _a;
  if (KNOWN_EXTENSIONS.size === 0) {
    const extraExts = typeof process === "object" && ((_a = process.env) == null ? void 0 : _a.VITE_EXTRA_EXTENSIONS) || (__vite_import_meta_env__ == null ? void 0 : __vite_import_meta_env__.VITE_EXTRA_EXTENSIONS) || "";
    ("3g2,3gp,aac,ai,apng,au,avif,bin,bmp,cer,class,conf,crl,css,csv,dll,doc,eps,epub,exe,gif,gz,ics,ief,jar,jpe,jpeg,jpg,js,json,jsonld,m4a,man,mid,midi,mjs,mov,mp2,mp3,mp4,mpe,mpeg,mpg,mpp,oga,ogg,ogv,ogx,opus,otf,p10,p7c,p7m,p7s,pdf,png,ps,qt,roff,rtf,rtx,ser,svg,t,tif,tiff,tr,ts,tsv,ttf,txt,vtt,wav,weba,webm,webp,woff,woff2,xhtml,xml,yaml,yml,zip" + (extraExts && typeof extraExts === "string" ? "," + extraExts : "")).split(",").forEach((ext2) => KNOWN_EXTENSIONS.add(ext2));
  }
  const ext = filename.split(".").pop();
  return ext == null || !KNOWN_EXTENSIONS.has(ext.toLowerCase());
}
function escapeRegExp(str) {
  return str.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&").replace(/-/g, "\\x2d");
}
const dataSymbol = Symbol();
const siteDataRef = shallowRef(siteData);
function initData(route) {
  const site = computed(() => resolveSiteDataByRoute(siteDataRef.value, route.data.relativePath));
  const appearance = site.value.appearance;
  const isDark = appearance === "force-dark" ? ref(true) : appearance === "force-auto" ? usePreferredDark() : appearance ? useDark({
    storageKey: APPEARANCE_KEY,
    initialValue: () => appearance === "dark" ? "dark" : "auto",
    ...typeof appearance === "object" ? appearance : {}
  }) : ref(false);
  const hashRef = ref(inBrowser ? location.hash : "");
  if (inBrowser) {
    window.addEventListener("hashchange", () => {
      hashRef.value = location.hash;
    });
  }
  watch(() => route.data, () => {
    hashRef.value = inBrowser ? location.hash : "";
  });
  return {
    site,
    theme: computed(() => site.value.themeConfig),
    page: computed(() => route.data),
    frontmatter: computed(() => route.data.frontmatter),
    params: computed(() => route.data.params),
    lang: computed(() => site.value.lang),
    dir: computed(() => route.data.frontmatter.dir || site.value.dir),
    localeIndex: computed(() => site.value.localeIndex || "root"),
    title: computed(() => createTitle(site.value, route.data)),
    description: computed(() => route.data.description || site.value.description),
    isDark,
    hash: computed(() => hashRef.value)
  };
}
function useData() {
  const data = inject(dataSymbol);
  if (!data) {
    throw new Error("vitepress data not properly injected in app");
  }
  return data;
}
function joinPath(base, path) {
  return `${base}${path}`.replace(/\/+/g, "/");
}
function withBase(path) {
  return EXTERNAL_URL_RE.test(path) || !path.startsWith("/") ? path : joinPath(siteDataRef.value.base, path);
}
function pathToFile(path) {
  let pagePath = path.replace(/\.html$/, "");
  pagePath = decodeURIComponent(pagePath);
  pagePath = pagePath.replace(/\/$/, "/index");
  {
    if (inBrowser) {
      const base = "/";
      pagePath = sanitizeFileName(pagePath.slice(base.length).replace(/\//g, "_") || "index") + ".md";
      let pageHash = __VP_HASH_MAP__[pagePath.toLowerCase()];
      if (!pageHash) {
        pagePath = pagePath.endsWith("_index.md") ? pagePath.slice(0, -9) + ".md" : pagePath.slice(0, -3) + "_index.md";
        pageHash = __VP_HASH_MAP__[pagePath.toLowerCase()];
      }
      if (!pageHash)
        return null;
      pagePath = `${base}${"assets"}/${pagePath}.${pageHash}.js`;
    } else {
      pagePath = `./${sanitizeFileName(pagePath.slice(1).replace(/\//g, "_"))}.md.js`;
    }
  }
  return pagePath;
}
let contentUpdatedCallbacks = [];
function onContentUpdated(fn) {
  contentUpdatedCallbacks.push(fn);
  onUnmounted(() => {
    contentUpdatedCallbacks = contentUpdatedCallbacks.filter((f) => f !== fn);
  });
}
function getScrollOffset() {
  let scrollOffset = siteDataRef.value.scrollOffset;
  let offset = 0;
  let padding = 24;
  if (typeof scrollOffset === "object" && "padding" in scrollOffset) {
    padding = scrollOffset.padding;
    scrollOffset = scrollOffset.selector;
  }
  if (typeof scrollOffset === "number") {
    offset = scrollOffset;
  } else if (typeof scrollOffset === "string") {
    offset = tryOffsetSelector(scrollOffset, padding);
  } else if (Array.isArray(scrollOffset)) {
    for (const selector of scrollOffset) {
      const res = tryOffsetSelector(selector, padding);
      if (res) {
        offset = res;
        break;
      }
    }
  }
  return offset;
}
function tryOffsetSelector(selector, padding) {
  const el = document.querySelector(selector);
  if (!el)
    return 0;
  const bot = el.getBoundingClientRect().bottom;
  if (bot < 0)
    return 0;
  return bot + padding;
}
const RouterSymbol = Symbol();
const fakeHost = "http://a.com";
const getDefaultRoute = () => ({
  path: "/",
  component: null,
  data: notFoundPageData
});
function createRouter(loadPageModule, fallbackComponent) {
  const route = reactive(getDefaultRoute());
  const router = {
    route,
    go
  };
  async function go(href = inBrowser ? location.href : "/") {
    var _a, _b;
    href = normalizeHref(href);
    if (await ((_a = router.onBeforeRouteChange) == null ? void 0 : _a.call(router, href)) === false)
      return;
    if (inBrowser && href !== normalizeHref(location.href)) {
      history.replaceState({ scrollPosition: window.scrollY }, "");
      history.pushState({}, "", href);
    }
    await loadPage(href);
    await ((_b = router.onAfterRouteChange ?? router.onAfterRouteChanged) == null ? void 0 : _b(href));
  }
  let latestPendingPath = null;
  async function loadPage(href, scrollPosition = 0, isRetry = false) {
    var _a, _b;
    if (await ((_a = router.onBeforePageLoad) == null ? void 0 : _a.call(router, href)) === false)
      return;
    const targetLoc = new URL(href, fakeHost);
    const pendingPath = latestPendingPath = targetLoc.pathname;
    try {
      let page = await loadPageModule(pendingPath);
      if (!page) {
        throw new Error(`Page not found: ${pendingPath}`);
      }
      if (latestPendingPath === pendingPath) {
        latestPendingPath = null;
        const { default: comp, __pageData } = page;
        if (!comp) {
          throw new Error(`Invalid route component: ${comp}`);
        }
        await ((_b = router.onAfterPageLoad) == null ? void 0 : _b.call(router, href));
        route.path = inBrowser ? pendingPath : withBase(pendingPath);
        route.component = markRaw(comp);
        route.data = true ? markRaw(__pageData) : readonly(__pageData);
        if (inBrowser) {
          nextTick(() => {
            let actualPathname = siteDataRef.value.base + __pageData.relativePath.replace(/(?:(^|\/)index)?\.md$/, "$1");
            if (!siteDataRef.value.cleanUrls && !actualPathname.endsWith("/")) {
              actualPathname += ".html";
            }
            if (actualPathname !== targetLoc.pathname) {
              targetLoc.pathname = actualPathname;
              href = actualPathname + targetLoc.search + targetLoc.hash;
              history.replaceState({}, "", href);
            }
            if (targetLoc.hash && !scrollPosition) {
              let target = null;
              try {
                target = document.getElementById(decodeURIComponent(targetLoc.hash).slice(1));
              } catch (e) {
                console.warn(e);
              }
              if (target) {
                scrollTo(target, targetLoc.hash);
                return;
              }
            }
            window.scrollTo(0, scrollPosition);
          });
        }
      }
    } catch (err) {
      if (!/fetch|Page not found/.test(err.message) && !/^\/404(\.html|\/)?$/.test(href)) {
        console.error(err);
      }
      if (!isRetry) {
        try {
          const res = await fetch(siteDataRef.value.base + "hashmap.json");
          window.__VP_HASH_MAP__ = await res.json();
          await loadPage(href, scrollPosition, true);
          return;
        } catch (e) {
        }
      }
      if (latestPendingPath === pendingPath) {
        latestPendingPath = null;
        route.path = inBrowser ? pendingPath : withBase(pendingPath);
        route.component = fallbackComponent ? markRaw(fallbackComponent) : null;
        const relativePath = inBrowser ? pendingPath.replace(/(^|\/)$/, "$1index").replace(/(\.html)?$/, ".md").replace(/^\//, "") : "404.md";
        route.data = { ...notFoundPageData, relativePath };
      }
    }
  }
  if (inBrowser) {
    if (history.state === null) {
      history.replaceState({}, "");
    }
    window.addEventListener("click", (e) => {
      if (e.defaultPrevented || !(e.target instanceof Element) || e.target.closest("button") || // temporary fix for docsearch action buttons
      e.button !== 0 || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey)
        return;
      const link = e.target.closest("a");
      if (!link || link.closest(".vp-raw") || link.hasAttribute("download") || link.hasAttribute("target"))
        return;
      const linkHref = link.getAttribute("href") ?? (link instanceof SVGAElement ? link.getAttribute("xlink:href") : null);
      if (linkHref == null)
        return;
      const { href, origin, pathname, hash, search } = new URL(linkHref, link.baseURI);
      const currentUrl = new URL(location.href);
      if (origin === currentUrl.origin && treatAsHtml(pathname)) {
        e.preventDefault();
        if (pathname === currentUrl.pathname && search === currentUrl.search) {
          if (hash !== currentUrl.hash) {
            history.pushState({}, "", href);
            window.dispatchEvent(new HashChangeEvent("hashchange", {
              oldURL: currentUrl.href,
              newURL: href
            }));
          }
          if (hash) {
            scrollTo(link, hash, link.classList.contains("header-anchor"));
          } else {
            window.scrollTo(0, 0);
          }
        } else {
          go(href);
        }
      }
    }, { capture: true });
    window.addEventListener("popstate", async (e) => {
      var _a;
      if (e.state === null)
        return;
      const href = normalizeHref(location.href);
      await loadPage(href, e.state && e.state.scrollPosition || 0);
      await ((_a = router.onAfterRouteChange ?? router.onAfterRouteChanged) == null ? void 0 : _a(href));
    });
    window.addEventListener("hashchange", (e) => {
      e.preventDefault();
    });
  }
  return router;
}
function useRouter() {
  const router = inject(RouterSymbol);
  if (!router) {
    throw new Error("useRouter() is called without provider.");
  }
  return router;
}
function useRoute() {
  return useRouter().route;
}
function scrollTo(el, hash, smooth = false) {
  let target = null;
  try {
    target = el.classList.contains("header-anchor") ? el : document.getElementById(decodeURIComponent(hash).slice(1));
  } catch (e) {
    console.warn(e);
  }
  if (target) {
    let scrollToTarget = function() {
      if (!smooth || Math.abs(targetTop - window.scrollY) > window.innerHeight)
        window.scrollTo(0, targetTop);
      else
        window.scrollTo({ left: 0, top: targetTop, behavior: "smooth" });
    };
    const targetPadding = parseInt(window.getComputedStyle(target).paddingTop, 10);
    const targetTop = window.scrollY + target.getBoundingClientRect().top - getScrollOffset() + targetPadding;
    requestAnimationFrame(scrollToTarget);
  }
}
function normalizeHref(href) {
  const url = new URL(href, fakeHost);
  url.pathname = url.pathname.replace(/(^|\/)index(\.html)?$/, "$1");
  if (siteDataRef.value.cleanUrls)
    url.pathname = url.pathname.replace(/\.html$/, "");
  else if (!url.pathname.endsWith("/") && !url.pathname.endsWith(".html"))
    url.pathname += ".html";
  return url.pathname + url.search + url.hash;
}
const runCbs = () => contentUpdatedCallbacks.forEach((fn) => fn());
const Content = defineComponent({
  name: "VitePressContent",
  props: {
    as: { type: [Object, String], default: "div" }
  },
  setup(props) {
    const route = useRoute();
    const { frontmatter, site } = useData();
    watch(frontmatter, runCbs, { deep: true, flush: "post" });
    return () => h(props.as, site.value.contentProps ?? { style: { position: "relative" } }, [
      route.component ? h(route.component, {
        onVnodeMounted: runCbs,
        onVnodeUpdated: runCbs,
        onVnodeUnmounted: runCbs
      }) : "404 Page Not Found"
    ]);
  }
});
export {
  Content as C,
  EXTERNAL_URL_RE as E,
  RouterSymbol as R,
  useRouter as a,
  isExternal as b,
  isActive as c,
  dataSymbol as d,
  escapeRegExp as e,
  useRoute as f,
  getScrollOffset as g,
  createTitle as h,
  inBrowser as i,
  initData as j,
  createRouter as k,
  mergeHead as m,
  onContentUpdated as o,
  pathToFile as p,
  siteDataRef as s,
  treatAsHtml as t,
  useData as u,
  withBase as w
};
