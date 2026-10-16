import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const FILES = new Map([
  ['/index.html', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/styles.css', { file: 'styles.css', type: 'text/css; charset=utf-8' }],
  ['/app.mjs', { file: 'app.mjs', type: 'text/javascript; charset=utf-8' }],
  ['/planner.mjs', { file: 'planner.mjs', type: 'text/javascript; charset=utf-8' }],
  ['/sample.mjs', { file: 'sample.mjs', type: 'text/javascript; charset=utf-8' }],
]);

export const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
  "worker-src 'none'",
].join('; ');

function send(response, status, body, type = 'text/plain; charset=utf-8', headOnly = false) {
  const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body);
  response.writeHead(status, {
    'Content-Type': type,
    'Content-Length': bytes.length,
    'Cache-Control': 'no-store',
    'Content-Security-Policy': CONTENT_SECURITY_POLICY,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Resource-Policy': 'same-origin',
    ...(status === 405 ? { Allow: 'GET, HEAD' } : {}),
  });
  response.end(headOnly ? undefined : bytes);
}

/** Serves a fixed list of UI files only. There is no upload, save, API, or outbound request path. */
export function createServer() {
  return http.createServer({ maxHeaderSize: 8192, requestTimeout: 10000, headersTimeout: 10000 }, async (request, response) => {
    const headOnly = request.method === 'HEAD';
    const host = request.headers.host?.toLowerCase();
    const port = request.socket.localPort;
    const hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
    if (!hosts.has(host)) return send(response, 403, 'Only the local Fieldwork address is accepted.\n', undefined, headOnly);
    if (request.headers.origin && request.headers.origin !== `http://${host}`) return send(response, 403, 'Cross-origin requests are not accepted.\n', undefined, headOnly);
    if (!['GET', 'HEAD'].includes(request.method)) { request.resume(); return send(response, 405, 'Only GET and HEAD are supported.\n', undefined, headOnly); }
    if (request.headers['transfer-encoding'] || Number(request.headers['content-length'] ?? 0) > 0) { request.resume(); return send(response, 400, 'This static server does not accept request bodies.\n', undefined, headOnly); }
    if (!request.url || request.url.length > 4096 || !request.url.startsWith('/') || request.url.startsWith('//')) return send(response, 400, 'Invalid local path.\n', undefined, headOnly);
    const path = request.url.split('?')[0];
    const route = FILES.get(path === '/' ? '/index.html' : path);
    if (!route) return send(response, 404, 'File not found.\n', undefined, headOnly);
    try {
      const bytes = await readFile(resolve(ROOT, route.file));
      send(response, 200, bytes, route.type, headOnly);
    } catch {
      send(response, 404, 'This build file is unavailable.\n', undefined, headOnly);
    }
  });
}

export async function startServer({ port = 4174 } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Use a valid local port from 0 through 65535.');
  const server = createServer();
  await new Promise((resolveStart, rejectStart) => {
    server.once('error', rejectStart);
    server.listen(port, '127.0.0.1', () => { server.off('error', rejectStart); resolveStart(); });
  });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const server = await startServer();
    console.log(`Fieldwork is ready at http://127.0.0.1:${server.address().port}`);
    const stop = () => { server.close(); server.closeAllConnections(); };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  } catch (error) {
    console.error(error.code === 'EADDRINUSE' ? 'Port 4174 is already in use. Close the other local server and try again.' : 'Fieldwork could not start its local server.');
    process.exitCode = 1;
  }
}
