import type { RequestListener } from 'node:http';
import { randomUUID } from 'node:crypto';
import { appendFileSync, readFileSync, writeFileSync, mkdirSync, renameSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { DOMAINS } from '../src/data/clubData.ts';
import { formats, topics, type Post, removeThread } from '../src/builders/board.ts';

type Entry = Post & { owner: string };
const folder = process.env.GARUDA_DATA_DIR || join(homedir(), '.pwioi-garuda');
const file = join(folder, 'board.json');
function read(): Entry[] {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
}
function save(posts: Entry[]) {
  mkdirSync(folder, { recursive: true });
  writeFileSync(file + '.tmp', JSON.stringify(posts), { mode: 0o600 });
  renameSync(file + '.tmp', file);
}
export const board: RequestListener = async (req, res) => {
  function reply(code: number, data: object) {
    res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  }
  function list(posts: Entry[]) {
    reply(200, {
      posts: posts.filter((post) => post.kind === 'Team').map(({ owner: _, ...post }) => post),
    });
  }
  try {
    if (req.method === 'GET') return list(read());
    if (
      !['POST', 'DELETE'].includes(req.method || '') ||
      !req.headers['content-type']?.startsWith('application/json')
    )
      return reply(405, { error: 'Expected a JSON request.' });
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
      return reply(403, { error: 'Use the club site to post.' });
    let raw = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 5000) return reply(413, { error: 'Message too large.' });
    }
    const { id, name, text, topic, kind, parent, owner } = JSON.parse(raw) || {};
    if (typeof owner !== 'string' || !/^[a-f0-9]{32}$/.test(owner))
      return reply(400, { error: 'Invalid device key.' });
    const posts = read();
    if (req.method === 'DELETE') {
      if (!posts.some((p) => p.id === id && p.owner === owner))
        return reply(403, { error: 'Only the author can remove this post.' });
      const updated = removeThread(posts, id);
      save(updated);
      return list(updated);
    }
    if (
      typeof text !== 'string' ||
      !text.trim() ||
      text.length > 800 ||
      typeof name !== 'string' ||
      !name.trim() ||
      name.length > 30 ||
      (!parent && !topics.includes(topic)) ||
      kind !== 'Team' ||
      typeof parent !== 'string'
    )
      return reply(400, { error: 'Check your name, topic and message.' });
    if (parent && !posts.some((p) => p.id === parent && !p.parent && p.kind === kind && p.topic === topic))
      return reply(409, { error: 'Refresh to see the latest discussions.' });
    if (posts.length >= 1000)
      return reply(409, { error: 'The discussion board is full. Ask the club to archive old threads.' });
    posts.push({ id: randomUUID(), name: name.trim(), text: text.trim(), topic, kind, parent, owner });
    save(posts);
    return list(posts);
  } catch (e) {
    reply(e instanceof SyntaxError ? 400 : 503, { error: 'Unable to read or save the board.' });
  }
};
// Learning requests contain contact information. Keep them out of the
// public team feed and expose no read endpoint for the request file.
export const learningRequests: RequestListener = async (req, res) => {
  function reply(status: number, data: object) {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  }
  if (req.method !== 'POST') return reply(405, { error: 'Use the Voyagers request form.' });
  if (!req.headers['content-type']?.startsWith('application/json'))
    return reply(415, { error: 'Expected JSON.' });
  try {
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
      return reply(403, { error: 'Use the club site to submit a request.' });
    let raw = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 5000) return reply(413, { error: 'Request too large.' });
    }
    const { name, email, domain, topic, format } = JSON.parse(raw) || {};
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      name.length > 80 ||
      typeof email !== 'string' ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !DOMAINS.some((d) => d.id === domain) ||
      !formats.includes(format) ||
      typeof topic !== 'string' ||
      !topic.trim() ||
      topic.length > 600
    )
      return reply(400, {
        error: 'Enter your name, a valid email, domain, preferred format and learning topic.',
      });
    const request = {
      id: randomUUID(),
      submittedAt: new Date().toISOString(),
      name: name.trim(),
      email: email.trim(),
      domain,
      format,
      topic: topic.trim(),
    };
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    appendFileSync(join(folder, 'voyagers.jsonl'), JSON.stringify(request) + '\n', { mode: 0o600 });
    reply(201, { id: request.id });
  } catch (e) {
    if (e instanceof SyntaxError) return reply(400, { error: 'Invalid request.' });
    reply(503, { error: 'Could not save your request. Please try again.' });
  }
};
export function garudaBoard(): Plugin {
  return {
    name: 'garuda-board',
    configureServer(server) {
      server.middlewares.use('/api/garuda', board);
      server.middlewares.use('/api/voyagers', learningRequests);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/garuda', board);
      server.middlewares.use('/api/voyagers', learningRequests);
    },
  };
}
