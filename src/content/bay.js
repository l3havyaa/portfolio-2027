// Engineering bay: how Bee works and what she uses.
//
// The process is a first draft written for a UX / product design lead role.
// Bee: rewrite any stage in your own words; keep six, or change PARTS in
// ship/blueprint.js to match. Each stage is one part of the engine drawing.

export const process = [
  {
    part: 'Intake', name: 'Discover',
    text: 'I start by listening: to users, to the people who run the business, and to the data. The aim is to understand the real problem before anyone draws a screen.',
    methods: ['User interviews', 'Stakeholder talks', 'Analytics review', 'Competitor audit'],
  },
  {
    part: 'Compressor', name: 'Define',
    text: 'All of that gets pressed into one clear problem statement, with the outcome we are aiming for and how we will know we got there.',
    methods: ['Journey maps', 'Problem framing', 'Success metrics'],
  },
  {
    part: 'Combustor', name: 'Explore',
    text: 'Many ideas, quickly and cheaply. I bring product and engineering in early so the strongest ideas are also ones we can build.',
    methods: ['Workshops', 'User flows', 'Sketches', 'Wireframes'],
  },
  {
    part: 'Turbine', name: 'Design',
    text: 'The chosen direction becomes real interface: visual design, interaction details and prototypes that feel close to the finished product.',
    methods: ['UI design', 'Design systems', 'Interactive prototypes'],
  },
  {
    part: 'Control unit', name: 'Test',
    text: 'Real people try it before it ships. What they struggle with feeds straight back into the design, as many times as it takes.',
    methods: ['Usability tests', 'A/B tests', 'Design critique'],
  },
  {
    part: 'Nozzle', name: 'Ship and measure',
    text: 'I work alongside developers through the build, check the result against the design, then measure whether it moved the number we set out to move.',
    methods: ['Dev handoff', 'Design QA', 'Launch metrics'],
  },
];

// Tools, grouped as they hang on the wall.
// suggested: true = added as a likely fit for a product design role, not
// confirmed by Bee. Delete any you do not use, or remove the flag to keep it.
export const tools = [
  { group: 'Design', items: [
    { name: 'Figma' },
    { name: 'FigJam', suggested: true },
    { name: 'Adobe Creative Cloud' },
    { name: 'ProtoPie', suggested: true },
    { name: 'Framer', suggested: true },
  ] },
  { group: 'Research', items: [
    { name: 'Maze', suggested: true },
    { name: 'Miro', suggested: true },
  ] },
  { group: 'Build', items: [
    { name: 'Claude Code' },
    { name: 'Cursor' },
    { name: 'VS Code' },
  ] },
  { group: 'Team', items: [
    { name: 'Microsoft 365' },
    { name: 'Jira' },
    { name: 'Zoho CRM' },
    { name: 'Notion', suggested: true },
  ] },
];
