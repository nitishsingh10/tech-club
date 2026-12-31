import { rank, type Challenge, type Score } from './challenges';
import type { Evaluation } from './evaluate.mjs';

const prefix = 'pwioi:dojo:';
const memory = new Map<string, string>();
export function load(key: string, fallback: string) {
  try {
    return memory.get(key) ?? localStorage.getItem(prefix + key) ?? fallback;
  } catch {
    return memory.get(key) ?? fallback;
  }
}
export function save(key: string, value: string) {
  memory.set(key, value);
  try {
    localStorage.setItem(prefix + key, value);
  } catch {
    /* Keep drafts in this tab when storage is unavailable. */
  }
}
export function newKey() {
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
export function player() {
  const handle = load('handle', 'Coder_' + newKey().slice(0, 5));
  save('handle', handle);
  return handle;
}
export function runTests(c: Challenge, code: string, signal: AbortSignal) {
  return new Promise<Evaluation>((resolve, reject) => {
    const worker = new Worker(new URL('./test.worker.ts', import.meta.url), { type: 'module' });
    const timer = setTimeout(() => end('The runner timed out. Try again with a smaller solution.'), 8000);
    function cancel() {
      end('Cancelled');
    }
    function end(error?: string, report?: Evaluation) {
      worker.terminate();
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      if (report) resolve(report);
      else reject(new Error(error));
    }
    signal.addEventListener('abort', cancel, { once: true });
    worker.onerror = () => end('Could not start the code runner. Reload and try again.');
    worker.onmessage = ({ data }) => end(undefined, data);
    worker.postMessage({ code, cases: c.cases });
  });
}
export type Mode = 'Club' | 'Local' | 'Offline' | 'Connecting';
function localBoard(): Score[] {
  try {
    return rank(JSON.parse(load('board', '[]')));
  } catch {
    return [];
  }
}
export async function fetchScores(): Promise<{ mode: Mode; board: Score[] }> {
  const resp = await fetch('/api/dojo', { cache: 'no-store', signal: AbortSignal.timeout(5000) });
  if (resp.status === 404 || (resp.ok && resp.headers.get('content-type')?.includes('text/html'))) {
    return { mode: 'Local', board: localBoard() };
  }
  if (!resp.ok) throw new Error('The leaderboard is unavailable.');
  return { mode: 'Club', board: (await resp.json()).board };
}
export async function postScore(
  mode: Mode,
  name: string,
  id: string,
  code: string,
  signal: AbortSignal,
): Promise<{ board: Score[]; added: boolean }> {
  const handle = name.toLowerCase();
  if (mode === 'Local') {
    const board = localBoard();
    let row = board.find((r) => r.name.toLowerCase() === handle);
    if (!row) {
      row = { name, solved: [] };
      board.push(row);
    }
    const added = !row.solved.includes(id);
    if (added) row.solved.push(id);
    save('board', JSON.stringify(board));
    return { added, board: rank(board) };
  }
  const key = load('key:' + handle, newKey());
  save('key:' + handle, key);
  const response = await fetch('/api/dojo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, key, id, code }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to submit. Try again.');
  return data;
}
