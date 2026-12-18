import { config as C } from '../config.js';

// Types the intro onto the glass. The full text is in the DOM from the start
// (untyped characters are transparent), so screen readers get all of it.

export function createIntro(root, { reducedMotion, onDone }) {
  const narrow = window.innerWidth < 560;
  const rows = C.HUD_LINES.map((line) => {
    const row = document.createElement(line.name ? 'h1' : 'p');
    row.className = 'hud-line' + (line.status ? ' is-status' : '');
    const parts = [];
    const add = (text, hidden) => {
      const span = document.createElement('span');
      if (hidden) span.setAttribute('aria-hidden', 'true');
      const on = document.createElement('span');
      const off = document.createElement('span');
      off.className = 'untyped';
      off.textContent = text;
      span.append(on, off);
      row.append(span);
      parts.push({ text, on, off });
    };
    if (line.text) add(line.text);
    else {
      add(line.label + ' ');
      add('.'.repeat(narrow ? 2 : 20 - line.label.length) + ' ', true);
      add(line.value);
    }
    root.append(row);
    return { row, parts };
  });
  const cursor = document.createElement('span');
  cursor.className = 'hud-cursor';
  cursor.setAttribute('aria-hidden', 'true');

  const chars = rows.flatMap(({ parts }, r) => parts.flatMap((p) => [...p.text].map((_, i) => ({ r, p, n: i + 1 }))));
  let at = 0, timer, done = false;

  function show({ p, n }) {
    p.on.textContent = p.text.slice(0, n);
    p.off.textContent = p.text.slice(n);
    p.on.after(cursor);
  }
  function finish() {
    if (done) return;
    done = true;
    clearTimeout(timer);
    for (; at < chars.length; at++) show(chars[at]);
    window.removeEventListener('pointerdown', finish);
    window.removeEventListener('keydown', finish);
    onDone?.();
  }
  function step() {
    show(chars[at]);
    const prev = chars[at++];
    if (at >= chars.length) return finish();
    const [a, b] = C.TYPE_MS;
    timer = setTimeout(step, a + Math.random() * (b - a) + (chars[at].r !== prev.r ? C.TYPE_LINE_PAUSE_MS : 0));
  }
  return {
    start() {
      window.addEventListener('pointerdown', finish);
      window.addEventListener('keydown', finish);
      if (reducedMotion) finish(); else step();
    },
    finish,
  };
}
