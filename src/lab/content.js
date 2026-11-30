// Copy for the experimental "Specimen Lab" portfolio.
// Facts come from public/Resume.pdf and src/data/projects.
// Research specifics (thesis title, assay names) are placeholders: replace the
// strings marked PLACEHOLDER with the real details of the fly research.

import { projectsData } from '../data/projects/index.js'

export const identity = {
  name: 'Hemant Sharma',
  specimen: 'Homo ludens',
  roles: ['Scientist', 'Researcher', 'Gamer', 'Creative Technologist'],
  location: 'Bengaluru, IN',
  coords: '12.9716° N  77.5946° E',
  email: 'sharmah677@gmail.com',
}

export const research = {
  organism: 'Drosophila melanogaster',
  common: 'Common fruit fly',
  // PLACEHOLDER: real thesis title
  thesis: 'MS Thesis — Drosophila behaviour & physiology',
  institute: 'IISER Mohali',
  years: '2017 — 2023',
  annotations: [
    { label: 'Compound eye', key: 'eye' },
    { label: 'Arista', key: 'antenna' },
    { label: 'Thorax', key: 'thorax' },
    { label: 'Wing vein L3', key: 'wing' },
    { label: 'Haltere', key: 'haltere' },
    { label: 'Abdomen A1–A6', key: 'abdomen' },
  ],
}

export const timeline = [
  { year: '2017', title: 'BS-MS Biological Sciences', where: 'IISER Mohali', note: 'Five years of physics, chemistry, maths and biology, majoring in biology. Learned to observe before touching anything.' },
  { year: '2023', title: 'Graduated, dual degree', where: 'IISER Mohali', note: 'Year-long thesis on fruit fly behaviour: controls, imaging, spreadsheets and failed runs.' },
  { year: '2024', title: 'M.Des. Digital Game Design', where: 'National Institute of Design', note: 'Swapped the lab bench for playtests. Same method, new specimen.' },
  { year: '2025', title: 'Game Systems Designer', where: 'Moti · IGDC IP Connect', note: 'Core loop, economy and progression for a 3D cozy game in one week.' },
  { year: '2026', title: 'Level Designer & Developer', where: 'Leelaland Studios', note: 'Unity game teaching children to spot digital scams.' },
  { year: '2026', title: 'Assistant Professor', where: 'KMCT School of Design', note: 'Taught game design, coding and Arduino prototyping.' },
]

export const skills = [
  { group: 'Game design', level: 0.92, items: ['Systems', 'Core loops', 'Economy', 'Level design', 'Balancing'] },
  { group: 'Research', level: 0.88, items: ['User research', 'Playtesting', 'Experiment design', 'Data analysis'] },
  { group: 'UI / UX', level: 0.81, items: ['Interaction', 'Wireframes', 'Prototyping', 'Accessibility'] },
  { group: 'Development', level: 0.74, items: ['Unity', 'C#', 'Git', 'Arduino / IoT'] },
  { group: '3D & art', level: 0.69, items: ['Blender', 'Maya', 'ZBrush', 'Procreate'] },
]

export const achievements = [
  'Runner-up · Krafton Challenge, i_hack IIT Bombay 2025',
  'Exhibited · India Gaming Show, New Delhi 2025',
  'Showcased · IGDC Hyderabad 2024',
  'Selected · IGDC IP Connect Showcase',
]

// Design process as an evolution. Each stage maps to a figure in the
// pixel evolution line-up, from hunched-at-the-microscope to upright.
export const evolution = [
  { code: 'STAGE 01', era: '2017', name: 'Observe', from: 'Lab notebook', text: 'Every project starts the way an assay does: watch the behaviour, write it down, resist fixing anything yet.' },
  { code: 'STAGE 02', era: '2020', name: 'Hypothesise', from: 'Research question', text: 'Turn the mess into one testable question. What should the player feel, and how would I measure it?' },
  { code: 'STAGE 03', era: '2023', name: 'Prototype', from: 'Pilot experiment', text: 'Paper, Figma, Unity greybox. The cheapest version that can fail on purpose.' },
  { code: 'STAGE 04', era: '2025', name: 'Playtest', from: 'Data collection', text: 'Players are the sample. Telemetry, think-aloud, retention curves. Controls matter here too.' },
  { code: 'STAGE 05', era: '2026', name: 'Iterate', from: 'Peer review', text: 'Read the results honestly, cut what did not work, ship the version that earns its place.' },
]

export const works = projectsData
  .filter((p) => !p.isHidden)
  .map((p) => ({
    id: p.id,
    title: p.title,
    category: p.category,
    year: p.year,
    blurb: p.shortDescription || p.description || '',
    thumbnail: p.thumbnail,
    tools: p.tools || [],
  }))
