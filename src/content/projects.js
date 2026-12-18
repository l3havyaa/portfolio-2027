// The cartridges in the data archive, in rack order (docs/PROJECTS-SPEC.md).
//
// open: false = SEALED. Only the code, year and a generic line reach the page.
// Keep names and details of sealed work out of this file: it ships to the browser.
// To unseal one, set open: true and fill in the same fields as MC-01.

const files = import.meta.glob('/assets/projects/*.webp', { eager: true, query: '?url', import: 'default' });
const P = (what) => `PLACEHOLDER: ${what}`;

export const projects = [
  {
    code: 'MC-01', open: true,
    name: 'Immersive 3D cinema seat booking',
    year: P('year'), role: P('role'), status: 'Prototype',
    summary: P('one-line summary'),
    problem: P('the problem, in 2 to 3 sentences'),
    did: [P('what I did, 1'), P('what I did, 2'), P('what I did, 3')],
    outcome: P('outcome, with a figure only if confirmed'),
    captions: [P('caption 1'), P('caption 2')],
    link: null, // { label: 'See the repo', href: 'https://...' }
  },
  { code: 'MC-02', open: false, generic: 'Interactive 3D experiment', year: P('year') },
  { code: 'MC-03', open: false, generic: 'Company website', year: P('year') },
  { code: 'MC-04', open: false, generic: 'Dashboard for a business team', year: P('year') },
  { code: 'MC-05', open: false, generic: 'App for a public service', year: P('year') },
  { code: 'MC-06', open: false, generic: 'Product launch material', year: P('year') },
];

// Images 1 and 2 show a labelled placeholder until supplied; 3 and 4 only appear once they exist
export function figures(p) {
  return [1, 2, 3, 4].flatMap((n) => {
    const name = `${p.code.toLowerCase()}-${n}.webp`;
    const src = files[`/assets/projects/${name}`];
    const caption = p.captions[n - 1] ?? '';
    if (!src && n > 2) return [];
    return [`<figure><div class="shot">${src ? `<img src="${src}" alt="${caption}" decoding="async">` : `<span>IMAGE: ${name}</span>`}</div><figcaption>${caption}</figcaption></figure>`];
  }).join('');
}
