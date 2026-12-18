// Lab: side projects, one per glass cell, in walking order.
//
// model: what floats in the cell (ticket, booth, list, journal, or null for an empty cell).
// status: keep it honest, for example 'Live', 'In progress', 'Paused', 'Prototype'.
// link: { label: 'Visit', href: 'https://...' } or null.

const P = (what) => `PLACEHOLDER: ${what}`;

export const experiments = [
  {
    code: 'EXP-01', model: 'ticket',
    name: '3D ticket booking',
    summary: 'A ticket booking website built as a 3D experience.',
    built: P('tools used'), status: P('status'), link: null,
  },
  {
    code: 'EXP-02', model: 'booth',
    name: '3D photo booth',
    summary: 'A photo booth you step into, built in 3D.',
    built: P('tools used'), status: P('status'), link: null,
  },
  {
    code: 'EXP-03', model: 'journal',
    name: 'Gen Z journaling app',
    summary: 'A journaling app made for Gen Z.',
    built: P('tools used'), status: P('status'), link: null,
  },
  {
    code: 'EXP-04', model: 'list',
    name: 'To-do app',
    summary: 'A to-do app.',
    built: P('tools used'), status: P('status'), link: null,
  },
  {
    code: 'EXP-05', model: null,
    name: P('side project name'),
    summary: P('one line on what it is'),
    built: P('tools used'), status: P('status'), link: null,
  },
];
