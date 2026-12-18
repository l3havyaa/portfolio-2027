import { config as C } from '../config.js';
import { ARCHIVE as A } from '../ship/layout.js';

// The sliding doors between rooms. Each opens by itself once you have scrolled
// up to it, at its own pace, and carries a page label: room name and a button.
// keys name the route values for: turning to it, opening it, open amount, walking through.

const PPM = 400;
const clamp = (v) => Math.min(Math.max(v, 0), 1);

export function createDoors(ship, route, list, { reducedMotion }) {
  const { state } = route;
  const motion = { shake: [0, 0] };
  let shakeT = C.SHAKE_S;
  for (const d of list) {
    d.t = 0; d.was = false; d.seen = '';
    d.panel = d.el.querySelector('.gate-panel');
    d.el.style.width = `${A.door.w * PPM}px`; d.el.style.height = `${A.door.h * PPM}px`;
  }
  return {
    motion,
    step(dt) {
      for (const d of list) {
        const on = state[d.enter] > 0;
        if (on && !d.was && state[d.walk] < 0.5) shakeT = 0;
        d.was = on;
        d.t = clamp(d.t + (dt / C.DOOR_OPEN_S) * (on ? 1 : -1));
        // Never let a fast scroll carry the visitor through a closed door
        state[d.open] = reducedMotion ? +on : Math.max(1 - Math.pow(1 - d.t, 3), clamp(state[d.walk] * 5));
      }
      shakeT = Math.min(shakeT + dt, C.SHAKE_S);
      const a = reducedMotion ? 0 : C.SHAKE_PX * Math.pow(1 - shakeT / C.SHAKE_S, 1.5);
      motion.shake = [Math.sin(shakeT * 71) * a * 0.5, Math.sin(shakeT * 93 + 1) * a];
    },
    update() {
      for (const d of list) {
        const o = clamp((state[d.turn] - 0.6) / 0.35) * (state[d.open] < 0.99 ? 1 : 0) * (d.also ? d.also() : 1);
        const transform = o > 0 ? ship.planeTransform(d.root, A.door.w, A.door.h, PPM, [0, A.door.h / 2, A.panelZ]) : '';
        const key = o > 0 ? `${transform}|${o.toFixed(3)}|${state[d.open].toFixed(3)}` : 'off';
        if (key === d.seen) continue;
        d.seen = key;
        d.el.style.visibility = o > 0 ? 'visible' : 'hidden';
        d.el.style.pointerEvents = o > 0 && state[d.turn] > 0.95 ? 'auto' : 'none';
        if (!o) continue;
        d.el.style.opacity = o;
        d.el.style.transform = transform;
        d.panel.style.transform = `translateX(${(state[d.open] * (A.door.w + 0.04) * PPM).toFixed(1)}px)`;
      }
    },
  };
}

// Writes a page element's place only when it changed
export function placer() {
  const seen = new Map();
  return (el, transform, opacity, live) => {
    const key = opacity > 0 ? `${transform}|${opacity.toFixed(3)}|${live}` : 'off';
    if (seen.get(el) === key) return;
    seen.set(el, key);
    el.style.visibility = opacity > 0 ? 'visible' : 'hidden';
    el.style.opacity = opacity;
    el.style.pointerEvents = live ? 'auto' : 'none';
    if (opacity > 0 && transform) el.style.transform = transform;
  };
}
