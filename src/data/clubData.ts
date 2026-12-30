export type DomainId = 'web-dev' | 'cp' | 'aiml' | 'open-source';
export type EventId = 'coding-dojo' | 'garuda';
export type ActiveView = 'journey' | DomainId | EventId;

export interface DomainInfo {
  id: DomainId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  accentHex: string;
  badgeText: string;
  position: [number, number, number];
  stack: string[];
  weeklyRitual: string;
  projectsCount: string;
  leadTitle: string;
}

export interface EventInfo {
  id: EventId;
  name: string;
  kanjiOrSub: string;
  tagline: string;
  description: string;
  accentHex: string;
  schedule: string;
  format: string;
  venue: string;
  prizeOrPerks: string;
  highlights: { title: string; detail: string }[];
  tracksOrBelts: { label: string; meta: string }[];
  ctaLabel: string;
}

export const CLUB_INFO = {
  institute: 'PW Institute of Innovation (PWIOI)',
  name: 'PWIOI TECH CLUB',
  motto: 'Architects of Code, Systems & Frontier Intelligence',
  summary:
    'The official student-led engineering collective at PWIOI. We bridge classroom fundamentals with production engineering—shipping full-stack platforms, dominating algorithmic arenas, training neural architectures, and contributing to global open-source ecosystems.',
  stats: [
    { label: 'Active Builders', value: '420+' },
    { label: 'Core Domains', value: '04' },
    { label: 'Flagship Arenas', value: '12/yr' },
    { label: 'Shipped Repos', value: '65+' },
  ],
};

export const DOMAINS: DomainInfo[] = [
  {
    id: 'web-dev',
    name: 'Web Development',
    shortName: 'WEB DEV',
    tagline: 'Spatial interfaces, distributed backends & resilient cloud systems',
    description:
      'From sub-millisecond edge APIs to real-time 3D WebGL experiences, the Web Dev guild designs and ships PWIOI’s production web infrastructure, campus tools, and interactive showcases.',
    accentHex: '#38bdf8',
    badgeText: 'DOMAIN 01 // FULL-STACK & 3D WEB',
    position: [-6.6, 0, -4],
    stack: ['TypeScript', 'React / Next.js', 'Three.js / WebGL', 'Node & Go', 'Docker'],
    weeklyRitual: 'Ship-It Fridays — Live PR reviews & deployment sprints',
    projectsCount: '24 Live Apps',
    leadTitle: 'Systems & Frontend Guild',
  },
  {
    id: 'cp',
    name: 'Competitive Programming',
    shortName: 'COMPETITIVE PROG',
    tagline: 'Asymptotic mastery, ICPC drills & algorithmic speedrunning',
    description:
      'Sharpens problem-solving under extreme time pressure. Members tackle graph theory, segment trees, dynamic programming, and math-heavy challenges for ICPC, Codeforces, and global coding battles.',
    accentHex: '#34d399',
    badgeText: 'DOMAIN 02 // ALGORITHMS & ICPC',
    position: [6.6, 0, -4],
    stack: ['C++20', 'Graphs & Trees', 'Dynamic Programming', 'Number Theory', 'ICPC Prep'],
    weeklyRitual: 'Wednesday Upsolve Arena — Rated mock contests & editorial breakdowns',
    projectsCount: '1,800+ Problems Solved',
    leadTitle: 'Algorithmic Combat Wing',
  },
  {
    id: 'aiml',
    name: 'AI / Machine Learning',
    shortName: 'AI & ML',
    tagline: 'Neural architectures, multimodal agents & applied research',
    description:
      'Explores transformers, computer vision, reinforcement learning, and agentic pipelines. Teams build fine-tuned models, compete in Kaggle tracks, and publish reproducible campus research.',
    accentHex: '#c084fc',
    badgeText: 'DOMAIN 03 // NEURAL SYSTEMS & AGENTS',
    position: [-6.6, 0, -14.5],
    stack: ['PyTorch', 'Transformers', 'Computer Vision', 'RAG & Agents', 'CUDA / Triton'],
    weeklyRitual: 'Paper-to-Code Labs — Implementing seminal AI papers from scratch',
    projectsCount: '14 Trained Models',
    leadTitle: 'Intelligence Research Lab',
  },
  {
    id: 'open-source',
    name: 'Open Source',
    shortName: 'OPEN SOURCE',
    tagline: 'Public goods, GSoC mentorship & upstream kernel/tooling patches',
    description:
      'Cultivates a contributor-first mindset: clean git history, RFC writing, maintainer workflows, and preparing students for Google Summer of Code, LFX Mentorship, and Hacktoberfest.',
    accentHex: '#fbbf24',
    badgeText: 'DOMAIN 04 // UPSTREAM & GSOC',
    position: [6.6, 0, -14.5],
    stack: ['Git Internals', 'Linux & Rust', 'CI/CD Pipelines', 'GSoC / LFX', 'OSS Tooling'],
    weeklyRitual: 'First-PR Clinic — Triaging real upstream issues together',
    projectsCount: '90+ Upstream PRs',
    leadTitle: 'Open Guild & Maintainers',
  },
];

