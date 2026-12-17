import { pointerFollow } from "@rafaelaugusto/jolt/web/gestures";
import { bind } from "@rafaelaugusto/jolt/web/values";
function trackLight(runtime, host, light, point) {
  const document = host.ownerDocument;
  const view = document.defaultView;
  const root = document.documentElement;
  const center = () => {
    const rect = root.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };
  const origin = center();
  const pointer = pointerFollow(runtime, root, {
    coordinates: "pixels",
    rest: { x: point.x - origin.x, y: point.y - origin.y },
    spring: { duration: 380, bounce: 0 }
  });
  let release;
  let bounds = [];
  function measure() {
    if (pointer.disposed || !light.isConnected)
      return dispose();
    const box = host.getBoundingClientRect();
    if (!box.width || !box.height)
      return;
    const origin2 = center();
    const left = box.left - origin2.x;
    const top = box.top - origin2.y;
    const next = [left, top, box.width, box.height, host.offsetWidth, host.offsetHeight];
    if (next.every((n, i) => n === bounds[i]))
      return;
    release == null ? void 0 : release();
    bounds = next;
    const x = pointer.x.to([left, left + box.width], [0, host.offsetWidth]);
    const y = pointer.y.to([top, top + box.height], [0, host.offsetHeight]);
    let binding;
    release = () => {
      binding == null ? void 0 : binding.dispose();
      x.dispose();
      y.dispose();
    };
    binding = bind(runtime, light, { x, y });
  }
  function refresh() {
    try {
      measure();
    } catch {
      dispose();
    }
  }
  const observer = new view.ResizeObserver(refresh);
  function dispose() {
    observer.disconnect();
    document.removeEventListener("scroll", refresh, true);
    try {
      release == null ? void 0 : release();
    } finally {
      release = void 0;
      pointer.dispose();
    }
  }
  try {
    measure();
    observer.observe(host, { box: "border-box" });
    observer.observe(root, { box: "border-box" });
    document.addEventListener("scroll", refresh, { capture: true, passive: true });
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
export {
  trackLight
};
