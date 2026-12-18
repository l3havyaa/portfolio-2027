import * as THREE from 'three';
import { config as C } from '../config.js';
import { contact as copy } from '../content/contact.js';
import { createHandsetUI } from './handset.js';
import { createUniverse } from './universe.js';

// The last stop: floating under the ship. Scrolling has ended; dragging looks
// around. The form hangs in space straight ahead, so it moves as you look.

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);

export function createContact(root, ship, route, { reducedMotion }) {
  const $ = (s) => root.querySelector(s);
  const { state } = route;
  const sky = $('.sky'), panel = $('.channel'), form = $('form'), status = $('.channel-status'), foot = $('.drift'), way = $('.way-back');
  const universe = createUniverse(ship.renderer, { reducedMotion });

  $('.channel-hello').textContent = copy.hello;
  $('.channel-free').textContent = copy.availability;

  // Narrow screens have room for one thing: the handset, with the form behind a button
  const write = $('.write');
  let narrow = null, writing = false;
  const openForm = (on) => { writing = on; root.classList.toggle('is-writing', on); write.setAttribute('aria-expanded', on); };
  function layout() {
    narrow = window.innerWidth < 900 || window.innerWidth / window.innerHeight < 1.15;
    root.classList.toggle('is-narrow', narrow);
    handset.layout(narrow);
  }
  write.addEventListener('click', () => { openForm(true); form.elements.name.focus({ preventScroll: true }); });
  $('.close').addEventListener('click', () => { openForm(false); write.focus({ preventScroll: true }); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && narrow && writing) { openForm(false); write.focus({ preventScroll: true }); } });

  // --- Looking around --------------------------------------------------------
  const handset = createHandsetUI(root, ship, { reducedMotion, onFocus: () => { centre = true; } });
  ship.extras.push(handset.scene);
  layout();
  window.addEventListener('resize', layout);

  const look = { x: 0, y: 0 }, want = { x: 0, y: 0 };
  const speed = { x: 0, y: 0 };
  let drag = null, here = false, centre = false;
  sky.addEventListener('pointerdown', (e) => {
    if (!here || drag) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    centre = false; speed.x = speed.y = 0;
    sky.setPointerCapture(e.pointerId);
    if (form.contains(document.activeElement)) document.activeElement.blur();
    root.classList.add('is-dragging');
  });
  sky.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    // The sky follows the pointer: what you grab stays under it
    const k = THREE.MathUtils.degToRad(C.CAMERA_FOV) / window.innerHeight * C.LOOK_SPEED;
    const dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k;
    want.x += dx; want.y = clamp(want.y + dy, -1.45, 1.45);
    speed.x = dx; speed.y = dy;
    drag.x = e.clientX; drag.y = e.clientY;
    root.classList.add('has-looked');
  });
  const release = (e) => { if (drag && e.pointerId === drag.id) { drag = null; root.classList.remove('is-dragging'); } };
  sky.addEventListener('pointerup', release);
  sky.addEventListener('pointercancel', release);
  // Left and right arrows look around too; up and down still scroll
  window.addEventListener('keydown', (e) => {
    if (!here || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { want.x += e.key === 'ArrowLeft' ? 0.22 : -0.22; centre = false; }
  });
  // Using the form brings the view back to it
  panel.addEventListener('focusin', () => { centre = true; });

  const back = () => route.go('lab', C.RETURN_S);
  root.querySelectorAll('.to-ship').forEach((b) => b.addEventListener('click', back));

  // --- The form ---------------------------------------------------------------
  const say = (text, kind = '') => { status.textContent = text; status.dataset.kind = kind; };
  const rules = {
    name: (v) => (v ? '' : 'Add your name.'),
    email: (v) => (!v ? 'Add your email so I can reply.' : /^\S+@\S+\.\S+$/.test(v) ? '' : 'That email looks incomplete.'),
    message: (v) => (v ? '' : 'Write a message first.'),
  };
  function check(field) {
    const error = rules[field.name](field.value.trim());
    field.setAttribute('aria-invalid', !!error);
    $(`#err-${field.name}`).textContent = error;
    return !error;
  }
  const fields = Object.keys(rules).map((n) => form.elements[n]);
  fields.forEach((f) => f.addEventListener('input', () => { if (f.getAttribute('aria-invalid') === 'true') check(f); }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = fields.filter((f) => !check(f));
    if (bad.length) { say(''); bad[0].focus({ preventScroll: true }); return; }
    if (form.elements.company.value) return; // only bots fill the hidden field
    if (!C.CONTACT_ENDPOINT) { say('PLACEHOLDER: the form is not connected yet, so nothing was sent.', 'error'); return; }
    const button = $('.send');
    button.disabled = true; say('Sending…');
    try {
      const res = await fetch(C.CONTACT_ENDPOINT, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(fields.map((f) => [f.name, f.value.trim()]))),
      });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      say('Message sent. Thank you.', 'ok');
    } catch {
      say('That did not go through. Your message is still here, so please try again.', 'error');
    }
    button.disabled = false;
  });

  const point = new THREE.Vector3(), quat = new THREE.Quaternion();
  // Where a world point lands on screen; null when it is behind the camera
  function onScreen(v) {
    const cam = ship.camera;
    point.copy(v).sub(cam.position).applyQuaternion(quat.copy(cam.quaternion).invert());
    if (point.z > -0.05) return null;
    const f = window.innerHeight / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / -point.z;
    return [window.innerWidth / 2 + point.x * f, window.innerHeight / 2 - point.y * f];
  }
  const ahead = new THREE.Vector3();
  let shown = '';
  const set = (el, key, css) => { if (el.dataset.k !== key) { el.dataset.k = key; Object.assign(el.style, css); } };

  return {
    look,
    warm() {
      universe.render(0, ship.camera, ship.spaceOrigin);
      ship.renderer.compile(handset.scene, ship.camera);
      ship.renderer.render(handset.scene, ship.camera);
    },
    step(dt) {
      here = state.exit > 0.97;
      if (!here && !drag) centre = true; // face forward again on the way back in
      if (!drag) {
        const f = Math.exp(-dt * 3.2);
        if (centre) {
          want.x = Math.atan2(Math.sin(want.x), Math.cos(want.x)); // shortest way round
          look.x += want.x - look.x > Math.PI ? Math.PI * 2 : want.x - look.x < -Math.PI ? -Math.PI * 2 : 0;
          const r = reducedMotion ? 0 : Math.exp(-dt * 5); want.x *= r; want.y *= r;
        } else if (!reducedMotion) { want.x += speed.x * 0.9; want.y = clamp(want.y + speed.y * 0.9, -1.45, 1.45); speed.x *= f; speed.y *= f; if (Math.abs(speed.x) + Math.abs(speed.y) < 1e-5) speed.x = speed.y = 0; }
      }
      const k = reducedMotion ? 1 : 1 - Math.pow(1 - C.LOOK_FOLLOW, dt * 60);
      look.x += (want.x - look.x) * k; look.y += (want.y - look.y) * k;
      if (Math.abs(look.x) + Math.abs(look.y) < 1e-4 && centre) look.x = look.y = 0;
    },
    seesSpace: () => state.vent > 0,
    render: (dt) => universe.render(dt, ship.camera, ship.spaceOrigin),
    update(dt) {
      const o = clamp((state.exit - 0.86) / 0.12);
      const vis = o > 0 ? 'visible' : 'hidden';
      if (shown !== vis) { shown = vis; root.style.visibility = vis; if (!o) { root.classList.remove('has-looked'); openForm(false); } }
      if (state.vent > 0) handset.update(dt, here, o, narrow && writing);
      if (!o) return;
      root.classList.toggle('is-here', here);
      ahead.set(ship.camera.position.x + 10, ship.camera.position.y, ship.camera.position.z);
      const p = here ? onScreen(ahead) : [window.innerWidth / 2, window.innerHeight / 2];
      const dx = p ? p[0] - window.innerWidth / 2 : 1e4, dy = p ? p[1] - window.innerHeight / 2 : 0;
      const off = !p || Math.abs(dx) > window.innerWidth * 1.2 || Math.abs(dy) > window.innerHeight * 1.2;
      // Stays in the tab order when it is out of view: focusing it turns you back
      set(panel, `${off}|${dx.toFixed(1)}|${dy.toFixed(1)}|${o.toFixed(2)}`, { opacity: off ? 0 : o, transform: `translate(${off ? -9999 : dx.toFixed(1)}px, ${off ? 0 : dy.toFixed(1)}px)` });
      set(foot, o.toFixed(2), { opacity: o });
      const h = onScreen(ship.ventPoint);
      const seen = h && here && look.y > 0.3;
      set(way, seen ? h.map((v) => v.toFixed(1)).join() : 'off', { visibility: seen ? 'visible' : 'hidden', transform: seen ? `translate(${h[0].toFixed(1)}px, ${h[1].toFixed(1)}px)` : '' });
    },
  };
}
