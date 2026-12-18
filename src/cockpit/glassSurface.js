import { config as C } from '../config.js';

// Scratches, scuffs and dust on the glass, generated once on an offscreen
// canvas. The glass pass uploads it as a texture and screen-blends it over
// space (cheaper than a DOM blend layer). Bee may swap in her own texture.

const rand = (a, b) => a + Math.random() * (b - a);

// Points cluster towards the edges: push a uniform point outwards.
function edgeBiased(W, H) {
  const x = Math.random(), y = Math.random();
  const push = (v) => (v < 0.5 ? 0.5 * Math.pow(v * 2, 1.8) : 1 - 0.5 * Math.pow((1 - v) * 2, 1.8));
  return [push(x) * W, push(y) * H];
}

export function createGlassSurface(onRedraw) {
  const canvas = document.createElement('canvas');

  function draw() {
    const pr = Math.min(window.devicePixelRatio || 1, C.MAX_PIXEL_RATIO);
    const W = window.innerWidth * (1 + C.COCKPIT_OVERSCAN * 2);
    const H = window.innerHeight * (1 + C.COCKPIT_OVERSCAN * 2);
    canvas.width = Math.round(W * pr); canvas.height = Math.round(H * pr);
    const g = canvas.getContext('2d');
    g.scale(pr, pr);
    g.clearRect(0, 0, W, H);
    g.lineCap = 'round';

    // Hairline scratches: short, slightly curved, mostly one direction (wiper habit)
    for (let i = 0; i < C.SCRATCH_COUNT; i++) {
      const [x, y] = edgeBiased(W, H);
      const len = rand(20, 160);
      const ang = rand(-0.5, 0.2) + (Math.random() < 0.25 ? rand(-1.5, 1.5) : 0);
      const bend = rand(-12, 12);
      g.strokeStyle = `rgba(220,235,245,${rand(...C.SCRATCH_ALPHA)})`;
      g.lineWidth = rand(0.4, 0.9);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(ang) * len * 0.5 - Math.sin(ang) * bend, y + Math.sin(ang) * len * 0.5 + Math.cos(ang) * bend, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      g.stroke();
    }

    // A few larger scuffs: clusters of tiny parallel strokes
    for (let i = 0; i < C.SCUFF_COUNT; i++) {
      const [cx, cy] = edgeBiased(W, H);
      const ang = rand(0, Math.PI);
      for (let j = 0; j < 26; j++) {
        const x = cx + rand(-30, 30), y = cy + rand(-14, 14), l = rand(6, 26);
        g.strokeStyle = `rgba(220,235,245,${rand(0.02, 0.06)})`;
        g.lineWidth = rand(0.5, 1.4);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); g.stroke();
      }
    }

    // Dust specks, soft
    for (let i = 0; i < C.DUST_COUNT; i++) {
      const [x, y] = Math.random() < 0.6 ? edgeBiased(W, H) : [Math.random() * W, Math.random() * H];
      const r = rand(0.4, 1.6);
      g.fillStyle = `rgba(230,238,245,${rand(0.05, 0.18)})`;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    onRedraw?.();
  }
  draw();
  return { canvas, resize: draw };
}
