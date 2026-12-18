import { BAY as B } from '../ship/layout.js';
import { process, tools } from '../content/bay.js';
import { placer } from '../scroll/doors.js';
import { config as C } from '../config.js';

// Engineering bay: page text and behaviour. The readout sits on the right of
// the schematic screen (a card at the foot of the screen on phones); each tool
// name sits on its plate. The room itself is ship/bayRoom.js.

const PPM = 400;
const clamp = (v) => Math.min(Math.max(v, 0), 1);
const pad = (n) => String(n).padStart(2, '0');

export function createBay(root, ship, route, { reducedMotion }) {
  const $ = (s) => root.querySelector(s);
  const { state } = route, room = ship.bay;
  const readout = $('.readout'), board = $('.toolboard'), put = placer();

  // --- Readout: every stage is in the page; only the current one shows -------------
  const intro = readout.querySelector('.readout-intro');
  const stages = process.map((p, i) => {
    const el = document.createElement('article');
    el.className = 'stage';
    el.innerHTML = `<p class="stage-num">${pad(i + 1)} / ${pad(process.length)} <span>${p.part.toUpperCase()}</span></p>
      <h3>${p.name}</h3><p class="stage-text">${p.text}</p>
      <ul>${p.methods.map((m) => `<li>${m}</li>`).join('')}</ul>`;
    readout.append(el);
    return el;
  });
  const steps = readout.querySelector('.readout-steps');
  steps.innerHTML = process.map((p, i) => `<li>${pad(i + 1)}</li>`).join('');
  const dots = [...steps.children];

  // --- Tool plates ---------------------------------------------------------------
  const labels = [];
  tools.forEach((g, gi) => {
    const head = document.createElement('h4');
    head.className = 'tool-head'; head.textContent = g.group.toUpperCase();
    board.append(head);
    labels.push({ el: head, group: gi, head: true });
    const ul = document.createElement('ul');
    ul.setAttribute('aria-label', g.group);
    g.items.forEach((t, i) => {
      const li = document.createElement('li');
      li.className = 'tool'; li.textContent = t.name;
      ul.append(li);
      labels.push({ el: li, group: gi, item: i });
    });
    board.append(ul);
  });
  const groups = tools.map((g) => ({ group: g.group, items: g.items.map((t) => t.name) }));

  let tall, shown = -1;
  function layout() {
    tall = ship.isTall();
    room.layout(tall, groups);
    // Pair each page label with its plate
    const plates = room.plates;
    for (const l of labels) {
      l.plate = plates.find((p) => p.group === l.group && (l.head ? p.head : p.item === l.item));
      const w = B.plate.w * PPM, h = B.plate.h * (l.head ? 0.8 : 1) * PPM;
      l.el.style.width = `${w}px`; l.el.style.height = `${h}px`;
    }
    readout.classList.toggle('is-card', tall);
    if (!tall) {
      const S = B.screen;
      readout.style.width = `${(S.w * (1 - B.draw) - 0.1) * PPM}px`;
      readout.style.height = `${(S.h - 0.16) * PPM}px`;
    } else readout.style.width = readout.style.height = '';
  }
  layout();
  window.addEventListener('resize', layout);
  $('.gate .enter').addEventListener('click', () => route.go('bay', C.ENTER_S));
  $('.gate .skip button').addEventListener('click', () => route.go('contact', C.JUMP_S));

  return {
    step(dt) { room.update(state.stage, clamp(state.walk * 2 - 1)); },
    update() {
      const inside = clamp((state.walk - 0.6) / 0.3) * clamp(1 - state.toArc / 0.3);
      // Readout: with the schematic, until you turn to the tools
      const see = inside * clamp(1 - state.tools / 0.4);
      const S = B.screen;
      const x = S.w / 2 - (S.w * (1 - B.draw)) / 2 + 0.02;
      put(readout, tall ? '' : see && ship.planeTransform(room.screenGroup, S.w * (1 - B.draw) - 0.1, S.h - 0.16, PPM, [x, 0, 0.006]), see, see > 0.9);
      const at = Math.round(state.stage);
      if (see > 0 && at !== shown) {
        shown = at;
        intro.hidden = at > 0;
        stages.forEach((el, i) => { el.hidden = i !== at - 1; });
        dots.forEach((d, i) => d.classList.toggle('is-on', i < at));
      }
      // Tools: once you have turned to them
      const tool = inside * clamp((state.tools - 0.6) / 0.35);
      for (const l of labels) put(l.el, tool && l.plate && ship.planeTransform(l.plate.mesh, B.plate.w, B.plate.h * (l.head ? 0.8 : 1), PPM, [0, 0, 0.016]), tool, false);
    },
  };
}
