import gsap from 'gsap';
import { config as C } from '../config.js';
import { ARCHIVE as A } from '../ship/layout.js';
import { projects, figures } from '../content/projects.js';

// The data archive: page text and behaviour. Every label is real page text
// laid over its 3D part each frame; the room itself is ship/archiveRoom.js.

const PPM = 400; // page px per metre on labels, drawn large and scaled down
const clamp = (v) => Math.min(Math.max(v, 0), 1);

const caseStudy = (p) => `
  <header>
    <p class="case-code">${p.code}</p>
    <h3>${p.name}</h3>
    <dl><div><dt>Year</dt><dd>${p.year}</dd></div><div><dt>Role</dt><dd>${p.role}</dd></div><div><dt>Status</dt><dd>${p.status}</dd></div></dl>
  </header>
  <p class="case-summary">${p.summary}</p>
  <h4>The problem</h4><p>${p.problem}</p>
  <h4>What I did</h4><ul>${p.did.map((d) => `<li>${d}</li>`).join('')}</ul>
  <h4>Outcome</h4><p>${p.outcome}</p>
  <div class="shots">${figures(p)}</div>
  <p class="case-link">${p.link ? `<a href="${p.link.href}" target="_blank" rel="noopener">${p.link.label}</a>` : 'PLACEHOLDER: link to the repo or post'}</p>`;

