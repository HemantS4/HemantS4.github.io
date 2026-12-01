/** @typedef {import('./schema.js').Project} Project */

import { BASE_URL } from './schema.js'

/** @type {Project} */
export const project = {
    id: 'critic',
    title: 'Critic',
    category: 'UX Case Study · Scientific Tools · AI',
    year: '2026',
    description: 'An AI design critic for preclinical experiments. The researcher brings the hypothesis and the questions; Critic checks they are relevant, sound and not already answered by earlier studies, then shows a design health dashboard: what is solid, what is risky, and how to fix it.',
    shortDescription: 'AI design critic for preclinical experiments',
    tools: ['Figma', 'User Interviews', 'Prototyping', 'R'],
    thumbnail: `${BASE_URL}images/projects/critic/hero-dashboard.png`,
    externalPage: `${BASE_URL}critic.html`,

    overview: '',

    role: 'UX research & design',
    duration: '8 weeks',
    teamSize: 'Solo',
    platform: ['Web'],

    extendedSections: [],

    challenges: [],

    solutions: [],

    features: [],

    gallery: [
      `${BASE_URL}images/projects/critic/annot-design-health.png`,
      `${BASE_URL}images/projects/critic/annot-critic-chat.png`,
      `${BASE_URL}images/projects/critic/annot-signoff.png`,
      `${BASE_URL}images/projects/critic/annot-assumptions.png`
    ],

    links: {}
  }
