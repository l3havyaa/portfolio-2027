import { config as C } from '../config.js';

// Bee's journey, in the order the lamp visits. Copy comes from
// docs/JOURNEY-SPEC.md; photos are picked up from assets/journey by file name.
// x, y: centre on the 4200 x 2400 board (phones lay themselves out).
// w: width in board px, rot: tilt in degrees.

const photos = import.meta.glob('/assets/journey/*.webp', { eager: true, query: '?url', import: 'default' });

// Full years since a 'YYYY-MM' date, always current
export function yearsSince(from, now = new Date()) {
  const [y, m] = from.split('-').map(Number);
  return Math.floor((now.getFullYear() * 12 + now.getMonth() - (y * 12 + m - 1)) / 12);
}

// A missing photo shows a labelled placeholder; a missing optional one shows nothing
function photo(file, ratio, alt, optional = false) {
  const url = photos[`/assets/journey/${file}`];
  if (!url && optional) return '';
  return `<div class="print" style="aspect-ratio:${ratio}">${url ? `<img src="${url}" alt="${alt}" decoding="async">` : `<span>PHOTO: ${file}</span>`}</div>`;
}
const extras = (...list) => { const l = list.filter(Boolean); return l.length ? `<div class="extras">${l.join('')}</div>` : ''; };
const log = (n, name, when = '') => `<p class="log"><span>${n} / ${name}</span><span>${when}</span></p>`;
const tape = (cls = '') => `<i class="tape ${cls}"></i>`;

