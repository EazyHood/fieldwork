import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { startServer, CONTENT_SECURITY_POLICY } from './server.mjs';

async function fixture(t) {
  const server = await startServer({ port: 0 });
  t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
  return server.address().port;
}
function request(port, { path = '/planner.mjs', method = 'GET', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const framedHeaders = body === undefined ? headers : { 'Content-Length': Buffer.byteLength(body), ...headers };
    const req = http.request({ hostname: '127.0.0.1', port, path, method, headers: framedHeaders }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject);
    req.end(body);
  });
}

test('serves an allowed module with a restrictive browser policy', async t => {
  const port = await fixture(t);
  const response = await request(port);
  assert.equal(response.status, 200);
  assert.match(response.headers['content-type'], /text\/javascript/);
  assert.ok(response.body.includes('export function planProject'));
  assert.equal(response.headers['content-security-policy'], CONTENT_SECURITY_POLICY);
  assert.ok(CONTENT_SECURITY_POLICY.includes("connect-src 'none'"));
  assert.ok(CONTENT_SECURITY_POLICY.includes("script-src 'self'"));
  assert.ok(!CONTENT_SECURITY_POLICY.includes('unsafe-inline'));
  assert.equal(response.headers['cache-control'], 'no-store');
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  assert.equal(response.headers['cross-origin-resource-policy'], 'same-origin');
  assert.equal(response.headers['access-control-allow-origin'], undefined);
});

test('HEAD exposes the same content length without a body; cache-busting query is harmless', async t => {
  const port = await fixture(t);
  const get = await request(port);
  const head = await request(port, { method: 'HEAD' });
  const query = await request(port, { path: '/planner.mjs?v=demo' });
  assert.equal(head.status, 200);
  assert.equal(head.body, '');
  assert.equal(head.headers['content-length'], get.headers['content-length']);
  assert.equal(query.body, get.body);
});

test('fixed allowlist does not expose documentation, source server, dotfiles or traversal paths', async t => {
  const port = await fixture(t);
  for (const path of ['/server.mjs', '/server.test.mjs', '/planner.test.mjs', '/README.md', '/LICENSE', '/.git/config', '/.env', '/package.json', '/../planner.mjs', '/%2e%2e/planner.mjs', '/%70lanner.mjs', '/api/save', '/index.html/extra', '/planner.mjs%00']) {
    const response = await request(port, { path });
    assert.equal(response.status, 404, path);
    assert.equal(response.body, 'File not found.\n');
  }
});

test('rejects foreign Host and Origin, including DNS-rebinding-style hostnames', async t => {
  const port = await fixture(t);
  for (const headers of [{ Host: `attacker.test:${port}` }, { Host: `127.0.0.1.evil.test:${port}` }, { Host: '127.0.0.1:9999' }, { Origin: 'https://example.test' }, { Origin: 'null' }]) assert.equal((await request(port, { headers })).status, 403);
  assert.equal((await request(port, { headers: { Host: `localhost:${port}`, Origin: `http://localhost:${port}` } })).status, 200);
});

test('does not offer write methods or accept request payloads', async t => {
  const port = await fixture(t);
  for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
    const result = await request(port, { method, body: 'private project payload' });
    assert.equal(result.status, 405);
    assert.equal(result.headers.allow, 'GET, HEAD');
  }
  const body = 'not a supported upload';
  assert.equal((await request(port, { headers: { 'Content-Length': Buffer.byteLength(body) }, body })).status, 400);
});

test('rejects absolute proxy-style paths and invalid ports', async t => {
  const port = await fixture(t);
  for (const path of ['http://example.test/planner.mjs', '//example.test/planner.mjs']) assert.equal((await request(port, { path })).status, 400);
  for (const invalid of [-1, 65536, 1.5, '4174']) await assert.rejects(startServer({ port: invalid }), /valid local port/);
});
