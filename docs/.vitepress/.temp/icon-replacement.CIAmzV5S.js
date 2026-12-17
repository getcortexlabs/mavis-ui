import { s as symbolEffects, r as registerIconReplacement, a as replaceMotionSymbol } from "./MProgress.B3cIuCUp.js";
import { i as installMotionFeatures } from "./navigation.BcFG8j17.js";
import "@vue/runtime-core";
import "vue";
import "@rafaelaugusto/jolt/web/vue";
import "@rafaelaugusto/jolt/web";
import "@rafaelaugusto/jolt/web/haptics";
import "./contracts.BLi9R_Md.js";
import "@rafaelaugusto/jolt/web/effects";
function prepareIconReplacement() {
  installMotionFeatures([symbolEffects]);
  registerIconReplacement((surface, options) => replaceMotionSymbol(surface, options), symbolEffects);
}
export {
  prepareIconReplacement
};
