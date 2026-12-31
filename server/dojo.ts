import type { RequestListener } from 'node:http';
import type { Plugin } from 'vite';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { challenges, rank, type Challenge, type Score } from '../src/dojo/challenges.ts';

type RecordRow = Score & { key: string };
const directory = process.env.DOJO_DATA_DIR || join(homedir(), '.pwioi-dojo');
const file = join(directory, 'scores.json');
const read = (): RecordRow[] => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []);
const board = (rows: RecordRow[]) => rank(rows.map(({ name, solved }) => ({ name, solved })));
let active = 0;
async function judge({ id, cases }: Challenge, code: string) {
  const worker = new Worker(resolve('server/judge.mjs'), { workerData: { id, code, cases } });
  active++;
  let timer: ReturnType<typeof setTimeout>;
  try {
    return await new Promise<boolean>((done, fail) => {
      timer = setTimeout(() => done(false), 3000);
      worker.once('message', done);
      worker.once('error', fail);
      worker.once('exit', () => done(false));
    });
  } finally {
    clearTimeout(timer!);
    active--;
    await worker.terminate();
  }
}
export const scores: RequestListener = async (req, res) => {
  function reply(status: number, data: object) {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  }
  try {
    if (req.method === 'GET') return reply(200, { board: board(read()) });
    if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json'))
      return reply(405, { error: 'Expected a JSON submission.' });
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 32000) return reply(413, { error: 'Solution too large.' });
    }
    const { name, key, id, code } = JSON.parse(body);
    const problem = challenges.find((c) => c.id === id);
    if (
      !problem ||
      typeof name !== 'string' ||
      !/^[a-zA-Z0-9_-]{2,18}$/.test(name) ||
      typeof key !== 'string' ||
      !/^\w{32}$/.test(key) ||
      typeof code !== 'string' ||
      code.length > 16000
    )
      return reply(400, { error: 'Invalid handle or solution.' });
    if (active >= 3) return reply(429, { error: 'The judge is busy. Try again shortly.' });
    if (!(await judge(problem, code)))
      return reply(422, { error: 'Extra tests failed. Check edge cases and runtime.' });
    // Re-read after judging so overlapping submissions can't overwrite each other.
    const rows = read();
    let player = rows.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (player && player.key !== key)
      return reply(409, { error: 'This handle is already in use on another device. Choose another.' });
    if (!player) {
      player = { name, key, solved: [] };
      rows.push(player);
    }
    const added = !player.solved.includes(id);
    if (added) {
      player.solved.push(id);
      mkdirSync(directory, { recursive: true, mode: 0o700 });
      writeFileSync(file + '.tmp', JSON.stringify(rows), { mode: 0o600 });
      renameSync(file + '.tmp', file);
    }
    reply(200, { added, board: board(rows) });
  } catch (e) {
    if (e instanceof SyntaxError) return reply(400, { error: 'Could not read submission.' });
    reply(503, { error: 'The dojo scoreboard is unavailable. Try again later.' });
  }
};
export function dojo(): Plugin {
  return {
    name: 'dojo-scores',
    configureServer(server) {
      server.middlewares.use('/api/dojo', scores);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/dojo', scores);
    },
  };
}
