import { computed, ref, mergeProps, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderList, ssrRenderAttr, ssrRenderClass, ssrRenderStyle, ssrInterpolate } from "vue/server-renderer";
import { u as useData } from "./Content.B0vM4AIx.js";
import { useWebMotion } from "@rafaelaugusto/jolt/web/vue";
import { viewportEnter } from "@rafaelaugusto/jolt/web/scroll";
import "@vueuse/core";
const _sfc_main = {
  __name: "ShowcaseCollection",
  __ssrInlineRender: true,
  props: { featured: Boolean },
  setup(__props) {
    const props = __props;
    const { lang } = useData();
    const pt = computed(() => lang.value === "pt-BR");
    const prefix = computed(() => pt.value ? "/pt-BR" : "");
    const scenes = [
      {
        id: "atlas",
        title: "A new direction.",
        name: "Atlas",
        tag: ["FIND YOUR NEXT CHAPTER", "ENCONTRE SEU PRÓXIMO CAPÍTULO"],
        description: [
          "Destinations, an itinerary and a budget. A shared travel notebook in motion.",
          "Destinos, roteiro e orçamento. Um caderno de viagens compartilhado em movimento."
        ],
        type: "field",
        color: "sage"
      },
      {
        id: "morrow",
        title: "Morrow",
        tag: ["A WARM WELCOME", "UMA BOA CHEGADA"],
        description: [
          "The first hello, made personal. Forms, feedback and a little rhythm.",
          "Um primeiro encontro com personalidade. Formulários, feedback e ritmo."
        ],
        type: "auth",
        color: "lavender"
      },
      {
        id: "vehicle",
        title: "Current affairs.",
        name: "Vehicle controls",
        tag: ["IN YOUR ELEMENT", "NO SEU ELEMENTO"],
        description: [
          "Range, climate and connected controls. A dashboard with a human side.",
          "Autonomia, clima e controles conectados. Um painel com um lado humano."
        ],
        type: "vehicle",
        color: "mint"
      },
      {
        id: "afterglow",
        title: "Afterglow",
        tag: ["ROOM TO EXPLORE", "ESPAÇO PARA EXPLORAR"],
        description: [
          "Cards, shared layout and small interactions that stay with you.",
          "Cards, layout compartilhado e pequenos detalhes que ficam."
        ],
        type: "cards",
        color: "peach"
      },
      {
        id: "field-guide",
        title: "Field Guide",
        tag: ["TAKE THE SCENIC ROUTE", "APROVEITE O CAMINHO"],
        description: [
          "A reading experience that moves with the story.",
          "Uma experiência de leitura que acompanha a história."
        ],
        type: "field",
        color: "sage"
      },
      {
        id: "focus",
        title: "A little headspace.",
        name: "Focus session",
        tag: ["FIND YOUR FOCUS", "ENCONTRE SEU FOCO"],
        description: [
          "Set the mood. Make some time. Give one thing your attention.",
          "Escolha o clima. Reserve um tempo. Dê atenção a uma coisa."
        ],
        type: "focus",
        color: "sand"
      },
      {
        id: "team",
        title: "Good company.",
        name: "Team",
        tag: ["BETTER TOGETHER", "MELHOR JUNTOS"],
        description: [
          "People, availability and the details behind a friendly face.",
          "Pessoas, disponibilidade e os detalhes por trás de um rosto."
        ],
        type: "team",
        color: "blue"
      }
    ];
    const items = computed(() => props.featured ? scenes.slice(0, 3) : scenes);
    const root = ref(null);
    const motion = useWebMotion(root);
    motion.use(
      (scope, element) => viewportEnter(scope, [...element.querySelectorAll(".showcase-tile")], {
        keyframes: { y: [22, 0], opacity: [0, 1] },
        transition: { duration: 650, bounce: 0.1 },
        once: true
      })
    );
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<div${ssrRenderAttrs(mergeProps({
        ref_key: "root",
        ref: root,
        class: "showcase-collection vp-raw"
      }, _attrs))}><!--[-->`);
      ssrRenderList(items.value, (scene) => {
        _push(`<a${ssrRenderAttr("href", `${prefix.value}/showcase/${scene.id}`)} class="${ssrRenderClass([`scene-${scene.color}`, "showcase-tile"])}"><div class="${ssrRenderClass([`art-${scene.type}`, "showcase-art"])}" aria-hidden="true">`);
        if (scene.type === "auth") {
          _push(`<!--[--><div class="scene-wordmark">morrow<span>✳︎</span></div><div class="scene-form"><span>Make yourself at home.</span><i></i><i></i><b>Come on in ↗</b></div><span class="scene-orb"></span><!--]-->`);
        } else if (scene.type === "vehicle") {
          _push(`<div class="scene-dashboard"><span>GOOD TO GO</span><strong>284<small>km</small></strong><div class="dashboard-arc"></div><div class="dashboard-settings"><span>21°</span><i>✳︎</i><span>82%</span></div></div>`);
        } else if (scene.type === "cards") {
          _push(`<!--[-->`);
          ssrRenderList(3, (n) => {
            _push(`<div class="scene-stack-card" style="${ssrRenderStyle({ "--card": n })}"><span>0${ssrInterpolate(n)}</span><i>✳︎</i><b>${ssrInterpolate(["Find a little", "Make a little", "Feel a little"][n - 1])}<em>${ssrInterpolate(["wonder.", "space.", "more."][n - 1])}</em></b></div>`);
          });
          _push(`<!--]-->`);
        } else if (scene.type === "field") {
          _push(`<div class="scene-field"><small>THE OPEN ROAD / 001</small><strong>Find your<br><em>own way.</em></strong><span>↗</span></div>`);
        } else if (scene.type === "focus") {
          _push(`<div class="scene-clock"><span>25:00</span><small>ONE THING AT A TIME</small></div>`);
        } else {
          _push(`<!--[--><div class="scene-people"><span>AL</span><span>JO</span><span>MA</span></div><div class="scene-team-note"> Good things happen<br><em>in good company.</em></div><!--]-->`);
        }
        _push(`</div><div class="showcase-tile-copy"><span class="experience-eyebrow">${ssrInterpolate(scene.tag[pt.value ? 1 : 0])}</span><h3>${ssrInterpolate(scene.title)}<span aria-hidden="true">↗</span></h3><p>${ssrInterpolate(scene.description[pt.value ? 1 : 0])}</p><span class="scene-platforms">VUE WEB <i>·</i> NATIVESCRIPT</span></div></a>`);
      });
      _push(`<!--]--></div>`);
    };
  }
};
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add(".vitepress/theme/experience/ShowcaseCollection.vue");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
export {
  _sfc_main as default
};
