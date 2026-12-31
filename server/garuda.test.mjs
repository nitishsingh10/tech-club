import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DOMAINS } from '../src/data/clubData.ts';

test('Garuda Hall', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'garuda-'));
  process.env.GARUDA_DATA_DIR = dir;
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { board, learningRequests } = await import('./garuda.ts');
  const server = createServer((req, res) =>
    req.url === '/voyagers' ? learningRequests(req, res) : board(req, res),
  ).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port;
  await t.test('Team projects support replies and removal without exposing owner keys', async () => {
    const root = {
      owner: 'a'.repeat(32),
      name: 'Builder',
      topic: 'Cross-domain',
      kind: 'Team',
      text: 'Working on a shared calendar.',
      parent: '',
    };
    const write = (data, method = 'POST') =>
      fetch(url, {
        method,
        body: JSON.stringify({ ...root, ...data }),
        headers: { 'content-type': 'application/json' },
      });
    const {
      posts: [project],
    } = await (await write({})).json();
    const peer = 'b'.repeat(32);
    assert.equal(
      (await write({ owner: peer, parent: project.id, text: 'I can design the layout.' })).status,
      200,
    );
    assert.equal((await write({ topic: 'Open Source', parent: project.id })).status, 409);
    assert.equal((await write({ text: ' ' })).status, 400);
    assert.equal((await write({ kind: 'Team', text: 'Looking for a designer.' })).status, 200);
    assert.equal((await write({ owner: peer, id: project.id }, 'DELETE')).status, 403);
    const shared = await (await fetch(url)).json();
    assert.equal(shared.posts.length, 3);
    assert.ok(shared.posts.every((p) => !('owner' in p)));
    const after = await (await write({ id: project.id }, 'DELETE')).json();
    assert.deepEqual(
      after.posts.map((p) => p.kind),
      ['Team'],
    );
  });

  await t.test('Learning requests cover every domain and never appear on the public board', async () => {
    const request = {
      name: 'Test',
      email: 'learner@example.org',
      topic: 'Help me read a large codebase',
      format: 'Hands-on workshop',
      domain: 'open-source',
    };
    const send = (override) =>
      fetch(url + '/voyagers', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...request, ...override }),
      });
    for (const { id } of DOMAINS) {
      const reply = await send({ domain: id });
      assert.equal(reply.status, 201);
      assert.deepEqual(Object.keys(await reply.json()), ['id']);
    }
    for (const invalid of [
      { topic: '  ' },
      { format: 'invalid' },
      { domain: 'bad' },
      { name: '' },
      { email: 'no-address' },
    ])
      assert.equal((await send(invalid)).status, 400);
    assert.equal((await fetch(url + '/voyagers')).status, 405);
    assert.equal((await (await fetch(url)).text()).includes(request.email), false);
    const stored = (await readFile(join(dir, 'voyagers.jsonl'), 'utf8'))
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    assert.deepEqual(
      stored.map((r) => r.domain),
      DOMAINS.map((d) => d.id),
    );
    assert.ok(stored.every((r) => r.email === request.email && r.topic === request.topic));
  });
});
