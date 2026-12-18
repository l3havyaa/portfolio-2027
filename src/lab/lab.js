import { LAB as L } from '../ship/layout.js';
import { experiments } from '../content/lab.js';
import { placer } from '../scroll/doors.js';
import { config as C } from '../config.js';

// Lab: page text and behaviour. A label on the front of each cell, and a note
// card for the cell you are standing at. The room itself is ship/labRoom.js.

const PPM = 400;
const clamp = (v) => Math.min(Math.max(v, 0), 1);

export function createLab(root, ship, route, { reducedMotion }) {
  const $ = (s) => root.querySelector(s);
  const { state } = route, room = ship.lab, put = placer();
  const list = $('.cells'), note = $('.lab-note');

  const labels = experiments.map((e) => {
    const li = document.createElement('li');
    li.className = 'cell-label';
    li.innerHTML = `<p><b>${e.code}</b><span>${e.status}</span></p><h3>${e.name}</h3>`;
    li.style.width = `${L.label.w * PPM}px`; li.style.height = `${L.label.h * PPM}px`;
    list.append(li);
    return li;
  });
  const notes = experiments.map((e) => {
    const el = document.createElement('article');
    el.className = 'note';
    el.hidden = true;
    el.innerHTML = `<p class="note-code">${e.code}</p><h3>${e.name}</h3><p>${e.summary}</p>
      <dl><div><dt>Built with</dt><dd>${e.built}</dd></div><div><dt>Status</dt><dd>${e.status}</dd></div></dl>
      ${e.link ? `<a href="${e.link.href}" target="_blank" rel="noopener">${e.link.label}</a>` : '<p class="note-link">PLACEHOLDER: link</p>'}`;
    note.append(el);
    return el;
  });
  $('.gate .enter').addEventListener('click', () => route.go('lab', C.ENTER_S));

  let shown = -1;
  return {
    step(dt) { room.update(dt, state.labWalk > 0.5 ? state.cell : 0, reducedMotion); },
    update() {
      const inside = clamp((state.labWalk - 0.6) / 0.3) * clamp(1 - (state.down - 0.1) / 0.3);
      room.cells.forEach((c, i) => put(labels[i], inside && ship.planeTransform(c.label, L.label.w, L.label.h, PPM, [0, 0, 0.012]), inside, false));
      const at = Math.round(state.cell), on = at >= 1 && at <= experiments.length;
      const vis = inside * (on ? clamp(1 - Math.abs(state.cell - at) * 2.5) : 0);
      put(note, '', vis, vis > 0.6);
      if (on && at !== shown) { shown = at; notes.forEach((n, i) => { n.hidden = i !== at - 1; }); }
    },
  };
}
