import test from 'node:test';
import assert from 'node:assert/strict';
import { collectArtifacts, makeSourceZip } from './build-site.mjs';
import { createSiteWorker } from './site-worker.mjs';
import { readFile } from 'node:fs/promises';

const origin = 'https://fieldwork.test';
const instance = createSiteWorker({ assets: { '/index.html': { text: '<h1>Example</h1>', type: 'text/html' }, '/app.mjs': { text: '// example', type: 'text/javascript' } }, sourceArchive: makeSourceZip([{ name: 'LICENSE', bytes: Buffer.from('MIT') }]).toString('base64') });

test('static Worker serves allowlisted assets with network-blocking security headers', async () => {
  const response = await instance.fetch(new Request(origin + '/'));
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '<h1>Example</h1>');
  assert.match(response.headers.get('Content-Security-Policy'), /connect-src 'none'/);
  assert.match(response.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
  assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});

test('unknown routes, APIs, server source, credentials and hosting identity are not served', async () => {
  for (const path of ['/api/generate', '/server.mjs', '/planner.test.mjs', '/.env', '/.openai/hosting.json', '/missing', '/%2e%2e/.env']) {
    assert.equal((await instance.fetch(new Request(origin + path))).status, 404);
  }
});

test('static Worker rejects writes and cross-origin requests', async () => {
  const post = await instance.fetch(new Request(origin + '/', { method: 'POST', body: 'data' }));
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('Allow'), 'GET, HEAD');
  assert.equal((await instance.fetch(new Request(origin + '/', { headers: { Origin: 'https://other.test' } }))).status, 403);
  assert.equal((await instance.fetch(new Request(origin + '/', { headers: { Origin: origin } }))).status, 200);
});

test('source ZIP download and HEAD return the right content types and disposition', async () => {
  const download = await instance.fetch(new Request(origin + '/source.zip'));
  assert.equal(download.headers.get('Content-Type'), 'application/zip');
  assert.match(download.headers.get('Content-Disposition'), /fieldwork-source.zip/);
  const bytes = Buffer.from(await download.arrayBuffer());
  assert.equal(bytes.readUInt32LE(), 0x04034b50);
  assert.equal(Number(download.headers.get('Content-Length')), bytes.length);
  const head = await instance.fetch(new Request(origin + '/source.zip', { method: 'HEAD' }));
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  assert.equal(await (await instance.fetch(new Request(origin + '/app.mjs', { method: 'HEAD' }))).text(), '');
});

test('ZIP is deterministic, has a known CRC and rejects unsafe names and duplicates', () => {
  const entries = [{ name: 'b.txt', bytes: Buffer.from('123456789') }, { name: 'a.txt', bytes: Buffer.from('A') }];
  assert.deepEqual(makeSourceZip(entries), makeSourceZip(entries.toReversed()));
  assert.equal(makeSourceZip([entries[0]]).readUInt32LE(14), 0xcbf43926);
  assert.throws(() => makeSourceZip([{ name: '../secret', bytes: Buffer.alloc(0) }]));
  assert.throws(() => makeSourceZip([entries[0], entries[0]]));
});

test('real artifact is standalone ESM, adds only the hosted download link and embeds the allowlisted ZIP', async () => {
  const artifacts = await collectArtifacts();
  const module = await import('data:text/javascript;base64,' + Buffer.from(artifacts.workerSource).toString('base64'));
  assert.equal(typeof module.default.fetch, 'function');
  const response = await module.default.fetch(new Request(origin + '/'));
  const hostedHTML = await response.text();
  assert.match(hostedHTML, /href="\/source\.zip"/);
  assert.match(hostedHTML, /Download source &amp; local build/);
  const localHTML = await readFile(new URL('./index.html', import.meta.url), 'utf8');
  assert.ok(!localHTML.includes('/source.zip'));
  const download = await module.default.fetch(new Request(origin + '/source.zip'));
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), artifacts.sourceArchive);
  for (const required of ['build-site.mjs', 'build-site.test.mjs', 'site-worker.mjs', 'planner.mjs', 'sample.mjs', 'server.mjs']) assert.ok(artifacts.sourceNames.includes(required));
  assert.ok(artifacts.sourceNames.every(name => !/\.env|hosting\.json|\.git\//i.test(name)));
});
