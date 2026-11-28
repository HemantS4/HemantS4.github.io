// Content for the minimal bento portfolio.
// Facts come from public/Resume.pdf and src/data/projects.
import { projectsData } from '../data/projects/index.js'

export const me = {
  name: 'Hemant Sharma',
  role: 'Multidisciplinary designer',
  email: 'sharmah677@gmail.com',
  city: 'Bengaluru',
  tz: 'Asia/Kolkata',
  resume: '/Resume.pdf',
}

const ALL_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'game', label: 'Games' },
  { key: 'ux', label: 'UX' },
  { key: 'research', label: 'Research' },
  { key: 'art', label: 'Art' },
]

// id -> tags + bento footprint (columns x rows on a 12-col grid)
// Big tiles: mostly two per row, one full-bleed feature.
const META = {
  critic: { tags: ['ux', 'research'], c: 12, r: 7 },
  ozhukku: { tags: ['ux', 'research'], c: 7, r: 6 },
  landing: { tags: ['ux'], c: 5, r: 6 },
  'nmt-app': { tags: ['ux', 'research'], c: 8, r: 6 },
  introsense: { tags: ['research'], c: 4, r: 6 },
  neurosense: { tags: ['research'], c: 6, r: 5 },
  'dp2-motor-play': { tags: ['game', 'research'], c: 6, r: 5 },
  'flow-and-hold': { tags: ['game'], c: 6, r: 5 },
  moti: { tags: ['game'], c: 6, r: 5 },
  'ammo-batics': { tags: ['game'], c: 6, r: 5 },
  artwork: { tags: ['art'], c: 6, r: 5 },
}

export const works = projectsData
  .filter((p) => !p.isHidden && META[p.id])
  .map((p, i) => ({
    kind: 'work',
    id: p.id,
    n: String(i + 1).padStart(2, '0'),
    title: p.title,
    category: p.category,
    year: p.year,
    blurb: p.shortDescription || '',
    description: p.description || '',
    thumbnail: p.thumbnail,
    gallery: (p.gallery || []).slice(0, 6),
    // frames scrubbed on hover: cover first, then gallery shots
    frames: [p.thumbnail, ...(p.gallery || []).filter((g) => g !== p.thumbnail)].slice(0, 6),
    tools: p.tools || [],
    role: p.role,
    duration: p.duration,
    href: p.externalPage || `/project/${p.id}`,
    ...META[p.id],
  }))

// Only show filters that have at least one visible project.
export const FILTERS = ALL_FILTERS.filter((f) => f.key === 'all' || works.some((w) => w.tags.includes(f.key)))

// Info tiles interleaved with the work tiles. Order here is grid order.
// Projects hidden on the main site (isHidden) are skipped automatically.
// The grid is projects only.
const ORDER = [
  'critic',
  'landing', 'ozhukku',
  'dp2-motor-play', 'nmt-app', 'introsense',
  'neurosense',
  'flow-and-hold', 'moti',
  'ammo-batics', 'artwork',
]

export const layout = ORDER.filter((k) => works.some((w) => w.id === k))


// Numbers strip (facts from the "From Science to Design" doc and the resume)
export const numbers = [
  { value: 800, label: 'fruit flies in my thesis experiment' },
  { value: 48, label: 'hours of recovery tracked per run' },
  { value: works.length, label: 'projects on this page' },
  { value: 4, label: 'showcases and awards' },
]

export const disciplines = [
  { name: 'Research', text: 'Playtests and user studies run like experiments: a hypothesis, controls, honest numbers.' },
  { name: 'Design', text: 'Game systems, core loops and economies, and the UX that makes them readable.' },
  { name: 'Build', text: 'Prototypes in Unity and Figma, and on Arduino and ESP32 when it needs to be physical.' },
]

// Evolution of my design process. Each stage is a figure in the pixel
// line-up; the last one is a robot: design with AI in the loop.
// My design process, one step per figure of the evolution image. Each figure
// carries a hint of its step: the skull (understanding how people think), the
// skeletal hand (making by hand), the upright stride (a clear direction), the
// stone tool (building something), the modern human (real people), the cyborg
// (technology and AI that take the work further).
export const evolution = [
  { name: 'Research', hint: 'Mind', text: 'Watch people play, use and struggle before deciding anything. Field notes, interviews and play sessions, the way I once watched flies.' },
  { name: 'Ideate', hint: 'Hand', text: 'Sketch many directions by hand, fast and rough. Most of them die on paper, which is cheap.' },
  { name: 'Define', hint: 'Stride', text: 'Pick one direction and write down what it must prove: the core loop, the user goal, the hypothesis.' },
  { name: 'Prototype', hint: 'Tool', text: 'Build the cheapest thing that answers the question: paper, Figma, a Unity greybox or an Arduino rig.' },
  { name: 'Test', hint: 'People', text: 'Put it in front of real players and users. Measure what they do, not what they say.' },
  { name: 'Evolve', hint: 'Machine', text: 'Iterate on the evidence, with AI as a co-pilot for speed, until it is ready to ship.' },
]

// My design process: the scientific method, applied to product and game
// design. Each step: what I do, the methods I use, and what it produces.
export const process = [
  {
    name: 'Observe',
    work: 'Field research, interviews, and watching people use a product or play a game.',
    methods: ['User interviews', 'Field observation', 'Playtest sessions', 'Competitive audit'],
    output: 'Insights and user needs, backed by quotes and notes',
  },
  {
    name: 'Hypothesise',
    work: 'Turn what I saw into one testable problem statement.',
    methods: ['Affinity mapping', 'Journey maps', 'How might we', 'Success metrics'],
    output: 'A problem statement and what would prove it wrong',
  },
  {
    name: 'Experiment',
    work: 'Prototype the cheapest thing that answers the question.',
    methods: ['Paper sketches', 'Figma flows', 'Unity greybox', 'Arduino rigs'],
    output: 'A prototype that answers one question',
  },
  {
    name: 'Measure',
    work: 'Usability tests, playtests and the metrics that matter.',
    methods: ['Usability testing', 'Playtest data', 'Task time and errors', 'Basic stats in R'],
    output: 'Evidence: what worked, what failed, and why',
  },
  {
    name: 'Iterate',
    work: 'Change one thing, test again, then ship.',
    methods: ['Prioritise findings', 'Refine', 'Hand-off specs', 'Ship and listen'],
    output: 'A better next version, shipped',
  },
]
