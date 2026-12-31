import { board, learningRequests } from './garuda.ts';
import { createServer } from 'node:http';
import { accessSync } from 'node:fs';
import sirv from 'sirv';
import { scores } from './dojo.ts';

accessSync('dist/index.html');
const assets = sirv('dist', { etag: true });
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';

createServer((req, res) => {
  if (req.url?.split('?')[0] === '/api/voyagers') return learningRequests(req, res);
  if (req.url?.split('?')[0] === '/api/garuda') return board(req, res);
  if (req.url?.split('?')[0] === '/api/dojo') return scores(req, res);
  if (req.method === 'GET' || req.method === 'HEAD') return assets(req, res);
  res.writeHead(405).end();
}).listen(port, host, () => console.log(`Club site listening at http://${host}:${port}`));