export const journey = [
  {
    id: 'intro', x: 560, y: 640, w: 440, rot: -2.2, string: true,
    html: `<div class="scrap ruled">${tape()}
      <p class="hand big">I love working on products that are easy to use and open to everyone.</p>
      <p class="hand ink">This wall is how I got here.</p></div>`,
  },
  {
    id: 'origin', x: 1330, y: 800, w: 860, rot: 0.8, string: true,
    html: `<div class="sheet">${log('01', 'ORIGIN', '2020')}
      <h3 class="loud">I started as a <em>graphic designer</em></h3>
      <div class="origin-row"><div>
        <p>in the design team at Mahindra University and ended up leading it as <b>design team head</b>.</p>
        <p class="hand ink">Then I got curious about how products actually work, and I followed that into product design.</p>
      </div><div class="origin-print">${tape()}${photo('origin-design-piece.webp', '4/5', 'An early graphic design piece by Bhavya')}</div></div></div>`,
  },
  {
    id: 'summer', x: 640, y: 1640, w: 600, rot: -1.6, string: true,
    html: `${['PossibleWorks', 'Hashira'].map((n, i) => `<div class="stub stub-${i}"><div><small>UX INTERN</small><h3 class="loud">${n}</h3></div><p>SUMMER<b>2023</b></p></div>`).join('')}
      <div class="scrap strip"><p class="hand ink">This is where I found out what product design really is.</p></div>`,
  },
  {
    id: 'boarding', x: 1440, y: 1840, w: 780, rot: 1.4, string: true,
    html: `<div class="pass"><div class="pass-main">${log('03', 'BOARDING', 'January 2024')}
        <h3 class="loud">AgentAnalytics.AI</h3>
        <p>I joined in January 2024, as part of the founding team.</p>
        <p class="pass-years"><b class="loud">${yearsSince(C.COMPANY_START)}+ years in,</b> <span class="hand ink">I'm still building.</span></p>
      </div><div class="pass-stub" aria-hidden="true"><small>PASSENGER</small><b>Bhavya<br>Chaurasia</b><i class="bars"></i></div></div>
      <p class="badge"><span>FOUNDING</span><span>TEAM</span></p>${extras(photo('team-photo.webp', '3/2', 'The AgentAnalytics.AI team', true))}`,
  },
  {
    id: 'hats', x: 2240, y: 1640, w: 600, rot: -1.2, string: true,
    html: `<div class="tags">${['Designer', 'Prototype builder', 'Pitch presenter', 'Lead generation', 'Project lead'].map((t) => `<p class="tag"><small>HELLO, I'M THE</small>${t}</p>`).join('')}</div>
      <div class="scrap">${log('04', 'MANY HATS', '2024 onwards')}
      <p>Design is where I started. A startup does not give you one lane, so I picked up the rest: building prototypes, presenting pitches alongside our founder, bringing in leads, and leading projects.</p></div>`,
  },
  {
    id: 'contact', x: 2240, y: 640, w: 620, rot: 1.5, string: true,
    html: `<div class="sheet">${log('05', 'FIRST CONTACT')}
      <p>For the company I've generated</p>
      <ul class="funnel"><li><b class="loud">${C.LEADS.top}</b> top-of-funnel leads</li><li><b class="loud">${C.LEADS.middle}</b> in the middle</li><li><b class="loud">${C.LEADS.bottom}</b> at the bottom</li></ul>
      <p class="hand ink">I've spoken with</p>
      <ul class="patches">${['Volkswagen', 'Opel', 'Arcadia', 'Apollo Tires', 'Vanguard'].map((n) => `<li>${n}</li>`).join('')}</ul></div>`,
  },
  {
    id: 'win', x: 3010, y: 660, w: 740, rot: -1.4, string: true,
    html: `<div class="win-row"><div class="polaroid">${tape()}${photo('win-cheque-polaroid.webp', '1/1.1', 'The team with the winning cheque')}<p class="hand">June 2025</p></div>
      <div class="scrap">${log('06', 'THE WIN', 'June 2025')}
      <h3 class="loud">My team won <em>the Maruti Suzuki India Limited challenge.</em></h3>
      <p>I built the prototype and the pitch, and presented it alongside our founder.</p></div></div>
      <p class="stamp">WINNER</p>${extras(photo('win-pitch.webp', '3/2', 'Pitching with the founder', true), photo('win-prototype.webp', '16/10', 'The challenge prototype', true))}`,
  },
  {
    id: 'community', x: 2960, y: 1460, w: 440, rot: 2.4,
    html: `<div class="scrap small">${log('07', 'COMMUNITY')}
      ${photo('community-1.webp', '3/2', 'Friends of Figma Hyderabad event')}
      <p>I'm on the organising team of Friends of Figma Hyderabad, an annual event. I got T-Hub, where we work, to host it for free.</p></div>${extras(photo('community-2.webp', '3/2', 'Friends of Figma Hyderabad event', true))}`,
  },
  {
    id: 'account', x: 3700, y: 1330, w: 640, rot: -1.8, string: true, breakBefore: true,
    html: `<div class="envelope">${log('08', 'THE ACCOUNT', 'From July 2026')}
      <p class="stamp">CLASSIFIED</p>
      <p>Ongoing since July 2026. I lead an org-level product for India's largest automobile manufacturer.</p>
      <p class="hand ink">The details stay sealed for now.</p></div>`,
  },
  {
    id: 'care', x: 3760, y: 560, w: 480, rot: 1.8,
    html: `<div class="terminal">${log('09', 'WHAT I CARE ABOUT')}
      <ul>${['products', 'problem solving', 'usability', 'accessibility'].map((t) => `<li>${t}</li>`).join('')}</ul></div>
      <div class="scrap strip"><p class="hand">I love working on products, and on making them usable and accessible for everyone.</p></div>`,
  },
  {
    id: 'now', x: 3420, y: 2000, w: 720, rot: -0.8, string: true,
    html: `<div class="now-row"><div class="polaroid">${tape()}${photo('portrait.webp', '4/5', 'Portrait of Bhavya Chaurasia')}</div>
      <div><div class="plate">${log('10', 'NOW')}<h3 class="loud">Product lead</h3><p>at AgentAnalytics.AI</p></div>
      <div class="scrap signature">${photo('signature.webp', '3/1', 'Signature of Bhavya Chaurasia')}<p>Bhavya Chaurasia</p></div></div></div>`,
  },
];
