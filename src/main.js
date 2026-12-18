import './styles/tokens.css';
import './styles/base.css';
import './styles/hero.css';
import './styles/crew.css';
import './styles/doors.css';
import './styles/bay.css';
import './styles/archive.css';
import './styles/lab.css';
import './styles/contact.css';
import './styles/map.css';
import gsap from 'gsap';
import { createSpace } from './space/scene.js';
import { createShip } from './ship/ship.js';
import { createParallax } from './cockpit/parallax.js';
import { createIntro } from './hud/intro.js';
import { createBoard } from './crew/board.js';
import { createArchive } from './archive/archive.js';
import { createBay } from './bay/bay.js';
import { createLab } from './lab/lab.js';
import { createDoors } from './scroll/doors.js';
import { process } from './content/bay.js';
import { experiments } from './content/lab.js';
import { createContact } from './contact/contact.js';
import { projects } from './content/projects.js';
import { createRoute } from './scroll/route.js';
import { createMap } from './map/map.js';
import { config as C } from './config.js';

const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const crew = $('crew');
const veil = $('boot');

const space = createSpace($('space'), { reducedMotion });
const ship = createShip(space.renderer, { reducedMotion, cartridges: projects.map((p) => p.open), cells: experiments.map((e) => e.model) });
const board = createBoard(crew, ship, { reducedMotion });
ship.warm();
const parallax = createParallax({ targets: [$('hud-tilt')], glass: space.glass.uniforms, reducedMotion });
const route = createRoute({ track: $('track'), hud: $('hud'), pinCount: board.pinCount, stageCount: process.length, cellCount: experiments.length, reducedMotion });
const { state } = route;
createMap(route);
const bay = createBay($('bay'), ship, route, { reducedMotion });
const archive = createArchive($('archive'), ship, route, { reducedMotion });
const lab = createLab($('lab'), ship, route, { reducedMotion });
const doors = createDoors(ship, route, [
  { el: $('bay').querySelector('.gate'), root: ship.bay.root, turn: 'turn', enter: 'enter', open: 'open', walk: 'walk' },
  { el: $('archive').querySelector('.gate'), root: ship.archive.root, turn: 'toArc', enter: 'arcEnter', open: 'arcOpen', walk: 'arcWalk' },
  { el: $('lab').querySelector('.gate'), root: ship.lab.root, turn: 'toLab', enter: 'labEnter', open: 'labOpen', walk: 'labWalk' },
], { reducedMotion });
const contact = createContact($('contact'), ship, route, { reducedMotion });
contact.warm();

// Power-on, then the text types itself
const intro = createIntro($('hud-text'), {
  reducedMotion,
  onDone: () => $('scroll-hint').classList.add('is-on'),
});
let booted = false;
const boot = gsap.timeline({ onComplete: () => { booted = true; intro.start(); } });
if (reducedMotion) boot.to(veil, { opacity: 0, duration: 0.6 });
else {
  const b = C.BOOT_S;
  boot.to(veil, { opacity: 0.45, duration: b * 0.08 }, b * 0.2)
    .to(veil, { opacity: 0.92, duration: b * 0.08 })
    .to(veil, { opacity: 0.3, duration: b * 0.1 }, '+=0.08')
    .to(veil, { opacity: 0.55, duration: b * 0.06 })
    .to(veil, { opacity: 0, duration: b * 0.4, ease: 'power2.out' });
}

// Exposed for tuning in the console during development.
if (import.meta.env.DEV) window.__site = { space, ship, state, route, bay, archive, lab, contact };

let last = performance.now();
let running = true;

function tick(now) {
  if (!running) return;
  const dt = Math.min((now - last) / 1000, 0.1); // clamp after tab switches
  last = now;

  const lean = parallax(dt);
  const { camera, lamp } = board.aim(state.view, dt);
  doors.step(dt);
  bay.step(dt);
  archive.step(dt);
  lab.step(dt);
  contact.step(dt);
  ship.place(state, camera, lean, archive.motion.push, doors.motion.shake, contact.look);
  ship.update(state, dt, lean, lamp);

  const seesBoard = ship.seesBoard(state);
  crew.style.visibility = seesBoard ? 'visible' : 'hidden';
  if (seesBoard) board.update(state.view, dt);
  doors.update();
  bay.update();
  archive.update();
  lab.update();
  contact.update(dt);

  // Back to front: space, then the ship around it
  const shift = ship.spaceShift();
  if (ship.seesSpace(state) && shift < 1) {
    space.state.speed = state.speed;
    space.sun.uniforms.uBoost.value = state.sun;
    space.glass.uniforms.uNear.value = 1 - Math.min(state.pull * 1.6, 1);
    space.frame(now / 1000, dt, shift);
  } else if (contact.seesSpace()) contact.render(dt);
  else space.renderer.clear();
  ship.render(state);

  if (booted && reducedMotion) veil.style.opacity = state.veil;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// Pause rendering while the tab is hidden.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    running = false;
  } else if (!running) {
    running = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
});
