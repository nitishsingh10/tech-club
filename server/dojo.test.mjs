import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('judge checks extra cases, binds handles and awards each solve once', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'dojo-test-'));
  process.env.DOJO_DATA_DIR = dir;
  t.after(() => rm(dir, { recursive: true, force: true }));

  const { scores } = await import('./dojo.ts');
  const server = createServer(scores).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port + '/api/dojo';
  const player = { name: 'Student', key: '1'.repeat(32), id: 'lanterns' };
  const solution = 'const solve = rows => rows.reduce((total, n) => total + n, 0)';
  const submit = (code, overrides = {}) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...player, code, ...overrides }),
    });

  const examplesOnly = 'const solve = rows => ({0:0, 1:5, 3:8, 4:10})[rows.length]';
  assert.equal((await submit(examplesOnly)).status, 422);
  assert.equal((await submit('function solve() { while (true) {} }')).status, 422);
  assert.deepEqual(await (await fetch(url)).json(), { board: [] });

  const attempts = await Promise.all([submit(solution), submit(solution)]);
  const scoresAdded = await Promise.all(attempts.map(async (resp) => (await resp.json()).added));
  assert.deepEqual(scoresAdded.sort(), [false, true]);
  assert.equal((await submit(solution, { name: 'student', key: '2'.repeat(32) })).status, 409);
  assert.deepEqual(await (await fetch(url)).json(), {
    board: [{ name: 'Student', solved: ['lanterns'] }],
  });
});
