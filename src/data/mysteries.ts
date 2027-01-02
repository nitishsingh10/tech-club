import { guides, lines, patrons, type Guide } from './guides.ts';
export type MissionTarget = 'iris' | 'west' | 'east' | 'summit' | 'torch';
export type Action =
  'release' | Relic | MissionTarget | Guide | 'portal' | 'return' | 'stars' | 'up' | 'down';
export type Relic = number | 'bell' | 'sun' | 'blade' | 'vault';
export const order = [3, 0, 1, 2];
export const symbols = ['Web', 'Blades', 'Mind', 'Branch'];
export const marks = { blade: '37', sun: '84' };
export const combination = marks.sun[0] + marks.blade[0] + marks.sun[1] + marks.blade[1];
export const riddles = [
  {
    name: 'The silent bell',
    verse: 'Halfway across the water, turn your back to the roar. My voice hangs just beyond your reach.',
    hint: 'Walk to the middle of the bridge. Stand under the bell opposite the waterfall and jump.',
  },
  {
    name: 'A thread of gold',
    verse:
      'The bell’s echo wakes four brass discs. Four faces boast. Four backs whisper. A branch catches a web. Twin blades cut it free. A mind remembers.',
    hint: 'Circle behind the four domain monuments. Press the brass discs in the order of the verse. A wrong press breaks the thread.',
  },
  {
    name: 'The lantern lock',
    verse:
      'The thread leads to two inscriptions. Steel sleeps in the west. A little sun turns in the east. Copy both inscriptions. The fire keeps its lock on the cold side.',
    hint: 'Inspect the stands under the dojo sword and the Garuda solar system. Stand behind the Will of Fire, facing the gate.',
  },
  {
    name: 'Behind the roar',
    verse:
      'Ren traced the lantern light to the hollow heart of the river. Where the spray swallows the stones, cross the curtain and wake the five sleeping eyes.',
    hint: 'From the court, look back at the waterfall. Jump across the flat rocks by the river on the bridge side of the falls. Follow blue crystals into the cave.',
  },
  {
    name: 'Keepers of the sky',
    verse:
      'The eyes reveal three crescent catches. Light the watchfires in order, from the blade to the sun to the summit.',
    hint: 'Face the small brass moon on the courtyard wall near the back of the dojo. Press R to release a line, then R again to climb. Repeat at Garuda Hall, then on the west wall of the clubhouse.',
  },
  {
    name: 'The ember run',
    verse:
      'The summit has kindled a torch east of the Will of Fire. Carry its ember through both gold rings, over the bridge and out the gate to awaken the moon mirror.',
    hint: 'Collect the west ring first, then the east ring. Cross the middle of the bridge and run through the gate in 22 seconds. Shift sprints. Map travel cancels the run.',
  },
];

export const allEyes = 31;
export function turnEye(mask: number, index: number) {
  return mask ^ (1 << index) ^ (1 << ((index + 4) % 5)) ^ (1 << ((index + 1) % 5));
}

export interface Journal {
  contracts: number;
  disabled: number;
  eyes: number;
  fires: number;
  relay: boolean;
  bell: boolean;
  thread: number;
  blade: boolean;
  sun: boolean;
  open: boolean;
}
const key = 'pwioi:night-watch-v1';
export const fresh: Journal = {
  contracts: 0,
  disabled: 0,
  eyes: 9,
  fires: 0,
  relay: false,
  bell: false,
  thread: 0,
  blade: false,
  sun: false,
  open: false,
};
export function ready(j: Journal) {
  return j.bell && j.thread === order.length && j.blade && j.sun;
}
export function completed(j: Journal) {
  return [j.bell, j.thread === order.length, j.open, j.eyes === allEyes, j.fires === 7, j.relay];
}
export function readJournal(): Journal {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '{}');
    const j = {
      ...fresh,
      // The former third guard's missions now span both patrols.
      contracts:
        Number.isInteger(v.contracts) && v.contracts >= 0 && v.contracts <= 7
          ? v.contracts & 4
            ? 3
            : v.contracts
          : v.accepted === true
            ? 3
            : 0,
      disabled:
        Number.isInteger(v.disabled) && v.disabled >= 0 && v.disabled < 512
          ? v.disabled & ((1 << riddles.length) - 1)
          : 0,
      eyes: Number.isInteger(v.eyes) && v.eyes >= 0 && v.eyes <= allEyes ? v.eyes : fresh.eyes,
      fires: [1, 2, 3, 7].includes(v.fires) ? v.fires : 0,
      relay: v.relay === true,
      bell: v.bell === true,
      blade: v.blade === true,
      sun: v.sun === true,
      thread: Number.isInteger(v.thread) && v.thread >= 0 && v.thread <= order.length ? v.thread : 0,
    };
    j.open = ready(j) && v.open === true;
    if (j.open && v.lanterns === false && v.disabled === undefined) j.disabled |= 4;
    return j;
  } catch {
    return fresh;
  }
}
export function saveJournal(j: Journal) {
  try {
    localStorage.setItem(key, JSON.stringify(j));
  } catch {
    /* Session only. */
  }
}

