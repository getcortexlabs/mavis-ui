import { inject, h } from "vue";
import { inject as inject$1, shallowRef, computed, readonly } from "@vue/runtime-core";
const version = "0.1.0";
const manifest = {
  version
};
const releaseVersion = manifest.version;
const componentCategories = [
  {
    name: ["Base", "Base"],
    items: [
      ["accordion", "Accordion", "Room for answers.", "Espaço para respostas."],
      [
        "avatar-group",
        "AvatarGroup",
        "Show a team and its remaining members.",
        "Mostre a equipe e o total de participantes adicionais."
      ],
      ["avatar", "Avatar", "Identity stays.", "A identidade permanece."],
      ["badge", "Badge", "Every detail counts.", "Cada detalhe conta."],
      ["button", "Button", "Actions with character.", "Ações com personalidade."],
      ["card", "Card", "Give your content a home.", "Um lugar para seu conteúdo."],
      ["chip", "Chip", "Follow your curiosity.", "Siga sua curiosidade."],
      ["icon", "Icon", "Say it with a symbol.", "Diga com um símbolo."],
      ["image-viewer", "ImageViewer", "Open a wider world.", "Abra um mundo maior."],
      ["swipe-actions", "SwipeActions", "Make room with a gesture.", "Abra espaço com um gesto."],
      [
        "image-compare",
        "ImageCompare",
        "Two perspectives, one frame.",
        "Duas perspectivas, um quadro."
      ],
      ["image", "Image", "An image, considered.", "Uma imagem, bem apresentada."],
      ["list-item", "ListItem", "A place for every row.", "Cada linha em seu lugar."],
      ["separator", "Separator", "Room between ideas.", "Espaço entre ideias."]
    ]
  },
  {
    name: ["Layout", "Layout"],
    items: [
      ["masonry", "Masonry", "Every piece finds its place.", "Cada peça encontra seu lugar."],
      [
        "collapsible-header",
        "CollapsibleHeader",
        "A wider view, a smaller header.",
        "A vista cresce. O cabeçalho acompanha."
      ],
      ["box", "Box", "Create another layer.", "Crie outra camada."],
      ["column", "Column", "A natural flow.", "Conteúdo que flui."],
      ["resizable-panels", "ResizablePanels", "Room to make it yours.", "Espaço do seu jeito."],
      ["list-detail", "ListDetail", "The list and what it holds.", "A lista e o que ela guarda."],
      ["grid", "Grid", "Columns with room to grow.", "Colunas com espaço para crescer."],
      ["row", "Row", "Side by side.", "Lado a lado."],
      ["screen", "Screen", "Your starting point.", "Seu ponto de partida."],
      ["stack", "Stack", "Space that adapts.", "Espaço que se adapta."]
    ]
  },
  {
    name: ["Forms", "Formulários"],
    items: [
      [
        "image-cropper",
        "ImageCropper",
        "Make room for your point of view.",
        "Espaço para o seu ponto de vista."
      ],
      [
        "tree-select",
        "TreeSelect",
        "Choose a branch. Find your place.",
        "Escolha um ramo. Encontre seu lugar."
      ],
      ["transfer-list", "TransferList", "Take what matters.", "Leve o que importa."],
      ["color-picker", "ColorPicker", "Find your signature.", "Encontre sua assinatura."],
      ["pin-input", "PinInput", "One last step.", "Só mais um passo."],
      ["tag-input", "TagInput", "Edit a collection of tags.", "Edite uma coleção de tags."],
      ["search-bar", "SearchBar", "Search by title or location.", "Busque por título ou lugar."],
      ["composer", "Composer", "Good ideas start here.", "Boas ideias começam aqui."],
      ["calendar", "Calendar", "Calendar", "Reserve tempo para algo bom."],
      ["checkbox", "Checkbox", "Choose what belongs.", "Escolha o que faz parte."],
      ["combobox", "Combobox", "Find your choice.", "Encontre sua escolha."],
      ["date-picker", "DatePicker", "Choose a day.", "Escolha um dia."],
      ["date-range-picker", "DateRangePicker", "From start to finish.", "Do início ao fim."],
      ["file-picker", "FilePicker", "Ready to share.", "Pronto para enviar."],
      [
        "form-errors",
        "FormErrors",
        "A clear path to correction.",
        "Um caminho claro para corrigir."
      ],
      [
        "form-group",
        "FormGroup",
        "Fields that belong together.",
        "Campos que fazem sentido juntos."
      ],
      ["input", "Input", "Make it personal.", "Do seu jeito."],
      ["multi-select", "MultiSelect", "Choose together.", "Escolhas juntas."],
      ["number-input", "NumberInput", "Room to edit.", "Espaço para editar."],
      ["radio", "Radio", "One choice. Your pace.", "Uma escolha. Seu ritmo."],
      ["range-slider", "RangeSlider", "RangeSlider", "Encontre seu intervalo."],
      ["rating", "Rating", "Rating", "Uma experiência que merece estrelas."],
      [
        "segmented-control",
        "Segmented Control",
        "Change the perspective.",
        "Mude o ponto de vista."
      ],
      ["select", "Select", "A world of choices.", "Um mundo de escolhas."],
      ["slider", "Slider", "Every value, just right.", "Cada valor, no ponto."],
      ["switch", "Switch", "Make it your choice.", "Você escolhe o ritmo."],
      ["time-picker", "TimePicker", "TimePicker", "Cada encontro no seu horário."]
    ]
  },
  {
    name: ["Navigation", "Navegação"],
    items: [
      ["tour", "Tour", "A warm welcome.", "Boas-vindas, de perto."],
      ["speed-dial", "SpeedDial", "Make something happen.", "Dê espaço a novas ações."],
      [
        "command-palette",
        "CommandPalette",
        "Your next move, within reach.",
        "Seu próximo passo, à mão."
      ],
      [
        "navigation-rail",
        "NavigationRail",
        "A place for every destination.",
        "Um lugar para cada destino."
      ],
      ["breadcrumb", "Breadcrumb", "Every path tells a story.", "O caminho conta uma história."],
      ["app-bar", "AppBar", "AppBar", "Um começo claro para cada tela."],
      ["link", "Link", "A clear next step.", "Um próximo passo claro."],
      ["menu", "Menu", "Menu", "A próxima ação, à mão."],
      ["pagination", "Pagination", "More to discover.", "Mais para descobrir."],
      ["steps", "Steps", "One step at a time.", "Um passo de cada vez."],
      ["tab-bar", "TabBar", "TabBar", "Seus destinos, sempre por perto."],
      ["tabs", "Tabs", "A different perspective.", "Outra perspectiva."]
    ]
  },
  {
    name: ["Feedback", "Feedback"],
    items: [
      [
        "notification-center",
        "NotificationCenter",
        "The things worth your attention.",
        "O que merece sua atenção."
      ],
      ["refresh-control", "RefreshControl", "A fresh perspective.", "Uma nova perspectiva."],
      ["alert", "Alert", "The right message, in context.", "A mensagem certa, no contexto."],
      ["dialog", "Dialog", "A moment to decide.", "Uma pausa para decidir."],
      ["empty-state", "Empty State", "Room for a beginning.", "Espaço para começar."],
      ["popover", "Popover", "Popover", "Detalhes no lugar certo."],
      ["progress", "Progress", "Every step, clearer.", "Cada etapa fica mais clara."],
      ["sheet", "Sheet", "Rise to the occasion.", "Uma camada acima."],
      ["skeleton", "Skeleton", "Taking shape.", "Começa a tomar forma."],
      ["tooltip", "Tooltip", "A little context.", "Um pouco de contexto."],
      ["toast", "Toast", "Right on time.", "No momento certo."]
    ]
  },
  {
    name: ["Data & collections", "Dados e coleções"],
    items: [
      ["scheduler", "Scheduler", "Time, thoughtfully arranged.", "Tempo, bem organizado."],
      ["kanban", "Kanban", "Keep ideas moving.", "Ideias que avançam."],
      ["swipe-deck", "SwipeDeck", "Where to next?", "Para onde agora?"],
      ["carousel", "Carousel", "Carousel", "Uma descoberta de cada vez."],
      ["sortable-list", "SortableList", "Find your own order.", "Encontre sua ordem."],
      ["data-table", "DataTable", "DataTable", "Dados com clareza."],
      ["timeline", "Timeline", "Every moment belongs.", "Cada momento faz parte."],
      ["tree-view", "TreeView", "TreeView", "Espaço para suas ideias crescerem."],
      ["virtual-list", "VirtualList", "VirtualList", "Mil ideias, espaço para todas."]
    ]
  },
  {
    name: ["Charts", "Gráficos"],
    items: [
      ["heatmap", "Heatmap", "The shape of everyday progress.", "A forma do progresso diário."],
      ["sparkline", "Sparkline", "A trend at a glance.", "Uma tendência, num olhar."],
      ["donut-chart", "DonutChart", "The whole story.", "O todo em perspectiva."],
      ["gauge", "Gauge", "Make progress visible.", "Dê forma ao progresso."],
      ["chart", "Chart", "Numbers find perspective.", "Os números ganham perspectiva."]
    ]
  },
  {
    name: ["Motion", "Movimento"],
    items: [
      ["confetti", "Confetti", "Celebrate the moment.", "Celebre o momento."],
      ["particle-field", "ParticleField", "A little wonder.", "Um pouco de encanto."],
      ["gradient-background", "GradientBackground", "Set the atmosphere.", "Encontre a atmosfera."],
      ["marquee", "Marquee", "Ideas in motion.", "Ideias em movimento."],
      ["reveal", "Reveal", "Make an entrance.", "Uma entrada com presença."]
    ]
  },
  {
    name: ["Text", "Texto"],
    items: [
      ["animated-text", "AnimatedText", "Words in motion.", "Palavras em movimento."],
      ["text", "Text", "Set the tone.", "Encontre o tom."],
      ["number-flow", "NumberFlow", "Numbers with momentum.", "Números em movimento."]
    ]
  }
];
const upcomingComponents = [];
const componentUpdates = {
  "tree-select": "updated",
  calendar: "updated",
  "date-picker": "updated",
  "date-range-picker": "updated",
  tabs: "updated",
  "image-viewer": "updated",
  "image-compare": "updated",
  "image-cropper": "updated",
  "resizable-panels": "updated",
  scheduler: "updated",
  sheet: "updated",
  slider: "updated",
  "range-slider": "updated",
  chip: "updated",
  checkbox: "updated",
  switch: "updated",
  radio: "updated",
  "segmented-control": "updated"
};
function statusLabel(id, pt = false) {
  const status = componentUpdates[id];
  return status === "new" ? pt ? "Novo" : "New" : status === "updated" ? pt ? "Atualizado" : "Updated" : "";
}
function statusDescription(id, pt = false) {
  if (!componentUpdates[id]) return "";
  if (upcomingComponents.includes(id))
    return `${statusLabel(id, pt)} · ${pt ? "Próxima versão · em desenvolvimento" : "Next release · in development"}`;
  return `${statusLabel(id, pt)} · Mavis ${releaseVersion}`;
}
const surfaceMethods = {
  motionValue: "values",
  springValue: "values",
  bind: "values",
  map: "values",
  mapColor: "values",
  scalar: "values",
  readVelocity: "values",
  animateValue: "values",
  stopValue: "values",
  playbackProgress: "values",
  drag: "drag",
  pointerFollow: "pointer",
  decay: "decay",
  sensor: "sensors",
  haptic: "haptics",
  scrollLinked: "scroll",
  scrollSection: "scroll",
  particles: "particles",
  confetti: "particles",
  blur: "blur",
  glass: "glass",
  shape: "shapes",
  drawing: "drawing",
  gradientText: "gradientText",
  animateText: "text",
  rollTo: "text",
  gradient: "gradient",
  shimmer: "loading",
  loader: "loading",
  circular: "circular",
  liquid: "liquid",
  imageEffect: "imageEffects",
  symbolEffect: "symbolEffects",
  followKeyboard: "keyboard"
};
const regionMethods = {
  animateLayout: "layout",
  sharedLayout: "sharedLayout",
  viewportEnter: "viewport",
  timeline: "timeline",
  seekableTimeline: "timeline",
  states: "states",
  reorder: "reorder",
  scrollHeader: "scrollHeader",
  physicsWorld: "physics",
  onKeyboard: "keyboard",
  diagnostics: "diagnostics"
};
const installed = /* @__PURE__ */ new Map();
function installMotionFeatures(features) {
  for (const feature of features) {
    if (installed.get(feature.name) === feature)
      continue;
    installed.set(feature.name, feature);
    if (feature.requires)
      installMotionFeatures(feature.requires);
  }
}
const prepared = /* @__PURE__ */ new WeakSet();
function prepareMotionRuntime(runtime) {
  var _a;
  const prepare = (_a = installed.get("engine")) == null ? void 0 : _a.prepare;
  if (prepare && !prepared.has(runtime)) {
    prepare(runtime);
    prepared.add(runtime);
  }
  return runtime;
}
function isMotionFeatureInstalled(name) {
  return installed.has(name);
}
function missing(name, method) {
  return new Error(`This motion calls ${method}(), which needs the Web motion feature "${name}". Import ${name} from '@getcortexlabs/mavis-web/motion' and pass it to createMavisServices({ motion: [${name}] }), or install Mavis with createMavis().`);
}
function forward(methods, motion, create) {
  const made = /* @__PURE__ */ new Map();
  const forwarded = {};
  for (const [method, name] of methods)
    forwarded[method] = (...args) => {
      var _a;
      const feature = installed.get(name) ?? (method === "drag" && ((_a = args[0]) == null ? void 0 : _a.value) ? installed.get("swipe") : void 0) ?? (name === "values" && method !== "playbackProgress" ? installed.get("coreValues") : void 0);
      const factory = feature && create(feature);
      if (!feature || !factory)
        throw missing(name, method);
      let implementation = made.get(feature);
      if (!implementation)
        made.set(feature, implementation = factory(motion));
      return implementation[method](...args);
    };
  return forwarded;
}
const surfaceEntries = Object.entries(surfaceMethods);
const regionEntries = Object.entries(regionMethods);
function surfaceFeatureMethods(motion) {
  return forward(surfaceEntries, motion, (feature) => feature.surface);
}
function regionFeatureMethods(motion) {
  return forward(regionEntries, motion, (feature) => feature.region);
}
const fontWeights = [
  "normal",
  "bold",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900"
];
function validateWeight(value) {
  if (!fontWeights.includes(value))
    throw new RangeError(`Invalid font weight: ${String(value)}`);
  return value;
}
function freezeFamily(value) {
  if (typeof value === "string") {
    if (!value.trim())
      throw new RangeError("Mavis MC98E966");
    return value;
  }
  if (!value || typeof value.web !== "string" || !value.web.trim() || typeof value.ios !== "string" || typeof value.android !== "string") {
    throw new TypeError("Mavis MC7F0E63");
  }
  for (const desktop of ["macos", "windows"])
    if (value[desktop] !== void 0 && typeof value[desktop] !== "string")
      throw new TypeError(`The ${desktop} font family must be a name`);
  return Object.freeze({ ...value });
}
function fontFamily(value, platform) {
  if (value === "system")
    return platform === "web" ? 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' : "";
  if (typeof value === "string")
    return value;
  return value[platform];
}
function finite(value, name, minimum = 0) {
  if (!Number.isFinite(value) || value < minimum)
    throw new RangeError(`Invalid ${name}: ${value}`);
}
function validateTypography(value) {
  finite(value.fontSize, "fontSize", Number.EPSILON);
  finite(value.lineHeight, "lineHeight", 1);
  if (!Number.isFinite(value.letterSpacing))
    throw new RangeError("Invalid letterSpacing");
  validateWeight(value.fontWeight);
  freezeFamily(value.fontFamily);
}
function validateShadow(value) {
  for (const key of ["x", "y", "spread"])
    finite(value[key], `shadow ${key}`, -Infinity);
  finite(value.blur, "shadow blur");
  if (typeof value.color !== "string" || !value.color.trim())
    throw new RangeError("A shadow needs a color");
}
function validateComponentTheme(value) {
  for (const component of [value.button, value.input]) {
    validateWeight(component.fontWeight);
    finite(component.lineHeight, "lineHeight", 1);
    finite(component.paddingY, "paddingY");
    if (component.fontFamily !== void 0)
      freezeFamily(component.fontFamily);
  }
  finite(value.input.paddingX, "paddingX");
  if (value.input.fontSize !== void 0)
    finite(value.input.fontSize, "fontSize", Number.EPSILON);
  for (const component of [value.button, value.input, value.card]) {
    if (typeof component.radius === "number")
      finite(component.radius, "radius");
    else if (!["none", "sm", "md", "lg", "full"].includes(component.radius))
      throw new RangeError("Invalid component radius");
  }
  for (const component of [value.button, value.card]) {
    if (!["none", "sm", "md", "lg"].includes(component.elevation))
      throw new RangeError("Invalid elevation");
  }
  if (typeof value.card.padding === "number")
    finite(value.card.padding, "padding");
  else if (!["none", "xs", "sm", "md", "lg", "xl", "2xl"].includes(value.card.padding))
    throw new RangeError("Invalid card padding");
}
function shadowStyle(value, platform = "web") {
  const unit = platform === "web" ? "px" : "dip";
  return `${value.x}${unit} ${value.y}${unit} ${value.blur}${unit} ${value.spread}${unit} ${value.color}`;
}
function resolvePressScale(scale) {
  if (!Number.isFinite(scale) || scale <= 0 || scale > 1) {
    throw new RangeError("Mavis MC9EF367");
  }
  return scale;
}
function pressMotion(value) {
  if (value === null || typeof value !== "number" && typeof value !== "object")
    throw new RangeError("Mavis MCF40B59");
  const motion = typeof value === "number" ? { ...defaultMotion, pressScale: value } : value;
  validateMotion(motion);
  return {
    composition: "multiply",
    pressed: [
      { scale: motion.pressScale },
      { type: "spring", duration: motion.pressDuration, bounce: 0 }
    ],
    released: [
      { scale: 1 },
      { type: "spring", duration: motion.releaseDuration, bounce: motion.releaseBounce }
    ]
  };
}
function motionRecipe(theme, name) {
  const motion = theme.motion;
  validateMotion(motion);
  return name === "enter" ? {
    keyframes: { opacity: [0, 1], y: [motion.enterOffset, 0] },
    transition: { type: "tween", duration: motion.enterDuration, ease: motion.ease }
  } : {
    keyframes: { opacity: [1, 0] },
    transition: { type: "tween", duration: motion.exitDuration, ease: motion.ease }
  };
}
function componentMotion(theme, kind) {
  const motion = theme.motion;
  validateMotion(motion);
  const factor = { selection: 1.5, layout: 1.8, overlay: 1, data: 2.4, feedback: 1.2 }[kind];
  return {
    type: kind === "overlay" || kind === "data" ? "tween" : "spring",
    duration: motion.enterDuration * factor,
    ease: motion.ease,
    bounce: kind === "feedback" ? Math.min(0.2, motion.releaseBounce) : 0
  };
}
function momentMotion(theme, kind) {
  const motion = theme.motion;
  validateMotion(motion);
  const bounce = Math.min(0.6, motion.releaseBounce * 1.3);
  const lift = (1 - motion.pressScale) * 5;
  switch (kind) {
    case "pop":
      return {
        keyframes: { scale: [0.4, 1], opacity: [0, 1] },
        transition: { type: "spring", duration: motion.releaseDuration, bounce }
      };
    case "arrive":
      return {
        keyframes: { opacity: [0, 1], y: [motion.enterOffset * 1.5, 0], scale: [0.96, 1] },
        transition: {
          type: "spring",
          duration: motion.enterDuration * 2.4,
          bounce: motion.releaseBounce * 0.6
        }
      };
    case "bump":
      return {
        keyframes: { scale: [1, 1 + lift, 1] },
        transition: {
          type: "tween",
          duration: motion.releaseDuration * 0.8,
          ease: "easeOut"
        }
      };
    case "shake": {
      const travel = motion.enterOffset * 0.75;
      return {
        keyframes: { x: [0, -travel, travel, -travel * 0.6, travel * 0.6, 0] },
        transition: {
          type: "tween",
          duration: motion.enterDuration * 2,
          ease: "easeOut"
        }
      };
    }
    case "ripple":
      return {
        keyframes: { scale: [1, 1.9], opacity: [0.5, 0] },
        transition: {
          type: "tween",
          duration: motion.releaseDuration,
          ease: "easeOut"
        }
      };
    case "leave":
      return {
        keyframes: { opacity: [1, 0], scale: [1, 0.9] },
        transition: {
          type: "tween",
          duration: motion.exitDuration,
          ease: motion.ease
        }
      };
  }
}
const skeletonCycle = 1600;
function skeletonPulse(delay = 0) {
  return {
    frames: { opacity: [1, 0.45, 1] },
    options: {
      type: "tween",
      duration: skeletonCycle,
      ease: "easeInOut",
      repeat: Infinity,
      ...delay > 0 ? { delay } : {}
    },
    rest: { opacity: 1 }
  };
}
function skeletonWave(position, now = Date.now()) {
  const distance = position.y * 0.9 + position.x * 0.35;
  const phase = ((now - distance) % skeletonCycle + skeletonCycle) % skeletonCycle;
  return (skeletonCycle - phase) % skeletonCycle;
}
function badgePulse() {
  return {
    frames: { scaleX: [1, 1.35], scaleY: [1, 1.7], opacity: [0.55, 0] },
    options: {
      type: "tween",
      duration: 1260,
      ease: "easeOut",
      repeat: Infinity,
      repeatDelay: 540
    },
    rest: { scaleX: 1, scaleY: 1, opacity: 0 }
  };
}
function replacementMotion(theme, kind) {
  const motion = theme.motion;
  validateMotion(motion);
  const enter = { type: "tween", duration: motion.enterDuration, ease: motion.ease };
  const exit = { type: "tween", duration: motion.exitDuration, ease: motion.ease };
  switch (kind) {
    case "message":
      return {
        enter: {
          keyframes: { opacity: [0, 1], y: [motion.enterOffset / 2, 0] },
          transition: enter
        },
        exit: { keyframes: { opacity: 0 }, transition: exit },
        rest: { opacity: 1, y: 0 }
      };
    case "panel":
      return {
        enter: {
          keyframes: { opacity: [0.65, 1], y: [3, 0] },
          transition: componentMotion(theme, "overlay")
        },
        exit: { keyframes: { opacity: 0, y: 3 }, transition: exit },
        rest: { opacity: 1, y: 0 }
      };
    case "fade": {
      const cross = { ...enter, duration: motion.enterDuration * 1.5 };
      return {
        enter: { keyframes: { opacity: [0, 1] }, transition: cross },
        exit: { keyframes: { opacity: 0 }, transition: cross },
        rest: { opacity: 1 }
      };
    }
    case "turn":
      return {
        enter: {
          keyframes: { opacity: [0, 1], rotate: [-90, 0], scale: [0.5, 1] },
          transition: {
            type: "spring",
            duration: motion.releaseDuration,
            bounce: Math.min(0.3, motion.releaseBounce)
          }
        },
        exit: {
          keyframes: { opacity: 0, rotate: 90, scale: 0.5 },
          transition: { ...exit, duration: motion.exitDuration * 1.5 }
        },
        rest: { opacity: 1, rotate: 0, scale: 1 }
      };
  }
}
function momentStagger(theme, index, limit = 6) {
  if (!Number.isFinite(index) || index < 0)
    return 0;
  return Math.min(Math.floor(index), limit) * Math.round(theme.motion.enterDuration / 4);
}
const defaultMotion = Object.freeze({
  pressScale: 0.97,
  pressDuration: 200,
  releaseDuration: 450,
  releaseBounce: 0.35,
  enterDuration: 180,
  exitDuration: 120,
  enterOffset: 8,
  ease: "easeOut"
});
function validateMotion(motion) {
  resolvePressScale(motion.pressScale);
  for (const key of [
    "pressDuration",
    "releaseDuration",
    "enterDuration",
    "exitDuration",
    "enterOffset"
  ])
    if (!Number.isFinite(motion[key]) || motion[key] < 0)
      throw new RangeError(`${key} must be a finite nonnegative number`);
  if (!Number.isFinite(motion.releaseBounce) || motion.releaseBounce < 0 || motion.releaseBounce > 1)
    throw new RangeError("Mavis MC24BA91");
  if (!["linear", "easeIn", "easeOut", "easeInOut"].includes(motion.ease))
    throw new RangeError("Unknown motion easing");
}
const foundation = {
  name: "mavis",
  appearance: "light",
  colors: {
    background: "#FAF7FA",
    surface: "#FFFFFF",
    elevated: "#F0EBF3",
    text: "#251E32",
    muted: "#706479",
    primary: "#B83670",
    onPrimary: "#FFFFFF",
    primarySoft: "#FCE7F0",
    accent: "#4262C4",
    onAccent: "#FFFFFF",
    accentSoft: "#E8EEFF",
    border: "#EAE3ED",
    warning: "#9A5A10",
    success: "#237354",
    danger: "#B33545"
  },
  space: { none: 0, xs: 4, sm: 8, md: 16, lg: 24, xl: 32, "2xl": 48 },
  radius: { none: 0, sm: 10, md: 16, lg: 24, full: 999 },
  typography: {
    display: {
      fontSize: 56,
      fontWeight: "600",
      letterSpacing: -0.04,
      fontFamily: "system",
      lineHeight: 1.3
    },
    title: {
      fontSize: 34,
      fontWeight: "600",
      letterSpacing: -0.035,
      fontFamily: "system",
      lineHeight: 1.3
    },
    heading: {
      fontSize: 20,
      fontWeight: "600",
      letterSpacing: -0.02,
      fontFamily: "system",
      lineHeight: 1.3
    },
    body: {
      fontSize: 16,
      fontWeight: "normal",
      letterSpacing: 0,
      fontFamily: "system",
      lineHeight: 1.3
    },
    caption: {
      fontSize: 13,
      fontWeight: "normal",
      letterSpacing: 0,
      fontFamily: "system",
      lineHeight: 1.3
    },
    overline: {
      fontSize: 11,
      fontWeight: "600",
      letterSpacing: 0.12,
      fontFamily: "system",
      lineHeight: 1.3
    }
  },
  control: {
    sm: { height: 44, fontSize: 14, padding: 16 },
    md: { height: 52, fontSize: 16, padding: 20 },
    lg: { height: 60, fontSize: 17, padding: 24 }
  },
  elevation: {
    none: { x: 0, y: 0, blur: 0, spread: 0, color: "transparent" },
    sm: { x: 0, y: 2, blur: 6, spread: 0, color: "rgba(37, 30, 50, 0.10)" },
    md: { x: 0, y: 8, blur: 24, spread: 0, color: "rgba(37, 30, 50, 0.14)" },
    lg: { x: 0, y: 16, blur: 40, spread: 0, color: "rgba(37, 30, 50, 0.20)" }
  },
  components: {
    button: { fontWeight: "600", lineHeight: 1.3, paddingY: 12, radius: "md", elevation: "none" },
    input: { fontWeight: "normal", lineHeight: 1.5, paddingX: 16, paddingY: 14, radius: "md" },
    card: { padding: "lg", radius: "lg", elevation: "none" }
  },
  motion: defaultMotion
};
function defineTheme(options, base = foundation) {
  var _a, _b, _c, _d, _e, _f;
  const typography = { ...base.typography };
  for (const variant of Object.keys(typography)) {
    const type = {
      ...typography[variant],
      ...(_a = options.typography) == null ? void 0 : _a[variant]
    };
    validateTypography(type);
    typography[variant] = Object.freeze({ ...type, fontFamily: freezeFamily(type.fontFamily) });
  }
  const control = { ...base.control };
  for (const size of Object.keys(control)) {
    control[size] = Object.freeze({ ...control[size], ...(_b = options.control) == null ? void 0 : _b[size] });
  }
  const elevation = { ...base.elevation };
  for (const level of Object.keys(elevation)) {
    const shadow = { ...elevation[level], ...(_c = options.elevation) == null ? void 0 : _c[level] };
    validateShadow(shadow);
    elevation[level] = Object.freeze(shadow);
  }
  const components = {
    button: { ...base.components.button, ...(_d = options.components) == null ? void 0 : _d.button },
    input: { ...base.components.input, ...(_e = options.components) == null ? void 0 : _e.input },
    card: { ...base.components.card, ...(_f = options.components) == null ? void 0 : _f.card }
  };
  validateComponentTheme(components);
  for (const component of [components.button, components.input]) {
    if (component.fontFamily)
      component.fontFamily = freezeFamily(component.fontFamily);
  }
  const chromeMaterial = options.chromeMaterial ?? base.chromeMaterial ?? "solid";
  if (chromeMaterial !== "solid" && chromeMaterial !== "glass")
    throw new TypeError("Mavis MC0094D6");
  const theme = {
    chromeMaterial,
    name: options.name,
    appearance: options.appearance ?? base.appearance,
    colors: Object.freeze({ ...base.colors, ...options.colors }),
    space: Object.freeze({ ...base.space, ...options.space }),
    radius: Object.freeze({ ...base.radius, ...options.radius }),
    typography: Object.freeze(typography),
    control: Object.freeze(control),
    elevation: Object.freeze(elevation),
    components: Object.freeze({
      button: Object.freeze(components.button),
      input: Object.freeze(components.input),
      card: Object.freeze(components.card)
    }),
    motion: Object.freeze({ ...base.motion, ...options.motion })
  };
  for (const [key, value] of [...Object.entries(theme.space), ...Object.entries(theme.radius)]) {
    if (!Number.isFinite(value) || value < 0)
      throw new RangeError(`Invalid theme token: ${key}`);
  }
  validateMotion(theme.motion);
  return Object.freeze(theme);
}
const mavis = defineTheme({ name: "mavis" });
const midnight = defineTheme({
  name: "midnight",
  appearance: "dark",
  colors: {
    background: "#15121C",
    surface: "#211C2B",
    elevated: "#2E2539",
    text: "#FAF4FC",
    muted: "#B5A6BF",
    primary: "#F2A9C8",
    onPrimary: "#371326",
    primarySoft: "#3A2233",
    accent: "#ADC1FF",
    onAccent: "#172247",
    accentSoft: "#242E4A",
    border: "#3C3046",
    warning: "#F4C579",
    success: "#9FD5BE",
    danger: "#FFA8A8"
  }
});
const names = "activity airplay alarm-clock square-bookmark align-horizontal-distribute-center align-horizontal-distribute-end align-horizontal-distribute-start anchor aperture archive arrow-down arrow-down-left arrow-down-narrow-wide arrow-down-right arrow-down-up arrow-down-wide-narrow arrow-left arrow-right arrow-up arrow-up-left arrow-up-narrow-wide arrow-up-right at-sign award axe ban banknote battery battery-charging battery-full battery-low battery-medium beaker bell bell-off bitcoin bluetooth letter-b book book-open bookmark box briefcase calendar camera camera-off cast chart-column-decreasing chart-no-axes-column chart-no-axes-column-decreasing chart-no-axes-column-increasing chart-pie check chevron-down chevron-left chevron-right chevron-up chevrons-down chevrons-left chevrons-right chevrons-up  circle circle-alert circle-arrow-down circle-arrow-left circle-arrow-right circle-arrow-up circle-check-big circle-divide circle-minus circle-pause circle-play circle-plus circle-question-mark circle-stop circle-x clipboard clipboard-list clock cloud cloud-download cloud-drizzle cloud-hail cloud-lightning cloud-off cloud-rain cloud-rain-wind cloud-snow cloud-upload clover code   coffee coins columns-2 columns-3 command compass contact contrast copy copyleft  corner-down-left corner-down-right corner-left-down corner-left-up corner-right-down corner-right-up corner-up-left corner-up-right cpu credit-card crop crosshair database delete disc divide dollar-sign download  droplet droplets ellipsis ellipsis-vertical euro external-link eye eye-off  fast-forward feather  file file-check file-check-corner file-code file-digit file-input file-minus file-minus-corner file-output file-plus file-plus-corner file-search file-text file-x file-x-corner files film flag flame flashlight flashlight-off flask-conical flask-round folder folder-minus folder-plus  face-slightly-frowning funnel funnel-plus gamepad gamepad-2 gavel gift git-branch git-commit-horizontal git-merge git-pull-request   globe grid-3x3 grip-horizontal grip-vertical hammer hard-drive hard-hat hash haze headphones heart hexagon highlighter house image inbox indian-rupee info  italic japanese-yen key languages layout-grid library life-buoy link link-2 link-2-off  list list-indent-decrease list-indent-increase loader loader-circle lock lock-open log-in log-out mail map map-pin maximize maximize-2 face-neutral menu message-circle message-square mic mic-off minimize minimize-2 minus monitor moon mouse-pointer mouse-pointer-click move eighth-notes navigation navigation-2 network octagon octagon-alert octagon-x package panel-left panels-left-bottom panels-top-left paperclip pause pen pen-line pen-tool percent phone phone-call phone-forwarded phone-incoming phone-missed phone-off phone-outgoing piggy-bank pipette play plus  pound-sterling power printer radio redo refresh-ccw refresh-cw repeat rewind rotate-ccw rotate-cw rss ruler russian-ruble save scissors screen-share screen-share-off search send server settings share share-2 sheet shield shield-ban shield-off shopping-bag shopping-cart shovel shuffle skip-back skip-forward  sliders-vertical smartphone face-slightly-smiling snowflake speaker square square-asterisk square-chart-gantt square-check-big square-code square-dashed-kanban square-divide square-dot square-equal square-kanban square-minus square-pen square-plus square-slash square-x star strikethrough sun sunrise sunset swiss-franc switch-camera table tablet tag target terminal text-align-center text-align-end text-align-justify text-align-start thermometer thermometer-snowflake thermometer-sun thumbs-down thumbs-up toggle-left toggle-right trash   trending-down trending-up triangle triangle-alert truck tv   type umbrella underline undo unlink unlink-2 upload user user-check user-minus user-plus user-x users video video-off view voicemail volume volume-1 volume-2 volume-x watch wifi wifi-off wind wrench x  zap zap-off zoom-in zoom-out bluetooth-connected bluetooth-off bluetooth-searching bot calculator equal equal-not gauge image-off layout-dashboard lightbulb mouse-pointer-2 move-diagonal move-diagonal-2 move-horizontal move-vertical separator-horizontal separator-vertical shirt square-dashed building laptop lasso lasso-select list-checks list-ordered bike brush bus car crown hand laptop-minimal layout-list locate locate-fixed monitor-off palette plane qr-code timer arrow-big-down arrow-big-left arrow-big-right arrow-big-up cross hand-grab infinity pointer server-crash server-off sprout alarm-clock-check alarm-clock-minus alarm-clock-plus asterisk bell-minus bell-plus binary earth git-branch-plus rotate-ccw-clock image-minus image-plus option pencil mic-signal radio-receiver regex repeat-1 shield-alert shield-check shield-x sigma square-mouse-pointer tv-minimal wallet webcam code-xml layout-template lightbulb-off power-off square-terminal star-half bug glasses ghost ticket monitor-speaker chevrons-up-down scale circle-slash-2 cloud-fog cloud-moon cloud-sun cloudy tornado clipboard-check expand octagon-pause panel-left-close panel-left-open person-standing rectangle-ellipsis shrink skull clipboard-x vibrate bell-ring clipboard-copy circle-check tent chevrons-down-up forward reply reply-all hand-metal square-function smartphone-charging import currency mountain mountain-snow rocking-chair graduation-cap megaphone timer-reset flag-triangle-left flag-triangle-right quote landmark alarm-clock-off bookmark-minus bookmark-plus list-minus list-plus list-x badge-check gem chevron-first chevron-last settings-2 wand folder-open text-wrap timer-off arrow-left-right clock-1 clock-10 clock-11 clock-12 clock-2 clock-3 clock-4 clock-5 clock-6 clock-7 clock-8 clock-9 scan scan-line pin carrot drumstick subscript egg superscript signal signal-high signal-low signal-medium signal-zero text-cursor text-cursor-input package-check package-minus package-plus package-search package-x cookie align-center-horizontal align-center-vertical align-end-horizontal align-end-vertical align-start-horizontal align-start-vertical align-horizontal-justify-center align-horizontal-justify-end align-horizontal-justify-start align-horizontal-space-around align-horizontal-space-between align-vertical-justify-center align-vertical-justify-end align-vertical-justify-start align-vertical-space-around align-vertical-space-between stretch-horizontal stretch-vertical align-vertical-distribute-center align-vertical-distribute-end align-vertical-distribute-start tree-palm locate-off waves-horizontal keyboard baseline rocket dice-1 dice-2 dice-3 dice-4 dice-5 dice-6 git-fork mouse eraser building-complex frame flag-off chevrons-left-right chevrons-right-left heart-off hourglass accessibility milestone sun-dim sliders-horizontal clapperboard puzzle vibrate-off focus factory redo-2 undo-2 chart-bar chart-column chart-column-increasing chart-line map-pin-off navigation-2-off navigation-off tram-front venetian-mask bath chef-hat component croissant fuel star-off sun-medium sun-moon sword swords magnet pin-off calendar-check calendar-check-2 calendar-days calendar-minus calendar-off calendar-plus calendar-range calendar-x calendar-x-2 armchair bed bed-double bed-single sofa dices cigarette cigarette-off backpack baggage-claim luggage fingerprint-pattern package-open archive-arrow-up baby beer boxes cup-soda diamond flower flower-2 glass-water heart-crack heart-handshake lamp lamp-ceiling lamp-desk lamp-floor lamp-wall-down lamp-wall-up leaf list-end list-music list-start list-video martini microscope move-3d paint-bucket paintbrush paintbrush-vertical recycle rotate-3d scale-3d scaling scroll shrub siren slice stethoscope syringe tree-deciduous tree-pine trees utensils utensils-crossed wine table-2 cloud-moon-rain cloud-sun-rain face-angry face-expressionless axis-3d bomb face-grinning face-slightly-smiling-plus sticker sticky-note calendar-clock calendar-heart calendar-search clipboard-pen clipboard-pen-line clipboard-type cloud-cog cog diff file-archive file-axis-3d file-badge file-box file-chart-column file-chart-column-increasing file-chart-line file-chart-pie file-clock file-cog file-diff file-down file-exclamation-point file-headphone file-heart file-image file-key file-lock file-pen file-pen-line file-play file-question-mark file-scan file-search-corner file-signal file-spreadsheet file-symlink file-terminal file-type file-up file-video-camera file-volume folder-archive folder-check folder-clock folder-closed folder-cog folder-down folder-heart folder-input folder-key folder-lock folder-output folder-pen folder-search folder-search-2 folder-symlink folder-tree folder-up folder-x folders package-2 server-cog user-cog party-popper cake circle-dot circle-ellipsis toy-brick newspaper mic-vocal eighth-note half-note sixteenth-notes air-vent apple banana cherry egg-fried grape ice-cream-cone pizza joystick usb wand-sparkles bone git-compare git-pull-request-closed git-pull-request-draft tags  triangles-centerline-dashed-horizontal  triangles-centerline-dashed-vertical mail-check mail-minus mail-open mail-plus mail-question-mark mail-search mail-warning mail-x mails braces file-braces file-braces-corner file-type-corner heart-pulse medal megaphone-off scan-face sun-snow trophy webhook citrus rectangle-horizontal rectangle-vertical concierge-bell fan microwave refrigerator shower-head arrow-up-down sailboat plug plug-2 book-open-check ear ear-off letter-h heading-1 heading-2 heading-3 heading-4 heading-5 heading-6 spline cat dog check-check bean bean-off candy candy-off dna dna-off egg-off flask-conical-off hop hop-off milk milk-off nut nut-off vegan wheat wheat-off wine-off dumbbell monitor-smartphone pilcrow captions beef fish ice-cream-bowl salad sandwich soup database-backup battery-warning vote picture-in-picture picture-in-picture-2 fish-off grip creative-commons remove-formatting construction funnel-x square-split-horizontal square-split-vertical hand-helping footprints ship stamp tower-control pill tablets router blinds forklift utility-pole nfc smartphone-nfc bird brain brain-circuit brain-cog circle-letter-p circle-letter-p-off square-letter-p square-letter-p-off plane-landing plane-takeoff square-chevron-down square-chevron-left square-chevron-right square-chevron-up receipt mailbox door-closed door-open atom case-lower case-sensitive case-upper replace replace-all space  whole-word castle church hotel school store university warehouse orbit clipboard-paste step-back step-forward rat book-copy book-dashed book-down book-key book-lock book-bookmark book-minus book-plus book-up book-x disc-2 circle-arrow-out-down-left circle-arrow-out-down-right circle-arrow-out-up-left circle-arrow-out-up-right copy-check copy-minus copy-plus copy-slash copy-x circle-equal circle-off circle-slash circuit-board radio-tower test-tube test-tube-diagonal test-tubes list-tree folder-git folder-git-2 message-square-dashed message-square-plus messages-square shield-question-mark save-all moon-star repeat-2 sparkles arrow-down-0-1 arrow-down-1-0 arrow-down-a-z arrow-down-z-a arrow-right-left arrow-up-0-1 arrow-up-1-0 arrow-up-a-z arrow-up-wide-narrow arrow-up-z-a arrow-big-down-dash arrow-big-left-dash arrow-big-right-dash arrow-big-up-dash monitor-down monitor-up iteration-ccw iteration-cw workflow app-window square-arrow-down square-arrow-left square-arrow-right square-arrow-up bell-dot panel-bottom panel-bottom-close panel-bottom-dashed panel-bottom-open panel-left-dashed panel-right panel-right-close panel-right-dashed panel-right-open panel-top panel-top-close panel-top-dashed panel-top-open rows-2 ligature fold-horizontal fold-vertical unfold-horizontal unfold-vertical merge split biohazard radiation brackets parentheses memory-stick pc-case satellite satellite-dish touchpad touchpad-off wallpaper combine arrow-down-to-dot arrow-up-from-dot dot redo-dot undo-dot list-restart square-menu arrow-down-from-line arrow-down-to-line arrow-left-from-line arrow-left-to-line arrow-right-from-line arrow-right-to-line arrow-up-from-line arrow-up-to-line plug-zap unplug file-code-corner scroll-text list-filter circle-user circle-user-round contact-round group square-user square-user-round ungroup user-round user-round-check user-round-cog user-round-minus user-round-plus user-round-x users-round leafy-green layout-panel-left layout-panel-top pi variable badge badge-alert badge-dollar-sign badge-info badge-minus badge-percent badge-plus badge-question-mark badge-x circle-dollar-sign sparkle ferris-wheel roller-coaster square-play monitor-check monitor-dot monitor-pause monitor-play monitor-stop monitor-x square-pi square-sigma chart-scatter square-pilcrow move-down move-down-left move-down-right move-left move-right move-up move-up-left move-up-right disc-3 spray-can club radar refresh-cw-off spade spell-check spell-check-2 ampersand ampersands text-quote squirrel pocket-knife file-stack square-stack key-round key-square goal book-up-2 chart-bar-big chart-candlestick chart-column-big search-check search-code search-slash search-x presentation projector circle-dashed circle-dot-dashed refresh-ccw-dot shapes square-activity square-arrow-down-left square-arrow-down-right square-arrow-up-left square-arrow-up-right cake-slice candy-cane dessert donut lollipop popcorn popsicle square-dashed-bottom square-dashed-bottom-code rainbow list-todo chart-no-axes-gantt folder-dot folder-kanban folder-open-dot folder-root folder-sync cassette-tape videotape wallet-cards wallet-minimal gallery-horizontal gallery-horizontal-end gallery-thumbnails gallery-vertical gallery-vertical-end chart-area arrows-up-from-line container tally-1 tally-2 tally-3 tally-4 tally-5 table-properties kanban circle-chevron-down circle-chevron-left circle-chevron-right circle-chevron-up circle-gauge antenna cable computer hard-drive-download hard-drive-upload hdmi-port ratio scissors-line-dashed shopping-basket square-bottom-dashed-scissors square-scissors triangle-right boom-box bring-to-front pencil-line pencil-ruler send-horizontal send-to-back fish-symbol paw-print rabbit shell snail turtle blocks bus-front cable-car car-front car-taxi-front grid-2x2 parking-meter  ship-wheel square-letter-m tractor traffic-cone train-front train-front-tunnel train-track square-dashed-mouse-pointer tablet-smartphone database-zap archive-x bug-off bug-play badge-cent badge-euro badge-indian-rupee badge-japanese-yen badge-pound-sterling badge-russian-ruble badge-swiss-franc shield-ellipsis shield-half shield-minus shield-plus circle-percent diamond-percent square-percent slash speech bookmark-check bookmark-x drama theater cone cuboid cylinder diameter drafting-compass land-plot layers layers-2 pentagon pyramid radius tangent torus weight lock-keyhole lock-keyhole-open barcode fullscreen scan-barcode scan-eye scan-search scan-text caravan flame-kindling tent-tree image-down map-pinned route route-off signpost signpost-big waypoints umbrella-off book-a book-audio book-check book-headphones book-heart book-image book-open-text book-text book-type book-user library-big square-library circle-power square-power git-commit-vertical git-compare-arrows git-graph git-pull-request-arrow git-pull-request-create git-pull-request-create-arrow ribbon square-check audio-lines audio-waveform disc-album drum file-music guitar keyboard-music piano message-circle-code message-circle-dashed message-circle-heart message-circle-more message-circle-off message-circle-plus message-circle-question-mark message-circle-reply message-circle-warning message-circle-x message-square-code message-square-diff message-square-dot message-square-heart message-square-more message-square-off message-square-quote message-square-reply message-square-share message-square-text message-square-warning message-square-x user-round-search user-search squircle alarm-smoke bell-electric cctv fire-extinguisher pointer-off anvil brick-wall fence inspection-panel cooking-pot a-arrow-down a-arrow-up a-large-small panels-right-bottom columns-4 rows-3 rows-4 bolt drill heater vault washing-machine between-horizontal-end between-horizontal-start between-vertical-end between-vertical-start notebook notebook-pen notebook-tabs notebook-text notepad-text notepad-text-dashed list-collapse blend eclipse paint-roller swatch-book file-sliders square-arrow-out-down-left square-arrow-out-down-right square-arrow-out-up-left square-arrow-out-up-right receipt-cent receipt-euro receipt-indian-rupee receipt-japanese-yen receipt-pound-sterling receipt-russian-ruble receipt-swiss-franc receipt-text text-search ticket-check ticket-minus ticket-percent ticket-plus ticket-slash ticket-x calendar-fold calendar-minus-2 calendar-plus-2 webhook-off hand-coins hand-heart hand-platter ambulance circle-fading-plus headset clipboard-minus clipboard-plus handshake captions-off radical square-radical images telescope pickaxe table-cells-merge table-cells-split table-columns-split table-rows-split image-up earth-lock globe-lock bot-message-square proportions rotate-ccw-square rotate-cw-square app-window-mac dock cannabis briefcase-business briefcase-medical ham hospital beer-off worm mouse-off pilcrow-left pilcrow-right keyboard-off image-play bot-off diamond-minus diamond-plus origami grid-2x2-check grid-2x2-x loader-pinwheel mouse-pointer-ban section lectern pill-bottle biceps-flexed tv-minimal-play calendar-cog pen-off pencil-off house-plug house-plus signature save-off logs printer-check scan-qr-code wifi-high wifi-low wifi-zero list-check folder-code user-pen user-round-pen calendar-arrow-down calendar-arrow-up clock-arrow-down clock-arrow-up type-outline monitor-cog philippine-peso text-initial dam chart-bar-decreasing chart-bar-increasing chart-bar-stacked chart-column-stacked chart-network chart-no-axes-combined chart-spline square-square map-pin-check map-pin-check-inside map-pin-minus map-pin-minus-inside map-pin-plus map-pin-plus-inside map-pin-x map-pin-x-inside id-card circle-fading-arrow-up omega microchip amphora map-pin-house bandage table-of-contents chevrons-left-right-ellipsis ethernet-port binoculars tickets tickets-plane chart-gantt trending-up-down volume-off octagon-minus grid-2x2-plus headphone-off clock-alert briefcase-conveyor-belt message-square-lock file-user eye-closed volleyball calendar-1 wind-arrow-down laptop-minimal-check cloud-alert equal-approximately toilet calendar-sync image-upscale droplet-off list-filter-plus scan-heart waves-ladder house-wifi triangle-dashed battery-plus map-plus circle-small mars mars-stroke non-binary transgender venus venus-and-mars shield-user square-round-corner shrimp clock-fading saudi-riyal banknote-arrow-down banknote-arrow-up banknote-x spline-pointer rotate-ccw-key heart-minus heart-plus brick-wall-fire bubbles map-pin-pen rectangle-goggles squares-exclude squares-intersect squares-subtract squares-unite shredder decimals-arrow-left decimals-arrow-right bow-arrow truck-electric user-lock columns-3-cog ruler-dimension-line wifi-pen door-closed-locked hamburger brush-cleaning clock-plus panda soap-dispenser-droplet gpu check-line square-dashed-top-solid circle-pound-sterling cloud-check grid-3x2 id-card-lanyard card-sim book-alert rectangle-circle wifi-cog barrel drone spool georgian-lari squircle-dashed line-squiggle bottle-wine vector-square tool-case badge-turkish-lira receipt-turkish-lira turkish-lira wifi-sync spotlight hat-glasses square-pause square-stop map-minus user-star clipboard-clock handbag closed-caption hand-fist turntable circle-star square-star kayak brick-wall-shield rose panel-left-right-dashed panel-top-bottom-dashed list-chevrons-down-up house-heart list-chevrons-up-down ev-charger motorbike monitor-cloud birdhouse gamepad-directional git-branch-minus helicopter clock-check solar-panel chess-bishop chess-king chess-knight chess-pawn chess-queen chess-rook mouse-pointer-2-off calendars form waves-arrow-down waves-arrow-up book-search scooter van weight-tilde balloon toolbox database-search ellipse fishing-rod git-merge-conflict globe-off globe-x lens-concave lens-convex line-dot-right-horizontal message-circle-check message-square-check metronome mirror-rectangular mirror-round mouse-left mouse-right printer-x shelving-unit square-arrow-right-enter square-arrow-right-exit square-centerline-dashed-horizontal square-centerline-dashed-vertical towel-rack user-key user-round-key x-line-top zodiac-aquarius zodiac-aries zodiac-cancer zodiac-capricorn zodiac-gemini zodiac-leo zodiac-libra zodiac-ophiuchus zodiac-pisces zodiac-sagittarius zodiac-scorpio zodiac-taurus zodiac-virgo cctv-off road line-style sport-shoe beef-off radio-off map-pin-search bookmark-off cannabis-off circle-pile cloud-backup cloud-sync fishing-hook hd layers-plus search-alert shield-cog-corner shield-cog square-dashed-text stone timeline heart-x layers-minus bell-check astroid folder-bookmark waves-vertical repeat-off blender broccoli sticky-note-check sticky-note-minus sticky-note-off sticky-note-plus sticky-note-x sticky-notes globe-check parasol play-off webcam-off ad eye-dashed list-sort-ascending list-sort-descending podium save-pen save-plus star-check star-minus star-plus star-x wrench-off banknote-check clock-arrow-left clock-arrow-right pencil-sparkles save-check summary tag-plus tag-x user-round-arrow-left bone-fracture database-arrow-down database-arrow-up database-check database-minus database-plus database-x phi paper-bag  circle-euro scan-box server-plus shield-keyhole layout-freeform mic-audio-lines mosque rotate-cw-fading-clock scan-square square-off user-shield layer-arrow-down layer-arrow-up layers-arrow-down layers-arrow-up audio-lines-x broom-sparkles broom shield-lock angle eject mail-badge car-battery square-text audio-lines-off list-clock midi-port mop-sparkles mop square-dimensions usb-c-port mail-clock galaxy robot-arm ship-cargo trailer credit-card-check credit-card-minus credit-card-x message-circle-dashed-check playing-card playing-cards-fan playing-cards robot-vacuum credit-card-plus vector-polygon whistle mail-pen bridge can lighthouse shopping-cart-minus shopping-cart-plus shrimp-off can-soda credit-card-reader door-stairwell engine germ-off germ square-exclamation-point virus-off virus circle-dashed-check dome equal-approximately-not gap-horizontal gap-vertical trash-off user-group user-round-group carton-off carton tic-tac-toe toothbrush-sparkles toothbrush building-complex-plus calendar-chevrons-right globe-code hourglass-cog houses iv-bag layout-arrow-down layout-arrow-right messages-circle mouth-off mouth notebook-dot park plant-pot clef-alto clef-bass clef-treble monitor-pc cupcake door-closed-package faucet lambda nepali-rupee rotate-cw-clock square-dashed-plus square-dashed-x-corner square-dashed-x tube-lotion briefcase-plus house-cog line-dot-bottom-vertical line-dot-left-horizontal line-dot-top-vertical square-sparkles bangladeshi-taka letters printer-3d layout-grid-circles armenian-dram door-closed-cog kazakh-tenge rugby-ball text-align-justify-center text-align-justify-end text-align-justify-start wind-arrow-up groceries hiking-stick scratch-blocks lens handle-bottom-right mail-dot phone-log screw shield-house user-round-star wifi-lock message-circle-text server-nas belarusian-ruble calendar-chevrons-left circle-fading-play cpu-ai folder-user folder-users graph-star guitar-electric perfume-bottle users-collaboration users-round-collaboration certificate avocado bacon brain-off graph-hub letter-spacing line-height smartphone-user-round tombstone circle-chevrons-down circle-chevrons-left circle-chevrons-right circle-chevrons-up azerbaijani-manat ball-wave emirati-dirham hockey-stick hot-air-balloon archive-arrow-down boxes-linked calendar-arrow-left calendar-arrow-right chart-quadrant chart-radar database-cog earbuds-off earbuds laser siren-off square-chevrons-down square-chevrons-left square-chevrons-right square-chevrons-up user-round-shield circle-letter-a circle-letter-b circle-letter-c circle-letter-d circle-letter-e circle-letter-f circle-letter-g circle-letter-h circle-letter-i circle-letter-j circle-letter-k circle-letter-l circle-letter-m circle-letter-n circle-letter-o circle-letter-q circle-letter-r circle-letter-s circle-letter-t circle-letter-u circle-letter-v circle-letter-w circle-letter-x circle-letter-y circle-letter-z letter-a letter-c letter-d letter-e letter-f letter-g letter-i letter-j letter-k letter-l letter-m letter-n letter-o letter-p letter-q letter-r letter-s letter-t letter-u letter-v letter-w letter-x letter-y letter-z numbers square-kanban-plus square-letter-a square-letter-b square-letter-c square-letter-d square-letter-e square-letter-f square-letter-g square-letter-h square-letter-i square-letter-j square-letter-k square-letter-l square-letter-n square-letter-o square-letter-q square-letter-r square-letter-s square-letter-t square-letter-u square-letter-v square-letter-w square-letter-x square-letter-y square-letter-z";
let lookup;
function iconCodes() {
  if (lookup)
    return lookup;
  const map = /* @__PURE__ */ Object.create(null);
  const slots = names.split(" ");
  for (let i = 0; i < slots.length; i++) {
    const name = slots[i];
    if (name)
      map[name] = 57400 + i;
  }
  return lookup = map;
}
const iconFontFamily = "lucide";
const iconSizes = { sm: 16, md: 20, lg: 24 };
function iconGlyph(name) {
  const code = iconCodes()[name];
  if (!code)
    throw new RangeError(`Unknown icon: ${String(name)}`);
  return String.fromCodePoint(code);
}
function checkIconOnly(text, hasIcon, label) {
  if (hasIcon && !text && !label) {
    throw new RangeError("Mavis MC9D28BD");
  }
}
function resolveIconSize(size) {
  if (typeof size === "number") {
    if (!Number.isFinite(size) || size <= 0)
      throw new RangeError(`Invalid icon size: ${size}`);
    return size;
  }
  const value = iconSizes[size];
  if (!value)
    throw new RangeError(`Invalid icon size: ${String(size)}`);
  return value;
}
function isAppDestination(href) {
  return !/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href) && !href.includes("\\");
}
function resolveNavigation(options, navigation) {
  if (options.href === void 0)
    return options;
  const href = linkDestination(options.href);
  if (options.navigate || !navigation || !isAppDestination(href))
    return { ...options, href };
  return {
    ...options,
    href: linkDestination(navigation.resolve(href)),
    navigate: () => navigation.push(href)
  };
}
function linkDestination(href) {
  const value = href.trim();
  if (!value || /[\u0000-\u001f\u007f]/.test(value))
    throw new TypeError("Mavis MCC6FAF4");
  if (/^(?:javascript|data|vbscript):/i.test(value))
    throw new TypeError("Mavis MCECF74C");
  return value;
}
function linkRel(target, rel = "") {
  const tokens = new Set(rel.split(/\s+/).filter(Boolean));
  if (target === "_blank") {
    tokens.delete("opener");
    tokens.add("noopener");
    tokens.add("noreferrer");
  }
  return [...tokens].join(" ") || void 0;
}
const iconOptionsKey = Symbol("mavis.icons");
function useIconContent() {
  const options = inject(iconOptionsKey, void 0);
  return (name, size) => {
    var _a;
    const component = (_a = options == null ? void 0 : options.icons) == null ? void 0 : _a[name];
    if (component)
      return {
        content: h(component, {
          width: size,
          height: size,
          "aria-hidden": "true",
          focusable: "false"
        })
      };
    if ((options == null ? void 0 : options.iconFallback) === "none")
      return { content: "" };
    return { content: iconGlyph(name), fontFamily: iconFontFamily };
  };
}
function checkedThemePair({ light, dark }) {
  if ((light == null ? void 0 : light.appearance) !== "light" || (dark == null ? void 0 : dark.appearance) !== "dark")
    throw new RangeError("Mavis MC8EE504");
  return { light, dark };
}
const modes = ["system", "light", "dark"];
function checkMode(mode) {
  if (!modes.includes(mode))
    throw new RangeError(`Unknown appearance mode: ${String(mode)}`);
  return mode;
}
function createThemeContext(options = {}) {
  var _a, _b;
  const config = "colors" in options ? { theme: options } : options;
  const initial = config.theme ?? mavis;
  const variants = { [initial.appearance]: initial };
  if (config.darkTheme) {
    if (config.darkTheme.appearance !== "dark")
      throw new RangeError("Mavis MC187D25");
    variants.dark = config.darkTheme;
  }
  const selection = shallowRef({ variants, mode: checkMode(config.appearance ?? "system") });
  const themes = computed(() => selection.value.variants);
  const appearance = computed(() => selection.value.mode);
  const systemAppearance = shallowRef((_a = config.source) == null ? void 0 : _a.current());
  const theme = computed(() => {
    const wanted = appearance.value === "system" ? systemAppearance.value ?? initial.appearance : appearance.value;
    return themes.value[wanted] ?? themes.value[wanted === "dark" ? "light" : "dark"] ?? initial;
  });
  const stop = (_b = config.source) == null ? void 0 : _b.observe((next) => {
    systemAppearance.value = next;
  });
  return {
    theme: readonly(theme),
    themes: readonly(themes),
    systemAppearance: readonly(systemAppearance),
    /** The selection: `system` follows the device; `light` and `dark` are explicit overrides. */
    appearance: readonly(appearance),
    setAppearance(mode) {
      selection.value = { ...selection.value, mode: checkMode(mode) };
    },
    /** Registers the theme for its own appearance and pins that appearance. */
    setTheme(next) {
      selection.value = {
        variants: { ...themes.value, [next.appearance]: next },
        mode: next.appearance
      };
    },
    /** Replaces both palettes in one reactive write, preserving the appearance selection. */
    setThemePair(pair) {
      selection.value = { variants: checkedThemePair(pair), mode: appearance.value };
    },
    dispose() {
      stop == null ? void 0 : stop();
    }
  };
}
const themeKey = Symbol("mavis.theme");
function useMavisTheme() {
  return inject$1(themeKey, () => createThemeContext(mavis), true);
}
const navigationKey = Symbol("mavis-navigation");
const sharedNavigationKey = Symbol("mavis-shared-navigation");
function useNavigationOptions(options) {
  const navigation = inject$1(navigationKey, void 0);
  return () => resolveNavigation(options, navigation);
}
export {
  pressMotion as A,
  linkDestination as B,
  linkRel as C,
  useNavigationOptions as D,
  checkIconOnly as E,
  shadowStyle as F,
  motionRecipe as G,
  defineTheme as H,
  midnight as I,
  mavis as J,
  releaseVersion as K,
  createThemeContext as L,
  iconOptionsKey as M,
  navigationKey as N,
  skeletonWave as a,
  badgePulse as b,
  componentMotion as c,
  componentCategories as d,
  componentUpdates as e,
  fontFamily as f,
  statusDescription as g,
  statusLabel as h,
  installMotionFeatures as i,
  momentMotion as j,
  iconSizes as k,
  surfaceFeatureMethods as l,
  momentStagger as m,
  useIconContent as n,
  resolveIconSize as o,
  prepareMotionRuntime as p,
  isMotionFeatureInstalled as q,
  replacementMotion as r,
  skeletonPulse as s,
  regionFeatureMethods as t,
  useMavisTheme as u,
  validateWeight as v,
  sharedNavigationKey as w,
  iconGlyph as x,
  checkedThemePair as y,
  themeKey as z
};
