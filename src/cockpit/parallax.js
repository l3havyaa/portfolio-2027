import { config as C } from '../config.js';

// Cursor as a head turn: ship, text and glass marks move, space does not.
// Returns the smoothed lean (-1..1), which also nudges the ship camera.
export function createParallax({ targets, glass, reducedMotion }) {
  const aim = { x: 0, y: 0 }, at = { x: 0, y: 0 };
  const enabled = !reducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (enabled) {
    window.addEventListener('pointermove', (e) => {
      aim.x = (e.clientX / window.innerWidth) * 2 - 1;
      aim.y = (e.clientY / window.innerHeight) * 2 - 1;
    });
    document.documentElement.addEventListener('pointerleave', () => { aim.x = aim.y = 0; });
  }
  return function update(dt) {
    if (!enabled || Math.abs(aim.x - at.x) + Math.abs(aim.y - at.y) < 0.0005) return at;
    const k = 1 - Math.pow(1 - C.PARALLAX_LERP, dt * 60); // same feel at any frame rate
    at.x += (aim.x - at.x) * k;
    at.y += (aim.y - at.y) * k;
    const dx = -at.x * C.PARALLAX_SHIFT[0], dy = -at.y * C.PARALLAX_SHIFT[1];
    const t = `perspective(1200px) rotateY(${at.x * C.PARALLAX_ROTATE[0]}deg) rotateX(${-at.y * C.PARALLAX_ROTATE[1]}deg) translate(${dx}px, ${dy}px)`;
    for (const el of targets) el.style.transform = t;
    const u = dx / window.innerWidth, v = dy / window.innerHeight;
    glass.uSurfaceShift.value.set(-u, v);
    glass.uReflectShift.value.set(-2 * u, 2 * v).multiplyScalar(C.PARALLAX_REFLECTION);
    glass.uCenter.value.set(2 * u, -2 * v);
    return at;
  };
}