// Old saves may contain later accomplishments. Keep them and resume at
// the earliest missing link. Rewards never act as progression switches.
export function nextQuest(j: Journal) {
  if (!(j.contracts & guides.akari.bit)) return 0;
  const index = completed(j).indexOf(false);
  if ((index < 0 || index >= 3) && !(j.contracts & guides.ren.bit)) return 3;
  return index < 0 ? riddles.length : index;
}
export function activeQuest(j: Journal) {
  const n = nextQuest(j);
  return n < riddles.length && j.contracts & guides[patrons[n]].bit ? n : -1;
}
export function canAccept(j: Journal, guide: Guide) {
  return !(j.contracts & guides[guide].bit) && patrons[nextQuest(j)] === guide;
}
export function acceptWatch(j: Journal, guide: Guide) {
  return canAccept(j, guide) ? { ...j, contracts: j.contracts | guides[guide].bit } : j;
}
export function canUse(j: Journal, task: number) {
  return activeQuest(j) === task;
}
export function nextLead(j: Journal) {
  const n = nextQuest(j);
  if (n === riddles.length) return 'The moon mirror is open in the Team Lounge.';
  if (activeQuest(j) === -1) return 'Meet ' + guides[patrons[n]].name + ' in the Team Lounge.';
  if (n === 2) {
    if (ready(j)) return 'Look behind the Will of Fire';
    if (j.blade) return 'Find the sun in Garuda Hall';
    if (j.sun) return 'Find the sword in the Coding Dojo';
  }
  if (n === 4)
    return {
      west: 'Find the crescent catch at the dojo',
      east: 'Seek the crescent at Garuda Hall',
      summit: 'Find the final crescent west of the clubhouse',
    }[nextBeacon(j)];
  return [
    'Find the bridge bell',
    'Check the backs of the four monuments',
    'Read the sword and sun inscriptions',
    'Search behind the waterfall',
    'Light the rooftop watchfires',
    'Take the torch east of the fire',
  ][n];
}

export function discover(j: Journal, id: Exclude<Relic, 'vault'>): [Journal, string] {
  if (!canUse(j, id === 'bell' ? 0 : typeof id === 'number' ? 1 : 2)) return [j, nextLead(j)];
  if (id === 'bell') return [{ ...j, bell: true }, 'The silent bell · Voice restored'];
  if (id === 'sun' || id === 'blade')
    return [
      { ...j, [id]: true },
      (id === 'sun' ? 'Sun' : 'Steel') + ' · ' + marks[id] + ' inscribed in your journal',
    ];
  if (j.thread === order.length || order[j.thread - 1] === id) return [j, 'This disc is already lit.'];
  const thread = order[j.thread] === id ? j.thread + 1 : 0;
  return [
    { ...j, thread },
    thread === 0
      ? 'Thread broken · Begin with the branch'
      : thread === order.length
        ? 'A thread of gold · All four bound'
        : symbols[id] + ' · ' + thread + ' of 4 bound',
  ];
}

export function lightBeacon(j: Journal, id: 'west' | 'east' | 'summit'): [Journal, string] {
  if (!canUse(j, 4) || id !== nextBeacon(j)) return [j, 'Follow the watchfire order in your journal'];
  const fires = j.fires | (id === 'west' ? 1 : id === 'east' ? 2 : 4);
  return [
    { ...j, fires },
    fires === 7
      ? 'Keepers of the sky · All three lanterns lit'
      : fires === 3
        ? 'Both halls lit · Climb the clubhouse'
        : 'Watchfire lit · Seek the opposite roof',
  ];
}

export function nextBeacon(j: Journal) {
  return !(j.fires & 1) ? 'west' : !(j.fires & 2) ? 'east' : 'summit';
}
export const checkpoints = [
  [-2.65, -35.65],
  [3.65, -25.9],
  [0, -10],
  [0, 0],
];
export const relayTime = 22;
export interface Run {
  left: number;
  step: number;
}
export function carry(run: Run, dt: number, x: number, z: number): Run | 'lost' | 'won' {
  const left = run.left - dt;
  if (left <= 0) return 'lost';
  const [cx, cz] = checkpoints[run.step];
  const hit = Math.abs(x - cx) < (run.step < 2 ? 1.5 : 2.18) && Math.abs(z - cz) < 1.12;
  const step = run.step + Number(hit);
  return step === checkpoints.length ? 'won' : { left, step };
}

export function observatoryOpen(j: Journal) {
  return j.contracts === 3 && completed(j).every(Boolean);
}
export function equipped(j: Journal, i: number) {
  return !!(j.contracts & guides[patrons[i]].bit) && completed(j)[i] && !(j.disabled & (1 << i));
}

// The guides know what the player has already seen. Give one lead at a time.
export function hintKey(j: Journal, task: number) {
  if (task === 1) return ['thread', 'web', 'blades', 'mind'][j.thread] ?? 'thread';
  if (task === 2) {
    if (!j.bell) return 'missingBell';
    if (j.thread < order.length) return 'missingThread';
    if (ready(j)) return 'lock';
    return j.sun ? 'blade' : j.blade ? 'sun' : 'pair';
  }
  if (task === 3 && j.eyes !== fresh.eyes) {
    for (let i = 0; i < 5; i++) if (turnEye(j.eyes, i) === allEyes) return 'near';
    return 'eyes';
  }
  if (task === 4) return ['sky', 'east', 'west', 'summit'][j.fires] ?? 'sky';
  return ['bell', 'thread', 'pair', 'cave', 'sky', 'run'][task];
}
export function guideHint(j: Journal, task: number) {
  return lines[patrons[task]][hintKey(j, task)];
}
