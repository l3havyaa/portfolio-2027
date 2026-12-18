import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { config as C } from '../config.js';

gsap.registerPlugin(ScrollTrigger);

// One timeline for the whole walk, scrubbed by scroll. It only changes plain
// numbers in `state`; main.js turns them into pictures once per frame.
export function createRoute({ track, hud, pinCount, stageCount, cellCount, reducedMotion }) {
  const state = {
    speed: 1, sun: 1,
    pull: 0,      // glass -> whole cockpit
    look: 0,      // forward -> down at the hatch
    iris: 0,      // blades closed -> open
    drop: 0,      // cockpit -> crew room
    veil: 0,      // black, only used with reduced motion
    view: { at: 0, zoom: 0 },
    turn: 0,      // board -> engineering bay door
    enter: 0,     // 1 once that door should open
    open: 0,      // how far it is open, eased over time (scroll/doors.js)
    walk: 0,      // through it, to the schematic
    stage: 0,     // process stage lit on the schematic, 0 = none
    tools: 0,     // turned to the tool wall
    toArc: 0, arcEnter: 0, arcOpen: 0, arcWalk: 0,   // the same for the archive door, up to the rack
    toLab: 0, labEnter: 0, labOpen: 0, labWalk: 0,   // and the lab door
    cell: 0,      // lab cell being looked at; 0 and n + 1 = the whole row
    down: 0,      // lab -> down at the second hatch
    vent: 0,      // its blades
    exit: 0,      // through it, into open space
  };

  const stops = { top: 0 };
  const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' } });
  let t = 0;

  tl.to(hud, { autoAlpha: 0, duration: C.LEN_PULL * 0.3, ease: 'none' }, C.LEN_PULL * 0.04);
  if (reducedMotion) {
    // No camera moves: the view dims and comes back in the crew room
    tl.to(state, { veil: 1, duration: 0.4, ease: 'none' }, 0.5);
    tl.set(state, { pull: 1, look: 1, iris: 1, drop: 1 }, 0.95);
    tl.to(state, { veil: 0, duration: 0.4, ease: 'none' }, 1);
    t = 1.4;
  } else {
    tl.to(state, { pull: 1, duration: C.LEN_PULL }, t);
    tl.to(state, { speed: C.SCROLL_MAX_SPEED, sun: C.SUN_SCROLL_BOOST, duration: C.LEN_PULL }, t);
    t += C.LEN_PULL + C.LEN_COCKPIT;
    tl.to(state, { look: 1, duration: C.LEN_LOOK }, t);
    t += C.LEN_LOOK;
    tl.to(state, { iris: 1, duration: C.LEN_IRIS, ease: 'power1.inOut' }, t);
    t += C.LEN_IRIS * 0.8;
    tl.to(state, { drop: 1, duration: C.LEN_DROP }, t);
    t += C.LEN_DROP;
  }

  stops.journey = t + C.LEN_OVERVIEW * 0.5;
  // Crew room: overview, pin to pin, overview.
  // view.at counts stops: 0 = whole board, 1..n = pins, n + 1 = whole board again.
  t += C.LEN_OVERVIEW;
  for (let i = 1; i <= pinCount; i++) {
    const d = C.LEN_PIN_MOVE;
    if (reducedMotion) tl.set(state.view, { at: i, zoom: 1 }, t);
    else tl.to(state.view, { at: i, zoom: 1, duration: d }, t);
    t += d + C.LEN_PIN_HOLD;
  }
  tl.to(state.view, { at: pinCount + 1, zoom: 0, duration: reducedMotion ? 0.001 : C.LEN_PIN_MOVE * 1.4 }, t);
  t += C.LEN_PIN_MOVE * 1.4 + C.LEN_OVERVIEW;

  const fade = (props) => {
    tl.to(state, { veil: 1, duration: 0.4, ease: 'none' }, t);
    tl.set(state, props, t + 0.45);
    tl.to(state, { veil: 0, duration: 0.4, ease: 'none' }, t + 0.5);
    t += 0.9;
  };
  // Up to a door, wait, it opens, walk through
  const door = (turn, enter, walk, len) => {
    if (reducedMotion) { fade({ [turn]: 1, [enter]: 1, [walk]: 1 }); return; }
    tl.to(state, { [turn]: 1, duration: len }, t); t += len + C.LEN_DOOR;
    tl.set(state, { [enter]: 1 }, t); t += C.LEN_DOOR_OPEN;
    tl.to(state, { [walk]: 1, duration: C.LEN_WALK }, t); t += C.LEN_WALK;
  };
  // Step a value through 1..n with a hold at each, then on to n + 1 if `out`
  const steps = (key, n, move, hold, out) => {
    for (let i = 1; i <= n + (out ? 1 : 0); i++) {
      if (reducedMotion) tl.set(state, { [key]: i }, t);
      else tl.to(state, { [key]: i, duration: move }, t);
      t += move + (i <= n ? hold : 0);
    }
  };

  // Engineering bay
  door('turn', 'enter', 'walk', C.LEN_TURN);
  stops.bay = t;
  t += C.LEN_BAY_INTRO;
  steps('stage', stageCount, C.LEN_STAGE_MOVE, C.LEN_STAGE_HOLD, false);
  if (reducedMotion) fade({ tools: 1 });
  else { tl.to(state, { tools: 1, duration: C.LEN_TOOLS_TURN }, t); t += C.LEN_TOOLS_TURN; }
  stops.tools = t;
  t += C.LEN_TOOLS;

  // Data archive
  door('toArc', 'arcEnter', 'arcWalk', C.LEN_TURN);
  stops.rack = t + 0.1;
  t += C.LEN_RACK;

  // Lab
  door('toLab', 'labEnter', 'labWalk', C.LEN_TURN * 0.8);
  stops.lab = t;
  t += C.LEN_LAB_INTRO;
  steps('cell', cellCount, C.LEN_CELL_MOVE, C.LEN_CELL_HOLD, true);
  t += C.LEN_LAB_INTRO;

  // Out through the floor into open space
  if (reducedMotion) fade({ down: 1, vent: 1, exit: 1 });
  else {
    tl.to(state, { down: 1, duration: C.LEN_DOWN }, t);
    t += C.LEN_DOWN;
    tl.to(state, { vent: 1, duration: C.LEN_VENT, ease: 'power1.inOut' }, t);
    t += C.LEN_VENT * 0.8;
    tl.to(state, { exit: 1, duration: C.LEN_EXIT }, t);
    t += C.LEN_EXIT;
  }
  t += C.LEN_SPACE;
  stops.contact = t;
  tl.set({}, {}, t); // hold to the end

  track.style.height = `${(t + 1) * 100}vh`;
  ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom', scrub: true, animation: tl });

  let lenis = null;
  if (!reducedMotion) {
    lenis = new Lenis();
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((s) => lenis.raf(s * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  return {
    state,
    go(stop, seconds) {
      const y = stops[stop] * window.innerHeight;
      if (lenis) lenis.scrollTo(y, { duration: seconds, easing: gsap.parseEase('sine.inOut') });
      else window.scrollTo(0, y);
    },
    stops,
    // Holds the page still while a case study is open
    lock(on) {
      document.documentElement.classList.toggle('is-locked', on);
      if (lenis) on ? lenis.stop() : lenis.start();
    },
  };
}
