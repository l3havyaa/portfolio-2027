// Cork grain, kept low-contrast so it does not shimmer while the camera moves
function corkTile() {
  const S = 480;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  for (let i = 0; i < 5200; i++) {
    const x = Math.random() * S, y = Math.random() * S, r = 1 + Math.random() * Math.random() * 6;
    const tone = ['58,36,18', '196,152,100', '112,76,44', '34,20,10'][Math.floor(Math.random() * 4)];
    g.fillStyle = `rgba(${tone},${0.06 + Math.random() * 0.16})`;
    // Draw wrapped, so the tile has no seam
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      if (x + dx < -8 || x + dx > S + 8 || y + dy < -8 || y + dy > S + 8) continue;
      g.beginPath(); g.ellipse(x + dx, y + dy, r, r * (0.5 + (i % 5) * 0.1), i, 0, 7); g.fill();
    }
  }
  return c;
}

// The whole board surface, painted once. A canvas is moved as a ready-made
// picture; a CSS background this size was repainted on every camera move.
export function paintCork(canvas, w, h) {
  const k = 0.5; // half size is plenty for cork
  canvas.width = w * k; canvas.height = h * k;
  const g = canvas.getContext('2d');
  g.fillStyle = '#54402f'; g.fillRect(0, 0, w, h);
  g.save(); g.scale(k, k); g.fillStyle = g.createPattern(tile ||= corkTile(), 'repeat'); g.fillRect(0, 0, w, h); g.restore();
  // Frame shadow, deeper on the lit side (upper left)
  const W = canvas.width, H = canvas.height;
  for (const [x0, y0, x1, y1, a] of [[0, 0, 60, 0, 0.6], [0, 0, 0, 70, 0.6], [W, 0, W - 34, 0, 0.35], [0, H, 0, H - 34, 0.35]]) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
}
let tile;
