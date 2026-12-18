import { config as C } from '../config.js';

// Star map: a fixed button that opens a chart of the ship, one star per room.
// Choosing a star flies the visitor there along the normal route.
// x, y: place on the chart in percent. Kept uneven on purpose.
const ROOMS = [
  { stop: 'top', name: 'Cockpit', note: 'Introduction', x: 9, y: 62 },
  { stop: 'journey', name: 'Crew room', note: 'Journey', x: 27, y: 34 },
  { stop: 'bay', name: 'Engineering bay', note: 'How I work', x: 44, y: 58 },
  { stop: 'rack', name: 'Data archive', note: 'Projects', x: 60, y: 28 },
  { stop: 'lab', name: 'Lab', note: 'Side projects', x: 75, y: 52 },
  { stop: 'contact', name: 'Open space', note: 'Contact', x: 91, y: 30 },
];

export function createMap(route) {
  const button = document.querySelector('.map-open'), dialog = document.querySelector('.map');
  const chart = dialog.querySelector('.map-chart'), list = dialog.querySelector('.map-rooms');

  // The line joining the stars, in walking order
  const pts = ROOMS.map((r) => `${r.x * 10},${r.y * 6}`).join(' ');
  chart.innerHTML = `<polyline points="${pts}" />` + ROOMS.map((r, i) => `<circle cx="${r.x * 10}" cy="${r.y * 6}" r="${i === ROOMS.length - 1 ? 7 : 5}" />`).join('');
  const items = ROOMS.map((r, i) => {
    const li = document.createElement('li');
    li.style.left = `${r.x}%`; li.style.top = `${r.y}%`;
    li.innerHTML = `<button type="button"><b>${String(i + 1).padStart(2, '0')} ${r.name}</b><span>${r.note}</span></button>`;
    li.firstChild.addEventListener('click', () => go(r.stop));
    list.append(li);
    return li;
  });
  const stars = [...chart.querySelectorAll('circle')];

  // Where the visitor is now: the last stop they have passed
  function here() {
    const at = window.scrollY / window.innerHeight + 0.5;
    let n = 0;
    ROOMS.forEach((r, i) => { if (at >= route.stops[r.stop] - 2.5) n = i; });
    return n;
  }
  function open() {
    const n = here();
    items.forEach((li, i) => {
      li.firstChild.setAttribute('aria-current', i === n ? 'location' : 'false');
      stars[i].classList.toggle('is-here', i === n);
    });
    route.lock(true);
    dialog.showModal();
    items[n].firstChild.focus();
  }
  function close() { if (dialog.open) dialog.close(); }
  function go(stop) {
    const from = window.scrollY / window.innerHeight, to = route.stops[stop];
    close();
    route.lock(false); // the scroll has to be running to fly
    // Longer trips take a little longer, never more than a few seconds
    route.go(stop, Math.min(1.2 + Math.abs(to - from) * 0.06, C.MAP_MAX_S));
  }
  button.addEventListener('click', open);
  dialog.addEventListener('close', () => { route.lock(false); button.focus({ preventScroll: true }); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); }); // click outside the chart
  dialog.querySelector('.map-close').addEventListener('click', close);
}