export const EVENTS: Record<EventId, EventInfo> = {
  'coding-dojo': {
    id: 'coding-dojo',
    name: 'THE CODING DOJO',
    kanjiOrSub: '道場 • DISCIPLINE OF THE BLADE & BYTE',
    tagline: 'Step inside the sanctuary where algorithmic discipline meets live combat coding.',
    description:
      'The Coding Dojo is PWIOI’s signature weekly & seasonal mastery arena. Styled after a traditional martial dojo, coders progress through ranked belt katas—from White Belt fundamentals to Black Belt Grandmaster system & algorithmic duels—judged live by senior Senseis.',
    accentHex: '#f97316',
    schedule: 'Every Saturday • 5:00 PM – 8:00 PM IST',
    format: 'Live Kata Rounds • 1v1 Speed Duels • Sensei Code Reviews',
    venue: 'PWIOI Innovation Hall & Cyber Dojo Arena',
    prizeOrPerks: 'Black Belt Rank Insignia • ICPC Stipends • ₹25,000 Seasonal Bounty',
    highlights: [
      {
        title: '1v1 Live Terminal Duels',
        detail: 'Head-to-head algorithmic sprints projected live on the Dojo wall with zero-hint constraints.',
      },
      {
        title: 'Kata & Clean-Code Critique',
        detail: 'Senseis grade not just AC verdicts, but time complexity, memory footprint, and idiomatic style.',
      },
      {
        title: 'Midnight Shadow Blitz',
        detail: 'Monthly 90-minute endurance trial with escalating boss problems and live leaderboard swaps.',
      },
    ],
    tracksOrBelts: [
      { label: 'White → Green Belt', meta: 'Arrays, Recursion, Binary Search & STL Mastery' },
      { label: 'Blue → Indigo Belt', meta: 'Graphs, DP, Segment Trees & Bitmasking' },
      { label: 'Black Belt Sensei', meta: 'Flows, String Automata & Sub-second Optimization' },
    ],
    ctaLabel: 'Claim Your Dojo Belt',
  },
  garuda: {
    id: 'garuda',
    name: 'GARUDA SUMMIT & HACKATHON',
    kanjiOrSub: 'गरुड़ • SOAR ABOVE THE HORIZON',
    tagline: 'PWIOI’s flagship national tech summit, 36-hour buildathon & frontier showcase.',
    description:
      'Named after the mythical king of eagles for unmatched vision and velocity, GARUDA is PWIOI Tech Club’s crown-jewel annual event. Hundreds of student engineers converge for 36 hours of relentless prototyping across Autonomous AI, Next-Gen Web, Robotics, and High-Scale Systems.',
    accentHex: '#f59e0b',
    schedule: 'Annual Flagship • 36-Hour Nonstop Sprint',
    format: 'Teams of 2–4 • Industry Jury • Live Hardware & Cloud Demos',
    venue: 'PWIOI Main Auditorium & Garuda Sanctuary Courtyard',
    prizeOrPerks: '₹2,50,000+ Prize Pool • Cloud Credits • Fast-Track Internships',
    highlights: [
      {
        title: '36-Hour Skyforge Buildathon',
        detail: 'Round-the-clock mentor check-ins, API sandboxes, and midnight pitch clinics.',
      },
      {
        title: 'Eagle-Eye Jury Finals',
        detail: 'Live stage architecture defense in front of CTOs, OSS maintainers, and AI founders.',
      },
      {
        title: 'Founder & Systems Keynotes',
        detail: 'Deep-dive fireside chats on building distributed systems, spatial computing, and applied AI.',
      },
    ],
    tracksOrBelts: [
      { label: 'Track I — Autonomous AI & Agents', meta: 'Multimodal workflows, edge inference & real-world automation' },
      { label: 'Track II — Spatial Web & Cloud', meta: 'WebGL, real-time multiplayer, distributed infra & dev-tools' },
      { label: 'Track III — Open Innovation & Civic', meta: 'FinTech, HealthTech, Campus OS & Open-Source Public Goods' },
    ],
    ctaLabel: 'Register Squad for Garuda',
  },
};
