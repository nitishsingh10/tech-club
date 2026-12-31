export type Example = [input: string | number | number[], expected: number | boolean | string];
export interface Challenge {
  id: string;
  title: string;
  points: number;
  arg: string;
  task: string;
  cases: Example[];
}
export const challenges: Challenge[] = [
  {
    id: 'lanterns',
    title: 'Lantern count',
    points: 100,
    arg: 'rows',
    task: 'Each number in rows is the number of lanterns in one row. Return the total across all rows. An empty courtyard has zero lanterns.',
    cases: [
      [[3, 1, 4, 2], 10],
      [[5], 5],
      [[], 0],
      [[0, 0, 8], 8],
    ],
  },
  {
    id: 'mirror',
    title: 'Mirror scroll',
    points: 100,
    arg: 'text',
    task: 'A scroll contains letters and spaces. Return true if it reads the same forwards and backwards, ignoring spaces and letter case. An empty scroll counts as a match.',
    cases: [
      ['Never odd or even', true],
      ['dojo', false],
      ['', true],
      ['Aba', true],
    ],
  },
  {
    id: 'streak',
    title: 'Longest streak',
    points: 150,
    arg: 'days',
    task: 'A 1 marks a practice day and a 0 marks a rest day. Return the longest run of consecutive practice days.',
    cases: [
      [[1, 1, 0, 1, 1, 1], 3],
      [[0, 0], 0],
      [[], 0],
      [[1, 0, 1, 0], 1],
    ],
  },
  {
    id: 'runes',
    title: 'First lone rune',
    points: 150,
    arg: 'runes',
    task: 'Find the first lowercase English letter that appears exactly once in runes. Return its zero-based index, or -1 if every rune repeats.',
    cases: [
      ['dojo', 0],
      ['swiss', 1],
      ['abba', -1],
      ['', -1],
    ],
  },
  {
    id: 'gates',
    title: 'Nested gates',
    points: 250,
    arg: 'gates',
    task: 'The string contains only (), [] and {}. Return true if each opener has a matching closer in the correct order. Gates can nest. An empty path is valid.',
    cases: [
      ['([]){}', true],
      ['([)]', false],
      ['({', false],
      ['', true],
    ],
  },
  {
    id: 'climb',
    title: 'Climb the pagoda',
    points: 250,
    arg: 'steps',
    task: 'There are 0 to 35 steps to the next floor. You can climb one or two at a time. Return the number of distinct ordered ways to reach the top exactly. There is one way to stay on step zero.',
    cases: [
      [4, 5],
      [1, 1],
      [0, 1],
      [10, 89],
    ],
  },
];
export const starter = (p: Challenge) =>
  'function solve(' + p.arg + ') {\n  // Write your solution here\n  \n}';
export interface Score {
  name: string;
  solved: string[];
}
export function points(row: Score) {
  return challenges.reduce((sum, c) => sum + (row.solved.includes(c.id) ? c.points : 0), 0);
}
export function rank(rows: Score[]) {
  return [...rows].sort(
    (a, b) => points(b) - points(a) || b.solved.length - a.solved.length || a.name.localeCompare(b.name),
  );
}
