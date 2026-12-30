import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Serves the static export the way GitHub Pages does: under the repository base path,
// so asset URLs built with NEXT_PUBLIC_BASE_PATH resolve exactly as they do in production.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'out');
const BASE_PATH = process.env.E2E_BASE_PATH ?? '/terrapulse';
const PORT = Number(process.env.E2E_STATIC_PORT ?? 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

if (!existsSync(join(ROOT, 'index.html'))) {
  console.error(`No static export in ${ROOT}. Run "NEXT_PUBLIC_BASE_PATH=${BASE_PATH} npm run build:static" first.`);
  process.exit(1);
}

createServer((req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://127.0.0.1');
  if (pathname !== BASE_PATH && !pathname.startsWith(`${BASE_PATH}/`)) {
    res.writeHead(404).end('Not found');
    return;
  }

  const relative = normalize(decodeURIComponent(pathname.slice(BASE_PATH.length))).replace(/^[/\\]+/, '');
  let file = resolve(ROOT, relative);
  if (file !== ROOT && !file.startsWith(ROOT + sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) {
    res.writeHead(404).end('Not found');
    return;
  }

  res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Static export on http://127.0.0.1:${PORT}${BASE_PATH}/`);
});
