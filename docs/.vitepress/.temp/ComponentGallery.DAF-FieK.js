import { defineComponent, h, mergeProps, ref, shallowRef, watch as watch$1, nextTick as nextTick$1, markRaw as markRaw$1, inject, computed, resolveComponent, withCtx, unref, createVNode, openBlock, createBlock, Fragment, renderList, createTextVNode, toDisplayString, createCommentVNode, useSSRContext } from "vue";
import { ssrRenderComponent, ssrRenderList, ssrInterpolate, ssrRenderAttrs, ssrRenderAttr, ssrRenderClass } from "vue/server-renderer";
import { u as useData } from "./Content.B0vM4AIx.js";
import { useWebMotion } from "@rafaelaugusto/jolt/web/vue";
import { animateLayout } from "@rafaelaugusto/jolt/web/layout";
import { u as useMavisTheme, c as componentMotion, f as fontFamily, b as badgePulse, i as installMotionFeatures, s as skeletonPulse, a as skeletonWave, d as componentCategories, e as componentUpdates, g as statusDescription, h as statusLabel } from "./navigation.BcFG8j17.js";
import { c as createMotionSurface, d as separatorProps, e as resolveSpace, M as MBox, f as avatarProps, u as useMotionContext, g as useMotionSurface, h as useHandover, i as useFadeState, w as webAttrs, j as MIcon, k as badgeProps, l as useMomentPresence, m as useMotionEnvironment, n as useMotionLoop, o as useTextRoll, v as viewAttrs, p as MText, b as skeletonProps, q as length, t as createArrival, x as MColumn, y as MRow, z as MProgress } from "./MProgress.B3cIuCUp.js";
import { markRaw, onScopeDispose, watch, nextTick } from "@vue/runtime-core";
import { rollTo, animateText } from "@rafaelaugusto/jolt/web/text";
import { LoadingDecoration } from "./LoadingDecoration.Bcg0FKrW.js";
import { _ as _export_sfc } from "./button-size.DFg7FDqN.js";
const avatarSizes = { sm: 32, md: 48, lg: 64, xl: 96 };
function avatarInitials(name) {
  const words = name.trim().normalize("NFC").split(/\s+/).filter(Boolean);
  if (!words.length)
    return "";
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words.at(-1))[0] : "";
  return (first + last).toUpperCase();
}
function badgeColors(colors, tone) {
  if (tone === "primary")
    return { color: colors.primary, backgroundColor: colors.primarySoft };
  if (tone === "accent")
    return { color: colors.accent, backgroundColor: colors.accentSoft };
  return {
    color: tone === "neutral" ? colors.text : colors[tone],
    backgroundColor: colors.elevated
  };
}
function useAvatarPhoto(ready, appear = false) {
  const { theme } = useMavisTheme();
  const surface = markRaw(createMotionSurface());
  let active;
  function play() {
    if (!surface.available)
      return;
    active = surface.animate({ opacity: [0, 1], scale: [1.06, 1] }, componentMotion(theme.value, "overlay"));
  }
  onScopeDispose(surface.use((owner) => {
    if (appear && ready())
      play();
    else
      owner.set({ opacity: ready() ? 1 : 0, scale: 1 });
    return () => active == null ? void 0 : active.stop();
  }));
  watch(ready, (value) => void nextTick(() => {
    if (!surface.available || ready() !== value)
      return;
    if (value)
      play();
    else {
      active == null ? void 0 : active.stop();
      surface.set({ opacity: 0, scale: 1 });
    }
  }), { flush: "post" });
  return surface;
}
const MSeparator = defineComponent({
  name: "MSeparator",
  inheritAttrs: false,
  props: separatorProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme();
    return () => {
      const vertical = props.orientation === "vertical";
      const spacing = resolveSpace(theme.value, props.spacing);
      const inset = resolveSpace(theme.value, props.inset);
      const x = vertical ? spacing : inset, y = vertical ? inset : spacing;
      return h(MBox, mergeProps(attrs, {
        id: props.id,
        width: vertical ? 1 : props.length,
        height: vertical ? props.length : 1,
        shrink: 0,
        backgroundColor: theme.value.colors.border,
        accessibilityHidden: true,
        tabindex: void 0,
        style: {
          alignSelf: props.length === void 0 ? "stretch" : "center",
          marginLeft: `${x}px`,
          marginRight: `${x}px`,
          marginTop: `${y}px`,
          marginBottom: `${y}px`,
          pointerEvents: "none"
        }
      }));
    };
  }
});
const text = {
  name: "text",
  surface: (motion) => ({
    animateText: (options) => animateText(motion.owner, motion.text(), options),
    rollTo: (value, options) => rollTo(motion.owner, motion.text(), value, options)
  })
};
const MAvatar = defineComponent({
  name: "MAvatar",
  inheritAttrs: false,
  props: avatarProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme();
    const ready = ref(false);
    const failed = ref(false);
    const photo = useAvatarPhoto(() => ready.value);
    const context = useMotionContext();
    const motion = useMotionSurface(() => photo, void 0, context);
    const held = shallowRef();
    const handing = ref(false);
    let handed;
    const handover = useHandover(() => {
      var _a;
      if (((_a = held.value) == null ? void 0 : _a.key) !== handed)
        return;
      held.value = void 0;
      handing.value = false;
    });
    const handoverMotion = useMotionSurface(() => handing.value ? handover : void 0, void 0, context);
    const fade = useFadeState(() => !ready.value && (!held.value || handing.value));
    const initials = useMotionSurface(() => fade);
    let revision = 0;
    watch$1(() => props.src, (_, previous) => {
      if (ready.value && (previous == null ? void 0 : previous.trim())) {
        held.value = { key: revision, src: previous.trim() };
        handing.value = false;
        motion.onVnodeBeforeUnmount();
      }
      revision++;
      ready.value = false;
      failed.value = false;
    }, { flush: "sync" });
    watch$1([() => ready.value || failed.value || !props.src.trim(), held], ([settled]) => {
      if (!settled || !held.value)
        return;
      handed = held.value.key;
      handing.value = true;
      void nextTick$1(() => {
        if (handing.value && !handover.available) {
          held.value = void 0;
          handing.value = false;
        }
      });
    }, { flush: "post", immediate: true });
    return () => {
      const size = avatarSizes[props.size];
      const current = revision;
      const label = props.accessibilityLabel ?? props.name.trim();
      const hidden = props.accessibilityHidden || !label;
      const letters = avatarInitials(props.name);
      const layer = {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover"
      };
      return h("span", mergeProps(webAttrs(attrs), {
        id: props.id,
        class: "m-avatar",
        role: hidden ? void 0 : "img",
        "aria-label": hidden ? void 0 : label,
        "aria-hidden": hidden ? "true" : void 0,
        style: {
          display: "inline-grid",
          position: "relative",
          overflow: "hidden",
          width: `${size}px`,
          height: `${size}px`,
          flexShrink: 0,
          alignSelf: "flex-start",
          borderRadius: props.shape === "circle" ? "50%" : `${size / 4}px`,
          placeItems: "center",
          color: theme.value.colors.primary,
          backgroundColor: theme.value.colors.primarySoft,
          fontFamily: fontFamily(theme.value.typography.body.fontFamily, "web"),
          fontSize: `${Math.round(size * 0.34)}px`,
          fontWeight: 600,
          lineHeight: 1
        }
      }), [
        h("span", { ...initials, "aria-hidden": "true", style: { gridArea: "1 / 1" } }, letters || h(MIcon, { name: "user-round", size: Math.round(size * 0.46), tone: "primary" })),
        held.value ? h("img", {
          // The element that showed the photo stays painted while the next one settles.
          key: held.value.key,
          src: held.value.src,
          alt: "",
          "aria-hidden": "true",
          draggable: false,
          "data-leaving": "",
          onVnodeMounted: handoverMotion.onVnodeMounted,
          onVnodeUpdated: handoverMotion.onVnodeMounted,
          onVnodeBeforeUnmount: handoverMotion.onVnodeBeforeUnmount,
          style: { ...layer, visibility: "visible" }
        }) : null,
        props.src.trim() ? h("img", {
          ...motion,
          key: revision,
          src: props.src.trim(),
          alt: "",
          "aria-hidden": "true",
          draggable: false,
          ref: (element) => {
            const image = element;
            if (current === revision && (image == null ? void 0 : image.complete)) {
              ready.value = image.naturalWidth > 0;
              failed.value = !ready.value;
            }
          },
          style: { ...layer, visibility: ready.value ? "visible" : "hidden" },
          onLoad: (event) => {
            var _a;
            const image = event == null ? void 0 : event.target;
            const show = () => {
              if (current === revision && (!image || image.naturalWidth > 0))
                ready.value = true;
            };
            const decoding = (_a = image == null ? void 0 : image.decode) == null ? void 0 : _a.call(image);
            if (decoding)
              void decoding.catch(() => {
              }).then(show);
            else
              show();
          },
          onError: () => {
            if (current !== revision)
              return;
            ready.value = false;
            failed.value = true;
          }
        }) : null
      ]);
    };
  }
});
installMotionFeatures([text]);
const inherit = {
  fontFamily: "inherit",
  fontSize: "inherit",
  fontWeight: "inherit",
  letterSpacing: "inherit",
  lineHeight: "inherit",
  color: "inherit",
  textAlign: "inherit",
  whiteSpace: "inherit"
};
const MBadge = defineComponent({
  name: "MBadge",
  inheritAttrs: false,
  props: badgeProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme();
    const presence = useMomentPresence(() => props.visible, { appear: () => props.appear });
    const motion = useMotionSurface(() => presence.surface);
    const element = shallowRef();
    const environment = useMotionEnvironment(element);
    const ring = useMotionLoop(() => props.pulse && props.visible && !environment.reduced, badgePulse, () => environment.paused);
    const halo = useMotionSurface(() => props.pulse ? ring : void 0);
    watch$1(() => props.text, () => presence.play("bump"), { flush: "post" });
    const count = markRaw$1(createMotionSurface());
    useTextRoll(() => count, () => props.text);
    return () => presence.present.value ? h("span", mergeProps(webAttrs({ ...attrs, ...viewAttrs(props) }), {
      ...motion,
      ref: element,
      class: "m-badge",
      role: props.accessibilityLabel ? "img" : void 0,
      "data-pulse": props.pulse || void 0,
      inert: !props.visible || void 0,
      style: {
        ...badgeColors(theme.value.colors, props.tone),
        display: "inline-block",
        alignSelf: "flex-start",
        boxSizing: "border-box",
        maxWidth: "100%",
        minWidth: props.size === "sm" ? "22px" : "28px",
        padding: props.size === "sm" ? "3px 8px" : "5px 10px",
        borderRadius: "999px",
        fontFamily: fontFamily(theme.value.typography.body.fontFamily, "web"),
        fontSize: props.size === "sm" ? "0.6875rem" : "0.8125rem",
        fontWeight: 600,
        lineHeight: 1.4,
        textAlign: "center",
        overflowWrap: "anywhere",
        whiteSpace: "normal"
      }
    }), [
      props.pulse ? h("span", { ...halo, class: "m-badge-ring", "aria-hidden": "true" }) : null,
      h(MText, {
        as: "span",
        text: String(props.text),
        motionSurface: count,
        style: inherit
      })
    ]) : null;
  }
});
const Arrival = createArrival({ Box: MBox, Column: MColumn });
const MSkeleton = defineComponent({
  name: "MSkeleton",
  inheritAttrs: false,
  props: skeletonProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme();
    const handed = ref(false);
    const element = shallowRef();
    const environment = useMotionEnvironment(element);
    function wave() {
      const target = element.value;
      if (props.effect !== "wave" || !(target == null ? void 0 : target.isConnected))
        return 0;
      const view = target.ownerDocument.defaultView;
      const bounds = target.getBoundingClientRect();
      return skeletonWave({ x: bounds.left + view.scrollX, y: bounds.top + view.scrollY });
    }
    const pulse = useMotionLoop(() => props.effect !== "shimmer" && props.animated && props.loading && !environment.reduced, () => skeletonPulse(wave()), () => environment.paused);
    const fading = ref(false);
    const handover = useHandover(() => {
      fading.value = false;
    });
    const handoverMotion = useMotionSurface(() => fading.value ? handover : void 0);
    watch$1(() => props.loading, (loading, before) => {
      if (before && !loading) {
        handed.value = true;
        fading.value = Boolean(slots.default);
        void nextTick$1(() => {
          if (fading.value && !handover.available)
            fading.value = false;
        });
      } else if (loading) {
        handed.value = false;
        fading.value = false;
      }
    });
    return () => {
      const stretch = props.width === void 0 || props.width === "auto";
      if (!props.loading)
        return slots.default ? h(MBox, {
          grow: props.grow,
          shrink: props.shrink,
          style: { alignSelf: "stretch", position: "relative" }
        }, () => [
          h(Arrival, { animated: handed.value, index: props.index }, slots),
          fading.value ? h(MBox, {
            ...handoverMotion,
            width: props.width,
            height: props.height,
            radius: props.radius,
            backgroundColor: theme.value.colors.border,
            class: "m-skeleton",
            "data-leaving": "",
            accessibilityHidden: true,
            style: {
              position: "absolute",
              top: 0,
              insetInlineStart: 0,
              width: stretch ? "100%" : length(props.width),
              pointerEvents: "none"
            }
          }) : null
        ]) : null;
      const shimmer = props.effect === "shimmer";
      return h(shimmer ? LoadingDecoration : MBox, mergeProps({ style: { alignSelf: stretch ? "stretch" : "flex-start" } }, attrs, {
        id: props.id,
        width: props.width,
        height: props.height,
        radius: props.radius,
        grow: props.grow,
        shrink: props.shrink,
        backgroundColor: theme.value.colors.border,
        class: "m-skeleton",
        "data-animated": !shimmer && props.animated,
        "data-effect": props.effect,
        ...shimmer ? { kind: "shimmer", animated: props.animated } : { motionSurface: pulse },
        style: { pointerEvents: "none" },
        accessibilityHidden: true,
        tabindex: void 0,
        inert: true,
        onVnodeMounted: (vnode) => {
          element.value = vnode.el;
        },
        onVnodeBeforeUnmount: () => {
          element.value = void 0;
        }
      }));
    };
  }
});
const messages = [
  ["Adicione e remova assuntos de uma foto.", "Add and remove photo subjects."],
  ["Veja quem participou da edição.", "Meet the contributors to an edition."],
  ["Busque fotos por título ou lugar.", "Search for photos by title or location."],
  ["Um guia de descobertas.", "The field guide."],
  ["Ideias que avançam.", "Keep ideas moving."],
  ["O todo em perspectiva.", "The whole story."],
  ["Uma tendência, num olhar.", "A trend at a glance."],
  ["Encontre a atmosfera.", "Set the atmosphere."],
  ["Um pouco de encanto.", "A little wonder."],
  ["Celebre o momento.", "Celebrate the moment."],
  ["Encontre sua assinatura.", "Find your signature."],
  ["Para onde agora?", "Where to next?"],
  ["Dê forma ao progresso.", "Make progress visible."],
  ["Boas-vindas, de perto.", "A warm welcome."],
  ["Leve o que importa.", "Take what matters."],
  ["Ideias em movimento.", "Ideas in motion."],
  ["A vista cresce. O cabeçalho acompanha.", "A wider view, a smaller header."],
  ["Uma nova perspectiva.", "A fresh perspective."],
  ["Boas ideias começam aqui.", "Good ideas start here."],
  ["Dê espaço a novas ações.", "Make something happen."],
  ["Só mais um passo.", "One last step."],
  ["Palavras em movimento.", "Words in motion."],
  ["Abra um mundo maior.", "Open a wider world."],
  ["Encontre sua ordem.", "Find your own order."],
  ["Abra espaço com um gesto.", "Make room with a gesture."],
  ["Números em movimento.", "Numbers with momentum."],
  ["Espaço do seu jeito.", "Room to make it yours."],
  ["A lista e o que ela guarda.", "The list and what it holds."],
  ["Duas perspectivas, um quadro.", "Two perspectives, one frame."],
  ["Seu próximo passo, à mão.", "Your next move, within reach."],
  ["Um lugar para cada destino.", "A place for every destination."],
  ["O caminho conta uma história.", "Every path tells a story."],
  ["Um pouco de contexto.", "A little context."],
  ["Cada momento faz parte.", "Every moment belongs."],
  ["Os números ganham perspectiva.", "Numbers find perspective."],
  ["Dados com clareza.", "Data, with clarity."],
  ["Uma descoberta de cada vez.", "One discovery at a time."],
  ["Encontre seu intervalo.", "Find your range."],
  ["Reserve tempo para algo bom.", "Make time for something good."],
  ["Uma experiência que merece estrelas.", "An experience worth sharing."],
  ["Espaço para suas ideias crescerem.", "Room for your ideas to grow."],
  ["Detalhes no lugar certo.", "Details in the right place."],
  ["A próxima ação, à mão.", "The next action, within reach."],
  ["Um começo claro para cada tela.", "A clear beginning for every screen."],
  ["Seus destinos, sempre por perto.", "Your destinations, always nearby."],
  ["Cada encontro no seu horário.", "Every meeting, on time."],
  ["Mil ideias, espaço para todas.", "A thousand ideas, room for all."],
  ["Colunas que encontram seu espaço.", "Columns that fit their space."],
  ["Números, com espaço para editar.", "Numbers, with room to edit."],
  ["Várias escolhas. Um só lugar.", "Several choices. One place."],
  ["Uma imagem, bem apresentada.", "An image, thoughtfully presented."],
  ["Dê forma ao seu espaço.", "Give your space a little shape."],
  ["Explorar Forma ↗", "Explore Forma ↗"],
  ["Idioma", "Language"],
  ["Trocar tema", "Change theme"],
  ["◐ Sistema", "◐ System"],
  ["◐ Claro", "◐ Light"],
  ["◐ Escuro", "◐ Dark"],
  ["Componentes", "Components"],
  ["← Componentes", "← Components"],
  ["REFERÊNCIA", "REFERENCE"],
  ["Como usar", "Usage"],
  ["Propriedades", "Properties"],
  ["TIPO / PADRÃO", "TYPE / DEFAULT"],
  ["Layout e espaçamento", "Layout and spacing"],
  ["Eventos", "Events"],
  ["Comportamento", "Behavior"],
  ["Uma noite, reunida", "An evening, collected"],
  ["Fique pela luz.", "Stay for the light."],
  [
    "Arte, conversa e as horas entre uma coisa e outra.",
    "Art, conversation, and the hours in between."
  ],
  ["EDIÇÃO DA NOITE", "THE EVENING EDITION"],
  ["Uma noite mais tranquila.", "A softer kind of night."],
  ["21 NOV · 18:30 — ATÉ MAIS TARDE", "NOV 21 · 18:30 — LATE"],
  [
    "Um ateliê aberto. Novos trabalhos nas paredes. Uma mesa com lugar para mais alguém. Venha com curiosidade; leve uma história.",
    "An open studio. New work on the walls. A table with room for one more. Come curious; leave with a story."
  ],
  ["Planeje sua noite", "Plan your evening"],
  ["DO SEU JEITO", "MAKE IT YOURS"],
  ["Sua chegada", "Your arrival"],
  ["Um espaço para possibilidades", "A little room for possibility"],
  ["Fechar plano da noite", "Close evening plan"],
  [
    "As portas abrem às 18:30. Fique enquanto a conversa durar.",
    "Doors open at 18:30. Stay as long as the conversation lasts."
  ],
  ["Um recado para quem recebe", "A note for the host"],
  ["Algo que precisamos saber?", "Anything we should know?"],
  ["Até lá", "See you there"],
  ["EM BOA COMPANHIA", "IN GOOD COMPANY"],
  ["Conheça a artista", "Meet the artist"],
  ["Artista residente", "Artist in residence"],
  [
    "O extraordinário no cotidiano. Uma nova coleção, vista de perto.",
    "Finding the extraordinary in the everyday. A new collection, seen up close."
  ],
  ["Deixe a noite acontecer.", "Let the evening unfold."],
  [
    "Diagnóstico de movimento · somente em desenvolvimento",
    "Motion diagnostics · development only"
  ],
  ["Ler diagnóstico", "Read snapshot"],
  ["Remover alvo do ponteiro", "Remove pointer owner"],
  ["Substituir alvo horizontal", "Replace horizontal owner"],
  ["Cancelar transição", "Cancel transition"],
  [
    "Uma noite imaginada. Uma interface compartilhada de verdade.",
    "An imagined evening. A real shared interface."
  ],
  ["Progresso demonstrativo", "Demo progress"],
  ["Seu nome", "Your name"],
  ["Destaque", "Highlight"],
  ["TIPO E TOM", "TYPE & TONE"],
  ["REFERÊNCIA", "REFERENCE"],
  ["Como usar", "Usage"],
  ["Propriedades", "Properties"],
  ["TIPO / PADRÃO", "TYPE / DEFAULT"],
  ["Layout e espaçamento", "Layout and spacing"],
  ["Eventos", "Events"],
  ["Comportamento", "Behavior"],
  ["LEVE COM VOCÊ", "TAKE IT WITH YOU"],
  ["03 LEITURAS", "03 READS"],
  ["Boas ideias também viajam.", "Good ideas travel, too."],
  [
    "Prepare sua coleção para ler no seu tempo.",
    "Prepare your collection to read at your own pace."
  ],
  ["Download da biblioteca", "Library download"],
  ["Cancelar download", "Cancel download"],
  ["Simular falha", "Simulate failure"],
  ["A conexão foi interrompida.", "The connection was interrupted."],
  [
    "Tente novamente para preparar a coleção desde o início. Suas leituras salvas continuam aqui.",
    "Try again to prepare the collection from the beginning. Your saved reads are still here."
  ],
  ["Fechar erro do download", "Close download error"],
  ["Tentar novamente", "Try again"],
  ["Coleção preparada.", "Collection ready."],
  [
    "Tudo pronto nesta demonstração. Explore suas leituras salvas.",
    "This preview is ready. Explore your saved reads."
  ],
  ["Fechar confirmação do download", "Close download confirmation"],
  ["Ver salvos", "View saved"],
  ["Download cancelado.", "Download cancelled."],
  ["Você pode começar de novo quando quiser.", "Start again whenever you like."],
  ["Fechar aviso de cancelamento", "Close cancellation message"],
  [
    "Download simulado. Nenhum arquivo é transferido ou salvo no dispositivo.",
    "Simulated download. No file is transferred or saved on the device."
  ],
  ["Seu nome", "Your name"],
  ["Senha", "Password"],
  ["Abrindo seu espaço…", "Opening your space…"],
  ["Esqueceu sua senha?", "Forgot your password?"],
  ["ou continue com", "or continue with"],
  ["Continuar com Studio", "Continue with Studio"],
  ["Demonstração", "Demo"],
  ["Prévia interativa. Nenhuma conta é criada.", "Interactive preview. No account is created."],
  ["Pequeno", "Small"],
  ["Médio", "Medium"],
  ["Primário", "Primary"],
  ["Secundário", "Secondary"],
  ["Discreto", "Ghost"],
  ["Grande", "Large"],
  ["COLEÇÃO / 01", "COLLECTION / 01"],
  ["Alinhamento:", "Align:"],
  ["/ BRASIL", "/ BRAZIL"],
  ["Espaço:", "Spacing:"],
  ["Título", "Title"],
  ["Cabeçalho", "Heading"],
  ["Corpo ·", "Body ·"],
  ["Legenda ·", "Caption ·"],
  ["SOBRETÍTULO", "OVERLINE"],
  ["Sucesso", "Success"],
  ["Perigo", "Danger"],
  ["Suave", "Muted"],
  ["SEU LUGAR É AQUI", "YOU BELONG HERE"],
  ["Pode entrar.", "Come on in."],
  [
    "Continue de onde parou ou comece algo novo.",
    "Pick up where you left off, or start something new."
  ],
  ["Sua conta", "Your account"],
  ["ABRA ESPAÇO PARA O QUE VEM", "MAKE ROOM FOR WHAT’S NEXT"],
  ["Um pequeno espaço. Um amanhã maior.", "A little space. A bigger tomorrow."],
  [
    "Suas ideias, suas pessoas, sua próxima descoberta. Tudo junto, em um lugar com a sua cara.",
    "Your ideas, your people, your next good thing. All together, in a place that feels like you."
  ],
  ["Um novo começo", "A fresh start"],
  ["Coisas boas crescem aqui.", "Good things grow here."],
  ["Um pequeno passo. Algo que vale começar.", "One small step. Something worth starting."],
  ["SEU RITMO. SUAS POSSIBILIDADES.", "YOUR PACE. YOUR POSSIBILITIES."],
  ["Um caminho de volta", "A way back in"],
  ["Fechar recuperação", "Close recovery"],
  [
    "Experimente a recuperação e volte ao seu espaço.",
    "Try the recovery flow, then return to your space."
  ],
  ["E-mail de recuperação", "Recovery email"],
  ["Testar recuperação", "Preview recovery"],
  ["SEU ESPAÇO ESTÁ PRONTO", "YOUR SPACE IS READY"],
  ["Olá,", "Hello,"],
  [
    "Uma página nova. Algumas possibilidades. O que você vai criar hoje?",
    "A fresh page. A little possibility. What will you make of today?"
  ],
  ["Comece algo bom", "Start something good"],
  ["Deixe um espaço para uma ideia.", "Leave a little room for an idea."],
  [
    "Nem todo começo precisa de um plano. Às vezes, só precisa de um lugar.",
    "Not every beginning needs a plan. Sometimes it just needs a place."
  ],
  ["← Voltar para entrar", "← Back to sign in"],
  ["UMA BASE. A SUA IDENTIDADE.", "ONE FOUNDATION. YOUR IDENTITY."],
  ["Componentes", "Components"],
  ["Explore os detalhes. Crie do seu jeito.", "Explore the details. Make it yours."],
  ["EM CONTEXTO", "IN CONTEXT"],
  ["Componentes em ação.", "Components in action."],
  ["Movimento", "Motion"],
  ["Explorar Reveal", "Explore Reveal"],
  ["Cada entrada conta.", "Every entrance counts."],
  ["Movimento que faz parte da experiência.", "Motion belongs in the experience."],
  ["Explorar Reveal ↗", "Explore Reveal ↗"],
  ["Feito com Mavis UI.", "Made with Mavis UI."],
  ["NATIVO + WEB", "NATIVE + WEB"],
  ["← Componentes", "← Components"],
  ["EXPERIMENTE", "TRY IT"],
  ["Componente não encontrado.", "Component not found."],
  ["Vá um pouco além.", "Go a little further."],
  ["Uma história que acompanha você.", "A story that moves with you."],
  ["Abrir notas de campo", "Open field notes"],
  ["A ESTRADA ABERTA", "THE OPEN ROAD"],
  ["Encontre seu caminho.", "Find your own way."],
  ["NOTAS DE CAMPO / 001", "FIELD NOTES / 001"],
  ["Pronto para um novo ponto de vista.", "Ready for a fresh perspective."],
  ["Um texto de carregamento maior…", "A longer loading label…"],
  ["Alterar durante a pressão", "Change while held"],
  ["Mudar tipografia", "Change type"],
  ["Liberar posição", "Release position"],
  ["Atualizar cena", "Refresh scene"],
  ["ativações", "activations"],
  ["/ UM PEQUENO LEMBRETE", "/ A SMALL REMINDER"],
  [
    "A melhor parte de uma viagem raramente segue uma linha reta. Vá devagar, olhe ao redor e abra espaço para o que você não esperava encontrar.",
    "The best part of a journey rarely follows a straight line. Slow down, look around, and make space for the things you did not expect to find."
  ],
  ["UM TEMPO PARA VOCÊ", "A MOMENT FOR YOU"],
  ["Seu momento.", "Your moment."],
  ["Uma pausa. Uma coisa de cada vez.", "A pause. One thing at a time."],
  ["Escolha o ambiente", "Choose an atmosphere"],
  ["Sua sessão", "Your session"],
  ["Duração da sessão", "Session duration"],
  [
    "Uma demonstração de preferências. Nenhum áudio será reproduzido.",
    "A preferences preview. No audio will play."
  ],
  ["Preparando…", "Preparing…"],
  ["Preparar sessão", "Prepare session"],
  ["Sessão pronta:", "Session ready:"],
  ["Junte boas ideias.", "Bring good ideas together."],
  ["Um dia, um lugar, algo para compartilhar.", "A day, a place, something to share."],
  ["ENCONTROS", "GATHERINGS"],
  ["NOVAS IDEIAS", "NEW IDEAS"],
  ["O PRÓXIMO DESTINO", "THE NEXT DESTINATION"],
  ["Perto de uma boa ideia.", "Close to a good idea."],
  ["Encontre o lugar do próximo encontro.", "Find a place for your next gathering."],
  [
    "Demonstração local. Os dados e arquivos ficam neste dispositivo.",
    "Local preview. Data and files stay on this device."
  ],
  ["CENTRAL DE AJUDA", "HELP CENTER"],
  ["Um atalho para continuar.", "A shortcut to keep going."],
  [
    "As respostas de que você precisa, com espaço para o próximo passo.",
    "The answers you need, with room for your next step."
  ],
  ["FEITO PARA FACILITAR", "MADE TO HELP"],
  ["Menos dúvidas. Mais possibilidades.", "Fewer questions. More possibilities."],
  ["Vamos por partes.", "One thing at a time."],
  ["Escolha um assunto para começar.", "Choose a topic to begin."],
  ["Assunto da ajuda", "Help topic"],
  ["Perguntas frequentes", "Frequently asked questions"],
  ["Respostas sobre o assunto", "Answers about this topic"],
  ["Explorar perfil ↗", "Explore profile ↗"],
  ["Faltou alguma resposta?", "Still looking for an answer?"],
  ["Uma boa conversa começa com uma pergunta.", "A good conversation starts with a question."],
  ["Quero conversar", "Let’s talk"],
  ["Este é um espaço de demonstração.", "This is a preview."],
  [
    "Nenhuma mensagem foi enviada. Em um app real, esta ação pode abrir o canal de atendimento escolhido pelo produto.",
    "No message was sent. In a real app, this action can open the product’s chosen support channel."
  ],
  ["Fechar informação de atendimento", "Close support information"],
  ["13 / IDENTIDADE", "13 / IDENTITY"],
  ["Seu lugar na tela.", "Your place on the screen."],
  ["Um pequeno detalhe que diz muito sobre você.", "A small detail that says a lot about you."],
  ["Experimente no aplicativo", "Try it in the app"],
  [
    "A prévia Web mostra as opções. A troca do ícone da tela inicial está disponível no catálogo iOS e Android.",
    "The Web preview shows the choices. Home-screen icon switching is available in the iOS and Android catalog."
  ],
  ["Alterando…", "Changing…"],
  ["Não foi desta vez", "Not this time"],
  [
    "Os três ícones já fazem parte deste aplicativo. O sistema pode pedir confirmação e levar alguns instantes para atualizar a tela inicial.",
    "All three icons are already bundled with this app. The system may ask for confirmation and take a moment to update the home screen."
  ],
  ["Restaurar Mavis", "Restore Mavis"],
  ["Feito para se mover.", "Made to move."],
  ["Uma ideia. Três lugares para chegar.", "One idea. Three places to land."],
  ["Notas de campo", "Field notes"],
  ["NOTAS DE CAMPO", "FIELD NOTES"],
  ["Cultive a curiosidade.", "Stay curious."],
  ["Um espaço para recomeçar.", "A little room to begin again."],
  ["Esquerda", "Left"],
  ["Centro", "Center"],
  ["Direita", "Right"],
  ["ativações · base", "activations · base"],
  ["Mudar destino da spring", "Retarget spring"],
  ["Mudar destino durante a pressão", "Retarget while held"],
  ["Abrir notas", "Open notes"],
  ["Uma nota para guardar", "A note to keep"],
  ["Fechar notas", "Close notes"],
  ["Coisas boas pedem um pouco de movimento.", "Good things take a little motion."],
  [
    "Arraste a alça ou use o botão para fechar. Seu lugar continua aqui.",
    "Pull the handle to close, or use the close button. Your place stays here."
  ],
  ["Sua nota", "Your note"],
  ["Algo que vale lembrar", "Something worth remembering"],
  ["Guardar esta ideia", "Keep this thought"],
  ["MAVIS / BIBLIOTECA", "MAVIS / LIBRARY"],
  ["Boas ideias. Por perto.", "Good ideas. Close by."],
  [
    "Um lugar para alimentar a curiosidade. Comece pelo que move você.",
    "A place to feed your curiosity. Start with what moves you."
  ],
  ["Atualizar coleção", "Refresh collection"],
  ["Biblioteca", "Library"],
  ["Seus assuntos", "Your topics"],
  ["Todos os assuntos", "All topics"],
  ["Buscar leituras", "Find reads"],
  ["Uma ideia, uma palavra…", "An idea, a word…"],
  ["de 3", "of 3"],
  ["Buscando novas leituras…", "Finding new reads…"],
  ["Explorar leituras", "Explore reads"],
  [
    "Coleção demonstrativa, com carregamento simulado. Os filtros e salvos são locais e reiniciam ao sair da tela.",
    "A demo collection with simulated loading. Filters and saved reads are local and reset when you leave this screen."
  ],
  ["SEU PERFIL", "YOUR PROFILE"],
  ["Do seu jeito.", "Your own way."],
  ["Um pequeno espaço para mostrar quem você é.", "A small space to show who you are."],
  ["Criativo por natureza", "Creative by nature"],
  ["Seus detalhes", "Your details"],
  ["Nome completo", "Full name"],
  ["E-mail", "Email"],
  ["Este endereço não aparece no seu perfil.", "This address is not shown on your profile."],
  ["Seu universo", "Your world"],
  ["Escolha um interesse", "Choose an interest"],
  ["O ponto de partida para as suas descobertas.", "A starting point for your discoveries."],
  ["Fechar", "Close"],
  ["Nenhum interesse disponível", "No interests available"],
  ["Sobre você", "About you"],
  ["O que move você?", "What moves you?"],
  ["No seu ritmo", "At your pace"],
  ["Notificações", "Notifications"],
  ["Novidades das pessoas que você acompanha.", "Updates from the people you follow."],
  ["Resumo semanal por e-mail", "Weekly email digest"],
  ["Uma seleção para ler com calma.", "A selection to enjoy at your own pace."],
  ["Salvar alterações", "Save changes"],
  ["Descartar alterações", "Discard changes"],
  [
    "Demonstração local. Os dados são reiniciados ao sair da tela.",
    "Local preview. Data resets when you leave this screen."
  ],
  ["Descartar suas alterações?", "Discard your changes?"],
  [
    "Seu perfil voltará à última versão salva nesta demonstração.",
    "Your profile will return to its last saved version in this preview."
  ],
  ["Fechar aviso", "Close notice"],
  ["DO DETALHE AO TODO", "FROM DETAIL TO WHOLE"],
  ["Os componentes encontram seu contexto.", "Components find their context."],
  ["Um novo ponto de vista.", "A new point of view."],
  [
    "A tela acompanha a leitura, o tamanho e cada novo detalhe.",
    "The screen follows the reading, the size and each new detail."
  ],
  ["Explorar Field Guide ↗", "Explore Field Guide ↗"],
  ["Fique mais um pouco.", "Stay a little longer."],
  [
    "Uma noite de arte, novas perspectivas e encontros.",
    "An evening of art, new perspectives and encounters."
  ],
  ["Conhecer Afterglow ↗", "Meet Afterglow ↗"],
  ["Checagem de profundidade", "Depth check"],
  ["Trajetórias, profundidade e sombras", "Paths, depth and shadows"],
  ["Por uma trajetória", "Along a path"],
  ["Aguardando na partida", "Waiting at the start"],
  ["A caminho", "On the way"],
  ["Entregue", "Delivered"],
  ["Parou no caminho", "Stopped on the way"],
  ["Fica dentro de", "Stays inside"],
  ["Enviar", "Send"],
  ["Trazer de volta", "Bring back"],
  ["Segurar na metade", "Hold halfway"],
  ["Parado na metade", "Held halfway"],
  ["Virar para o outro lado", "Turn the other way"],
  ["Trajetória com x", "Path with x"],
  ["Em torno de um eixo", "Around an axis"],
  ["Um cartão com profundidade", "A card with depth"],
  ["A caixa em volta é dona da perspectiva.", "The box around it owns the perspective."],
  ["Nivelar", "Level"],
  ["Inclinar", "Tilt"],
  ["Com sombra", "With a shadow"],
  ["Um cartão que se eleva", "A card that lifts"],
  ["Um vizinho que troca de lugar.", "A neighbour that trades places."],
  ["Trocar de lugar", "Trade places"],
  ["Conferindo a sombra", "Checking the shadow"],
  ["A sombra acompanha o cartão.", "The shadow follows the card."],
  ["A sombra fica como o tema desenhou.", "The shadow stays as the theme drew it."],
  ["Baixar", "Lower"],
  ["Elevar", "Lift"],
  ["Desmontar", "Unmount"],
  ["Montar", "Mount"],
  ["Boas histórias começam com um encontro.", "Good stories start with a gathering."],
  [
    "Uma data, um lugar e os detalhes que importam.",
    "A date, a place and the details that matter."
  ],
  ["Preparar um encontro ↗", "Plan a gathering ↗"],
  ["01 / CONTROLES DE VEÍCULO", "01 / VEHICLE CONTROLS"],
  ["Quilômetros de possibilidades.", "Kilometers of possibility."],
  ["SEU ESPAÇO", "YOUR SPACE"],
  [
    "Clima, bateria e ações rápidas. Duas telas, uma experiência.",
    "Climate, battery and quick actions. Two screens, one experience."
  ],
  ["Explorar veículo ↗", "Explore vehicle ↗"],
  ["02 / SESSÃO DE FOCO", "02 / FOCUS SESSION"],
  ["Encontre seu ritmo.", "Find your rhythm."],
  [
    "Escolha um ambiente e reserve um momento para você.",
    "Choose an atmosphere and make a moment for yourself."
  ],
  ["Explorar foco ↗", "Explore focus ↗"],
  ["03 / PERFIL", "03 / PROFILE"],
  [
    "Sua identidade em cada detalhe. Edite, veja e salve.",
    "Your identity in every detail. Edit, preview and save."
  ],
  ["04 / EQUIPE", "04 / TEAM"],
  ["Juntos, vamos mais longe.", "Together, we go further."],
  [
    "Conheça as pessoas, encontre seu ritmo e guarde os contatos favoritos.",
    "Meet the people, find your rhythm and save your favorite contacts."
  ],
  ["Explorar equipe ↗", "Explore team ↗"],
  ["05 / BIBLIOTECA", "05 / LIBRARY"],
  [
    "Explore seus assuntos e guarde as ideias que ficam.",
    "Explore your topics and keep the ideas that stay with you."
  ],
  ["Explorar biblioteca ↗", "Explore library ↗"],
  ["06 / CENTRAL DE AJUDA", "06 / HELP CENTER"],
  [
    "Escolha um assunto. Encontre a resposta. Siga em frente.",
    "Choose a topic. Find an answer. Keep going."
  ],
  ["Explorar ajuda ↗", "Explore help ↗"],
  ["Menos pressa. Mais presença.", "Less hurry. More presence."],
  [
    "Uma edição para ler com calma. Tipos, cores e pequenos detalhes.",
    "An edition to enjoy slowly. Type, color and small details."
  ],
  ["Explorar Atelier ↗", "Explore Atelier ↗"],
  ["Um espaço para começar.", "A place to begin."],
  [
    "Entre, crie sua conta e leve a conversa para a próxima tela.",
    "Sign in, create your account and take the conversation to the next screen."
  ],
  ["Explorar Morrow ↗", "Explore Morrow ↗"],
  ["Uma ideia em movimento.", "An idea in motion."],
  [
    "Arraste, solte e pegue de novo. Uma mesma animação na Web e no app.",
    "Drag, release and pick it up again. The same animation on Web and in the app."
  ],
  ["Explorar Kinetic ↗", "Explore Kinetic ↗"],
  ["GENTE QUE FAZ ACONTECER", "PEOPLE WHO MAKE IT HAPPEN"],
  ["Quatro perspectivas. Uma vontade de criar.", "Four perspectives. One desire to create."],
  ["Estúdio independente", "Independent studio"],
  ["Boas pessoas. Grandes ideias.", "Good people. Great ideas."],
  ["Pessoas na equipe", "People on the team"],
  ["Contatos favoritos", "Favorite contacts"],
  ["Pessoas da equipe", "Team members"],
  [
    "Pessoas fictícias, conexões possíveis. Os favoritos ficam só nesta demonstração.",
    "Fictional people, possible connections. Favorites stay in this preview only."
  ],
  ["SHOWCASE / VEÍCULO", "SHOWCASE / VEHICLE"],
  ["O dia é seu.", "The day is yours."],
  ["Tudo pronto para a próxima partida.", "Ready for your next departure."],
  ["km de autonomia", "km of range"],
  ["Bateria em 82 por cento", "Battery at 82 percent"],
  ["BATERIA · 82%", "BATTERY · 82%"],
  ["Em boa companhia.", "In good company."],
  ["Na sua temperatura.", "At your temperature."],
  ["Temperatura da cabine", "Cabin temperature"],
  ["Preferências de carregamento", "Charging preferences"],
  ["Carga ideal", "Your ideal charge"],
  ["Defina o limite para a próxima recarga.", "Set the limit for your next charge."],
  ["Limite de carregamento", "Charging limit"],
  ["Meu veículo ↗", "My vehicle ↗"],
  ["· Demonstração", "· Preview"],
  ["← Veículo", "← Vehicle"],
  ["SEM PRESSA. SEM RUÍDO.", "NO HURRY. NO NOISE."],
  ["Seu próximo caminho.", "Your next path."],
  ["Uma experiência feita para acompanhar você.", "An experience made to follow you."],
  ["Visão geral", "Overview"],
  ["Autonomia", "Range"],
  ["Bateria", "Battery"],
  ["Próxima revisão", "Next service"],
  ["Em dia", "Up to date"],
  ["Sincronizando…", "Syncing…"],
  ["Atualização indisponível", "Update unavailable"],
  ["Dados de demonstração. Nenhum veículo está conectado.", "Demo data. No vehicle is connected."],
  ["UM POUCO DE ESPAÇO PARA VOCÊ", "A LITTLE SPACE FOR YOU"],
  ["Menos pressa.", "Less hurry."],
  ["Mais presença.", "More presence."],
  [
    "Histórias, ideias e pequenos rituais para olhar o cotidiano com mais atenção.",
    "Stories, ideas and small rituals for seeing everyday life with fresh attention."
  ],
  ["Conheça a edição", "Discover the edition"],
  ["Aos domingos. No seu tempo.", "On Sundays. At your pace."],
  ["CADERNO 01", "NOTEBOOK 01"],
  ["O PRAZER DAS PEQUENAS COISAS", "THE PLEASURE OF SMALL THINGS"],
  ["O que fica quando a gente desacelera?", "What stays when we slow down?"],
  [
    "Uma conversa sobre tempo, escolha e a beleza de estar aqui.",
    "A conversation about time, choice and the beauty of being here."
  ],
  ["Abrir o caderno", "Open the notebook"],
  ["UMA CARTA, NÃO MAIS RUÍDO", "A LETTER, NOT MORE NOISE"],
  ["Um encontro com boas ideias.", "A meeting with good ideas."],
  ["Seu e-mail", "Your email"],
  ["Uma carta por semana. Sem pressa, sem excessos.", "One letter a week. No hurry, no excess."],
  ["PARA LEVAR COM VOCÊ", "TAKE IT WITH YOU"],
  ["“A vida acontece", "“Life happens"],
  ["nos intervalos.", "in the pauses."],
  ["Notas de uma manhã sem despertador.", "Notes from a morning without an alarm."],
  ["Nesta edição", "In this edition"],
  ["Fechar edição", "Close edition"],
  ["Uma pausa", "A welcome"],
  ["bem-vinda.", "pause."],
  [
    "Três histórias sobre o tempo que escolhemos guardar.",
    "Three stories about the time we choose to keep."
  ],
  [
    "01 · Um café sem tela. 02 · A caminhada mais longa. 03 · Uma carta escrita à mão.",
    "01 · A coffee without a screen. 02 · The longer walk. 03 · A handwritten letter."
  ],
  ["Explorar a edição", "Explore the edition"],
  ["Voltar à edição", "Back to the edition"],
  ["Um lugar na sua semana", "A place in your week"],
  [
    "Podemos guardar este e-mail para a nossa carta de domingo?",
    "May we keep this email for our Sunday letter?"
  ],
  ["Escolha o ícone que acompanha você.", "Choose the icon that follows you."],
  ["Explorar identidade ↗", "Explore identity ↗"],
  ["Em uso", "In use"],
  ["Escolher ícone", "Choose icon"],
  ["Confira os ícones configurados no aplicativo.", "Check the app’s configured icons."],
  [
    "O sistema não alterou o ícone. Você pode tentar novamente.",
    "The system did not change the icon. You can try again."
  ],
  ["Pronto", "Ready"],
  ["Em movimento", "Moving"],
  ["PRONTA PARA IR", "READY TO GO"],
  ["PREPARANDO", "PREPARING"],
  ["BAIXANDO", "DOWNLOADING"],
  ["CONCLUÍDO", "COMPLETE"],
  ["INTERROMPIDO", "INTERRUPTED"],
  ["CANCELADO", "CANCELLED"],
  ["Ocultar senha", "Hide password"],
  ["Mostrar senha", "Show password"],
  [
    "Informe um e-mail e uma senha para experimentar.",
    "Enter an email and a password to try the preview."
  ],
  ["Um layout que acompanha seu espaço.", "A layout that adapts to your space."],
  ["O próximo passo, com direção.", "The next step, with a clear direction."],
  ["Um dia escolhido com cuidado.", "A day chosen with care."],
  ["Do primeiro ao último dia.", "From the first day to the last."],
  ["Encontre a escolha certa.", "Find the right choice."],
  ["Documentos prontos para seguir.", "Documents ready for the next step."],
  ["Campos que fazem sentido juntos.", "Fields that make sense together."],
  ["Cada detalhe no seu lugar.", "Every detail in its place."],
  ["Um encontro, passo a passo.", "A gathering, one step at a time."],
  ["Mais destinos para descobrir.", "More destinations to discover."],
  ["Escolhas que acompanham sua curiosidade.", "Choices that follow your curiosity."],
  ["Todo começo merece um convite.", "Every beginning deserves an invitation."],
  ["Uma pergunta abre caminhos.", "A question opens new paths."],
  ["Uma escolha muda o ponto de vista.", "A choice changes your perspective."],
  ["Cada etapa fica mais clara.", "Each step becomes clearer."],
  ["A mensagem certa, no contexto.", "The right message, in context."],
  ["Cada linha encontra seu lugar.", "Every row finds its place."],
  ["Uma pausa entre ideias.", "A pause between ideas."],
  ["Uma identidade que permanece.", "An identity that stays with you."],
  ["Pequenos sinais, contexto imediato.", "Small signs, immediate context."],
  ["O conteúdo começa a tomar forma.", "Content begins to take shape."],
  ["Um espaço, várias perspectivas.", "One space, several perspectives."],
  ["Uma pausa para decidir, com clareza.", "A moment to decide, with clarity."],
  ["No momento certo, sem interromper.", "At the right moment, without interruption."],
  [
    "Uma lista de possibilidades. Um campo no formulário.",
    "A list of possibilities. A field in your form."
  ],
  ["Uma escolha, no seu ritmo.", "A choice, at your own pace."],
  [
    "Texto, estados e detalhes que fazem um formulário.",
    "Text, states and details that make a form."
  ],
  ["Ações, variações e estados de interação.", "Actions, variants and interaction states."],
  ["Escolhas independentes, em todos os estados.", "Independent choices, in every state."],
  ["Preferências que mudam com um toque.", "Preferences that change with a tap."],
  ["Escolha valores com passos inteiros ou decimais.", "Choose values in whole or decimal steps."],
  ["Uma superfície para organizar conteúdo relacionado.", "A surface for related content."],
  ["Tipografia, hierarquia e cores do tema.", "Typography, hierarchy and theme colors."],
  [
    "Símbolos nítidos que acompanham o texto e o tema.",
    "Crisp symbols that follow text and theme."
  ],
  [
    "Composição horizontal com espaço entre os filhos.",
    "Horizontal composition with space between children."
  ],
  ["Conteúdo vertical com alinhamento consistente.", "Vertical content with consistent alignment."],
  ["Camadas e elementos sobrepostos.", "Layers and overlapping elements."],
  [
    "A superfície de uma página, com rolagem opcional.",
    "The surface of a page, with optional scrolling."
  ],
  [
    "Conteúdo e ações em uma camada acima da tela.",
    "Content and actions above the current screen."
  ],
  ["Entrada e saída de conteúdo com movimento.", "Content that enters and leaves with motion."],
  ["Essenciais", "Essentials"],
  ["Formulários e jornadas", "Forms and journeys"],
  ["Composição", "Composition"],
  ["Movimento", "Motion"],
  ["Design de interfaces", "Interface design"],
  ["Desenvolvimento", "Development"],
  ["Produto e pesquisa", "Product and research"],
  ["Entrar", "Sign in"],
  ["Criar conta", "Create account"],
  ["Seu próximo capítulo começa aqui.", "Your next chapter starts here."],
  ["Tudo pronto.", "You’re all set."],
  [
    "Demonstração concluída. Nenhum e-mail foi enviado.",
    "Recovery preview complete. No email was sent."
  ],
  ["Um pouco de impulso.", "A little momentum."],
  ["Crie algo que importa para você.", "Make something that matters to you."],
  [
    "Uma paisagem que muda. O mesmo ponto de vista.",
    "A changing landscape. The same point of view."
  ],
  ["Role para explorar", "Scroll to explore"],
  ["Liberado", "Released"],
  [
    "Olhe de perto. Cada pequeno detalhe muda a forma da história, sem perder seu lugar.",
    "Look closer. Every small detail changes the shape of the story, without losing its place."
  ],
  ["Silêncio", "Silence"],
  ["Espaço para uma coisa de cada vez.", "Space for one thing at a time."],
  ["Chuva", "Rain"],
  ["Um ritmo constante para acompanhar você.", "A steady rhythm to keep you company."],
  ["Conta", "Account"],
  ["Planos", "Plans"],
  ["Como deixo o perfil com a minha cara?", "How do I make my profile feel like me?"],
  [
    "Comece pelo nome e pela foto. No Showcase de perfil, você pode experimentar as edições e ver o resultado antes de salvar.",
    "Start with your name and photo. In the profile Showcase, you can try edits and see the result before saving."
  ],
  ["Minhas preferências ficam salvas?", "Are my preferences saved?"],
  [
    "Nesta demonstração, as escolhas ficam apenas na memória da tela. Um app real decide como salvar e sincronizar essas preferências.",
    "In this demo, choices stay in screen memory. A real app decides how to save and sync those preferences."
  ],
  ["Quem pode ver meus dados?", "Who can see my data?"],
  [
    "Esta central não envia informações a um servidor. Em um produto real, os controles de privacidade e a política de dados pertencem ao app.",
    "This help center sends no information to a server. In a real product, privacy controls and data policies belong to the app."
  ],
  ["Posso experimentar antes de escolher?", "Can I try it before choosing?"],
  [
    "Pode explorar todos os exemplos do catálogo. Não há plano, assinatura ou cobrança nesta demonstração.",
    "You can explore every catalog example. This demo has no plans, subscriptions or charges."
  ],
  ["E se minhas necessidades mudarem?", "What if my needs change?"],
  [
    "Uma boa experiência permite revisar uma escolha com clareza. O app deve explicar o novo valor e pedir sua confirmação antes de alterar uma assinatura.",
    "A good experience makes it easy to revisit a choice. The app should explain the new price and ask for confirmation before changing a subscription."
  ],
  ["Onde encontro os comprovantes?", "Where can I find my receipts?"],
  [
    "Em um app com pagamentos, os comprovantes precisam estar próximos do histórico de cobranças. Aqui, usamos essa pergunta apenas para demonstrar a composição.",
    "In an app with payments, receipts should be close to the billing history. Here, this question demonstrates the component composition."
  ],
  ["Como alterno entre claro e escuro?", "How do I switch between light and dark?"],
  [
    "Use a troca de tema no topo. O controle, as perguntas e os avisos acompanham a mesma paleta, sem perder o estado da tela.",
    "Use the theme switch at the top. The control, questions and notices follow the same palette without losing screen state."
  ],
  ["Preciso estar conectado?", "Do I need an internet connection?"],
  [
    "Depois de carregada, esta demonstração funciona com dados locais. Isso não implementa cache offline: em um produto, essa política é definida pelo app.",
    "Once loaded, this demo uses local data. This does not implement offline caching: that policy belongs to the app."
  ],
  ["Posso usar em mais de um dispositivo?", "Can I use more than one device?"],
  [
    "A mesma tela Mavis pode ser renderizada no NativeScript e na Web. Conta, autenticação e sincronização entre dispositivos continuam sob responsabilidade do app.",
    "The same Mavis screen can render in NativeScript and on the Web. Accounts, authentication and device synchronization remain the app’s responsibility."
  ],
  ["Arraste. Segure. Solte.", "Drag. Catch. Let go."],
  ["Segure o card · a escala muda em um segundo", "Hold the card · scale changes in one second"],
  ["Uma nova escala. O mesmo press.", "A new scale. The same press."],
  ["Produto", "Product"],
  ["O espaço também fala.", "Space has something to say."],
  [
    "Ritmo e respiro em interfaces que convidam a ficar.",
    "Rhythm and breathing room in interfaces that invite you to stay."
  ],
  ["Pequenos detalhes. Grande diferença.", "Small details. A big difference."],
  [
    "Estados e interações que tornam um componente completo.",
    "States and interactions that make a component complete."
  ],
  ["Antes da próxima tela.", "Before the next screen."],
  [
    "Encontre a pergunta certa antes de desenhar a resposta.",
    "Find the right question before designing the answer."
  ],
  ["Explorar", "Explore"],
  ["Ideias que ganham forma.", "Ideas taking shape."],
  ["Fotografia", "Photography"],
  ["Histórias contadas pela luz.", "Stories told through light."],
  ["Arquitetura", "Architecture"],
  ["Lugares para viver melhor.", "Better places to live."],
  ["Cinema", "Film"],
  ["Disponível em breve.", "Coming soon."],
  ["Conte para nós o seu nome.", "Tell us your name."],
  ["Use um e-mail como voce@exemplo.com.", "Use an email such as you@example.com."],
  ["Tudo com a sua cara.", "Made your own."],
  ["Perfil salvo nesta demonstração.", "Profile saved in this demo."],
  [
    "Dá forma às ideias e cuida dos pequenos detalhes.",
    "Shapes ideas and takes care of the small details."
  ],
  ["Engenharia", "Engineering"],
  [
    "Transforma boas ideias em experiências que funcionam.",
    "Turns good ideas into experiences that work."
  ],
  ["Conecta pessoas, necessidades e próximos passos.", "Connects people, needs and next steps."],
  ["Encontra o ritmo certo para cada interação.", "Finds the right rhythm for every interaction."],
  ["disponível", "available"],
  ["em foco", "focused"],
  [", favorito", ", favorite"],
  ["Seu lugar está guardado.", "Your place is saved."],
  ["Uma boa leitura chega no domingo.", "A good read arrives on Sunday."],
  ["Salvos", "Saved"],
  ["Boas-vindas,", "Welcome,"],
  ["Todas (4)", "All (4)"],
  ["Disponíveis (3)", "Available (3)"],
  ["Seul", "Seoul"],
  ["Lisboa", "Lisbon"],
  ["favorito", "favorite"],
  ["de 3 selecionados", "of 3 selected"],
  ["Algumas palavras bastam.", "A few words are enough."],
  ["Primeira luz · 18:30", "First light · 18:30"],
  ["Depois do expediente · 20:30", "After hours · 20:30"],
  ["minutos", "minutes"],
  ["Preparando coleção", "Preparing collection"],
  ["contexto", "context"],
  ["tema / transparente", "theme / transparent"],
  ["não definido", "not set"],
  ["nenhum", "none"],
  ["nenhuma", "none"],
  ["obrigatório", "required"],
  ["omitido", "omitted"],
  ["omitidos", "omitted"],
  ["cor do tema", "theme color"],
  ["Espaço interno. Card usa lg como padrão.", "Inner spacing. Card defaults to lg."],
  [
    "Sobrescrevem o espaçamento horizontal e vertical.",
    "Override horizontal and vertical spacing."
  ],
  ["Arredondamento dos cantos. Card usa lg.", "Corner rounding. Card uses lg."],
  ["Distribui o espaço disponível entre os filhos.", "Distributes available space among children."],
  [
    "Por padrão, 1 em Row e 0 em Column. Controla quanto o filho pode encolher.",
    "Defaults to 1 in Row and 0 in Column. Controls how much a child can shrink."
  ],
  [
    "Dimensões explícitas. Números usam DIP no nativo e px na Web.",
    "Explicit dimensions. Numbers use native DIPs and Web pixels."
  ],
  [
    "Cor da superfície. Prefira valores do tema para acompanhar claro e escuro.",
    "Surface color. Prefer theme values to follow light and dark appearance."
  ],
  ["Cada detalhe. No seu tempo.", "Every detail. In time."],
  ["Explorar Tempo ↗", "Explore Tempo ↗"],
  ["Um espaço para se mover.", "A little room to move."],
  ["Encontre seu ritmo.", "Find your rhythm."],
  ["Tudo no seu lugar.", "Everything in its place."],
  ["Uma chance de tentar de novo.", "A chance to try again."],
  ["Uma ideia começa a ganhar forma.", "Something is taking shape."],
  ["Pausar", "Pause"],
  ["Continuar", "Resume"],
  ["Parar", "Stop"],
  ["Remover", "Remove"],
  ["Restaurar", "Restore"]
];
const normalize = (text2) => text2.replace(/\s+/g, " ").trim();
const translations = /* @__PURE__ */ new Map();
for (const pair of messages) for (const phrase of pair) translations.set(normalize(phrase), pair);
function translate(value, language) {
  var _a, _b;
  if (typeof value !== "string") return value;
  const pair = translations.get(normalize(value));
  return pair ? `${((_a = value.match(/^\s*/)) == null ? void 0 : _a[0]) ?? ""}${pair[language === "pt" ? 0 : 1].trim()}${((_b = value.match(/\s*$/)) == null ? void 0 : _b[0]) ?? ""}` : value;
}
function createCatalogLocale(initial = "pt") {
  const locale = ref(initial);
  const t = (text2) => translate(text2, locale.value);
  return {
    locale,
    t,
    choices(items) {
      return items.map(
        (item) => Object.fromEntries(
          Object.entries(item).map(([key, value]) => [
            key,
            ["label", "helperText", "title", "answer"].includes(key) ? t(value) : value
          ])
        )
      );
    },
    setLanguage(value) {
      locale.value = value;
    }
  };
}
const catalogLocaleKey = Symbol("catalog.locale");
function useCatalogLocale(language) {
  const context = inject(catalogLocaleKey, () => createCatalogLocale(), true);
  return context;
}
const _sfc_main$1 = /* @__PURE__ */ defineComponent({
  __name: "ComponentArtwork",
  __ssrInlineRender: true,
  props: {
    id: {}
  },
  setup(__props) {
    const { t } = useCatalogLocale();
    const props = __props;
    const { theme } = useMavisTheme();
    const blue = computed(
      () => [
        "date-range-picker",
        "pagination",
        "form-errors",
        "empty-state",
        "select",
        "radio",
        "slider",
        "text",
        "column",
        "screen",
        "progress",
        "segmented-control"
      ].includes(props.id)
    );
    const color = computed(() => blue.value ? theme.value.colors.accent : theme.value.colors.primary);
    const soft = computed(
      () => blue.value ? theme.value.colors.accentSoft : theme.value.colors.primarySoft
    );
    return (_ctx, _push, _parent, _attrs) => {
      const _component_m_column = resolveComponent("m-column");
      const _component_m_row = resolveComponent("m-row");
      const _component_m_icon = resolveComponent("m-icon");
      const _component_m_box = resolveComponent("m-box");
      const _component_m_text = resolveComponent("m-text");
      const _component_m_progress = resolveComponent("m-progress");
      const _component_m_avatar = resolveComponent("m-avatar");
      const _component_m_separator = resolveComponent("m-separator");
      const _component_m_badge = resolveComponent("m-badge");
      const _component_m_skeleton = resolveComponent("m-skeleton");
      _push(ssrRenderComponent(_component_m_column, mergeProps({
        height: 132,
        padding: "sm",
        radius: "md",
        align: "stretch",
        justify: "center",
        backgroundColor: soft.value,
        accessibilityHidden: true
      }, _attrs), {
        default: withCtx((_, _push2, _parent2, _scopeId) => {
          if (_push2) {
            if (["data-table", "carousel", "range-slider", "calendar", "rating", "tree-view"].includes(__props.id)) {
              _push2(ssrRenderComponent(_component_m_row, {
                gap: "md",
                padding: "md",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_icon, {
                      name: __props.id === "data-table" ? "table" : __props.id === "carousel" ? "gallery-horizontal" : __props.id === "range-slider" ? "sliders-horizontal" : __props.id === "calendar" ? "calendar-days" : __props.id === "rating" ? "star" : "folder-tree",
                      size: 28,
                      tone: blue.value ? "accent" : "primary"
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_column, {
                      grow: 1,
                      gap: "sm"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            height: 7,
                            width: "80%",
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            height: 7,
                            width: "55%",
                            radius: "full",
                            backgroundColor: soft.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            height: 7,
                            width: "65%",
                            radius: "full",
                            backgroundColor: soft.value
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              height: 7,
                              width: "80%",
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              height: 7,
                              width: "55%",
                              radius: "full",
                              backgroundColor: soft.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              height: 7,
                              width: "65%",
                              radius: "full",
                              backgroundColor: soft.value
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_icon, {
                        name: __props.id === "data-table" ? "table" : __props.id === "carousel" ? "gallery-horizontal" : __props.id === "range-slider" ? "sliders-horizontal" : __props.id === "calendar" ? "calendar-days" : __props.id === "rating" ? "star" : "folder-tree",
                        size: 28,
                        tone: blue.value ? "accent" : "primary"
                      }, null, 8, ["name", "tone"]),
                      createVNode(_component_m_column, {
                        grow: 1,
                        gap: "sm"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            height: 7,
                            width: "80%",
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            height: 7,
                            width: "55%",
                            radius: "full",
                            backgroundColor: soft.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            height: 7,
                            width: "65%",
                            radius: "full",
                            backgroundColor: soft.value
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (["popover", "menu", "app-bar", "tab-bar", "time-picker", "virtual-list"].includes(__props.id)) {
              _push2(ssrRenderComponent(_component_m_row, {
                gap: "md",
                padding: "md",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_icon, {
                      name: __props.id === "time-picker" ? "clock" : __props.id === "virtual-list" ? "list" : __props.id === "menu" ? "ellipsis" : __props.id === "popover" ? "message-circle" : __props.id === "app-bar" ? "arrow-left" : "compass",
                      size: 32
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_column, {
                      gap: "sm",
                      grow: 1
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(`<!--[-->`);
                          ssrRenderList(3, (n) => {
                            _push4(ssrRenderComponent(_component_m_box, {
                              key: n,
                              height: 6,
                              width: n === 2 ? "70%" : "100%",
                              radius: "full",
                              backgroundColor: color.value
                            }, null, _parent4, _scopeId3));
                          });
                          _push4(`<!--]-->`);
                        } else {
                          return [
                            (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                              return createVNode(_component_m_box, {
                                key: n,
                                height: 6,
                                width: n === 2 ? "70%" : "100%",
                                radius: "full",
                                backgroundColor: color.value
                              }, null, 8, ["width", "backgroundColor"]);
                            }), 64))
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_icon, {
                        name: __props.id === "time-picker" ? "clock" : __props.id === "virtual-list" ? "list" : __props.id === "menu" ? "ellipsis" : __props.id === "popover" ? "message-circle" : __props.id === "app-bar" ? "arrow-left" : "compass",
                        size: 32
                      }, null, 8, ["name"]),
                      createVNode(_component_m_column, {
                        gap: "sm",
                        grow: 1
                      }, {
                        default: withCtx(() => [
                          (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                            return createVNode(_component_m_box, {
                              key: n,
                              height: 6,
                              width: n === 2 ? "70%" : "100%",
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["width", "backgroundColor"]);
                          }), 64))
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (["date-picker", "date-range-picker"].includes(__props.id)) {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                align: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_icon, {
                      name: "calendar",
                      size: 24,
                      tone: blue.value ? "accent" : "primary"
                    }, null, _parent3, _scopeId2));
                    _push3(`<!--[-->`);
                    ssrRenderList(2, (row) => {
                      _push3(ssrRenderComponent(_component_m_row, {
                        key: row,
                        gap: "xs"
                      }, {
                        default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                          if (_push4) {
                            _push4(`<!--[-->`);
                            ssrRenderList(7, (day) => {
                              _push4(ssrRenderComponent(_component_m_box, {
                                key: day,
                                width: 12,
                                height: 12,
                                radius: "sm",
                                backgroundColor: (__props.id === "date-range-picker" ? day > 2 && day < 6 : day === 4 && row === 2) ? color.value : unref(theme).colors.surface
                              }, null, _parent4, _scopeId3));
                            });
                            _push4(`<!--]-->`);
                          } else {
                            return [
                              (openBlock(), createBlock(Fragment, null, renderList(7, (day) => {
                                return createVNode(_component_m_box, {
                                  key: day,
                                  width: 12,
                                  height: 12,
                                  radius: "sm",
                                  backgroundColor: (__props.id === "date-range-picker" ? day > 2 && day < 6 : day === 4 && row === 2) ? color.value : unref(theme).colors.surface
                                }, null, 8, ["backgroundColor"]);
                              }), 64))
                            ];
                          }
                        }),
                        _: 2
                      }, _parent3, _scopeId2));
                    });
                    _push3(`<!--]-->`);
                  } else {
                    return [
                      createVNode(_component_m_icon, {
                        name: "calendar",
                        size: 24,
                        tone: blue.value ? "accent" : "primary"
                      }, null, 8, ["tone"]),
                      (openBlock(), createBlock(Fragment, null, renderList(2, (row) => {
                        return createVNode(_component_m_row, {
                          key: row,
                          gap: "xs"
                        }, {
                          default: withCtx(() => [
                            (openBlock(), createBlock(Fragment, null, renderList(7, (day) => {
                              return createVNode(_component_m_box, {
                                key: day,
                                width: 12,
                                height: 12,
                                radius: "sm",
                                backgroundColor: (__props.id === "date-range-picker" ? day > 2 && day < 6 : day === 4 && row === 2) ? color.value : unref(theme).colors.surface
                              }, null, 8, ["backgroundColor"]);
                            }), 64))
                          ]),
                          _: 2
                        }, 1024);
                      }), 64))
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "combobox") {
              _push2(ssrRenderComponent(_component_m_column, { gap: "xs" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, {
                      padding: "sm",
                      radius: "md",
                      gap: "sm",
                      backgroundColor: unref(theme).colors.surface
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "search",
                            size: "sm",
                            tone: blue.value ? "accent" : "primary"
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 50,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_icon, {
                              name: "search",
                              size: "sm",
                              tone: blue.value ? "accent" : "primary"
                            }, null, 8, ["tone"]),
                            createVNode(_component_m_box, {
                              width: 50,
                              height: 6,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(`<!--[-->`);
                    ssrRenderList(2, (n) => {
                      _push3(ssrRenderComponent(_component_m_row, {
                        key: n,
                        paddingX: "sm",
                        gap: "sm"
                      }, {
                        default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                          if (_push4) {
                            _push4(ssrRenderComponent(_component_m_box, {
                              width: 7,
                              height: 7,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, _parent4, _scopeId3));
                            _push4(ssrRenderComponent(_component_m_box, {
                              width: n === 1 ? 65 : 45,
                              height: 5,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, _parent4, _scopeId3));
                          } else {
                            return [
                              createVNode(_component_m_box, {
                                width: 7,
                                height: 7,
                                radius: "full",
                                backgroundColor: color.value
                              }, null, 8, ["backgroundColor"]),
                              createVNode(_component_m_box, {
                                width: n === 1 ? 65 : 45,
                                height: 5,
                                radius: "full",
                                backgroundColor: color.value
                              }, null, 8, ["width", "backgroundColor"])
                            ];
                          }
                        }),
                        _: 2
                      }, _parent3, _scopeId2));
                    });
                    _push3(`<!--]-->`);
                  } else {
                    return [
                      createVNode(_component_m_row, {
                        padding: "sm",
                        radius: "md",
                        gap: "sm",
                        backgroundColor: unref(theme).colors.surface
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_icon, {
                            name: "search",
                            size: "sm",
                            tone: blue.value ? "accent" : "primary"
                          }, null, 8, ["tone"]),
                          createVNode(_component_m_box, {
                            width: 50,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      (openBlock(), createBlock(Fragment, null, renderList(2, (n) => {
                        return createVNode(_component_m_row, {
                          key: n,
                          paddingX: "sm",
                          gap: "sm"
                        }, {
                          default: withCtx(() => [
                            createVNode(_component_m_box, {
                              width: 7,
                              height: 7,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              width: n === 1 ? 65 : 45,
                              height: 5,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["width", "backgroundColor"])
                          ]),
                          _: 2
                        }, 1024);
                      }), 64))
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "file-picker") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                align: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_icon, {
                      name: "file-text",
                      size: 36,
                      tone: blue.value ? "accent" : "primary"
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, { gap: "xs" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 54,
                            height: 5,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 18,
                            height: 5,
                            radius: "full",
                            backgroundColor: unref(theme).colors.surface
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 54,
                              height: 5,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              width: 18,
                              height: 5,
                              radius: "full",
                              backgroundColor: unref(theme).colors.surface
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_icon, {
                        name: "file-text",
                        size: 36,
                        tone: blue.value ? "accent" : "primary"
                      }, null, 8, ["tone"]),
                      createVNode(_component_m_row, { gap: "xs" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 54,
                            height: 5,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            width: 18,
                            height: 5,
                            radius: "full",
                            backgroundColor: unref(theme).colors.surface
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (["form-group", "form-errors"].includes(__props.id)) {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                padding: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_text, {
                      variant: "caption",
                      tone: blue.value ? "accent" : "primary"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(`${ssrInterpolate(unref(t)(__props.id === "form-errors" ? "↗ Revisar" : "Seu encontro"))}`);
                        } else {
                          return [
                            createTextVNode(toDisplayString(unref(t)(__props.id === "form-errors" ? "↗ Revisar" : "Seu encontro")), 1)
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(`<!--[-->`);
                    ssrRenderList(2, (n) => {
                      _push3(ssrRenderComponent(_component_m_box, {
                        key: n,
                        height: 15,
                        radius: "sm",
                        backgroundColor: soft.value
                      }, null, _parent3, _scopeId2));
                    });
                    _push3(`<!--]-->`);
                  } else {
                    return [
                      createVNode(_component_m_text, {
                        variant: "caption",
                        tone: blue.value ? "accent" : "primary"
                      }, {
                        default: withCtx(() => [
                          createTextVNode(toDisplayString(unref(t)(__props.id === "form-errors" ? "↗ Revisar" : "Seu encontro")), 1)
                        ]),
                        _: 1
                      }, 8, ["tone"]),
                      (openBlock(), createBlock(Fragment, null, renderList(2, (n) => {
                        return createVNode(_component_m_box, {
                          key: n,
                          height: 15,
                          radius: "sm",
                          backgroundColor: soft.value
                        }, null, 8, ["backgroundColor"]);
                      }), 64))
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (["steps", "pagination"].includes(__props.id)) {
              _push2(ssrRenderComponent(_component_m_row, {
                gap: "sm",
                justify: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(`<!--[-->`);
                    ssrRenderList(3, (n) => {
                      _push3(ssrRenderComponent(_component_m_column, {
                        key: n,
                        width: 28,
                        height: 28,
                        radius: "full",
                        align: "center",
                        justify: "center",
                        backgroundColor: n === 2 ? color.value : unref(theme).colors.surface
                      }, {
                        default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                          if (_push4) {
                            _push4(ssrRenderComponent(_component_m_text, {
                              variant: "caption",
                              tone: n === 2 ? "onPrimary" : blue.value ? "accent" : "primary"
                            }, {
                              default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                                if (_push5) {
                                  _push5(`${ssrInterpolate(unref(t)(n))}`);
                                } else {
                                  return [
                                    createTextVNode(toDisplayString(unref(t)(n)), 1)
                                  ];
                                }
                              }),
                              _: 2
                            }, _parent4, _scopeId3));
                          } else {
                            return [
                              createVNode(_component_m_text, {
                                variant: "caption",
                                tone: n === 2 ? "onPrimary" : blue.value ? "accent" : "primary"
                              }, {
                                default: withCtx(() => [
                                  createTextVNode(toDisplayString(unref(t)(n)), 1)
                                ]),
                                _: 2
                              }, 1032, ["tone"])
                            ];
                          }
                        }),
                        _: 2
                      }, _parent3, _scopeId2));
                    });
                    _push3(`<!--]-->`);
                  } else {
                    return [
                      (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                        return createVNode(_component_m_column, {
                          key: n,
                          width: 28,
                          height: 28,
                          radius: "full",
                          align: "center",
                          justify: "center",
                          backgroundColor: n === 2 ? color.value : unref(theme).colors.surface
                        }, {
                          default: withCtx(() => [
                            createVNode(_component_m_text, {
                              variant: "caption",
                              tone: n === 2 ? "onPrimary" : blue.value ? "accent" : "primary"
                            }, {
                              default: withCtx(() => [
                                createTextVNode(toDisplayString(unref(t)(n)), 1)
                              ]),
                              _: 2
                            }, 1032, ["tone"])
                          ]),
                          _: 2
                        }, 1032, ["backgroundColor"]);
                      }), 64))
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "button") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                align: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_column, {
                      paddingX: "md",
                      paddingY: "sm",
                      radius: "full",
                      backgroundColor: color.value
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_text, {
                            variant: "caption",
                            tone: "onPrimary"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(`${ssrInterpolate(unref(t)("Mavis ↗"))}`);
                              } else {
                                return [
                                  createTextVNode(toDisplayString(unref(t)("Mavis ↗")), 1)
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_text, {
                              variant: "caption",
                              tone: "onPrimary"
                            }, {
                              default: withCtx(() => [
                                createTextVNode(toDisplayString(unref(t)("Mavis ↗")), 1)
                              ]),
                              _: 1
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, { gap: "xs" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 6,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 6,
                            height: 6,
                            radius: "full",
                            backgroundColor: unref(theme).colors.surface
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 6,
                            height: 6,
                            radius: "full",
                            backgroundColor: unref(theme).colors.surface
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 6,
                              height: 6,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              width: 6,
                              height: 6,
                              radius: "full",
                              backgroundColor: unref(theme).colors.surface
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              width: 6,
                              height: 6,
                              radius: "full",
                              backgroundColor: unref(theme).colors.surface
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_column, {
                        paddingX: "md",
                        paddingY: "sm",
                        radius: "full",
                        backgroundColor: color.value
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_text, {
                            variant: "caption",
                            tone: "onPrimary"
                          }, {
                            default: withCtx(() => [
                              createTextVNode(toDisplayString(unref(t)("Mavis ↗")), 1)
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_row, { gap: "xs" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 6,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            width: 6,
                            height: 6,
                            radius: "full",
                            backgroundColor: unref(theme).colors.surface
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            width: 6,
                            height: 6,
                            radius: "full",
                            backgroundColor: unref(theme).colors.surface
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "chip") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                align: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, {
                      paddingX: "md",
                      paddingY: "sm",
                      gap: "xs",
                      radius: "full",
                      backgroundColor: color.value
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "check",
                            tone: "onPrimary",
                            size: "sm"
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_text, {
                            variant: "caption",
                            tone: "onPrimary"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(`${ssrInterpolate(unref(t)("Design"))}`);
                              } else {
                                return [
                                  createTextVNode(toDisplayString(unref(t)("Design")), 1)
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_icon, {
                              name: "check",
                              tone: "onPrimary",
                              size: "sm"
                            }),
                            createVNode(_component_m_text, {
                              variant: "caption",
                              tone: "onPrimary"
                            }, {
                              default: withCtx(() => [
                                createTextVNode(toDisplayString(unref(t)("Design")), 1)
                              ]),
                              _: 1
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, {
                      paddingX: "md",
                      paddingY: "sm",
                      gap: "sm",
                      radius: "full",
                      backgroundColor: unref(theme).colors.surface
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_text, { variant: "caption" }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(`${ssrInterpolate(unref(t)("Vue"))}`);
                              } else {
                                return [
                                  createTextVNode(toDisplayString(unref(t)("Vue")), 1)
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "x",
                            size: "sm",
                            tone: "muted"
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_text, { variant: "caption" }, {
                              default: withCtx(() => [
                                createTextVNode(toDisplayString(unref(t)("Vue")), 1)
                              ]),
                              _: 1
                            }),
                            createVNode(_component_m_icon, {
                              name: "x",
                              size: "sm",
                              tone: "muted"
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, {
                        paddingX: "md",
                        paddingY: "sm",
                        gap: "xs",
                        radius: "full",
                        backgroundColor: color.value
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_icon, {
                            name: "check",
                            tone: "onPrimary",
                            size: "sm"
                          }),
                          createVNode(_component_m_text, {
                            variant: "caption",
                            tone: "onPrimary"
                          }, {
                            default: withCtx(() => [
                              createTextVNode(toDisplayString(unref(t)("Design")), 1)
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_row, {
                        paddingX: "md",
                        paddingY: "sm",
                        gap: "sm",
                        radius: "full",
                        backgroundColor: unref(theme).colors.surface
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_text, { variant: "caption" }, {
                            default: withCtx(() => [
                              createTextVNode(toDisplayString(unref(t)("Vue")), 1)
                            ]),
                            _: 1
                          }),
                          createVNode(_component_m_icon, {
                            name: "x",
                            size: "sm",
                            tone: "muted"
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "empty-state") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                align: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_column, {
                      width: 48,
                      height: 48,
                      radius: "full",
                      align: "center",
                      justify: "center",
                      backgroundColor: unref(theme).colors.surface
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "inbox",
                            tone: "accent"
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_icon, {
                              name: "inbox",
                              tone: "accent"
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: "65%",
                      height: 6,
                      radius: "full",
                      backgroundColor: color.value
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: "40%",
                      height: 4,
                      radius: "full",
                      backgroundColor: unref(theme).colors.border
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: 52,
                      height: 14,
                      radius: "full",
                      backgroundColor: color.value
                    }, null, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_column, {
                        width: 48,
                        height: 48,
                        radius: "full",
                        align: "center",
                        justify: "center",
                        backgroundColor: unref(theme).colors.surface
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_icon, {
                            name: "inbox",
                            tone: "accent"
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: "65%",
                        height: 6,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: "40%",
                        height: 4,
                        radius: "full",
                        backgroundColor: unref(theme).colors.border
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: 52,
                        height: 14,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "accordion") {
              _push2(ssrRenderComponent(_component_m_column, { gap: "xs" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_column, {
                      padding: "sm",
                      radius: "sm",
                      gap: "sm",
                      backgroundColor: unref(theme).colors.surface
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_row, { justify: "between" }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(ssrRenderComponent(_component_m_box, {
                                  width: "65%",
                                  height: 6,
                                  radius: "full",
                                  backgroundColor: color.value
                                }, null, _parent5, _scopeId4));
                                _push5(ssrRenderComponent(_component_m_icon, {
                                  name: "chevron-up",
                                  size: "sm",
                                  tone: "primary"
                                }, null, _parent5, _scopeId4));
                              } else {
                                return [
                                  createVNode(_component_m_box, {
                                    width: "65%",
                                    height: 6,
                                    radius: "full",
                                    backgroundColor: color.value
                                  }, null, 8, ["backgroundColor"]),
                                  createVNode(_component_m_icon, {
                                    name: "chevron-up",
                                    size: "sm",
                                    tone: "primary"
                                  })
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: "90%",
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.border
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: "60%",
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.border
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_row, { justify: "between" }, {
                              default: withCtx(() => [
                                createVNode(_component_m_box, {
                                  width: "65%",
                                  height: 6,
                                  radius: "full",
                                  backgroundColor: color.value
                                }, null, 8, ["backgroundColor"]),
                                createVNode(_component_m_icon, {
                                  name: "chevron-up",
                                  size: "sm",
                                  tone: "primary"
                                })
                              ]),
                              _: 1
                            }),
                            createVNode(_component_m_box, {
                              width: "90%",
                              height: 4,
                              radius: "full",
                              backgroundColor: unref(theme).colors.border
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              width: "60%",
                              height: 4,
                              radius: "full",
                              backgroundColor: unref(theme).colors.border
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, {
                      padding: "sm",
                      radius: "sm",
                      justify: "between",
                      backgroundColor: unref(theme).colors.surface
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: "55%",
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "chevron-down",
                            size: "sm",
                            tone: "primary"
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: "55%",
                              height: 6,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_icon, {
                              name: "chevron-down",
                              size: "sm",
                              tone: "primary"
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_column, {
                        padding: "sm",
                        radius: "sm",
                        gap: "sm",
                        backgroundColor: unref(theme).colors.surface
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_row, { justify: "between" }, {
                            default: withCtx(() => [
                              createVNode(_component_m_box, {
                                width: "65%",
                                height: 6,
                                radius: "full",
                                backgroundColor: color.value
                              }, null, 8, ["backgroundColor"]),
                              createVNode(_component_m_icon, {
                                name: "chevron-up",
                                size: "sm",
                                tone: "primary"
                              })
                            ]),
                            _: 1
                          }),
                          createVNode(_component_m_box, {
                            width: "90%",
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.border
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            width: "60%",
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.border
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_row, {
                        padding: "sm",
                        radius: "sm",
                        justify: "between",
                        backgroundColor: unref(theme).colors.surface
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: "55%",
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_icon, {
                            name: "chevron-down",
                            size: "sm",
                            tone: "primary"
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "segmented-control") {
              _push2(ssrRenderComponent(_component_m_column, { gap: "md" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, {
                      padding: "xs",
                      gap: "xs",
                      radius: "md",
                      backgroundColor: unref(theme).colors.surface
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(`<!--[-->`);
                          ssrRenderList(3, (n) => {
                            _push4(ssrRenderComponent(_component_m_column, {
                              key: n,
                              width: 0,
                              grow: 1,
                              height: 34,
                              radius: "sm",
                              align: "center",
                              justify: "center",
                              backgroundColor: n === 2 ? color.value : unref(theme).colors.elevated
                            }, {
                              default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                                if (_push5) {
                                  _push5(ssrRenderComponent(_component_m_box, {
                                    width: 14,
                                    height: 4,
                                    radius: "full",
                                    backgroundColor: n === 2 ? unref(theme).colors.surface : color.value
                                  }, null, _parent5, _scopeId4));
                                } else {
                                  return [
                                    createVNode(_component_m_box, {
                                      width: 14,
                                      height: 4,
                                      radius: "full",
                                      backgroundColor: n === 2 ? unref(theme).colors.surface : color.value
                                    }, null, 8, ["backgroundColor"])
                                  ];
                                }
                              }),
                              _: 2
                            }, _parent4, _scopeId3));
                          });
                          _push4(`<!--]-->`);
                        } else {
                          return [
                            (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                              return createVNode(_component_m_column, {
                                key: n,
                                width: 0,
                                grow: 1,
                                height: 34,
                                radius: "sm",
                                align: "center",
                                justify: "center",
                                backgroundColor: n === 2 ? color.value : unref(theme).colors.elevated
                              }, {
                                default: withCtx(() => [
                                  createVNode(_component_m_box, {
                                    width: 14,
                                    height: 4,
                                    radius: "full",
                                    backgroundColor: n === 2 ? unref(theme).colors.surface : color.value
                                  }, null, 8, ["backgroundColor"])
                                ]),
                                _: 2
                              }, 1032, ["backgroundColor"]);
                            }), 64))
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, {
                      gap: "sm",
                      height: 28,
                      align: "end"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(`<!--[-->`);
                          ssrRenderList(5, (n) => {
                            _push4(ssrRenderComponent(_component_m_box, {
                              key: n,
                              width: 0,
                              grow: 1,
                              height: 8 + n * 4,
                              radius: "sm",
                              backgroundColor: color.value
                            }, null, _parent4, _scopeId3));
                          });
                          _push4(`<!--]-->`);
                        } else {
                          return [
                            (openBlock(), createBlock(Fragment, null, renderList(5, (n) => {
                              return createVNode(_component_m_box, {
                                key: n,
                                width: 0,
                                grow: 1,
                                height: 8 + n * 4,
                                radius: "sm",
                                backgroundColor: color.value
                              }, null, 8, ["height", "backgroundColor"]);
                            }), 64))
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, {
                        padding: "xs",
                        gap: "xs",
                        radius: "md",
                        backgroundColor: unref(theme).colors.surface
                      }, {
                        default: withCtx(() => [
                          (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                            return createVNode(_component_m_column, {
                              key: n,
                              width: 0,
                              grow: 1,
                              height: 34,
                              radius: "sm",
                              align: "center",
                              justify: "center",
                              backgroundColor: n === 2 ? color.value : unref(theme).colors.elevated
                            }, {
                              default: withCtx(() => [
                                createVNode(_component_m_box, {
                                  width: 14,
                                  height: 4,
                                  radius: "full",
                                  backgroundColor: n === 2 ? unref(theme).colors.surface : color.value
                                }, null, 8, ["backgroundColor"])
                              ]),
                              _: 2
                            }, 1032, ["backgroundColor"]);
                          }), 64))
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_row, {
                        gap: "sm",
                        height: 28,
                        align: "end"
                      }, {
                        default: withCtx(() => [
                          (openBlock(), createBlock(Fragment, null, renderList(5, (n) => {
                            return createVNode(_component_m_box, {
                              key: n,
                              width: 0,
                              grow: 1,
                              height: 8 + n * 4,
                              radius: "sm",
                              backgroundColor: color.value
                            }, null, 8, ["height", "backgroundColor"]);
                          }), 64))
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "progress") {
              _push2(ssrRenderComponent(_component_m_column, { gap: "md" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, {
                      justify: "between",
                      align: "end"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_text, {
                            variant: "title",
                            tone: "accent"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(`72%`);
                              } else {
                                return [
                                  createTextVNode("72%")
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "download",
                            tone: "accent",
                            size: "sm"
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_text, {
                              variant: "title",
                              tone: "accent"
                            }, {
                              default: withCtx(() => [
                                createTextVNode("72%")
                              ]),
                              _: 1
                            }),
                            createVNode(_component_m_icon, {
                              name: "download",
                              tone: "accent",
                              size: "sm"
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_progress, {
                      value: 72,
                      label: unref(t)("Progresso demonstrativo"),
                      tone: "accent",
                      size: "lg",
                      accessibilityHidden: true
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: "45%",
                      height: 5,
                      radius: "full",
                      backgroundColor: unref(theme).colors.surface
                    }, null, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, {
                        justify: "between",
                        align: "end"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_text, {
                            variant: "title",
                            tone: "accent"
                          }, {
                            default: withCtx(() => [
                              createTextVNode("72%")
                            ]),
                            _: 1
                          }),
                          createVNode(_component_m_icon, {
                            name: "download",
                            tone: "accent",
                            size: "sm"
                          })
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_progress, {
                        value: 72,
                        label: unref(t)("Progresso demonstrativo"),
                        tone: "accent",
                        size: "lg",
                        accessibilityHidden: true
                      }, null, 8, ["label"]),
                      createVNode(_component_m_box, {
                        width: "45%",
                        height: 5,
                        radius: "full",
                        backgroundColor: unref(theme).colors.surface
                      }, null, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "alert") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                padding: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, { gap: "sm" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "circle-check",
                            tone: "primary"
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 48,
                            height: 7,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_icon, {
                              name: "circle-check",
                              tone: "primary"
                            }),
                            createVNode(_component_m_box, {
                              width: 48,
                              height: 7,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: "90%",
                      height: 5,
                      radius: "full",
                      backgroundColor: unref(theme).colors.border
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: "60%",
                      height: 5,
                      radius: "full",
                      backgroundColor: unref(theme).colors.border
                    }, null, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, { gap: "sm" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_icon, {
                            name: "circle-check",
                            tone: "primary"
                          }),
                          createVNode(_component_m_box, {
                            width: 48,
                            height: 7,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_box, {
                        width: "90%",
                        height: 5,
                        radius: "full",
                        backgroundColor: unref(theme).colors.border
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: "60%",
                        height: 5,
                        radius: "full",
                        backgroundColor: unref(theme).colors.border
                      }, null, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "input") {
              _push2(ssrRenderComponent(_component_m_column, { gap: "sm" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_text, {
                      variant: "caption",
                      tone: "primary"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(`${ssrInterpolate(unref(t)("Seu nome"))}`);
                        } else {
                          return [
                            createTextVNode(toDisplayString(unref(t)("Seu nome")), 1)
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, {
                      padding: "sm",
                      radius: "sm",
                      gap: "xs",
                      backgroundColor: unref(theme).colors.surface
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_text, { variant: "heading" }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(`${ssrInterpolate(unref(t)("Mavis"))}`);
                              } else {
                                return [
                                  createTextVNode(toDisplayString(unref(t)("Mavis")), 1)
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 2,
                            height: 22,
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_text, { variant: "heading" }, {
                              default: withCtx(() => [
                                createTextVNode(toDisplayString(unref(t)("Mavis")), 1)
                              ]),
                              _: 1
                            }),
                            createVNode(_component_m_box, {
                              width: 2,
                              height: 22,
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: "55%",
                      height: 4,
                      radius: "full",
                      backgroundColor: color.value
                    }, null, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_text, {
                        variant: "caption",
                        tone: "primary"
                      }, {
                        default: withCtx(() => [
                          createTextVNode(toDisplayString(unref(t)("Seu nome")), 1)
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_row, {
                        padding: "sm",
                        radius: "sm",
                        gap: "xs",
                        backgroundColor: unref(theme).colors.surface
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_text, { variant: "heading" }, {
                            default: withCtx(() => [
                              createTextVNode(toDisplayString(unref(t)("Mavis")), 1)
                            ]),
                            _: 1
                          }),
                          createVNode(_component_m_box, {
                            width: 2,
                            height: 22,
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: "55%",
                        height: 4,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "icon") {
              _push2(ssrRenderComponent(_component_m_row, {
                gap: "lg",
                justify: "center",
                align: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_icon, {
                      name: "heart",
                      size: 30,
                      tone: "primary"
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_icon, {
                      name: "star",
                      size: 42,
                      tone: "accent"
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_icon, {
                      name: "bell",
                      size: 30,
                      tone: "primary"
                    }, null, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_icon, {
                        name: "heart",
                        size: 30,
                        tone: "primary"
                      }),
                      createVNode(_component_m_icon, {
                        name: "star",
                        size: 42,
                        tone: "accent"
                      }),
                      createVNode(_component_m_icon, {
                        name: "bell",
                        size: 30,
                        tone: "primary"
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "list-item") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                padding: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, { gap: "sm" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_avatar, {
                            name: "Marina Costa",
                            size: "sm",
                            accessibilityHidden: true
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_column, {
                            width: 0,
                            grow: 1,
                            gap: "xs"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(ssrRenderComponent(_component_m_box, {
                                  width: "80%",
                                  height: 6,
                                  radius: "full",
                                  backgroundColor: color.value
                                }, null, _parent5, _scopeId4));
                                _push5(ssrRenderComponent(_component_m_box, {
                                  width: "55%",
                                  height: 4,
                                  radius: "full",
                                  backgroundColor: unref(theme).colors.border
                                }, null, _parent5, _scopeId4));
                              } else {
                                return [
                                  createVNode(_component_m_box, {
                                    width: "80%",
                                    height: 6,
                                    radius: "full",
                                    backgroundColor: color.value
                                  }, null, 8, ["backgroundColor"]),
                                  createVNode(_component_m_box, {
                                    width: "55%",
                                    height: 4,
                                    radius: "full",
                                    backgroundColor: unref(theme).colors.border
                                  }, null, 8, ["backgroundColor"])
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "chevron-right",
                            size: "sm",
                            tone: "muted"
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_avatar, {
                              name: "Marina Costa",
                              size: "sm",
                              accessibilityHidden: true
                            }),
                            createVNode(_component_m_column, {
                              width: 0,
                              grow: 1,
                              gap: "xs"
                            }, {
                              default: withCtx(() => [
                                createVNode(_component_m_box, {
                                  width: "80%",
                                  height: 6,
                                  radius: "full",
                                  backgroundColor: color.value
                                }, null, 8, ["backgroundColor"]),
                                createVNode(_component_m_box, {
                                  width: "55%",
                                  height: 4,
                                  radius: "full",
                                  backgroundColor: unref(theme).colors.border
                                }, null, 8, ["backgroundColor"])
                              ]),
                              _: 1
                            }),
                            createVNode(_component_m_icon, {
                              name: "chevron-right",
                              size: "sm",
                              tone: "muted"
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_separator, null, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, { gap: "sm" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_avatar, {
                            name: "Noah Kim",
                            size: "sm",
                            accessibilityHidden: true
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 0,
                            grow: 1,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_avatar, {
                              name: "Noah Kim",
                              size: "sm",
                              accessibilityHidden: true
                            }),
                            createVNode(_component_m_box, {
                              width: 0,
                              grow: 1,
                              height: 6,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, { gap: "sm" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_avatar, {
                            name: "Marina Costa",
                            size: "sm",
                            accessibilityHidden: true
                          }),
                          createVNode(_component_m_column, {
                            width: 0,
                            grow: 1,
                            gap: "xs"
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_m_box, {
                                width: "80%",
                                height: 6,
                                radius: "full",
                                backgroundColor: color.value
                              }, null, 8, ["backgroundColor"]),
                              createVNode(_component_m_box, {
                                width: "55%",
                                height: 4,
                                radius: "full",
                                backgroundColor: unref(theme).colors.border
                              }, null, 8, ["backgroundColor"])
                            ]),
                            _: 1
                          }),
                          createVNode(_component_m_icon, {
                            name: "chevron-right",
                            size: "sm",
                            tone: "muted"
                          })
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_separator),
                      createVNode(_component_m_row, { gap: "sm" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_avatar, {
                            name: "Noah Kim",
                            size: "sm",
                            accessibilityHidden: true
                          }),
                          createVNode(_component_m_box, {
                            width: 0,
                            grow: 1,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "separator") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "md",
                padding: "md",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_box, {
                      height: 8,
                      width: "65%",
                      radius: "full",
                      backgroundColor: color.value
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_separator, null, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, {
                      height: 24,
                      justify: "center"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "sparkles",
                            tone: "primary"
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_separator, {
                            orientation: "vertical",
                            spacing: "md"
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "heart",
                            tone: "accent"
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_icon, {
                              name: "sparkles",
                              tone: "primary"
                            }),
                            createVNode(_component_m_separator, {
                              orientation: "vertical",
                              spacing: "md"
                            }),
                            createVNode(_component_m_icon, {
                              name: "heart",
                              tone: "accent"
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_box, {
                        height: 8,
                        width: "65%",
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_separator),
                      createVNode(_component_m_row, {
                        height: 24,
                        justify: "center"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_icon, {
                            name: "sparkles",
                            tone: "primary"
                          }),
                          createVNode(_component_m_separator, {
                            orientation: "vertical",
                            spacing: "md"
                          }),
                          createVNode(_component_m_icon, {
                            name: "heart",
                            tone: "accent"
                          })
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "avatar") {
              _push2(ssrRenderComponent(_component_m_row, {
                gap: "sm",
                justify: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_avatar, {
                      name: "Mavis Studio",
                      size: "lg",
                      accessibilityHidden: true
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_avatar, {
                      shape: "square",
                      accessibilityHidden: true
                    }, null, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_avatar, {
                        name: "Mavis Studio",
                        size: "lg",
                        accessibilityHidden: true
                      }),
                      createVNode(_component_m_avatar, {
                        shape: "square",
                        accessibilityHidden: true
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "badge") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                align: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_badge, {
                      text: unref(t)("Destaque"),
                      tone: "primary",
                      accessibilityHidden: true
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, {
                      gap: "sm",
                      justify: "center"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_badge, {
                            text: unref(t)("Design"),
                            tone: "accent",
                            size: "sm",
                            accessibilityHidden: true
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_badge, {
                            text: unref(t)(8),
                            size: "sm",
                            accessibilityHidden: true
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_badge, {
                              text: unref(t)("Design"),
                              tone: "accent",
                              size: "sm",
                              accessibilityHidden: true
                            }, null, 8, ["text"]),
                            createVNode(_component_m_badge, {
                              text: unref(t)(8),
                              size: "sm",
                              accessibilityHidden: true
                            }, null, 8, ["text"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_badge, {
                        text: unref(t)("Destaque"),
                        tone: "primary",
                        accessibilityHidden: true
                      }, null, 8, ["text"]),
                      createVNode(_component_m_row, {
                        gap: "sm",
                        justify: "center"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_badge, {
                            text: unref(t)("Design"),
                            tone: "accent",
                            size: "sm",
                            accessibilityHidden: true
                          }, null, 8, ["text"]),
                          createVNode(_component_m_badge, {
                            text: unref(t)(8),
                            size: "sm",
                            accessibilityHidden: true
                          }, null, 8, ["text"])
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "skeleton") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                padding: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, { gap: "sm" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_skeleton, {
                            width: 28,
                            height: 28,
                            radius: "full",
                            shrink: 0,
                            animated: false
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_column, {
                            width: 0,
                            grow: 1,
                            gap: "xs"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(ssrRenderComponent(_component_m_skeleton, {
                                  height: 6,
                                  animated: false
                                }, null, _parent5, _scopeId4));
                                _push5(ssrRenderComponent(_component_m_skeleton, {
                                  width: "60%",
                                  height: 6,
                                  animated: false
                                }, null, _parent5, _scopeId4));
                              } else {
                                return [
                                  createVNode(_component_m_skeleton, {
                                    height: 6,
                                    animated: false
                                  }),
                                  createVNode(_component_m_skeleton, {
                                    width: "60%",
                                    height: 6,
                                    animated: false
                                  })
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_skeleton, {
                              width: 28,
                              height: 28,
                              radius: "full",
                              shrink: 0,
                              animated: false
                            }),
                            createVNode(_component_m_column, {
                              width: 0,
                              grow: 1,
                              gap: "xs"
                            }, {
                              default: withCtx(() => [
                                createVNode(_component_m_skeleton, {
                                  height: 6,
                                  animated: false
                                }),
                                createVNode(_component_m_skeleton, {
                                  width: "60%",
                                  height: 6,
                                  animated: false
                                })
                              ]),
                              _: 1
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_skeleton, {
                      height: 28,
                      radius: "sm",
                      animated: false
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_skeleton, {
                      width: "70%",
                      height: 6,
                      animated: false
                    }, null, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, { gap: "sm" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_skeleton, {
                            width: 28,
                            height: 28,
                            radius: "full",
                            shrink: 0,
                            animated: false
                          }),
                          createVNode(_component_m_column, {
                            width: 0,
                            grow: 1,
                            gap: "xs"
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_m_skeleton, {
                                height: 6,
                                animated: false
                              }),
                              createVNode(_component_m_skeleton, {
                                width: "60%",
                                height: 6,
                                animated: false
                              })
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_skeleton, {
                        height: 28,
                        radius: "sm",
                        animated: false
                      }),
                      createVNode(_component_m_skeleton, {
                        width: "70%",
                        height: 6,
                        animated: false
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "tabs") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                padding: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, { gap: "sm" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 40,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 30,
                            height: 6,
                            radius: "full",
                            backgroundColor: unref(theme).colors.border
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 40,
                              height: 6,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              width: 30,
                              height: 6,
                              radius: "full",
                              backgroundColor: unref(theme).colors.border
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: 40,
                      height: 3,
                      radius: "full",
                      backgroundColor: color.value,
                      style: { alignSelf: "flex-start" }
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_column, {
                      padding: "sm",
                      radius: "sm",
                      gap: "xs",
                      backgroundColor: soft.value
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: "75%",
                            height: 5,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: "55%",
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.muted
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: "75%",
                              height: 5,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              width: "55%",
                              height: 4,
                              radius: "full",
                              backgroundColor: unref(theme).colors.muted
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, { gap: "sm" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 40,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            width: 30,
                            height: 6,
                            radius: "full",
                            backgroundColor: unref(theme).colors.border
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_box, {
                        width: 40,
                        height: 3,
                        radius: "full",
                        backgroundColor: color.value,
                        style: { alignSelf: "flex-start" }
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_column, {
                        padding: "sm",
                        radius: "sm",
                        gap: "xs",
                        backgroundColor: soft.value
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: "75%",
                            height: 5,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            width: "55%",
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.muted
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "dialog") {
              _push2(ssrRenderComponent(_component_m_column, {
                padding: "sm",
                gap: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_icon, {
                      name: "circle-check",
                      tone: "primary",
                      size: 22
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: "75%",
                      height: 5,
                      radius: "full",
                      backgroundColor: color.value
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: "95%",
                      height: 4,
                      radius: "full",
                      backgroundColor: unref(theme).colors.border
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, { gap: "xs" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            grow: 1,
                            width: 0,
                            height: 20,
                            radius: "sm",
                            backgroundColor: soft.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            grow: 1,
                            width: 0,
                            height: 20,
                            radius: "sm",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              grow: 1,
                              width: 0,
                              height: 20,
                              radius: "sm",
                              backgroundColor: soft.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              grow: 1,
                              width: 0,
                              height: 20,
                              radius: "sm",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_icon, {
                        name: "circle-check",
                        tone: "primary",
                        size: 22
                      }),
                      createVNode(_component_m_box, {
                        width: "75%",
                        height: 5,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: "95%",
                        height: 4,
                        radius: "full",
                        backgroundColor: unref(theme).colors.border
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_row, { gap: "xs" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            grow: 1,
                            width: 0,
                            height: 20,
                            radius: "sm",
                            backgroundColor: soft.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            grow: 1,
                            width: 0,
                            height: 20,
                            radius: "sm",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "toast") {
              _push2(ssrRenderComponent(_component_m_column, { gap: "xs" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, {
                      padding: "sm",
                      gap: "sm",
                      radius: "sm",
                      backgroundColor: unref(theme).colors.surface
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "circle-check",
                            tone: "primary",
                            size: 22
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_column, {
                            gap: "sm",
                            grow: 1,
                            width: 0
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(ssrRenderComponent(_component_m_box, {
                                  width: "80%",
                                  height: 5,
                                  radius: "full",
                                  backgroundColor: color.value
                                }, null, _parent5, _scopeId4));
                                _push5(ssrRenderComponent(_component_m_box, {
                                  width: "60%",
                                  height: 4,
                                  radius: "full",
                                  backgroundColor: unref(theme).colors.muted
                                }, null, _parent5, _scopeId4));
                              } else {
                                return [
                                  createVNode(_component_m_box, {
                                    width: "80%",
                                    height: 5,
                                    radius: "full",
                                    backgroundColor: color.value
                                  }, null, 8, ["backgroundColor"]),
                                  createVNode(_component_m_box, {
                                    width: "60%",
                                    height: 4,
                                    radius: "full",
                                    backgroundColor: unref(theme).colors.muted
                                  }, null, 8, ["backgroundColor"])
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "x",
                            tone: "muted",
                            size: 12
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_icon, {
                              name: "circle-check",
                              tone: "primary",
                              size: 22
                            }),
                            createVNode(_component_m_column, {
                              gap: "sm",
                              grow: 1,
                              width: 0
                            }, {
                              default: withCtx(() => [
                                createVNode(_component_m_box, {
                                  width: "80%",
                                  height: 5,
                                  radius: "full",
                                  backgroundColor: color.value
                                }, null, 8, ["backgroundColor"]),
                                createVNode(_component_m_box, {
                                  width: "60%",
                                  height: 4,
                                  radius: "full",
                                  backgroundColor: unref(theme).colors.muted
                                }, null, 8, ["backgroundColor"])
                              ]),
                              _: 1
                            }),
                            createVNode(_component_m_icon, {
                              name: "x",
                              tone: "muted",
                              size: 12
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: "80%",
                      height: 5,
                      radius: "full",
                      backgroundColor: color.value,
                      style: { opacity: 0.2, horizontalAlignment: "center" }
                    }, null, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, {
                        padding: "sm",
                        gap: "sm",
                        radius: "sm",
                        backgroundColor: unref(theme).colors.surface
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_icon, {
                            name: "circle-check",
                            tone: "primary",
                            size: 22
                          }),
                          createVNode(_component_m_column, {
                            gap: "sm",
                            grow: 1,
                            width: 0
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_m_box, {
                                width: "80%",
                                height: 5,
                                radius: "full",
                                backgroundColor: color.value
                              }, null, 8, ["backgroundColor"]),
                              createVNode(_component_m_box, {
                                width: "60%",
                                height: 4,
                                radius: "full",
                                backgroundColor: unref(theme).colors.muted
                              }, null, 8, ["backgroundColor"])
                            ]),
                            _: 1
                          }),
                          createVNode(_component_m_icon, {
                            name: "x",
                            tone: "muted",
                            size: 12
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: "80%",
                        height: 5,
                        radius: "full",
                        backgroundColor: color.value,
                        style: { opacity: 0.2, horizontalAlignment: "center" }
                      }, null, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "select") {
              _push2(ssrRenderComponent(_component_m_column, { gap: "xs" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, {
                      padding: "sm",
                      gap: "sm",
                      justify: "between",
                      radius: "sm",
                      backgroundColor: unref(theme).colors.surface
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 52,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_icon, {
                            name: "chevron-down",
                            tone: "accent",
                            size: 18
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 52,
                              height: 6,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_icon, {
                              name: "chevron-down",
                              tone: "accent",
                              size: 18
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_column, {
                      padding: "sm",
                      gap: "sm",
                      radius: "sm",
                      backgroundColor: unref(theme).colors.surface
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_row, {
                            gap: "sm",
                            justify: "between"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(ssrRenderComponent(_component_m_box, {
                                  width: 60,
                                  height: 5,
                                  radius: "full",
                                  backgroundColor: color.value
                                }, null, _parent5, _scopeId4));
                                _push5(ssrRenderComponent(_component_m_icon, {
                                  name: "check",
                                  tone: "accent",
                                  size: 14
                                }, null, _parent5, _scopeId4));
                              } else {
                                return [
                                  createVNode(_component_m_box, {
                                    width: 60,
                                    height: 5,
                                    radius: "full",
                                    backgroundColor: color.value
                                  }, null, 8, ["backgroundColor"]),
                                  createVNode(_component_m_icon, {
                                    name: "check",
                                    tone: "accent",
                                    size: 14
                                  })
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 44,
                            height: 5,
                            radius: "full",
                            backgroundColor: unref(theme).colors.muted
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_row, {
                              gap: "sm",
                              justify: "between"
                            }, {
                              default: withCtx(() => [
                                createVNode(_component_m_box, {
                                  width: 60,
                                  height: 5,
                                  radius: "full",
                                  backgroundColor: color.value
                                }, null, 8, ["backgroundColor"]),
                                createVNode(_component_m_icon, {
                                  name: "check",
                                  tone: "accent",
                                  size: 14
                                })
                              ]),
                              _: 1
                            }),
                            createVNode(_component_m_box, {
                              width: 44,
                              height: 5,
                              radius: "full",
                              backgroundColor: unref(theme).colors.muted
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, {
                        padding: "sm",
                        gap: "sm",
                        justify: "between",
                        radius: "sm",
                        backgroundColor: unref(theme).colors.surface
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 52,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_icon, {
                            name: "chevron-down",
                            tone: "accent",
                            size: 18
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_column, {
                        padding: "sm",
                        gap: "sm",
                        radius: "sm",
                        backgroundColor: unref(theme).colors.surface
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_row, {
                            gap: "sm",
                            justify: "between"
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_m_box, {
                                width: 60,
                                height: 5,
                                radius: "full",
                                backgroundColor: color.value
                              }, null, 8, ["backgroundColor"]),
                              createVNode(_component_m_icon, {
                                name: "check",
                                tone: "accent",
                                size: 14
                              })
                            ]),
                            _: 1
                          }),
                          createVNode(_component_m_box, {
                            width: 44,
                            height: 5,
                            radius: "full",
                            backgroundColor: unref(theme).colors.muted
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "radio") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                align: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(`<!--[-->`);
                    ssrRenderList(2, (n) => {
                      _push3(ssrRenderComponent(_component_m_row, {
                        key: n,
                        gap: "sm"
                      }, {
                        default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                          if (_push4) {
                            _push4(ssrRenderComponent(_component_m_column, {
                              width: 36,
                              height: 36,
                              radius: "full",
                              align: "center",
                              justify: "center",
                              style: { borderWidth: 3, borderColor: color.value }
                            }, {
                              default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                                if (_push5) {
                                  if (n === 1) {
                                    _push5(ssrRenderComponent(_component_m_box, {
                                      width: 18,
                                      height: 18,
                                      radius: "full",
                                      backgroundColor: color.value
                                    }, null, _parent5, _scopeId4));
                                  } else {
                                    _push5(`<!---->`);
                                  }
                                } else {
                                  return [
                                    n === 1 ? (openBlock(), createBlock(_component_m_box, {
                                      key: 0,
                                      width: 18,
                                      height: 18,
                                      radius: "full",
                                      backgroundColor: color.value
                                    }, null, 8, ["backgroundColor"])) : createCommentVNode("", true)
                                  ];
                                }
                              }),
                              _: 2
                            }, _parent4, _scopeId3));
                            _push4(ssrRenderComponent(_component_m_box, {
                              width: 48,
                              height: 6,
                              radius: "full",
                              backgroundColor: n === 1 ? color.value : unref(theme).colors.muted
                            }, null, _parent4, _scopeId3));
                          } else {
                            return [
                              createVNode(_component_m_column, {
                                width: 36,
                                height: 36,
                                radius: "full",
                                align: "center",
                                justify: "center",
                                style: { borderWidth: 3, borderColor: color.value }
                              }, {
                                default: withCtx(() => [
                                  n === 1 ? (openBlock(), createBlock(_component_m_box, {
                                    key: 0,
                                    width: 18,
                                    height: 18,
                                    radius: "full",
                                    backgroundColor: color.value
                                  }, null, 8, ["backgroundColor"])) : createCommentVNode("", true)
                                ]),
                                _: 2
                              }, 1032, ["style"]),
                              createVNode(_component_m_box, {
                                width: 48,
                                height: 6,
                                radius: "full",
                                backgroundColor: n === 1 ? color.value : unref(theme).colors.muted
                              }, null, 8, ["backgroundColor"])
                            ];
                          }
                        }),
                        _: 2
                      }, _parent3, _scopeId2));
                    });
                    _push3(`<!--]-->`);
                  } else {
                    return [
                      (openBlock(), createBlock(Fragment, null, renderList(2, (n) => {
                        return createVNode(_component_m_row, {
                          key: n,
                          gap: "sm"
                        }, {
                          default: withCtx(() => [
                            createVNode(_component_m_column, {
                              width: 36,
                              height: 36,
                              radius: "full",
                              align: "center",
                              justify: "center",
                              style: { borderWidth: 3, borderColor: color.value }
                            }, {
                              default: withCtx(() => [
                                n === 1 ? (openBlock(), createBlock(_component_m_box, {
                                  key: 0,
                                  width: 18,
                                  height: 18,
                                  radius: "full",
                                  backgroundColor: color.value
                                }, null, 8, ["backgroundColor"])) : createCommentVNode("", true)
                              ]),
                              _: 2
                            }, 1032, ["style"]),
                            createVNode(_component_m_box, {
                              width: 48,
                              height: 6,
                              radius: "full",
                              backgroundColor: n === 1 ? color.value : unref(theme).colors.muted
                            }, null, 8, ["backgroundColor"])
                          ]),
                          _: 2
                        }, 1024);
                      }), 64))
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "checkbox") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                align: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, { gap: "sm" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_column, {
                            width: 36,
                            height: 36,
                            radius: "sm",
                            align: "center",
                            justify: "center",
                            backgroundColor: color.value
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(ssrRenderComponent(_component_m_icon, {
                                  name: "check",
                                  size: 24,
                                  tone: "onPrimary"
                                }, null, _parent5, _scopeId4));
                              } else {
                                return [
                                  createVNode(_component_m_icon, {
                                    name: "check",
                                    size: 24,
                                    tone: "onPrimary"
                                  })
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 48,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_column, {
                              width: 36,
                              height: 36,
                              radius: "sm",
                              align: "center",
                              justify: "center",
                              backgroundColor: color.value
                            }, {
                              default: withCtx(() => [
                                createVNode(_component_m_icon, {
                                  name: "check",
                                  size: 24,
                                  tone: "onPrimary"
                                })
                              ]),
                              _: 1
                            }, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              width: 48,
                              height: 6,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, { gap: "sm" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_column, {
                            width: 36,
                            height: 36,
                            radius: "sm",
                            align: "center",
                            justify: "center",
                            backgroundColor: color.value
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(ssrRenderComponent(_component_m_box, {
                                  width: 16,
                                  height: 3,
                                  radius: "full",
                                  backgroundColor: unref(theme).colors.onPrimary
                                }, null, _parent5, _scopeId4));
                              } else {
                                return [
                                  createVNode(_component_m_box, {
                                    width: 16,
                                    height: 3,
                                    radius: "full",
                                    backgroundColor: unref(theme).colors.onPrimary
                                  }, null, 8, ["backgroundColor"])
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 48,
                            height: 6,
                            radius: "full",
                            backgroundColor: unref(theme).colors.muted
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_column, {
                              width: 36,
                              height: 36,
                              radius: "sm",
                              align: "center",
                              justify: "center",
                              backgroundColor: color.value
                            }, {
                              default: withCtx(() => [
                                createVNode(_component_m_box, {
                                  width: 16,
                                  height: 3,
                                  radius: "full",
                                  backgroundColor: unref(theme).colors.onPrimary
                                }, null, 8, ["backgroundColor"])
                              ]),
                              _: 1
                            }, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              width: 48,
                              height: 6,
                              radius: "full",
                              backgroundColor: unref(theme).colors.muted
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, { gap: "sm" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_column, {
                            width: 36,
                            height: 36,
                            radius: "sm",
                            align: "center",
                            justify: "center",
                            backgroundColor: color.value
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_m_icon, {
                                name: "check",
                                size: 24,
                                tone: "onPrimary"
                              })
                            ]),
                            _: 1
                          }, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            width: 48,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_row, { gap: "sm" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_column, {
                            width: 36,
                            height: 36,
                            radius: "sm",
                            align: "center",
                            justify: "center",
                            backgroundColor: color.value
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_m_box, {
                                width: 16,
                                height: 3,
                                radius: "full",
                                backgroundColor: unref(theme).colors.onPrimary
                              }, null, 8, ["backgroundColor"])
                            ]),
                            _: 1
                          }, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            width: 48,
                            height: 6,
                            radius: "full",
                            backgroundColor: unref(theme).colors.muted
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "switch") {
              _push2(ssrRenderComponent(_component_m_column, {
                align: "center",
                gap: "sm"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, {
                      width: 80,
                      height: 42,
                      padding: 5,
                      radius: "full",
                      justify: "end",
                      backgroundColor: color.value
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 32,
                            height: 32,
                            radius: "full",
                            backgroundColor: unref(theme).colors.onPrimary
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 32,
                              height: 32,
                              radius: "full",
                              backgroundColor: unref(theme).colors.onPrimary
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, {
                      width: 80,
                      height: 42,
                      padding: 5,
                      radius: "full",
                      backgroundColor: unref(theme).colors.muted
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 32,
                            height: 32,
                            radius: "full",
                            backgroundColor: unref(theme).colors.surface
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 32,
                              height: 32,
                              radius: "full",
                              backgroundColor: unref(theme).colors.surface
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, {
                        width: 80,
                        height: 42,
                        padding: 5,
                        radius: "full",
                        justify: "end",
                        backgroundColor: color.value
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 32,
                            height: 32,
                            radius: "full",
                            backgroundColor: unref(theme).colors.onPrimary
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_row, {
                        width: 80,
                        height: 42,
                        padding: 5,
                        radius: "full",
                        backgroundColor: unref(theme).colors.muted
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 32,
                            height: 32,
                            radius: "full",
                            backgroundColor: unref(theme).colors.surface
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "slider") {
              _push2(ssrRenderComponent(_component_m_column, { gap: "md" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, {
                      justify: "between",
                      align: "end"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_text, {
                            variant: "heading",
                            tone: "accent"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(`72`);
                              } else {
                                return [
                                  createTextVNode("72")
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_text, {
                            variant: "caption",
                            tone: "accent"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(`%`);
                              } else {
                                return [
                                  createTextVNode("%")
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_text, {
                              variant: "heading",
                              tone: "accent"
                            }, {
                              default: withCtx(() => [
                                createTextVNode("72")
                              ]),
                              _: 1
                            }),
                            createVNode(_component_m_text, {
                              variant: "caption",
                              tone: "accent"
                            }, {
                              default: withCtx(() => [
                                createTextVNode("%")
                              ]),
                              _: 1
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, { gap: "none" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            grow: 7,
                            width: 0,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 18,
                            height: 18,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            grow: 3,
                            width: 0,
                            height: 6,
                            radius: "full",
                            backgroundColor: unref(theme).colors.surface
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              grow: 7,
                              width: 0,
                              height: 6,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              width: 18,
                              height: 18,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              grow: 3,
                              width: 0,
                              height: 6,
                              radius: "full",
                              backgroundColor: unref(theme).colors.surface
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, {
                        justify: "between",
                        align: "end"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_text, {
                            variant: "heading",
                            tone: "accent"
                          }, {
                            default: withCtx(() => [
                              createTextVNode("72")
                            ]),
                            _: 1
                          }),
                          createVNode(_component_m_text, {
                            variant: "caption",
                            tone: "accent"
                          }, {
                            default: withCtx(() => [
                              createTextVNode("%")
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_row, { gap: "none" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            grow: 7,
                            width: 0,
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            width: 18,
                            height: 18,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            grow: 3,
                            width: 0,
                            height: 6,
                            radius: "full",
                            backgroundColor: unref(theme).colors.surface
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "card") {
              _push2(ssrRenderComponent(_component_m_column, {
                padding: "sm",
                gap: "sm",
                radius: "sm",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, { justify: "between" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 26,
                            height: 26,
                            radius: "sm",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_text, {
                            variant: "caption",
                            tone: "primary"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(`✦`);
                              } else {
                                return [
                                  createTextVNode("✦")
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 26,
                              height: 26,
                              radius: "sm",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_text, {
                              variant: "caption",
                              tone: "primary"
                            }, {
                              default: withCtx(() => [
                                createTextVNode("✦")
                              ]),
                              _: 1
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: "72%",
                      height: 5,
                      radius: "full",
                      backgroundColor: unref(theme).colors.border
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: "45%",
                      height: 5,
                      radius: "full",
                      backgroundColor: soft.value
                    }, null, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, { justify: "between" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 26,
                            height: 26,
                            radius: "sm",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_text, {
                            variant: "caption",
                            tone: "primary"
                          }, {
                            default: withCtx(() => [
                              createTextVNode("✦")
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_box, {
                        width: "72%",
                        height: 5,
                        radius: "full",
                        backgroundColor: unref(theme).colors.border
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: "45%",
                        height: 5,
                        radius: "full",
                        backgroundColor: soft.value
                      }, null, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "text") {
              _push2(ssrRenderComponent(_component_m_column, { align: "center" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_text, {
                      variant: "display",
                      tone: "accent"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(`${ssrInterpolate(unref(t)("Aa"))}`);
                        } else {
                          return [
                            createTextVNode(toDisplayString(unref(t)("Aa")), 1)
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_text, {
                      variant: "overline",
                      tone: "accent"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(`${ssrInterpolate(unref(t)("TYPE & TONE"))}`);
                        } else {
                          return [
                            createTextVNode(toDisplayString(unref(t)("TYPE & TONE")), 1)
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_text, {
                        variant: "display",
                        tone: "accent"
                      }, {
                        default: withCtx(() => [
                          createTextVNode(toDisplayString(unref(t)("Aa")), 1)
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_text, {
                        variant: "overline",
                        tone: "accent"
                      }, {
                        default: withCtx(() => [
                          createTextVNode(toDisplayString(unref(t)("TYPE & TONE")), 1)
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "row") {
              _push2(ssrRenderComponent(_component_m_row, {
                gap: "xs",
                align: "stretch"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(`<!--[-->`);
                    ssrRenderList(3, (n) => {
                      _push3(ssrRenderComponent(_component_m_box, {
                        key: n,
                        grow: 1,
                        width: 0,
                        height: 64,
                        radius: "sm",
                        backgroundColor: n === 2 ? unref(theme).colors.accent : color.value
                      }, null, _parent3, _scopeId2));
                    });
                    _push3(`<!--]-->`);
                  } else {
                    return [
                      (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                        return createVNode(_component_m_box, {
                          key: n,
                          grow: 1,
                          width: 0,
                          height: 64,
                          radius: "sm",
                          backgroundColor: n === 2 ? unref(theme).colors.accent : color.value
                        }, null, 8, ["backgroundColor"]);
                      }), 64))
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "column") {
              _push2(ssrRenderComponent(_component_m_column, { gap: "xs" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(`<!--[-->`);
                    ssrRenderList(3, (n) => {
                      _push3(ssrRenderComponent(_component_m_box, {
                        key: n,
                        height: 20,
                        radius: "sm",
                        backgroundColor: n === 2 ? unref(theme).colors.primary : color.value
                      }, null, _parent3, _scopeId2));
                    });
                    _push3(`<!--]-->`);
                  } else {
                    return [
                      (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                        return createVNode(_component_m_box, {
                          key: n,
                          height: 20,
                          radius: "sm",
                          backgroundColor: n === 2 ? unref(theme).colors.primary : color.value
                        }, null, 8, ["backgroundColor"]);
                      }), 64))
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "box") {
              _push2(ssrRenderComponent(_component_m_box, { height: 90 }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_column, {
                      align: "start",
                      justify: "start"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 70,
                            height: 64,
                            radius: "sm",
                            backgroundColor: unref(theme).colors.accent
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 70,
                              height: 64,
                              radius: "sm",
                              backgroundColor: unref(theme).colors.accent
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_column, {
                      align: "end",
                      justify: "end"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_column, {
                            width: 70,
                            height: 64,
                            radius: "sm",
                            align: "center",
                            justify: "center",
                            backgroundColor: color.value
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(ssrRenderComponent(_component_m_text, {
                                  variant: "heading",
                                  tone: "onPrimary"
                                }, {
                                  default: withCtx((_5, _push6, _parent6, _scopeId5) => {
                                    if (_push6) {
                                      _push6(`✦`);
                                    } else {
                                      return [
                                        createTextVNode("✦")
                                      ];
                                    }
                                  }),
                                  _: 1
                                }, _parent5, _scopeId4));
                              } else {
                                return [
                                  createVNode(_component_m_text, {
                                    variant: "heading",
                                    tone: "onPrimary"
                                  }, {
                                    default: withCtx(() => [
                                      createTextVNode("✦")
                                    ]),
                                    _: 1
                                  })
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_column, {
                              width: 70,
                              height: 64,
                              radius: "sm",
                              align: "center",
                              justify: "center",
                              backgroundColor: color.value
                            }, {
                              default: withCtx(() => [
                                createVNode(_component_m_text, {
                                  variant: "heading",
                                  tone: "onPrimary"
                                }, {
                                  default: withCtx(() => [
                                    createTextVNode("✦")
                                  ]),
                                  _: 1
                                })
                              ]),
                              _: 1
                            }, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_column, {
                        align: "start",
                        justify: "start"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 70,
                            height: 64,
                            radius: "sm",
                            backgroundColor: unref(theme).colors.accent
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_column, {
                        align: "end",
                        justify: "end"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_column, {
                            width: 70,
                            height: 64,
                            radius: "sm",
                            align: "center",
                            justify: "center",
                            backgroundColor: color.value
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_m_text, {
                                variant: "heading",
                                tone: "onPrimary"
                              }, {
                                default: withCtx(() => [
                                  createTextVNode("✦")
                                ]),
                                _: 1
                              })
                            ]),
                            _: 1
                          }, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "screen") {
              _push2(ssrRenderComponent(_component_m_column, { align: "center" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_column, {
                      width: 64,
                      height: 100,
                      padding: 7,
                      radius: "sm",
                      gap: "xs",
                      backgroundColor: color.value
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 20,
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.onAccent
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            height: 38,
                            radius: "sm",
                            backgroundColor: soft.value
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            height: 26,
                            radius: "sm",
                            backgroundColor: unref(theme).colors.onAccent
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 20,
                              height: 4,
                              radius: "full",
                              backgroundColor: unref(theme).colors.onAccent
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              height: 38,
                              radius: "sm",
                              backgroundColor: soft.value
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              height: 26,
                              radius: "sm",
                              backgroundColor: unref(theme).colors.onAccent
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_column, {
                        width: 64,
                        height: 100,
                        padding: 7,
                        radius: "sm",
                        gap: "xs",
                        backgroundColor: color.value
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 20,
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.onAccent
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            height: 38,
                            radius: "sm",
                            backgroundColor: soft.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            height: 26,
                            radius: "sm",
                            backgroundColor: unref(theme).colors.onAccent
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "sheet") {
              _push2(ssrRenderComponent(_component_m_column, { align: "center" }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_column, {
                      width: 64,
                      height: 100,
                      padding: 7,
                      radius: "sm",
                      gap: "xs",
                      backgroundColor: soft.value
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 20,
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.border
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            height: 20,
                            radius: "sm",
                            backgroundColor: unref(theme).colors.surface
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_column, {
                            grow: 1,
                            height: 0,
                            justify: "end"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(ssrRenderComponent(_component_m_column, {
                                  padding: 6,
                                  radius: "sm",
                                  gap: "xs",
                                  backgroundColor: color.value
                                }, {
                                  default: withCtx((_5, _push6, _parent6, _scopeId5) => {
                                    if (_push6) {
                                      _push6(ssrRenderComponent(_component_m_box, {
                                        width: 14,
                                        height: 3,
                                        radius: "full",
                                        backgroundColor: unref(theme).colors.onPrimary
                                      }, null, _parent6, _scopeId5));
                                      _push6(ssrRenderComponent(_component_m_box, {
                                        height: 14,
                                        radius: "sm",
                                        backgroundColor: unref(theme).colors.primarySoft
                                      }, null, _parent6, _scopeId5));
                                    } else {
                                      return [
                                        createVNode(_component_m_box, {
                                          width: 14,
                                          height: 3,
                                          radius: "full",
                                          backgroundColor: unref(theme).colors.onPrimary
                                        }, null, 8, ["backgroundColor"]),
                                        createVNode(_component_m_box, {
                                          height: 14,
                                          radius: "sm",
                                          backgroundColor: unref(theme).colors.primarySoft
                                        }, null, 8, ["backgroundColor"])
                                      ];
                                    }
                                  }),
                                  _: 1
                                }, _parent5, _scopeId4));
                              } else {
                                return [
                                  createVNode(_component_m_column, {
                                    padding: 6,
                                    radius: "sm",
                                    gap: "xs",
                                    backgroundColor: color.value
                                  }, {
                                    default: withCtx(() => [
                                      createVNode(_component_m_box, {
                                        width: 14,
                                        height: 3,
                                        radius: "full",
                                        backgroundColor: unref(theme).colors.onPrimary
                                      }, null, 8, ["backgroundColor"]),
                                      createVNode(_component_m_box, {
                                        height: 14,
                                        radius: "sm",
                                        backgroundColor: unref(theme).colors.primarySoft
                                      }, null, 8, ["backgroundColor"])
                                    ]),
                                    _: 1
                                  }, 8, ["backgroundColor"])
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 20,
                              height: 4,
                              radius: "full",
                              backgroundColor: unref(theme).colors.border
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              height: 20,
                              radius: "sm",
                              backgroundColor: unref(theme).colors.surface
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_column, {
                              grow: 1,
                              height: 0,
                              justify: "end"
                            }, {
                              default: withCtx(() => [
                                createVNode(_component_m_column, {
                                  padding: 6,
                                  radius: "sm",
                                  gap: "xs",
                                  backgroundColor: color.value
                                }, {
                                  default: withCtx(() => [
                                    createVNode(_component_m_box, {
                                      width: 14,
                                      height: 3,
                                      radius: "full",
                                      backgroundColor: unref(theme).colors.onPrimary
                                    }, null, 8, ["backgroundColor"]),
                                    createVNode(_component_m_box, {
                                      height: 14,
                                      radius: "sm",
                                      backgroundColor: unref(theme).colors.primarySoft
                                    }, null, 8, ["backgroundColor"])
                                  ]),
                                  _: 1
                                }, 8, ["backgroundColor"])
                              ]),
                              _: 1
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_column, {
                        width: 64,
                        height: 100,
                        padding: 7,
                        radius: "sm",
                        gap: "xs",
                        backgroundColor: soft.value
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 20,
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.border
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            height: 20,
                            radius: "sm",
                            backgroundColor: unref(theme).colors.surface
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_column, {
                            grow: 1,
                            height: 0,
                            justify: "end"
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_m_column, {
                                padding: 6,
                                radius: "sm",
                                gap: "xs",
                                backgroundColor: color.value
                              }, {
                                default: withCtx(() => [
                                  createVNode(_component_m_box, {
                                    width: 14,
                                    height: 3,
                                    radius: "full",
                                    backgroundColor: unref(theme).colors.onPrimary
                                  }, null, 8, ["backgroundColor"]),
                                  createVNode(_component_m_box, {
                                    height: 14,
                                    radius: "sm",
                                    backgroundColor: unref(theme).colors.primarySoft
                                  }, null, 8, ["backgroundColor"])
                                ]),
                                _: 1
                              }, 8, ["backgroundColor"])
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "number-input") {
              _push2(ssrRenderComponent(_component_m_row, {
                gap: "sm",
                align: "center",
                justify: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_column, {
                      width: 28,
                      height: 32,
                      radius: "sm",
                      backgroundColor: soft.value,
                      align: "center",
                      justify: "center"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_text, { tone: "primary" }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(`−`);
                              } else {
                                return [
                                  createTextVNode("−")
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_text, { tone: "primary" }, {
                              default: withCtx(() => [
                                createTextVNode("−")
                              ]),
                              _: 1
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_text, {
                      variant: "title",
                      tone: "primary"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(`04`);
                        } else {
                          return [
                            createTextVNode("04")
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_column, {
                      width: 28,
                      height: 32,
                      radius: "sm",
                      backgroundColor: color.value,
                      align: "center",
                      justify: "center"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_text, { tone: "onPrimary" }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(`+`);
                              } else {
                                return [
                                  createTextVNode("+")
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_text, { tone: "onPrimary" }, {
                              default: withCtx(() => [
                                createTextVNode("+")
                              ]),
                              _: 1
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_column, {
                        width: 28,
                        height: 32,
                        radius: "sm",
                        backgroundColor: soft.value,
                        align: "center",
                        justify: "center"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_text, { tone: "primary" }, {
                            default: withCtx(() => [
                              createTextVNode("−")
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_text, {
                        variant: "title",
                        tone: "primary"
                      }, {
                        default: withCtx(() => [
                          createTextVNode("04")
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_column, {
                        width: 28,
                        height: 32,
                        radius: "sm",
                        backgroundColor: color.value,
                        align: "center",
                        justify: "center"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_text, { tone: "onPrimary" }, {
                            default: withCtx(() => [
                              createTextVNode("+")
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "multi-select") {
              _push2(ssrRenderComponent(_component_m_column, {
                gap: "sm",
                align: "center"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, { gap: "xs" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_column, {
                            width: 64,
                            height: 26,
                            radius: "full",
                            backgroundColor: color.value,
                            align: "center",
                            justify: "center"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(ssrRenderComponent(_component_m_text, {
                                  variant: "caption",
                                  tone: "onPrimary"
                                }, {
                                  default: withCtx((_5, _push6, _parent6, _scopeId5) => {
                                    if (_push6) {
                                      _push6(`✓ A`);
                                    } else {
                                      return [
                                        createTextVNode("✓ A")
                                      ];
                                    }
                                  }),
                                  _: 1
                                }, _parent5, _scopeId4));
                              } else {
                                return [
                                  createVNode(_component_m_text, {
                                    variant: "caption",
                                    tone: "onPrimary"
                                  }, {
                                    default: withCtx(() => [
                                      createTextVNode("✓ A")
                                    ]),
                                    _: 1
                                  })
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_column, {
                            width: 38,
                            height: 26,
                            radius: "full",
                            backgroundColor: soft.value,
                            align: "center",
                            justify: "center"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(ssrRenderComponent(_component_m_text, {
                                  variant: "caption",
                                  tone: "primary"
                                }, {
                                  default: withCtx((_5, _push6, _parent6, _scopeId5) => {
                                    if (_push6) {
                                      _push6(`B`);
                                    } else {
                                      return [
                                        createTextVNode("B")
                                      ];
                                    }
                                  }),
                                  _: 1
                                }, _parent5, _scopeId4));
                              } else {
                                return [
                                  createVNode(_component_m_text, {
                                    variant: "caption",
                                    tone: "primary"
                                  }, {
                                    default: withCtx(() => [
                                      createTextVNode("B")
                                    ]),
                                    _: 1
                                  })
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_column, {
                              width: 64,
                              height: 26,
                              radius: "full",
                              backgroundColor: color.value,
                              align: "center",
                              justify: "center"
                            }, {
                              default: withCtx(() => [
                                createVNode(_component_m_text, {
                                  variant: "caption",
                                  tone: "onPrimary"
                                }, {
                                  default: withCtx(() => [
                                    createTextVNode("✓ A")
                                  ]),
                                  _: 1
                                })
                              ]),
                              _: 1
                            }, 8, ["backgroundColor"]),
                            createVNode(_component_m_column, {
                              width: 38,
                              height: 26,
                              radius: "full",
                              backgroundColor: soft.value,
                              align: "center",
                              justify: "center"
                            }, {
                              default: withCtx(() => [
                                createVNode(_component_m_text, {
                                  variant: "caption",
                                  tone: "primary"
                                }, {
                                  default: withCtx(() => [
                                    createTextVNode("B")
                                  ]),
                                  _: 1
                                })
                              ]),
                              _: 1
                            }, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_column, {
                      width: 86,
                      height: 26,
                      radius: "full",
                      backgroundColor: unref(theme).colors.accentSoft,
                      align: "center",
                      justify: "center"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_text, {
                            variant: "caption",
                            tone: "accent"
                          }, {
                            default: withCtx((_4, _push5, _parent5, _scopeId4) => {
                              if (_push5) {
                                _push5(`✓ C`);
                              } else {
                                return [
                                  createTextVNode("✓ C")
                                ];
                              }
                            }),
                            _: 1
                          }, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_text, {
                              variant: "caption",
                              tone: "accent"
                            }, {
                              default: withCtx(() => [
                                createTextVNode("✓ C")
                              ]),
                              _: 1
                            })
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, { gap: "xs" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_column, {
                            width: 64,
                            height: 26,
                            radius: "full",
                            backgroundColor: color.value,
                            align: "center",
                            justify: "center"
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_m_text, {
                                variant: "caption",
                                tone: "onPrimary"
                              }, {
                                default: withCtx(() => [
                                  createTextVNode("✓ A")
                                ]),
                                _: 1
                              })
                            ]),
                            _: 1
                          }, 8, ["backgroundColor"]),
                          createVNode(_component_m_column, {
                            width: 38,
                            height: 26,
                            radius: "full",
                            backgroundColor: soft.value,
                            align: "center",
                            justify: "center"
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_m_text, {
                                variant: "caption",
                                tone: "primary"
                              }, {
                                default: withCtx(() => [
                                  createTextVNode("B")
                                ]),
                                _: 1
                              })
                            ]),
                            _: 1
                          }, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_column, {
                        width: 86,
                        height: 26,
                        radius: "full",
                        backgroundColor: unref(theme).colors.accentSoft,
                        align: "center",
                        justify: "center"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_text, {
                            variant: "caption",
                            tone: "accent"
                          }, {
                            default: withCtx(() => [
                              createTextVNode("✓ C")
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else if (__props.id === "image") {
              _push2(ssrRenderComponent(_component_m_column, {
                width: 104,
                height: 76,
                radius: "md",
                backgroundColor: soft.value,
                padding: "sm",
                gap: "xs",
                justify: "between"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_row, { justify: "end" }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 20,
                            height: 20,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 20,
                              height: 20,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_row, {
                      gap: "xs",
                      align: "end"
                    }, {
                      default: withCtx((_3, _push4, _parent4, _scopeId3) => {
                        if (_push4) {
                          _push4(ssrRenderComponent(_component_m_box, {
                            width: 40,
                            height: 24,
                            radius: "sm",
                            backgroundColor: unref(theme).colors.accent
                          }, null, _parent4, _scopeId3));
                          _push4(ssrRenderComponent(_component_m_box, {
                            grow: 1,
                            height: 16,
                            radius: "sm",
                            backgroundColor: color.value
                          }, null, _parent4, _scopeId3));
                        } else {
                          return [
                            createVNode(_component_m_box, {
                              width: 40,
                              height: 24,
                              radius: "sm",
                              backgroundColor: unref(theme).colors.accent
                            }, null, 8, ["backgroundColor"]),
                            createVNode(_component_m_box, {
                              grow: 1,
                              height: 16,
                              radius: "sm",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"])
                          ];
                        }
                      }),
                      _: 1
                    }, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_row, { justify: "end" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 20,
                            height: 20,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_row, {
                        gap: "xs",
                        align: "end"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 40,
                            height: 24,
                            radius: "sm",
                            backgroundColor: unref(theme).colors.accent
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            grow: 1,
                            height: 16,
                            radius: "sm",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      })
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            } else {
              _push2(ssrRenderComponent(_component_m_row, {
                gap: "sm",
                justify: "center",
                align: "end"
              }, {
                default: withCtx((_2, _push3, _parent3, _scopeId2) => {
                  if (_push3) {
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: 24,
                      height: 30,
                      radius: "sm",
                      backgroundColor: unref(theme).colors.border
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: 24,
                      height: 50,
                      radius: "sm",
                      backgroundColor: unref(theme).colors.accent
                    }, null, _parent3, _scopeId2));
                    _push3(ssrRenderComponent(_component_m_box, {
                      width: 24,
                      height: 72,
                      radius: "sm",
                      backgroundColor: color.value
                    }, null, _parent3, _scopeId2));
                  } else {
                    return [
                      createVNode(_component_m_box, {
                        width: 24,
                        height: 30,
                        radius: "sm",
                        backgroundColor: unref(theme).colors.border
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: 24,
                        height: 50,
                        radius: "sm",
                        backgroundColor: unref(theme).colors.accent
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: 24,
                        height: 72,
                        radius: "sm",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"])
                    ];
                  }
                }),
                _: 1
              }, _parent2, _scopeId));
            }
          } else {
            return [
              ["data-table", "carousel", "range-slider", "calendar", "rating", "tree-view"].includes(__props.id) ? (openBlock(), createBlock(_component_m_row, {
                key: 0,
                gap: "md",
                padding: "md",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_icon, {
                    name: __props.id === "data-table" ? "table" : __props.id === "carousel" ? "gallery-horizontal" : __props.id === "range-slider" ? "sliders-horizontal" : __props.id === "calendar" ? "calendar-days" : __props.id === "rating" ? "star" : "folder-tree",
                    size: 28,
                    tone: blue.value ? "accent" : "primary"
                  }, null, 8, ["name", "tone"]),
                  createVNode(_component_m_column, {
                    grow: 1,
                    gap: "sm"
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        height: 7,
                        width: "80%",
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        height: 7,
                        width: "55%",
                        radius: "full",
                        backgroundColor: soft.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        height: 7,
                        width: "65%",
                        radius: "full",
                        backgroundColor: soft.value
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              }, 8, ["backgroundColor"])) : ["popover", "menu", "app-bar", "tab-bar", "time-picker", "virtual-list"].includes(__props.id) ? (openBlock(), createBlock(_component_m_row, {
                key: 1,
                gap: "md",
                padding: "md",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_icon, {
                    name: __props.id === "time-picker" ? "clock" : __props.id === "virtual-list" ? "list" : __props.id === "menu" ? "ellipsis" : __props.id === "popover" ? "message-circle" : __props.id === "app-bar" ? "arrow-left" : "compass",
                    size: 32
                  }, null, 8, ["name"]),
                  createVNode(_component_m_column, {
                    gap: "sm",
                    grow: 1
                  }, {
                    default: withCtx(() => [
                      (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                        return createVNode(_component_m_box, {
                          key: n,
                          height: 6,
                          width: n === 2 ? "70%" : "100%",
                          radius: "full",
                          backgroundColor: color.value
                        }, null, 8, ["width", "backgroundColor"]);
                      }), 64))
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              }, 8, ["backgroundColor"])) : ["date-picker", "date-range-picker"].includes(__props.id) ? (openBlock(), createBlock(_component_m_column, {
                key: 2,
                gap: "sm",
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_icon, {
                    name: "calendar",
                    size: 24,
                    tone: blue.value ? "accent" : "primary"
                  }, null, 8, ["tone"]),
                  (openBlock(), createBlock(Fragment, null, renderList(2, (row) => {
                    return createVNode(_component_m_row, {
                      key: row,
                      gap: "xs"
                    }, {
                      default: withCtx(() => [
                        (openBlock(), createBlock(Fragment, null, renderList(7, (day) => {
                          return createVNode(_component_m_box, {
                            key: day,
                            width: 12,
                            height: 12,
                            radius: "sm",
                            backgroundColor: (__props.id === "date-range-picker" ? day > 2 && day < 6 : day === 4 && row === 2) ? color.value : unref(theme).colors.surface
                          }, null, 8, ["backgroundColor"]);
                        }), 64))
                      ]),
                      _: 2
                    }, 1024);
                  }), 64))
                ]),
                _: 1
              })) : __props.id === "combobox" ? (openBlock(), createBlock(_component_m_column, {
                key: 3,
                gap: "xs"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, {
                    padding: "sm",
                    radius: "md",
                    gap: "sm",
                    backgroundColor: unref(theme).colors.surface
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_icon, {
                        name: "search",
                        size: "sm",
                        tone: blue.value ? "accent" : "primary"
                      }, null, 8, ["tone"]),
                      createVNode(_component_m_box, {
                        width: 50,
                        height: 6,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"]),
                  (openBlock(), createBlock(Fragment, null, renderList(2, (n) => {
                    return createVNode(_component_m_row, {
                      key: n,
                      paddingX: "sm",
                      gap: "sm"
                    }, {
                      default: withCtx(() => [
                        createVNode(_component_m_box, {
                          width: 7,
                          height: 7,
                          radius: "full",
                          backgroundColor: color.value
                        }, null, 8, ["backgroundColor"]),
                        createVNode(_component_m_box, {
                          width: n === 1 ? 65 : 45,
                          height: 5,
                          radius: "full",
                          backgroundColor: color.value
                        }, null, 8, ["width", "backgroundColor"])
                      ]),
                      _: 2
                    }, 1024);
                  }), 64))
                ]),
                _: 1
              })) : __props.id === "file-picker" ? (openBlock(), createBlock(_component_m_column, {
                key: 4,
                gap: "sm",
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_icon, {
                    name: "file-text",
                    size: 36,
                    tone: blue.value ? "accent" : "primary"
                  }, null, 8, ["tone"]),
                  createVNode(_component_m_row, { gap: "xs" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 54,
                        height: 5,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: 18,
                        height: 5,
                        radius: "full",
                        backgroundColor: unref(theme).colors.surface
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              })) : ["form-group", "form-errors"].includes(__props.id) ? (openBlock(), createBlock(_component_m_column, {
                key: 5,
                gap: "sm",
                padding: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_text, {
                    variant: "caption",
                    tone: blue.value ? "accent" : "primary"
                  }, {
                    default: withCtx(() => [
                      createTextVNode(toDisplayString(unref(t)(__props.id === "form-errors" ? "↗ Revisar" : "Seu encontro")), 1)
                    ]),
                    _: 1
                  }, 8, ["tone"]),
                  (openBlock(), createBlock(Fragment, null, renderList(2, (n) => {
                    return createVNode(_component_m_box, {
                      key: n,
                      height: 15,
                      radius: "sm",
                      backgroundColor: soft.value
                    }, null, 8, ["backgroundColor"]);
                  }), 64))
                ]),
                _: 1
              }, 8, ["backgroundColor"])) : ["steps", "pagination"].includes(__props.id) ? (openBlock(), createBlock(_component_m_row, {
                key: 6,
                gap: "sm",
                justify: "center"
              }, {
                default: withCtx(() => [
                  (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                    return createVNode(_component_m_column, {
                      key: n,
                      width: 28,
                      height: 28,
                      radius: "full",
                      align: "center",
                      justify: "center",
                      backgroundColor: n === 2 ? color.value : unref(theme).colors.surface
                    }, {
                      default: withCtx(() => [
                        createVNode(_component_m_text, {
                          variant: "caption",
                          tone: n === 2 ? "onPrimary" : blue.value ? "accent" : "primary"
                        }, {
                          default: withCtx(() => [
                            createTextVNode(toDisplayString(unref(t)(n)), 1)
                          ]),
                          _: 2
                        }, 1032, ["tone"])
                      ]),
                      _: 2
                    }, 1032, ["backgroundColor"]);
                  }), 64))
                ]),
                _: 1
              })) : __props.id === "button" ? (openBlock(), createBlock(_component_m_column, {
                key: 7,
                gap: "sm",
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_column, {
                    paddingX: "md",
                    paddingY: "sm",
                    radius: "full",
                    backgroundColor: color.value
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_text, {
                        variant: "caption",
                        tone: "onPrimary"
                      }, {
                        default: withCtx(() => [
                          createTextVNode(toDisplayString(unref(t)("Mavis ↗")), 1)
                        ]),
                        _: 1
                      })
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"]),
                  createVNode(_component_m_row, { gap: "xs" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 6,
                        height: 6,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: 6,
                        height: 6,
                        radius: "full",
                        backgroundColor: unref(theme).colors.surface
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: 6,
                        height: 6,
                        radius: "full",
                        backgroundColor: unref(theme).colors.surface
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              })) : __props.id === "chip" ? (openBlock(), createBlock(_component_m_column, {
                key: 8,
                gap: "sm",
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, {
                    paddingX: "md",
                    paddingY: "sm",
                    gap: "xs",
                    radius: "full",
                    backgroundColor: color.value
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_icon, {
                        name: "check",
                        tone: "onPrimary",
                        size: "sm"
                      }),
                      createVNode(_component_m_text, {
                        variant: "caption",
                        tone: "onPrimary"
                      }, {
                        default: withCtx(() => [
                          createTextVNode(toDisplayString(unref(t)("Design")), 1)
                        ]),
                        _: 1
                      })
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"]),
                  createVNode(_component_m_row, {
                    paddingX: "md",
                    paddingY: "sm",
                    gap: "sm",
                    radius: "full",
                    backgroundColor: unref(theme).colors.surface
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_text, { variant: "caption" }, {
                        default: withCtx(() => [
                          createTextVNode(toDisplayString(unref(t)("Vue")), 1)
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_icon, {
                        name: "x",
                        size: "sm",
                        tone: "muted"
                      })
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "empty-state" ? (openBlock(), createBlock(_component_m_column, {
                key: 9,
                gap: "sm",
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_column, {
                    width: 48,
                    height: 48,
                    radius: "full",
                    align: "center",
                    justify: "center",
                    backgroundColor: unref(theme).colors.surface
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_icon, {
                        name: "inbox",
                        tone: "accent"
                      })
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"]),
                  createVNode(_component_m_box, {
                    width: "65%",
                    height: 6,
                    radius: "full",
                    backgroundColor: color.value
                  }, null, 8, ["backgroundColor"]),
                  createVNode(_component_m_box, {
                    width: "40%",
                    height: 4,
                    radius: "full",
                    backgroundColor: unref(theme).colors.border
                  }, null, 8, ["backgroundColor"]),
                  createVNode(_component_m_box, {
                    width: 52,
                    height: 14,
                    radius: "full",
                    backgroundColor: color.value
                  }, null, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "accordion" ? (openBlock(), createBlock(_component_m_column, {
                key: 10,
                gap: "xs"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_column, {
                    padding: "sm",
                    radius: "sm",
                    gap: "sm",
                    backgroundColor: unref(theme).colors.surface
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_row, { justify: "between" }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: "65%",
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_icon, {
                            name: "chevron-up",
                            size: "sm",
                            tone: "primary"
                          })
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_box, {
                        width: "90%",
                        height: 4,
                        radius: "full",
                        backgroundColor: unref(theme).colors.border
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: "60%",
                        height: 4,
                        radius: "full",
                        backgroundColor: unref(theme).colors.border
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"]),
                  createVNode(_component_m_row, {
                    padding: "sm",
                    radius: "sm",
                    justify: "between",
                    backgroundColor: unref(theme).colors.surface
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: "55%",
                        height: 6,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_icon, {
                        name: "chevron-down",
                        size: "sm",
                        tone: "primary"
                      })
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "segmented-control" ? (openBlock(), createBlock(_component_m_column, {
                key: 11,
                gap: "md"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, {
                    padding: "xs",
                    gap: "xs",
                    radius: "md",
                    backgroundColor: unref(theme).colors.surface
                  }, {
                    default: withCtx(() => [
                      (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                        return createVNode(_component_m_column, {
                          key: n,
                          width: 0,
                          grow: 1,
                          height: 34,
                          radius: "sm",
                          align: "center",
                          justify: "center",
                          backgroundColor: n === 2 ? color.value : unref(theme).colors.elevated
                        }, {
                          default: withCtx(() => [
                            createVNode(_component_m_box, {
                              width: 14,
                              height: 4,
                              radius: "full",
                              backgroundColor: n === 2 ? unref(theme).colors.surface : color.value
                            }, null, 8, ["backgroundColor"])
                          ]),
                          _: 2
                        }, 1032, ["backgroundColor"]);
                      }), 64))
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"]),
                  createVNode(_component_m_row, {
                    gap: "sm",
                    height: 28,
                    align: "end"
                  }, {
                    default: withCtx(() => [
                      (openBlock(), createBlock(Fragment, null, renderList(5, (n) => {
                        return createVNode(_component_m_box, {
                          key: n,
                          width: 0,
                          grow: 1,
                          height: 8 + n * 4,
                          radius: "sm",
                          backgroundColor: color.value
                        }, null, 8, ["height", "backgroundColor"]);
                      }), 64))
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              })) : __props.id === "progress" ? (openBlock(), createBlock(_component_m_column, {
                key: 12,
                gap: "md"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, {
                    justify: "between",
                    align: "end"
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_text, {
                        variant: "title",
                        tone: "accent"
                      }, {
                        default: withCtx(() => [
                          createTextVNode("72%")
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_icon, {
                        name: "download",
                        tone: "accent",
                        size: "sm"
                      })
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_progress, {
                    value: 72,
                    label: unref(t)("Progresso demonstrativo"),
                    tone: "accent",
                    size: "lg",
                    accessibilityHidden: true
                  }, null, 8, ["label"]),
                  createVNode(_component_m_box, {
                    width: "45%",
                    height: 5,
                    radius: "full",
                    backgroundColor: unref(theme).colors.surface
                  }, null, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "alert" ? (openBlock(), createBlock(_component_m_column, {
                key: 13,
                gap: "sm",
                padding: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, { gap: "sm" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_icon, {
                        name: "circle-check",
                        tone: "primary"
                      }),
                      createVNode(_component_m_box, {
                        width: 48,
                        height: 7,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_box, {
                    width: "90%",
                    height: 5,
                    radius: "full",
                    backgroundColor: unref(theme).colors.border
                  }, null, 8, ["backgroundColor"]),
                  createVNode(_component_m_box, {
                    width: "60%",
                    height: 5,
                    radius: "full",
                    backgroundColor: unref(theme).colors.border
                  }, null, 8, ["backgroundColor"])
                ]),
                _: 1
              }, 8, ["backgroundColor"])) : __props.id === "input" ? (openBlock(), createBlock(_component_m_column, {
                key: 14,
                gap: "sm"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_text, {
                    variant: "caption",
                    tone: "primary"
                  }, {
                    default: withCtx(() => [
                      createTextVNode(toDisplayString(unref(t)("Seu nome")), 1)
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_row, {
                    padding: "sm",
                    radius: "sm",
                    gap: "xs",
                    backgroundColor: unref(theme).colors.surface
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_text, { variant: "heading" }, {
                        default: withCtx(() => [
                          createTextVNode(toDisplayString(unref(t)("Mavis")), 1)
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_box, {
                        width: 2,
                        height: 22,
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"]),
                  createVNode(_component_m_box, {
                    width: "55%",
                    height: 4,
                    radius: "full",
                    backgroundColor: color.value
                  }, null, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "icon" ? (openBlock(), createBlock(_component_m_row, {
                key: 15,
                gap: "lg",
                justify: "center",
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_icon, {
                    name: "heart",
                    size: 30,
                    tone: "primary"
                  }),
                  createVNode(_component_m_icon, {
                    name: "star",
                    size: 42,
                    tone: "accent"
                  }),
                  createVNode(_component_m_icon, {
                    name: "bell",
                    size: 30,
                    tone: "primary"
                  })
                ]),
                _: 1
              })) : __props.id === "list-item" ? (openBlock(), createBlock(_component_m_column, {
                key: 16,
                gap: "sm",
                padding: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, { gap: "sm" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_avatar, {
                        name: "Marina Costa",
                        size: "sm",
                        accessibilityHidden: true
                      }),
                      createVNode(_component_m_column, {
                        width: 0,
                        grow: 1,
                        gap: "xs"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: "80%",
                            height: 6,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            width: "55%",
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.border
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_icon, {
                        name: "chevron-right",
                        size: "sm",
                        tone: "muted"
                      })
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_separator),
                  createVNode(_component_m_row, { gap: "sm" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_avatar, {
                        name: "Noah Kim",
                        size: "sm",
                        accessibilityHidden: true
                      }),
                      createVNode(_component_m_box, {
                        width: 0,
                        grow: 1,
                        height: 6,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              }, 8, ["backgroundColor"])) : __props.id === "separator" ? (openBlock(), createBlock(_component_m_column, {
                key: 17,
                gap: "md",
                padding: "md",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_box, {
                    height: 8,
                    width: "65%",
                    radius: "full",
                    backgroundColor: color.value
                  }, null, 8, ["backgroundColor"]),
                  createVNode(_component_m_separator),
                  createVNode(_component_m_row, {
                    height: 24,
                    justify: "center"
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_icon, {
                        name: "sparkles",
                        tone: "primary"
                      }),
                      createVNode(_component_m_separator, {
                        orientation: "vertical",
                        spacing: "md"
                      }),
                      createVNode(_component_m_icon, {
                        name: "heart",
                        tone: "accent"
                      })
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              }, 8, ["backgroundColor"])) : __props.id === "avatar" ? (openBlock(), createBlock(_component_m_row, {
                key: 18,
                gap: "sm",
                justify: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_avatar, {
                    name: "Mavis Studio",
                    size: "lg",
                    accessibilityHidden: true
                  }),
                  createVNode(_component_m_avatar, {
                    shape: "square",
                    accessibilityHidden: true
                  })
                ]),
                _: 1
              })) : __props.id === "badge" ? (openBlock(), createBlock(_component_m_column, {
                key: 19,
                gap: "sm",
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_badge, {
                    text: unref(t)("Destaque"),
                    tone: "primary",
                    accessibilityHidden: true
                  }, null, 8, ["text"]),
                  createVNode(_component_m_row, {
                    gap: "sm",
                    justify: "center"
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_badge, {
                        text: unref(t)("Design"),
                        tone: "accent",
                        size: "sm",
                        accessibilityHidden: true
                      }, null, 8, ["text"]),
                      createVNode(_component_m_badge, {
                        text: unref(t)(8),
                        size: "sm",
                        accessibilityHidden: true
                      }, null, 8, ["text"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              })) : __props.id === "skeleton" ? (openBlock(), createBlock(_component_m_column, {
                key: 20,
                gap: "sm",
                padding: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, { gap: "sm" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_skeleton, {
                        width: 28,
                        height: 28,
                        radius: "full",
                        shrink: 0,
                        animated: false
                      }),
                      createVNode(_component_m_column, {
                        width: 0,
                        grow: 1,
                        gap: "xs"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_skeleton, {
                            height: 6,
                            animated: false
                          }),
                          createVNode(_component_m_skeleton, {
                            width: "60%",
                            height: 6,
                            animated: false
                          })
                        ]),
                        _: 1
                      })
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_skeleton, {
                    height: 28,
                    radius: "sm",
                    animated: false
                  }),
                  createVNode(_component_m_skeleton, {
                    width: "70%",
                    height: 6,
                    animated: false
                  })
                ]),
                _: 1
              }, 8, ["backgroundColor"])) : __props.id === "tabs" ? (openBlock(), createBlock(_component_m_column, {
                key: 21,
                gap: "sm",
                padding: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, { gap: "sm" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 40,
                        height: 6,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: 30,
                        height: 6,
                        radius: "full",
                        backgroundColor: unref(theme).colors.border
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_box, {
                    width: 40,
                    height: 3,
                    radius: "full",
                    backgroundColor: color.value,
                    style: { alignSelf: "flex-start" }
                  }, null, 8, ["backgroundColor"]),
                  createVNode(_component_m_column, {
                    padding: "sm",
                    radius: "sm",
                    gap: "xs",
                    backgroundColor: soft.value
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: "75%",
                        height: 5,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: "55%",
                        height: 4,
                        radius: "full",
                        backgroundColor: unref(theme).colors.muted
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"])
                ]),
                _: 1
              }, 8, ["backgroundColor"])) : __props.id === "dialog" ? (openBlock(), createBlock(_component_m_column, {
                key: 22,
                padding: "sm",
                gap: "sm",
                radius: "md",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_icon, {
                    name: "circle-check",
                    tone: "primary",
                    size: 22
                  }),
                  createVNode(_component_m_box, {
                    width: "75%",
                    height: 5,
                    radius: "full",
                    backgroundColor: color.value
                  }, null, 8, ["backgroundColor"]),
                  createVNode(_component_m_box, {
                    width: "95%",
                    height: 4,
                    radius: "full",
                    backgroundColor: unref(theme).colors.border
                  }, null, 8, ["backgroundColor"]),
                  createVNode(_component_m_row, { gap: "xs" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        grow: 1,
                        width: 0,
                        height: 20,
                        radius: "sm",
                        backgroundColor: soft.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        grow: 1,
                        width: 0,
                        height: 20,
                        radius: "sm",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              }, 8, ["backgroundColor"])) : __props.id === "toast" ? (openBlock(), createBlock(_component_m_column, {
                key: 23,
                gap: "xs"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, {
                    padding: "sm",
                    gap: "sm",
                    radius: "sm",
                    backgroundColor: unref(theme).colors.surface
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_icon, {
                        name: "circle-check",
                        tone: "primary",
                        size: 22
                      }),
                      createVNode(_component_m_column, {
                        gap: "sm",
                        grow: 1,
                        width: 0
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: "80%",
                            height: 5,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_box, {
                            width: "60%",
                            height: 4,
                            radius: "full",
                            backgroundColor: unref(theme).colors.muted
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_icon, {
                        name: "x",
                        tone: "muted",
                        size: 12
                      })
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"]),
                  createVNode(_component_m_box, {
                    width: "80%",
                    height: 5,
                    radius: "full",
                    backgroundColor: color.value,
                    style: { opacity: 0.2, horizontalAlignment: "center" }
                  }, null, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "select" ? (openBlock(), createBlock(_component_m_column, {
                key: 24,
                gap: "xs"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, {
                    padding: "sm",
                    gap: "sm",
                    justify: "between",
                    radius: "sm",
                    backgroundColor: unref(theme).colors.surface
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 52,
                        height: 6,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_icon, {
                        name: "chevron-down",
                        tone: "accent",
                        size: 18
                      })
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"]),
                  createVNode(_component_m_column, {
                    padding: "sm",
                    gap: "sm",
                    radius: "sm",
                    backgroundColor: unref(theme).colors.surface
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_row, {
                        gap: "sm",
                        justify: "between"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 60,
                            height: 5,
                            radius: "full",
                            backgroundColor: color.value
                          }, null, 8, ["backgroundColor"]),
                          createVNode(_component_m_icon, {
                            name: "check",
                            tone: "accent",
                            size: 14
                          })
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_box, {
                        width: 44,
                        height: 5,
                        radius: "full",
                        backgroundColor: unref(theme).colors.muted
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "radio" ? (openBlock(), createBlock(_component_m_column, {
                key: 25,
                gap: "sm",
                align: "center"
              }, {
                default: withCtx(() => [
                  (openBlock(), createBlock(Fragment, null, renderList(2, (n) => {
                    return createVNode(_component_m_row, {
                      key: n,
                      gap: "sm"
                    }, {
                      default: withCtx(() => [
                        createVNode(_component_m_column, {
                          width: 36,
                          height: 36,
                          radius: "full",
                          align: "center",
                          justify: "center",
                          style: { borderWidth: 3, borderColor: color.value }
                        }, {
                          default: withCtx(() => [
                            n === 1 ? (openBlock(), createBlock(_component_m_box, {
                              key: 0,
                              width: 18,
                              height: 18,
                              radius: "full",
                              backgroundColor: color.value
                            }, null, 8, ["backgroundColor"])) : createCommentVNode("", true)
                          ]),
                          _: 2
                        }, 1032, ["style"]),
                        createVNode(_component_m_box, {
                          width: 48,
                          height: 6,
                          radius: "full",
                          backgroundColor: n === 1 ? color.value : unref(theme).colors.muted
                        }, null, 8, ["backgroundColor"])
                      ]),
                      _: 2
                    }, 1024);
                  }), 64))
                ]),
                _: 1
              })) : __props.id === "checkbox" ? (openBlock(), createBlock(_component_m_column, {
                key: 26,
                gap: "sm",
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, { gap: "sm" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_column, {
                        width: 36,
                        height: 36,
                        radius: "sm",
                        align: "center",
                        justify: "center",
                        backgroundColor: color.value
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_icon, {
                            name: "check",
                            size: 24,
                            tone: "onPrimary"
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: 48,
                        height: 6,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_row, { gap: "sm" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_column, {
                        width: 36,
                        height: 36,
                        radius: "sm",
                        align: "center",
                        justify: "center",
                        backgroundColor: color.value
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_box, {
                            width: 16,
                            height: 3,
                            radius: "full",
                            backgroundColor: unref(theme).colors.onPrimary
                          }, null, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: 48,
                        height: 6,
                        radius: "full",
                        backgroundColor: unref(theme).colors.muted
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              })) : __props.id === "switch" ? (openBlock(), createBlock(_component_m_column, {
                key: 27,
                align: "center",
                gap: "sm"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, {
                    width: 80,
                    height: 42,
                    padding: 5,
                    radius: "full",
                    justify: "end",
                    backgroundColor: color.value
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 32,
                        height: 32,
                        radius: "full",
                        backgroundColor: unref(theme).colors.onPrimary
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"]),
                  createVNode(_component_m_row, {
                    width: 80,
                    height: 42,
                    padding: 5,
                    radius: "full",
                    backgroundColor: unref(theme).colors.muted
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 32,
                        height: 32,
                        radius: "full",
                        backgroundColor: unref(theme).colors.surface
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "slider" ? (openBlock(), createBlock(_component_m_column, {
                key: 28,
                gap: "md"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, {
                    justify: "between",
                    align: "end"
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_text, {
                        variant: "heading",
                        tone: "accent"
                      }, {
                        default: withCtx(() => [
                          createTextVNode("72")
                        ]),
                        _: 1
                      }),
                      createVNode(_component_m_text, {
                        variant: "caption",
                        tone: "accent"
                      }, {
                        default: withCtx(() => [
                          createTextVNode("%")
                        ]),
                        _: 1
                      })
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_row, { gap: "none" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        grow: 7,
                        width: 0,
                        height: 6,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        width: 18,
                        height: 18,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        grow: 3,
                        width: 0,
                        height: 6,
                        radius: "full",
                        backgroundColor: unref(theme).colors.surface
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              })) : __props.id === "card" ? (openBlock(), createBlock(_component_m_column, {
                key: 29,
                padding: "sm",
                gap: "sm",
                radius: "sm",
                backgroundColor: unref(theme).colors.surface
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, { justify: "between" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 26,
                        height: 26,
                        radius: "sm",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_text, {
                        variant: "caption",
                        tone: "primary"
                      }, {
                        default: withCtx(() => [
                          createTextVNode("✦")
                        ]),
                        _: 1
                      })
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_box, {
                    width: "72%",
                    height: 5,
                    radius: "full",
                    backgroundColor: unref(theme).colors.border
                  }, null, 8, ["backgroundColor"]),
                  createVNode(_component_m_box, {
                    width: "45%",
                    height: 5,
                    radius: "full",
                    backgroundColor: soft.value
                  }, null, 8, ["backgroundColor"])
                ]),
                _: 1
              }, 8, ["backgroundColor"])) : __props.id === "text" ? (openBlock(), createBlock(_component_m_column, {
                key: 30,
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_text, {
                    variant: "display",
                    tone: "accent"
                  }, {
                    default: withCtx(() => [
                      createTextVNode(toDisplayString(unref(t)("Aa")), 1)
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_text, {
                    variant: "overline",
                    tone: "accent"
                  }, {
                    default: withCtx(() => [
                      createTextVNode(toDisplayString(unref(t)("TYPE & TONE")), 1)
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              })) : __props.id === "row" ? (openBlock(), createBlock(_component_m_row, {
                key: 31,
                gap: "xs",
                align: "stretch"
              }, {
                default: withCtx(() => [
                  (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                    return createVNode(_component_m_box, {
                      key: n,
                      grow: 1,
                      width: 0,
                      height: 64,
                      radius: "sm",
                      backgroundColor: n === 2 ? unref(theme).colors.accent : color.value
                    }, null, 8, ["backgroundColor"]);
                  }), 64))
                ]),
                _: 1
              })) : __props.id === "column" ? (openBlock(), createBlock(_component_m_column, {
                key: 32,
                gap: "xs"
              }, {
                default: withCtx(() => [
                  (openBlock(), createBlock(Fragment, null, renderList(3, (n) => {
                    return createVNode(_component_m_box, {
                      key: n,
                      height: 20,
                      radius: "sm",
                      backgroundColor: n === 2 ? unref(theme).colors.primary : color.value
                    }, null, 8, ["backgroundColor"]);
                  }), 64))
                ]),
                _: 1
              })) : __props.id === "box" ? (openBlock(), createBlock(_component_m_box, {
                key: 33,
                height: 90
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_column, {
                    align: "start",
                    justify: "start"
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 70,
                        height: 64,
                        radius: "sm",
                        backgroundColor: unref(theme).colors.accent
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_column, {
                    align: "end",
                    justify: "end"
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_column, {
                        width: 70,
                        height: 64,
                        radius: "sm",
                        align: "center",
                        justify: "center",
                        backgroundColor: color.value
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_text, {
                            variant: "heading",
                            tone: "onPrimary"
                          }, {
                            default: withCtx(() => [
                              createTextVNode("✦")
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              })) : __props.id === "screen" ? (openBlock(), createBlock(_component_m_column, {
                key: 34,
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_column, {
                    width: 64,
                    height: 100,
                    padding: 7,
                    radius: "sm",
                    gap: "xs",
                    backgroundColor: color.value
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 20,
                        height: 4,
                        radius: "full",
                        backgroundColor: unref(theme).colors.onAccent
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        height: 38,
                        radius: "sm",
                        backgroundColor: soft.value
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        height: 26,
                        radius: "sm",
                        backgroundColor: unref(theme).colors.onAccent
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "sheet" ? (openBlock(), createBlock(_component_m_column, {
                key: 35,
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_column, {
                    width: 64,
                    height: 100,
                    padding: 7,
                    radius: "sm",
                    gap: "xs",
                    backgroundColor: soft.value
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 20,
                        height: 4,
                        radius: "full",
                        backgroundColor: unref(theme).colors.border
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        height: 20,
                        radius: "sm",
                        backgroundColor: unref(theme).colors.surface
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_column, {
                        grow: 1,
                        height: 0,
                        justify: "end"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_column, {
                            padding: 6,
                            radius: "sm",
                            gap: "xs",
                            backgroundColor: color.value
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_m_box, {
                                width: 14,
                                height: 3,
                                radius: "full",
                                backgroundColor: unref(theme).colors.onPrimary
                              }, null, 8, ["backgroundColor"]),
                              createVNode(_component_m_box, {
                                height: 14,
                                radius: "sm",
                                backgroundColor: unref(theme).colors.primarySoft
                              }, null, 8, ["backgroundColor"])
                            ]),
                            _: 1
                          }, 8, ["backgroundColor"])
                        ]),
                        _: 1
                      })
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "number-input" ? (openBlock(), createBlock(_component_m_row, {
                key: 36,
                gap: "sm",
                align: "center",
                justify: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_column, {
                    width: 28,
                    height: 32,
                    radius: "sm",
                    backgroundColor: soft.value,
                    align: "center",
                    justify: "center"
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_text, { tone: "primary" }, {
                        default: withCtx(() => [
                          createTextVNode("−")
                        ]),
                        _: 1
                      })
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"]),
                  createVNode(_component_m_text, {
                    variant: "title",
                    tone: "primary"
                  }, {
                    default: withCtx(() => [
                      createTextVNode("04")
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_column, {
                    width: 28,
                    height: 32,
                    radius: "sm",
                    backgroundColor: color.value,
                    align: "center",
                    justify: "center"
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_text, { tone: "onPrimary" }, {
                        default: withCtx(() => [
                          createTextVNode("+")
                        ]),
                        _: 1
                      })
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "multi-select" ? (openBlock(), createBlock(_component_m_column, {
                key: 37,
                gap: "sm",
                align: "center"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, { gap: "xs" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_column, {
                        width: 64,
                        height: 26,
                        radius: "full",
                        backgroundColor: color.value,
                        align: "center",
                        justify: "center"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_text, {
                            variant: "caption",
                            tone: "onPrimary"
                          }, {
                            default: withCtx(() => [
                              createTextVNode("✓ A")
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"]),
                      createVNode(_component_m_column, {
                        width: 38,
                        height: 26,
                        radius: "full",
                        backgroundColor: soft.value,
                        align: "center",
                        justify: "center"
                      }, {
                        default: withCtx(() => [
                          createVNode(_component_m_text, {
                            variant: "caption",
                            tone: "primary"
                          }, {
                            default: withCtx(() => [
                              createTextVNode("B")
                            ]),
                            _: 1
                          })
                        ]),
                        _: 1
                      }, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_column, {
                    width: 86,
                    height: 26,
                    radius: "full",
                    backgroundColor: unref(theme).colors.accentSoft,
                    align: "center",
                    justify: "center"
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_text, {
                        variant: "caption",
                        tone: "accent"
                      }, {
                        default: withCtx(() => [
                          createTextVNode("✓ C")
                        ]),
                        _: 1
                      })
                    ]),
                    _: 1
                  }, 8, ["backgroundColor"])
                ]),
                _: 1
              })) : __props.id === "image" ? (openBlock(), createBlock(_component_m_column, {
                key: 38,
                width: 104,
                height: 76,
                radius: "md",
                backgroundColor: soft.value,
                padding: "sm",
                gap: "xs",
                justify: "between"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_row, { justify: "end" }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 20,
                        height: 20,
                        radius: "full",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  }),
                  createVNode(_component_m_row, {
                    gap: "xs",
                    align: "end"
                  }, {
                    default: withCtx(() => [
                      createVNode(_component_m_box, {
                        width: 40,
                        height: 24,
                        radius: "sm",
                        backgroundColor: unref(theme).colors.accent
                      }, null, 8, ["backgroundColor"]),
                      createVNode(_component_m_box, {
                        grow: 1,
                        height: 16,
                        radius: "sm",
                        backgroundColor: color.value
                      }, null, 8, ["backgroundColor"])
                    ]),
                    _: 1
                  })
                ]),
                _: 1
              }, 8, ["backgroundColor"])) : (openBlock(), createBlock(_component_m_row, {
                key: 39,
                gap: "sm",
                justify: "center",
                align: "end"
              }, {
                default: withCtx(() => [
                  createVNode(_component_m_box, {
                    width: 24,
                    height: 30,
                    radius: "sm",
                    backgroundColor: unref(theme).colors.border
                  }, null, 8, ["backgroundColor"]),
                  createVNode(_component_m_box, {
                    width: 24,
                    height: 50,
                    radius: "sm",
                    backgroundColor: unref(theme).colors.accent
                  }, null, 8, ["backgroundColor"]),
                  createVNode(_component_m_box, {
                    width: 24,
                    height: 72,
                    radius: "sm",
                    backgroundColor: color.value
                  }, null, 8, ["backgroundColor"])
                ]),
                _: 1
              }))
            ];
          }
        }),
        _: 1
      }, _parent));
    };
  }
});
const _sfc_setup$1 = _sfc_main$1.setup;
_sfc_main$1.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("../examples/catalog/shared/ComponentArtwork.vue");
  return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
const _sfc_main = {
  __name: "ComponentGallery",
  __ssrInlineRender: true,
  setup(__props) {
    const ComponentArtwork = {
      ..._sfc_main$1,
      components: {
        MAvatar,
        MBadge,
        MBox,
        MColumn,
        MIcon,
        MProgress,
        MRow,
        MSeparator,
        MSkeleton,
        MText
      }
    };
    const { lang } = useData();
    const pt = computed(() => lang.value === "pt-BR");
    const prefix = computed(() => pt.value ? "/pt-BR" : "");
    const query = ref("");
    const selected = ref("all");
    const root = ref(null);
    const count = componentCategories.reduce((total, group) => total + group.items.length, 0);
    const slug = (value) => value.toLowerCase().replace(/[^a-z]+/g, "-");
    const normalize2 = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const groups = computed(
      () => componentCategories.filter((group) => selected.value === "all" || selected.value === group.name[0]).map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => normalize2(item.join(" ")).includes(normalize2(query.value.trim()))
        )
      })).filter((group) => group.items.length)
    );
    const results = computed(() => groups.value.reduce((total, group) => total + group.items.length, 0));
    const motion = useWebMotion(root);
    let ready = false;
    motion.use(() => {
      ready = true;
      return () => {
        ready = false;
      };
    });
    watch$1([query, selected], () => {
      if (ready) animateLayout(motion.scope(), root.value, { duration: 450, bounce: 0.08, size: false });
    });
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<div${ssrRenderAttrs(mergeProps({ class: "component-gallery vp-raw" }, _attrs))} data-v-f1c29529><div class="gallery-search" data-v-f1c29529><span aria-hidden="true" data-v-f1c29529>⌕</span><label class="visually-hidden" for="component-search" data-v-f1c29529>${ssrInterpolate(pt.value ? "Buscar componentes" : "Search components")}</label><input id="component-search"${ssrRenderAttr("value", query.value)} type="search"${ssrRenderAttr("placeholder", pt.value ? "Encontre sua próxima peça…" : "Find your next building block…")} data-v-f1c29529><span data-v-f1c29529>${ssrInterpolate(unref(count))}</span></div><div class="gallery-filters" role="group"${ssrRenderAttr("aria-label", pt.value ? "Categorias de componentes" : "Component categories")} data-v-f1c29529><button type="button"${ssrRenderAttr("aria-pressed", selected.value === "all")} data-v-f1c29529>${ssrInterpolate(pt.value ? "Todos" : "All")} <small data-v-f1c29529>${ssrInterpolate(unref(count))}</small></button><!--[-->`);
      ssrRenderList(unref(componentCategories), (category) => {
        _push(`<button type="button"${ssrRenderAttr("aria-pressed", selected.value === category.name[0])} data-v-f1c29529>${ssrInterpolate(category.name[pt.value ? 1 : 0])} <small data-v-f1c29529>${ssrInterpolate(category.items.length)}</small></button>`);
      });
      _push(`<!--]--></div><div class="gallery-note" data-v-f1c29529><span role="status" data-v-f1c29529>${ssrInterpolate(pt.value ? `${results.value} componentes. Possibilidades sem fim.` : `${results.value} components. Endless possibility.`)}</span><a${ssrRenderAttr("href", `${prefix.value}/guide/themes`)} data-v-f1c29529>${ssrInterpolate(pt.value ? "Explore os temas" : "Explore themes")} ↗</a></div><div class="gallery-results" data-v-f1c29529><!--[-->`);
      ssrRenderList(groups.value, (group) => {
        _push(`<section${ssrRenderAttr("id", slug(group.name[0]))} data-v-f1c29529><div class="gallery-section-title" data-v-f1c29529><h2 data-v-f1c29529>${ssrInterpolate(group.name[pt.value ? 1 : 0])}</h2><span data-v-f1c29529>${ssrInterpolate(group.items.length)}</span></div><div class="gallery-grid" data-v-f1c29529><!--[-->`);
        ssrRenderList(group.items, ([id, name, en, br]) => {
          _push(`<a class="gallery-card"${ssrRenderAttr("href", `${prefix.value}/components/${id}`)} data-v-f1c29529>`);
          _push(ssrRenderComponent(ComponentArtwork, { id }, null, _parent));
          _push(`<div class="gallery-card-title" data-v-f1c29529><h3 data-v-f1c29529>${ssrInterpolate(name)}</h3>`);
          if (unref(componentUpdates)[id]) {
            _push(`<span class="${ssrRenderClass([unref(componentUpdates)[id], "catalog-status"])}"${ssrRenderAttr("title", unref(statusDescription)(id, pt.value))} data-v-f1c29529>${ssrInterpolate(unref(statusLabel)(id, pt.value))}</span>`);
          } else {
            _push(`<!---->`);
          }
          _push(`<span aria-hidden="true" data-v-f1c29529>↗</span></div><p data-v-f1c29529>${ssrInterpolate(pt.value ? br : en)}</p><code data-v-f1c29529>${ssrInterpolate(id === "radio" ? "m-radio-group" : `m-${id}`)}</code></a>`);
        });
        _push(`<!--]--></div></section>`);
      });
      _push(`<!--]--></div>`);
      if (!results.value) {
        _push(`<div class="gallery-empty" data-v-f1c29529><span aria-hidden="true" data-v-f1c29529>✳</span><h2 data-v-f1c29529>${ssrInterpolate(pt.value ? "Ainda não encontramos essa peça." : "We haven’t found that piece yet.")}</h2><p data-v-f1c29529>${ssrInterpolate(pt.value ? "Tente outro nome ou explore a coleção inteira." : "Try another name, or explore the whole collection.")}</p><button type="button" data-v-f1c29529>${ssrInterpolate(pt.value ? "Ver todos os componentes" : "Show all components")} ↗ </button></div>`);
      } else {
        _push(`<!---->`);
      }
      _push(`<a class="gallery-showcase"${ssrRenderAttr("href", `${prefix.value}/showcase/`)} data-v-f1c29529><span class="gallery-showcase-mark" aria-hidden="true" data-v-f1c29529>✦</span><span data-v-f1c29529><small data-v-f1c29529>SHOWCASE</small><strong data-v-f1c29529>${ssrInterpolate(pt.value ? "Veja tudo ganhar vida." : "See it all come to life.")}</strong></span><span aria-hidden="true" data-v-f1c29529>↗</span></a></div>`);
    };
  }
};
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add(".vitepress/theme/ComponentGallery.vue");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
const ComponentGallery = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-f1c29529"]]);
export {
  ComponentGallery as C
};
