export type DomainId = 'web-dev' | 'cp' | 'aiml' | 'open-source';
export type EventId = 'coding-dojo' | 'garuda';
export type ActiveView = 'journey' | DomainId | EventId;

export interface DomainInfo {
  id: DomainId;
  code: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  accentHex: string;
  position: [number, number, number];
  stack: string[];
  ritual: string;
  output: string;
}

export interface EventInfo {
  id: EventId;
  eyebrow: string;
  name: string;
  tagline: string;
  description: string;
  accentHex: string;
  schedule: string;
  format: string;
  venue: string;
  perks: string;
  tracks: { label: string; meta: string }[];
  ctaLabel: string;
}

export const CLUB_INFO = {
  chapter: '01 — THE COLLECTIVE',
  institute: 'PW Institute of Innovation',
  name: 'PW IOI TECH CLUB',
  headline: 'LATE NIGHTS, REAL BUILDS, ONE CAMPUS COLLECTIVE.',
  summary:
    'The Tech Club begins where the lecture ends — inside a quiet lab glowing with terminal light and warm lanterns. Every cohort ships production software, masters algorithms, trains neural systems, and contributes to open source.',
  stats: [
    { label: 'CORE DOMAINS', value: '04' },
    { label: 'SHIPPED PROJECTS', value: '24+' },
    { label: 'ACTIVE BUILDERS', value: '450+' },
    { label: 'HACKATHONS WON', value: '18' },
  ],
};

export const DOMAINS: DomainInfo[] = [
  {
    id: 'web-dev',
    code: '01',
    name: 'Web Development',
    shortName: 'WEB DEV',
    tagline: 'Full-stack architecture, WebGL craft & resilient systems',
    description:
      'Builds PWIOI’s production campus platforms, real-time multiplayer tools, and interactive web experiences from database internals to responsive interfaces.',
    accentHex: '#FDE68A',
    position: [-5.8, 0, -3.5],
    stack: ['TypeScript', 'React / Next.js', 'Three.js', 'Node & Go', 'PostgreSQL'],
    ritual: 'Ship-It Fridays — Live architecture reviews & deployments',
    output: '24+ Deployed Campus Apps',
  },
  {
    id: 'cp',
    code: '02',
    name: 'Competitive Programming',
    shortName: 'COMPETITIVE PROG',
    tagline: 'Algorithmic precision, ICPC drills & speed problem-solving',
    description:
      'Sharpens data structures, graph theory, dynamic programming, and math under contest pressure for Codeforces, LeetCode, and ICPC regionals.',
    accentHex: '#E11D48',
    position: [5.8, 0, -3.5],
    stack: ['C++20', 'Graphs & Trees', 'Dynamic Programming', 'Segment Trees', 'ICPC'],
    ritual: 'Wednesday Upsolve Arena — Rated mock contests & editorials',
    output: '1,800+ Editorial Problems',
  },
  {
    id: 'aiml',
    code: '03',
    name: 'AI / Machine Learning',
    shortName: 'AI / ML',
    tagline: 'Applied neural systems, computer vision & local inference',
    description:
      'Moves past API wrappers to build evaluation harnesses, fine-tuned open-weight models, RAG pipelines, and real-time computer vision systems.',
    accentHex: '#F5B971',
    position: [-5.8, 0, -13.5],
    stack: ['PyTorch', 'Transformers', 'Computer Vision', 'RAG Systems', 'LoRA'],
    ritual: 'Paper-to-Code Labs — Weekly implementation from scratch',
    output: '14 Trained Open Models',
  },
  {
    id: 'open-source',
    code: '04',
    name: 'Open Source',
    shortName: 'OPEN SOURCE',
    tagline: 'Public developer tools, Linux internals & GSoC mentorship',
    description:
      'Guides builders from their first upstream pull request to maintaining shared campus toolkits, CLI utilities, and GSoC / LFX contributions.',
    accentHex: '#F4F4F0',
    position: [5.8, 0, -13.5],
    stack: ['Git Internals', 'Linux & Rust', 'CI/CD', 'GSoC / LFX', 'UI Toolkits'],
    ritual: 'First-PR Sprints — Triaging real upstream issues together',
    output: '40+ Public Repositories',
  },
];

export const EVENTS: Record<EventId, EventInfo> = {
  'coding-dojo': {
    id: 'coding-dojo',
    eyebrow: '道場 • ARENA 01 — CODING DOJO',
    name: 'THE CODING DOJO',
    tagline: 'Step inside the sanctuary where algorithmic discipline meets live terminal combat.',
    description:
      'PWIOI’s signature mastery arena styled after a traditional martial dojo. Coders climb ranked belt katas—from White Belt fundamentals to Black Belt Grandmaster duels—reviewed live by senior Senseis.',
    accentHex: '#E11D48',
    schedule: 'Every Saturday · 5:00 PM – 8:00 PM',
    format: '1v1 Live Terminal Duels · Kata Critiques · Timed Blitz',
    venue: 'PWIOI Night Lab & Dojo Pavilion',
    perks: 'Black Belt Rank · ICPC Stipends · ₹25,000 Seasonal Bounty',
    tracks: [
      { label: 'White → Green Belt', meta: 'Arrays, Binary Search, Recursion & STL Mastery' },
      { label: 'Blue → Indigo Belt', meta: 'Graphs, Dynamic Programming & Segment Trees' },
      { label: 'Black Belt Sensei', meta: 'Flows, String Automata & Sub-second Optimization' },
    ],
    ctaLabel: 'Enter Dojo Cohort',
  },
  garuda: {
    id: 'garuda',
    eyebrow: 'गरुड़ • ARENA 02 — GARUDA FLAGSHIP',
    name: 'GARUDA SUMMIT & HACKATHON',
    tagline: 'PWIOI’s flagship 36-hour nocturnal buildathon & engineering summit.',
    description:
      'Named after the mythical eagle for keen vision and velocity, GARUDA unites student builders for 36 hours of real-world prototyping across AI Systems, Spatial Web, and Open Innovation.',
    accentHex: '#FDE68A',
    schedule: 'Annual Flagship · 36-Hour Nonstop Sprint',
    format: 'Squads of 2–4 · Live Architecture Jury · Hardware & Cloud Demos',
    venue: 'PWIOI Main Auditorium & Sanctuary Courtyard',
    perks: '₹2,50,000+ Prize Pool · Cloud Credits · Fast-Track Internships',
    tracks: [
      { label: 'Track I — Applied AI & Systems', meta: 'Local inference, autonomous agents & edge vision' },
      { label: 'Track II — Web & Spatial Craft', meta: 'Interactive 3D, real-time collaboration & dev-tools' },
      { label: 'Track III — Open Innovation', meta: 'Campus platforms, FinTech & open-source public goods' },
    ],
    ctaLabel: 'Register Squad for Garuda',
  },
};
