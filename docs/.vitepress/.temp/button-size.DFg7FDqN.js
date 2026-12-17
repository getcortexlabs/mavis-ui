import { animateSize } from "@rafaelaugusto/jolt/web/layout";
const _export_sfc = (sfc, props) => {
  const target = sfc.__vccOpts || sfc;
  for (const [key, val] of props) {
    target[key] = val;
  }
  return target;
};
const buttonSize = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  animateSize
}, Symbol.toStringTag, { value: "Module" }));
export {
  _export_sfc as _,
  buttonSize as b
};
