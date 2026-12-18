// The engine schematic on the engineering bay screen, drawn in code.
// Canvas px, 2048 x 1024 for the whole screen; the drawing uses x < 1400.
// Each part is one process stage and is drawn on its own, so it can light up.

const CY = 560; // engine centre line

const line = (g, ...pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
function tag(g, n, x, y, tx, ty) {
  line(g, x, y, tx, ty);
  g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2); g.stroke();
  g.save(); g.fillStyle = g.strokeStyle; g.font = '500 30px "IBM Plex Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n).padStart(2, '0'), x, y + 1); g.restore();
}

// box: [x0, y0, x1, y1] around everything the part draws
export const PARTS = [
  { box: [96, 196, 352, 812], draw(g) { // intake: bell mouth, fan, spinner
    g.beginPath(); g.moveTo(120, 330); g.quadraticCurveTo(170, 400, 330, 400); g.moveTo(120, 790); g.quadraticCurveTo(170, 720, 330, 720); g.stroke();
    g.beginPath(); g.ellipse(300, CY, 22, 158, 0, 0, Math.PI * 2); g.stroke();
    for (let i = -3; i <= 3; i++) line(g, 292, CY + i * 42, 308, CY + i * 42 + 16);
    line(g, 196, CY, 290, CY - 56, 290, CY + 56, 196, CY);
    tag(g, 1, 196, 228, 236, 345);
  } },
  { box: [326, 384, 646, 896], draw(g) { // compressor: tapering stages of blades
    line(g, 330, 400, 640, 452); line(g, 330, 720, 640, 668);
    for (let i = 0; i < 8; i++) { const x = 352 + i * 38, h = 148 - i * 7.5; line(g, x, CY - h, x, CY + h); line(g, x + 10, CY - h + 10, x + 10, CY + h - 10); }
    tag(g, 2, 470, 858, 470, 700);
  } },
  { box: [636, 440, 866, 906], draw(g) { // combustor: two cans with flames
    line(g, 640, 452, 860, 452); line(g, 640, 668, 860, 668);
    for (const y of [480, 580]) { g.beginPath(); g.roundRect(664, y, 176, 60, 30); g.stroke(); }
    for (const [x, y] of [[700, 510], [756, 510], [812, 510], [700, 610], [756, 610], [812, 610]]) {
      g.beginPath(); g.moveTo(x - 12, y + 14); g.quadraticCurveTo(x - 10, y - 6, x, y - 18); g.quadraticCurveTo(x + 10, y - 6, x + 12, y + 14); g.stroke();
    }
    tag(g, 3, 750, 868, 750, 668);
  } },
  { box: [856, 406, 1066, 906], draw(g) { // turbine: discs of angled blades
    line(g, 860, 452, 1060, 420); line(g, 860, 668, 1060, 700);
    for (let i = 0; i < 4; i++) {
      const x = 884 + i * 48, h = 98 + i * 14;
      line(g, x, CY - h, x, CY + h);
      for (let k = -h + 14; k < h; k += 26) line(g, x - 9, CY + k - 7, x + 9, CY + k + 7);
    }
    tag(g, 4, 960, 868, 960, 690);
  } },
  { box: [470, 100, 1080, 470], draw(g) { // control unit: reads the engine and feeds back
    g.beginPath(); g.roundRect(640, 140, 340, 150, 14); g.stroke();
    g.beginPath(); g.rect(666, 166, 150, 98); g.stroke();
    line(g, 676, 240, 706, 214, 736, 228, 766, 188, 806, 204);
    for (const x of [866, 914]) { g.beginPath(); g.arc(x, 214, 22, 0, Math.PI * 2); g.stroke(); line(g, x, 214, x + 10, 198); }
    g.save(); g.setLineDash([14, 12]);
    line(g, 690, 290, 690, 340, 500, 340, 500, 418);
    line(g, 940, 290, 940, 430);
    g.restore();
    line(g, 488, 400, 500, 424, 512, 400);
    line(g, 928, 412, 940, 436, 952, 412);
    tag(g, 5, 1040, 150, 980, 180);
  } },
  { box: [1056, 300, 1400, 716], draw(g) { // nozzle: plug and exhaust
    line(g, 1060, 420, 1300, 486); line(g, 1060, 700, 1300, 634);
    line(g, 1060, 506, 1250, CY, 1060, 614);
    g.save(); g.setLineDash([20, 16]);
    for (const y of [506, 540, 580, 614]) line(g, 1316, y, 1392, y);
    g.restore();
    tag(g, 6, 1250, 330, 1210, 460);
  } },
];

// The whole screen: grid, drawing, title block and the divider before the readout
export function drawScreen(g) {
  g.fillStyle = '#0d1619'; g.fillRect(0, 0, 2048, 1024);
  g.strokeStyle = 'rgba(190, 214, 216, 0.05)'; g.lineWidth = 2;
  for (let x = 32; x < 1400; x += 64) line(g, x, 0, x, 1024);
  for (let y = 32; y < 1024; y += 64) line(g, 0, y, 1400, y);
  g.strokeStyle = 'rgba(205, 222, 218, 0.2)'; g.setLineDash([30, 12, 6, 12]); line(g, 70, CY, 1400, CY); g.setLineDash([]);
  g.strokeStyle = 'rgba(214, 226, 221, 0.66)'; g.lineWidth = 3; g.lineJoin = g.lineCap = 'round';
  for (const p of PARTS) p.draw(g);
  // Title block, lower left
  g.strokeStyle = 'rgba(214, 226, 221, 0.4)'; g.lineWidth = 2;
  g.strokeRect(54, 900, 420, 82); line(g, 260, 900, 260, 982);
  g.fillStyle = 'rgba(214, 226, 221, 0.55)'; g.font = '400 24px "IBM Plex Mono", monospace';
  g.fillText('SCHEMATIC', 74, 950); g.fillText('6 STAGES', 280, 950);
  g.fillStyle = 'rgba(214, 226, 221, 0.18)'; g.fillRect(1412, 40, 3, 944);
}

// One part on its own, amber, cropped to its box. Returns the canvas.
export function drawLit(i, pad = 24) {
  const [x0, y0, x1, y1] = PARTS[i].box;
  const c = document.createElement('canvas');
  c.width = x1 - x0 + pad * 2; c.height = y1 - y0 + pad * 2;
  const g = c.getContext('2d');
  g.translate(pad - x0, pad - y0);
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = '#ff8a3d'; g.shadowColor = 'rgba(255, 138, 61, 0.9)'; g.shadowBlur = 16; g.lineWidth = 5;
  PARTS[i].draw(g);
  return c;
}
