export type DomainId = 'web-dev' | 'cp' | 'aiml' | 'open-source';
export type EventId = 'coding-dojo' | 'garuda';

export interface DomainInfo {
  id: DomainId;
  code: string;
  name: string;
  description: string;
  stack: string[];
  ritual: string;
  output: string;
}

export interface EventInfo {
  id: EventId;
  name: string;
  description: string;
  schedule: string;
  format: string;
  venue: string;
  perks: string;
  tracks: { label: string; meta: string }[];
  ctaLabel: string;
}

export const CLUB_INFO = {
  institute: 'PW Institute of Innovation',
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
    description:
      'Build web apps for campus, multiplayer tools, and interactive sites. Work on everything from database design to the interface people use.',
    stack: ['TypeScript', 'React / Next.js', 'Three.js', 'Node & Go', 'PostgreSQL'],
    ritual: 'Ship-It Fridays — Live architecture reviews & deployments',
    output: '24+ Deployed Campus Apps',
  },
  {
    id: 'cp',
    code: '02',
    name: 'Competitive Programming',
    description:
      'Practice graphs, dynamic programming, and contest math with teammates preparing for Codeforces, LeetCode, and ICPC regionals.',
    stack: ['C++20', 'Graphs & Trees', 'Dynamic Programming', 'Segment Trees', 'ICPC'],
    ritual: 'Wednesday Upsolve Arena — Rated mock contests & editorials',
    output: '1,800+ Editorial Problems',
  },
  {
    id: 'aiml',
    code: '03',
    name: 'AI / Machine Learning',
    description:
      'Train and evaluate open models. Try retrieval-augmented generation and build computer vision systems that run in real time.',
    stack: ['PyTorch', 'Transformers', 'Computer Vision', 'RAG Systems', 'LoRA'],
    ritual: 'Paper-to-Code Labs — Weekly implementation from scratch',
    output: '14 Trained Open Models',
  },
  {
    id: 'open-source',
    code: '04',
    name: 'Open Source',
    description:
      'Make your first contribution with a mentor, maintain a campus toolkit, or work toward a GSoC or LFX project.',
    stack: ['Git Internals', 'Linux & Rust', 'CI/CD', 'GSoC / LFX', 'UI Toolkits'],
    ritual: 'First-PR Sprints — Triaging real upstream issues together',
    output: '40+ Public Repositories',
  },
];

export const EVENTS: Record<EventId, EventInfo> = {
  'coding-dojo': {
    id: 'coding-dojo',
    name: 'THE CODING DOJO',
    description:
      'Start with a white belt and work your way up through coding duels. After each round, senior members review your solution and explain where it can improve.',
    schedule: 'Every Saturday · 5:00 PM – 8:00 PM',
    format: '1v1 Live Terminal Duels · Kata Critiques · Timed Blitz',
    venue: 'PW IOI Night Lab & Dojo Pavilion',
    perks: 'Black Belt Rank · ICPC Stipends · ₹25,000 Seasonal Bounty',
    tracks: [
      { label: 'White → Green Belt', meta: 'Arrays, Binary Search, Recursion & STL Mastery' },
      { label: 'Blue → Indigo Belt', meta: 'Graphs, Dynamic Programming & Segment Trees' },
      { label: 'Black Belt Sensei', meta: 'Flows, String Automata & Sub-second Optimization' },
    ],
    ctaLabel: 'Join Coding Dojo',
  },
  garuda: {
    id: 'garuda',
    name: 'GARUDA SUMMIT & HACKATHON',
    description:
      'Bring a team of two to four and pick a track. Over 36 hours, turn your idea into a working demo and explain your design decisions to the judges.',
    schedule: 'Annual Flagship · 36-Hour Nonstop Sprint',
    format: 'Squads of 2–4 · Live Architecture Jury · Hardware & Cloud Demos',
    venue: 'PW IOI Main Auditorium & Sanctuary Courtyard',
    perks: '₹2,50,000+ Prize Pool · Cloud Credits · Fast-Track Internships',
    tracks: [
      {
        label: 'Track I — Applied AI & Systems',
        meta: 'Local inference, autonomous agents & edge vision',
      },
      {
        label: 'Track II — Web & Spatial Craft',
        meta: 'Interactive 3D, real-time collaboration & dev-tools',
      },
      {
        label: 'Track III — Open Innovation',
        meta: 'Campus platforms, FinTech & open-source public goods',
      },
    ],
    ctaLabel: 'Register Your Squad',
  },
};
