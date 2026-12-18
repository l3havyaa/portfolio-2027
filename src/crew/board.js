import { config as C } from '../config.js';
import { journey } from '../content/journey.js';
import { paintCork } from './cork.js';

// The pinboard. Real page text, placed behind the canvas and seen through an
// opening in the 3D wall; ship.boardTransform() keeps the two lined up.
// One lamp lights it. The lamp leads, the camera follows, and every pin has a
// focus state: ahead of you it is a blurred ghost, behind you it dims.

const NS = 'http://www.w3.org/2000/svg';
const HOLES = [[0.437, 0.615], [0.65, 0.135], [0.12, 0.7], [0.915, 0.12], [0.31, 0.2], [0.318, 0.214], [0.53, 0.52], [0.745, 0.62], [0.2, 0.88], [0.97, 0.58], [0.48, 0.91]];
const svgEl = (tag, attrs) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
};
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.min(Math.max(v, 0), 1);

export function createBoard(root, ship, { reducedMotion }) {
  const board = root.querySelector('.board');
  const lampEl = root.querySelector('.lamp');
  const cork = document.createElement('canvas');
  cork.className = 'cork';
  cork.setAttribute('aria-hidden', 'true');
  board.prepend(cork);

  const list = document.createElement('ol');
  list.className = 'pins';
  const items = journey.map((item) => {
    const el = document.createElement('li');
    el.className = `pinned pin-${item.id}`;
    el.innerHTML = item.html; // our own static content
    list.append(el);
    return { el, op: reducedMotion ? 1 : 0, blur: reducedMotion ? 0 : C.LENS_HIDDEN[1], key: '' };
  });
  // String runs behind the paper so it never crosses the text; pin heads sit on top
  const strings = document.createElement('div');
  strings.setAttribute('aria-hidden', 'true');
  board.append(strings, list);

  // Main pins in order; a pin marked breakBefore starts a new piece of string
  const main = journey.flatMap((j, i) => (j.string ? [i] : []));
  const pairs = main.slice(1).flatMap((b, n) => (journey[b].breakBefore ? [] : [[main[n], b]]));
  items.forEach(({ el }) => el.insertAdjacentHTML('beforeend', '<i class="pin-head"></i>'));

  let BW, BH, portrait, points, route;

  function layout() {
    portrait = window.innerWidth / window.innerHeight < 0.8;
    board.classList.toggle('is-tall', portrait);
    items.forEach(({ el }, i) => { el.style.width = `${portrait ? Math.min(journey[i].w, 440) : journey[i].w}px`; });
    const size = items.map(({ el }) => el.offsetHeight);
    let at;
    if (portrait) {
      // Two columns, filled left, right, left, ...
      BW = C.BOARD_WIDTH_PORTRAIT;
      const y = [330, 520];
      at = journey.map((_, i) => {
        const c = i % 2, centre = y[c] + size[i] / 2;
        y[c] += size[i] + 130;
        return [BW * (c ? 0.735 : 0.265) + (i % 3) * 12 - 12, centre];
      });
      BH = Math.max(...y) + 20;
    } else {
      [BW, BH] = C.BOARD_SIZE;
      at = journey.map((j) => [j.x, j.y]);
    }
    board.style.width = `${BW}px`;
    board.style.height = `${BH}px`;
    if (cork.width !== Math.floor(BW / 2) || cork.height !== Math.floor(BH / 2)) paintCork(cork, BW, BH);
    ship.setBoard(BW, BH, portrait);
    items.forEach(({ el }, i) => { el.style.left = `${at[i][0]}px`; el.style.top = `${at[i][1]}px`; });

    const heads = journey.map((j, i) => {
      const a = (j.rot * Math.PI) / 180, l = size[i] / 2 + 4;
      return [at[i][0] + Math.sin(a) * l, at[i][1] - Math.cos(a) * l];
    });
    const centre = [BW / 2, BH / 2];
    points = [at[0], ...at, centre];

    // Every string is its own small picture, so drawing one repaints only that one
    const picture = (x, y, w, h) => {
      const svg = svgEl('svg', { class: 'string-layer', viewBox: `${x} ${y} ${w} ${h}`, width: w, height: h });
      svg.style.left = `${x}px`; svg.style.top = `${y}px`;
      strings.append(svg);
      return svg;
    };
    strings.replaceChildren();
    for (const [x, y] of HOLES) picture(x * BW - 5, y * BH - 5, 10, 10).append(svgEl('circle', { class: 'hole', cx: x * BW, cy: y * BH, r: 4 }));
    route = pairs.map(([a, b]) => {
      const [x1, y1] = heads[a], [x2, y2] = heads[b];
      const sag = 24 + Math.hypot(x2 - x1, y2 - y1) * 0.06;
      const d = `M${x1},${y1} Q${(x1 + x2) / 2},${(y1 + y2) / 2 + sag} ${x2},${y2}`;
      const paths = [svgEl('path', { d, class: 'string-shadow', transform: 'translate(6 11)', pathLength: 1 }), svgEl('path', { d, class: 'string', pathLength: 1 })];
      const left = Math.min(x1, x2) - 20, top = Math.min(y1, y2) - 20;
      const svg = picture(left, top, Math.abs(x2 - x1) + 50, Math.max(y1, y2) + sag - top + 30);
      svg.classList.add('is-string');
      svg.append(...paths);
      return { a, b, paths, drawn: -1 };
    });
  }
  layout();
  let width = window.innerWidth;
  window.addEventListener('resize', () => {
    if (width === window.innerWidth && !portrait) return;
    width = window.innerWidth;
    layout();
  });
  document.fonts.ready.then(layout); // heights change once the fonts are in

  const lamp = { x: points[0][0], y: points[0][1], size: 1 };
  const camera = { x: lamp.x, y: lamp.y };
  let still = 0, lastTransform = '', isSharp = false;
  // Frame-rate independent easing towards a target
  const ease = (k, dt) => (reducedMotion ? 1 : 1 - Math.pow(1 - k, dt * 60));

  return {
    pinCount: journey.length,
    // Lamp and camera positions in board px
    aim(view, dt) {
      const i = Math.min(Math.floor(view.at), points.length - 2), f = view.at - i;
      const x = mix(points[i][0], points[i + 1][0], f), y = mix(points[i][1], points[i + 1][1], f);
      const end = clamp(view.at - journey.length);
      const size = mix(C.LAMP_RADIUS, C.LAMP_RADIUS_END, reducedMotion && view.zoom === 0 ? 1 : end) * mix(0.75, 1, view.zoom);
      const l = ease(C.LAMP_FOLLOW, dt), c = ease(C.CAMERA_FOLLOW, dt);
      lamp.x += (x - lamp.x) * l; lamp.y += (y - lamp.y) * l; lamp.size += (size - lamp.size) * l;
      camera.x += (x - camera.x) * c; camera.y += (y - camera.y) * c;
      if (Math.hypot(x - camera.x, y - camera.y) < 0.3) { camera.x = x; camera.y = y; }
      return { camera, lamp };
    },
    update(view, dt) {
      const transform = ship.boardTransform();
      still = transform === lastTransform ? still + dt : 0;
      lastTransform = transform;
      board.style.transform = transform;
      // The board is painted once and moved as a picture. On large 1x screens that
      // picture is stretched, so repaint it sharp once the camera has come to rest.
      const sharp = window.devicePixelRatio < 1.5 && window.innerHeight > C.PIN_VIEW_HEIGHT * 1.08 && still > 0.25 && view.zoom === 1;
      if (sharp !== isSharp) { isSharp = sharp; board.classList.toggle('is-sharp', sharp); }
      const [sx, sy] = ship.toScreen(lamp);
      const r = lamp.size * Math.min(window.innerHeight, window.innerWidth * 1.75);
      lampEl.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) rotate(-11deg) scale(${(r / 160).toFixed(4)})`;

      const at = view.at - 1;
      const active = view.at < 0.5 ? -1 : Math.round(at);
      const over = active >= journey.length; // last look at the whole wall
      const k = ease(C.LENS_LERP, dt);
      items.forEach((it, i) => {
        if (reducedMotion) { it.op = 1; it.blur = 0; }
        else {
          const [op, blur] = over || i === active ? C.LENS_ACTIVE : i === active + 1 ? C.LENS_NEXT : i < active ? C.LENS_PASSED : C.LENS_HIDDEN;
          it.op += (op - it.op) * k;
          it.blur += (blur - it.blur) * k;
        }
        const o = it.op.toFixed(3), b = it.blur < 0.06 ? 0 : it.blur.toFixed(2);
        const key = `${o},${b}`;
        if (key === it.key) return;
        it.key = key;
        it.el.style.opacity = o;
        it.el.style.filter = b ? `blur(${b}px)` : 'none';
        it.el.style.transform = `translate(-50%, -50%) rotate(${journey[i].rot}deg) scale(${(0.95 + 0.05 * it.op).toFixed(4)})`;
      });
      for (const s of route) {
        const drawn = reducedMotion ? 1 : clamp((at - s.a) / (s.b - s.a));
        if (drawn === s.drawn) continue;
        s.drawn = drawn;
        s.paths.forEach((p) => { p.style.strokeDashoffset = 1 - drawn; p.style.opacity = drawn > 0 ? '' : 0; });
      }
    },
  };
}