export function createArchive(root, ship, route, { reducedMotion }) {
  const $ = (s) => root.querySelector(s);
  const { state } = route, room = ship.archive;
  const head = $('.rack-head'), rack = $('.rack');
  const reader = $('.reader'), study = $('.case'), eject = $('.eject'), tag = $('.cursor-tag');
  const motion = { push: 0, power: 0, sheet: 0, hush: 0 };
  let opened = -1, timeline = null, sheetMode = false;

  // --- Labels --------------------------------------------------------------
  const size = (el, w, h, ppm) => { el.style.width = `${w * ppm}px`; el.style.height = `${h * ppm}px`; };
  const buttons = projects.map((p, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button class="cart${p.open ? '' : ' is-sealed'}" type="button" data-cursor="${p.open ? 'PULL' : 'SEALED'}"${p.open ? '' : ' aria-disabled="true"'}>
      <b>${p.code}</b><span class="cart-name">${p.open ? p.name : p.generic}</span><small>${p.year}</small>${p.open ? '' : '<i>SEALED</i>'}</button>`;
    rack.append(li);
    const b = li.firstChild;
    size(b, A.cart.w, A.cart.h, PPM);
    const c = room.carts[i];
    const hot = (on) => () => { c.hot = on; };
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') c.hot = true; });
    b.addEventListener('pointerleave', hot(false));
    b.addEventListener('focus', () => { c.hot = b.matches(':focus-visible'); });
    b.addEventListener('blur', hot(false));
    b.addEventListener('click', () => (p.open ? pull(i) : refuse(c)));
    return b;
  });

  // Only touch the page when something changed
  const seen = new Map();
  let tall;
  function layout() {
    tall = ship.isTall();
    room.layout(tall);
    size(head, room.header.w, room.header.h, PPM);
    head.classList.toggle('is-tall', tall);
    if (opened < 0) setSheet();
    if (!sheetMode) size(reader, A.screen.w, A.screen.h, ship.readerScale());
  }
  // Phones and reduced motion read the case study as a plain full-screen sheet
  function setSheet() {
    sheetMode = tall || reducedMotion;
    reader.classList.toggle('is-sheet', sheetMode);
    if (sheetMode) reader.style.width = reader.style.height = '';
    seen.delete(reader);
  }
  layout();
  window.addEventListener('resize', layout);

  // --- Pull, read, return --------------------------------------------------
  function refuse(c) {
    if (reducedMotion) return;
    gsap.killTweensOf(c, 'jolt');
    gsap.timeline().to(c, { jolt: 0.05, duration: 0.09, ease: 'power2.out' }).to(c, { jolt: 0, duration: 0.5, ease: 'elastic.out(1, 0.35)' });
  }

  // Focus only lands on visible parts, so wait for the next frame to show them
  const focusSoon = (el) => requestAnimationFrame(() => requestAnimationFrame(() => el.focus({ preventScroll: true })));

  function pull(i) {
    if (opened >= 0) return;
    opened = i;
    setSheet();
    if (!sheetMode) size(reader, A.screen.w, A.screen.h, ship.readerScale());
    const c = room.carts[i], s = c.slide;
    study.innerHTML = caseStudy(projects[i]);
    study.scrollTop = 0;
    reader.setAttribute('aria-label', `Case study ${projects[i].code}`);
    route.lock(true);
    rack.inert = true;
    c.hot = true;
    timeline = gsap.timeline({ onComplete: () => focusSoon(study), onReverseComplete: closed });
    tag.classList.remove('is-on');
    if (reducedMotion) timeline.to(motion, { sheet: 1, duration: 0.01 });
    else {
      timeline.to(motion, { hush: 1, duration: 0.22 }, 0); // other labels step back so none show through
      timeline.to(s, { out: 1, duration: C.PULL_OUT_S, ease: 'power2.out' }, 0.06);
      timeline.to(s, { over: 1, duration: C.PULL_PUSH_S, ease: 'sine.inOut' });
      if (sheetMode) timeline.to(motion, { sheet: 1, duration: C.PULL_IN_S, ease: 'power2.out' }, `-=${C.PULL_PUSH_S * 0.35}`);
      else {
        timeline.to(motion, { push: 0.45, duration: C.PULL_PUSH_S, ease: 'sine.inOut' }, '<');
        timeline.to(s, { in: 1, duration: C.PULL_IN_S, ease: 'power2.in' });
        const b = C.PULL_BOOT_S;
        timeline.to(motion, { push: 1, duration: b * 1.8, ease: 'power2.inOut' }, '+=0.05');
        timeline.to(motion, { keyframes: [{ power: 0.6, duration: b * 0.2 }, { power: 0.15, duration: b * 0.2 }, { power: 1, duration: b * 0.6 }], ease: 'none' }, '<0.15');
      }
    }
  }
  function back() {
    if (opened < 0) return;
    tag.classList.remove('is-on');
    timeline.timeScale(C.EJECT_SPEED).reverse();
  }
  function closed() {
    const i = opened;
    opened = -1;
    room.carts[i].hot = false;
    rack.inert = false;
    route.lock(false);
    layout();
    focusSoon(buttons[i]);
  }
  eject.addEventListener('click', back);
  $('.gate .enter').addEventListener('click', () => route.go('rack', C.ENTER_S));

  window.addEventListener('keydown', (e) => {
    if (opened >= 0) {
      if (e.key === 'Escape') { e.preventDefault(); back(); }
      // Keep Tab inside the open case study
      if (e.key === 'Tab') {
        const stops = [...study.querySelectorAll('a'), eject], at = stops.indexOf(document.activeElement);
        e.preventDefault();
        stops[(at + (e.shiftKey ? -1 : 1) + stops.length + (at < 0 && e.shiftKey ? 1 : 0)) % stops.length].focus();
      }
      return;
    }
    const at = buttons.indexOf(document.activeElement);
    if (at < 0) return;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: tall ? 1 : 2, ArrowUp: tall ? -1 : -2 }[e.key];
    if (!step) return;
    e.preventDefault();
    buttons[at + step]?.focus({ preventScroll: true });
  });

  // --- Cursor label ----------------------------------------------------------
  window.addEventListener('pointermove', (e) => {
    const over = e.pointerType === 'mouse' && e.target.closest?.('[data-cursor]');
    tag.classList.toggle('is-on', !!over);
    if (!over) return;
    if (tag.textContent !== over.dataset.cursor) {
      tag.textContent = over.dataset.cursor;
      tag.classList.toggle('is-brief', over === study); // do not hover over the text being read
    }
    tag.style.transform = `translate(${e.clientX + 18}px, ${e.clientY + 20}px)`;
  });

  const put = (el, transform, opacity, live) => {
    const key = opacity > 0 ? `${transform}|${opacity.toFixed(3)}|${live}` : 'off';
    if (seen.get(el) === key) return;
    seen.set(el, key);
    el.style.visibility = opacity > 0 ? 'visible' : 'hidden';
    el.style.opacity = opacity;
    el.style.pointerEvents = live ? 'auto' : 'none';
    if (opacity > 0 && transform) el.style.transform = transform;
  };

  return {
    motion,
    step(dt) { room.update(dt, motion.power); },
    // After: line the page text up with the room
    update() {
      const inside = clamp((state.arcWalk - 0.6) / 0.25) * clamp(1 - (state.toLab - 0.1) / 0.3);
      const live = state.arcWalk > 0.9 && state.toLab < 0.05 && opened < 0;
      const h = room.header;
      const dim = 1 - Math.max(motion.hush, motion.sheet);
      put(head, inside && ship.planeTransform(room.root, h.w, h.h, PPM, [h.x, h.y, h.z]), inside * dim, false);
      buttons.forEach((b, i) => put(b, inside && ship.planeTransform(room.carts[i].g, A.cart.w, A.cart.h, PPM, [0, 0, 0.012]), inside * (i === opened ? 1 - motion.sheet : dim), live));

      if (sheetMode) put(reader, `translateY(${((1 - motion.sheet) * 6).toFixed(2)}%)`, motion.sheet, motion.sheet > 0.9);
      else put(reader, inside && ship.planeTransform(room.reader, A.screen.w, A.screen.h, ship.readerScale(), [0, 0, 0.004]), motion.power > 0 ? 1 : inside * (1 - motion.hush), motion.power > 0.9); // out of the way while the cartridge flies past
      const on = sheetMode ? 1 : motion.power;
      if (reader.dataset.on !== on.toFixed(2)) { reader.dataset.on = on.toFixed(2); reader.style.setProperty('--on', on); reader.classList.toggle('is-on', on > 0.05); }
    },
  };
}
