// Local dev server: serves the site's files and runs api/*.js the way Vercel does.
// Usage: node --env-file-if-exists=.env dev.mjs [port]   (or ./run.sh)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, normalize, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.argv[2] || process.env.PORT || 5173);
const HOST = '127.0.0.1';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm', '.task': 'application/octet-stream',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};
// never served: secrets, the local database, server code, tooling
const PRIVATE = /^\/(\.|api\/|node_modules\/|docs\/|dev\.mjs$|run\.sh$|package(-lock)?\.json$|vercel\.json$)/;

async function api(req, res, url) {
  const name = url.pathname.replace(/\/+$/, '');
  const file = join(ROOT, `${name}.js`);
  if (!file.startsWith(join(ROOT, 'api') + sep) || name.split('/').some((p) => p.startsWith('_')) || !existsSync(file)) {
    res.writeHead(404, { 'content-type': 'application/json' }).end('{"error":"not found"}');
    return;
  }
  const mod = await import(pathToFileURL(file).href);
  const handler = mod[req.method];
  if (!handler) {
    res.writeHead(405, { 'content-type': 'application/json' }).end('{"error":"method not allowed"}');
    return;
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (v != null) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
  const request = new Request(url, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
  const response = await handler(request);
  const out = {};
  response.headers.forEach((v, k) => { if (k !== 'set-cookie') out[k] = v; });
  const cookies = response.headers.getSetCookie();
  if (cookies.length) out['set-cookie'] = cookies;
  res.writeHead(response.status, out).end(Buffer.from(await response.arrayBuffer()));
}

async function file(req, res, url) {
  let path = decodeURIComponent(url.pathname);
  if (PRIVATE.test(path)) return notFound(res);
  if (path.endsWith('/')) path += 'index.html';
  let full = normalize(join(ROOT, path));
  if (!full.startsWith(ROOT)) return notFound(res);
  // clean URLs, as on Vercel: /login → login.html
  if (!extname(full) && existsSync(`${full}.html`)) full += '.html';
  try {
    if (!(await stat(full)).isFile()) return notFound(res);
  } catch {
    return notFound(res);
  }
  res.writeHead(200, { 'content-type': TYPES[extname(full)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  res.end(await readFile(full));
}

function notFound(res) {
  res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);
  try {
    // gift links, as vercel.json rewrites them: /g/<token> → /api/magic?t=<token>
    const g = url.pathname.match(/^\/g\/([A-Za-z0-9_-]+)\/?$/);
    if (g) { url.pathname = '/api/magic'; url.search = `?t=${g[1]}`; }
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else await file(req, res, url);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain' });
    res.end('server error');
  }
  console.log(`${req.method} ${url.pathname} ${res.statusCode}`);
}).listen(PORT, HOST, () => {
  console.log(`unwrap me → http://localhost:${PORT}`);
  console.log(process.env.DATABASE_URL ? 'database: Neon (DATABASE_URL)' : 'database: local (.data/pglite)');
  if (!process.env.ADMIN_USERNAME || !process.env.SESSION_SECRET) console.log('! .env is missing ADMIN_USERNAME / ADMIN_PASSWORD / SESSION_SECRET (see .env.example)');
});
