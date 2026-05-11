import { hohmannDeltaV } from './orbital'

const mars = hohmannDeltaV(1.00, 1.52)

const SUN   = { id: 'sun',   label: 'Sun',   a: 0,    e: 0,     color: '#ffe066', radius: 14, fixed: true }
const EARTH = { id: 'earth', label: 'Earth', a: 1.00, e: 0.017, color: '#4a9eff', radius: 6,  theta: 0 }
const MARS  = { id: 'mars',  label: 'Mars',  a: 1.52, e: 0.093, color: '#e06040', radius: 4,  theta: Math.PI * 0.6 }
const SC    = { id: 'sc',    label: 'SC',    a: 1.00, e: 0.017, color: '#ffffff', radius: 2,  theta: 0 }

export const MISSIONS = [
  {
    id: 'free',
    name: 'Free Flight',
    subtitle: 'Open Exploration',
    difficulty: 'SANDBOX',
    description: 'No scripted burns. Observe Earth and Mars orbiting the Sun in real Keplerian motion.',
    stats: [
      { label: 'Bodies',    value: 'Earth, Mars' },
      { label: 'Scripted',  value: 'None' },
      { label: 'Period',    value: '1.0 yr (Earth)' },
      { label: 'Burns',     value: '—' },
    ],
    bodies: [SUN, { ...EARTH }, { ...MARS }],
    spacecraft: { ...SC, hidden: true },
    events: [],
  },
  {
    id: 'earth-mars',
    name: 'Earth → Mars',
    subtitle: 'Hohmann Transfer',
    difficulty: 'STANDARD',
    description: 'Two-burn Keplerian transfer via the most fuel-efficient path to Mars orbit.',
    stats: [
      { label: 'Duration',  value: `${(mars.transferTime * 365.25).toFixed(0)} days` },
      { label: 'Total Δv',  value: `${(Math.abs(mars.dv1) + Math.abs(mars.dv2)).toFixed(2)} km/s` },
      { label: 'Apoapsis',  value: '1.52 AU' },
      { label: 'Burns',     value: '2' },
    ],
    bodies: [SUN, { ...EARTH }, { ...MARS }],
    spacecraft: { ...SC },
    events: [
      { id: 'tmi', t: 0,                 type: 'burn', label: 'Trans-Mars Injection',  description: 'Raises apoapsis to Mars orbit', dv: mars.dv1 },
      { id: 'moi', t: mars.transferTime, type: 'burn', label: 'Mars Orbit Insertion',  description: 'Circularizes at Mars',          dv: mars.dv2 },
    ],
  },
]
