import * as THREE from 'three';
import { config as C } from '../config.js';
import { contact as copy } from '../content/contact.js';
import { createHandset, HANDSET as H } from '../ship/handset.js';

// Behaviour of the crew handset. Its screen text and keys are real page
// elements laid over the 3D parts, so links, Tab and screen readers all work.

const PPM = 500;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const ICONS = {
  email: '<svg viewBox="0 0 24 24"><path d="M2.5 5h19v14h-19z M2.5 6l9.5 7.5L21.5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>',
  linkedin: '<b>in</b>',
  github: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
};

export function createHandsetUI(root, ship, { reducedMotion, onFocus }) {
  const $ = (s) => root.querySelector(s);
  const kit = createHandset(ship.environment);
  const grab = $('.handset-grab'), screen = $('.handset-screen'), nav = $('.handset-keys');
  const title = $('.handset-title'), line = $('.handset-line');
  const frame = new THREE.Group();           // visitor's frame: ahead is -z
  frame.position.copy(ship.spaceOrigin); frame.rotation.y = -Math.PI / 2;
  kit.scene.add(frame); frame.add(kit.root);

  const size = (el, w, h) => { el.style.width = `${w * PPM}px`; el.style.height = `${h * PPM}px`; };
  size(screen, H.screen.w, H.screen.h);

  // --- Keys -------------------------------------------------------------------
  const idle = { title: title.innerHTML, line: line.textContent };
  function show(link) {
    title.innerHTML = link ? link.label : idle.title;
    line.textContent = link ? link.value : idle.line;
    screen.classList.toggle('is-link', !!link);
  }
  const keys = copy.links.map((link, i) => {
    const el = document.createElement(link.href ? 'a' : 'button');
    if (link.href) { el.href = link.href; if (!link.href.startsWith('mailto:')) { el.target = '_blank'; el.rel = 'noopener'; } } else el.type = 'button';
    el.className = 'handset-key';
    el.innerHTML = `<i>${ICONS[link.id]}</i><span>${link.label}</span>`;
    size(el, ...H.key.plane);
    nav.append(el);
    const k = kit.keys[i];
    const on = () => { k.hot = true; show(link); }, off = () => { k.hot = k.down = false; show(null); };
    el.addEventListener('pointerenter', on);
    el.addEventListener('pointerleave', () => { if (document.activeElement !== el || !el.matches(':focus-visible')) off(); });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) { on(); onFocus(); } });
    el.addEventListener('blur', off);
    el.addEventListener('pointerdown', () => { k.down = true; });
    el.addEventListener('pointerup', () => { k.down = false; });
    el.addEventListener('click', () => { show(link); k.dip = Math.max(k.dip, 0.8); kick(i); });
    return el;
  });

  // --- Spin it ------------------------------------------------------------------
  const rot = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, lean = { x: 0, y: 0 }, to = { x: 0, y: 0 };
  let drag = null, whip = 0, whipV = 0, on = 0, t = 0;
  const kick = (i) => { if (!reducedMotion) { vel.y += (i - 1) * 0.5; vel.x += 0.35; } };
  grab.addEventListener('pointerdown', (e) => {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() };
    grab.setPointerCapture(e.pointerId);
    vel.x = vel.y = 0;
    grab.classList.add('is-held');
  });
  grab.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const now = performance.now(), dt = Math.max((now - drag.at) / 1000, 0.004);
    const k = C.HANDSET_SPIN / window.innerHeight;
    const dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k;
    rot.y += dx; rot.x = clamp(rot.x + dy * 0.6, -0.8, 0.8);
    vel.y += (clamp(dx / dt, -16, 16) - vel.y) * 0.4; vel.x += (clamp((dy * 0.6) / dt, -6, 6) - vel.x) * 0.4;
    Object.assign(drag, { x: e.clientX, y: e.clientY, at: now });
  });
  const release = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (performance.now() - drag.at > 90) vel.x = vel.y = 0; // held still, then let go
    drag = null; grab.classList.remove('is-held');
  };
  grab.addEventListener('pointerup', release);
  grab.addEventListener('pointercancel', release);
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    to.x = e.clientX / window.innerWidth - 0.5; to.y = e.clientY / window.innerHeight - 0.5;
  });

  let placed = '';
  const home = new THREE.Vector3(), eye = new THREE.Vector3(), dir = new THREE.Vector3();
  function layout(narrow) {
    const aspect = window.innerWidth / window.innerHeight, key = `${narrow}|${aspect.toFixed(3)}`;
    if (key === placed) return;
    placed = key;
    const half = Math.tan(THREE.MathUtils.degToRad(C.CAMERA_FOV / 2));
    const dist = Math.max(C.HANDSET_DISTANCE, narrow ? H.w / 2 / (half * aspect * 0.72) : 0);
    home.set(narrow ? 0 : dist * half * aspect * C.HANDSET_X, (narrow ? 0.93 : 0.86), -dist);
    kit.root.position.copy(home);
    kit.tether(ship.ventPoint.clone().sub(ship.spaceOrigin).add(new THREE.Vector3(0.55, 0, -0.5)).sub(home));
  }

  const n = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Quaternion();
  const last = new Map();
  const put = (el, transform, live) => {
    const key = transform || 'off';
    if (last.get(el) === key) return;
    last.set(el, key);
    el.style.visibility = transform ? 'visible' : 'hidden';
    if (transform) el.style.transform = transform;
  };

  return {
    scene: kit.scene,
    layout,
    // here: the visitor has arrived; show: 0..1 page text opacity; covered: the form is over it
    update(dt, here, show01, covered) {
      const step = Math.min(dt, 0.033);
      t += reducedMotion ? 0 : dt;
      if (!drag) {
        if (reducedMotion) { if (Math.abs(rot.y % (Math.PI * 2)) < 1e-3) rot.y = 0; rot.x += -rot.x * 0.2; rot.y += (Math.round(rot.y / (Math.PI * 2)) * Math.PI * 2 - rot.y) * 0.2; }
        else {
          // Spins freely while fast, then drifts back round to face you
          const front = Math.round((rot.y + vel.y * 0.35) / (Math.PI * 2)) * Math.PI * 2;
          const pull = C.HANDSET_RETURN * clamp(1.4 - Math.abs(vel.y) / 5, 0, 1);
          vel.y += ((front - rot.y) * pull - vel.y * (0.7 + pull * 0.28)) * step;
          vel.x += (-rot.x * 14 - vel.x * 3.2) * step;
          rot.y += vel.y * step; rot.x += vel.x * step;
        }
      }
      const k = 1 - Math.pow(0.94, dt * 60), hush = reducedMotion ? 0 : 1;
      lean.x += (to.x * hush - lean.x) * k; lean.y += (to.y * hush - lean.y) * k;
      const b = kit.body;
      b.rotation.set(0.05 + rot.x + lean.y * 0.28 + Math.sin(t * 0.61) * 0.022, C.HANDSET_ANGLE + rot.y + lean.x * 0.5 + Math.sin(t * 0.43) * 0.05, Math.sin(t * 0.37 + 1) * 0.018 - 0.035, 'YXZ');
      kit.root.position.set(home.x + Math.sin(t * 0.31) * 0.02, home.y + Math.sin(t * 0.52) * 0.03, home.z);
      kit.dial.rotation.x = rot.y * 1.5;
      // Aerial whips with the spin
      whipV += (-whip * 130 - whipV * 5 - vel.y * 6) * step; whip += whipV * step;
      kit.aerial.rotation.z = clamp(whip * 0.5, -0.4, 0.4);

      on += ((here ? 1 : 0) - on) * (reducedMotion ? 1 : 1 - Math.pow(0.93, dt * 60));
      const flick = on > 0.2 && on < 0.75 && !reducedMotion ? 0.45 + 0.55 * Math.round(Math.abs(Math.sin(on * 31))) : 1;
      kit.glass.material.emissiveIntensity = on * 0.5 * flick;
      kit.led.visible = Math.sin(t * 2.1) > -0.6;
      const press = 1 - Math.pow(0.76, dt * 60);
      for (const y of kit.keys) {
        y.glow += ((y.hot ? 1 : 0) - y.glow) * press; y.dip += ((y.down ? 1 : y.hot ? 0.18 : 0) - y.dip) * press;
        y.m.emissiveIntensity = y.glow * 0.35;
        y.g.position.z = H.d / 2 - y.dip * H.key.rise * 0.72;
      }

      // Page text only while that side faces you and is in view
      b.updateWorldMatrix(true, false);
      const cam = ship.camera;
      c.set(0, -H.h / 2, 0).applyMatrix4(b.matrixWorld);
      n.set(0, 0, 1).applyQuaternion(b.getWorldQuaternion(q));
      const facing = n.dot(eye.copy(cam.position).sub(c).normalize());
      const p = c.clone().project(cam), ahead = eye.copy(c).sub(cam.position).dot(cam.getWorldDirection(dir)) > 0.5;
      const inView = ahead && Math.abs(p.x) < 1.6 && Math.abs(p.y) < 1.8 && show01 > 0 && !covered;
      const read = inView && facing > 0.12;
      screen.style.opacity = nav.style.opacity = show01 * clamp((facing - 0.12) * 5, 0, 1) * flick;
      put(screen, read && ship.planeTransform(kit.screen, H.screen.w, H.screen.h, PPM, [0, 0, 0.002]));
      keys.forEach((el, i) => put(el, read && ship.planeTransform(kit.keys[i].top, ...H.key.plane, PPM, [0, -(H.key.plane[1] - H.key.size) / 2, 0])));
      const r = (H.h * 0.56 * window.innerHeight) / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / c.distanceTo(cam.position);
      put(grab, inView && here && `translate(${((p.x * 0.5 + 0.5) * window.innerWidth - 100).toFixed(1)}px, ${((0.5 - p.y * 0.5) * window.innerHeight - 100).toFixed(1)}px) scale(${(r / 100).toFixed(3)})`);
    },
  };
}
