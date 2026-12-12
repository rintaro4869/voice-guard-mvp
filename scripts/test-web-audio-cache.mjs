import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const serviceWorker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
const origin = 'https://voiceguardhitoribouhan.pages.dev';
const samplePath = '/assets/audio/young_polite/hai.mp3';
const audioBytes = Uint8Array.from([9, 8, 7, 6, 5]);

function startWorker({ cached = true, ignoreNetworkRange = false } = {}) {
  const events = new Map();
  const network = [];
  const installation = [];
  vm.runInNewContext(serviceWorker, {
    URL, Headers, Response,
    Request: class extends Request {
      constructor(path, options) { super(new URL(path, origin), options); }
    },
    self: {
      location: { origin },
      addEventListener: (event, handler) => events.set(event, handler),
      skipWaiting() {},
    },
    caches: {
      async open() {
        return { async addAll(paths) { installation.push(...paths); } };
      },
      async match(path) {
        if (!cached || path !== samplePath) return undefined;
        return new Response(audioBytes, { headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': '5' } });
      },
    },
    async fetch(request) {
      network.push(request);
      if (ignoreNetworkRange) {
        return new Response(audioBytes, { headers: { 'Content-Type': 'audio/mpeg' } });
      }
      return new Response(audioBytes.slice(1, 3), { status: 206 });
    },
  });
  return { events, network, installation };
}

function fetchAudio(worker, range) {
  const req = new Request(`${origin}${samplePath}`, { headers: range ? { Range: range } : {} });
  return new Promise((respondWith) => worker.events.get('fetch')({ request: req, respondWith }));
}

test('installs all ten MP3 recordings without fetching any WAV masters', async () => {
  const worker = startWorker();
  await new Promise((waitUntil) => worker.events.get('install')({ waitUntil }));
  assert.ok(worker.installation.every(request => request.cache === 'reload'));
  const recordings = worker.installation.map(request => new URL(request.url).pathname).filter((path) => path.startsWith('/assets/audio/'));
  const expected = ['young_blunt', 'young_polite'].flatMap((voice) =>
    ['arigatou', 'haai', 'hai', 'okidoki', 'shoushou'].map((phrase) => `/assets/audio/${voice}/${phrase}.mp3`),
  );
  assert.deepEqual(recordings.sort(), expected);
  for (const path of recordings) {
    const data = await readFile(new URL(`..${path}`, import.meta.url));
    assert.ok(data.length > 0, path);
  }
});

test('serves a complete cached recording offline', async () => {
  const worker = startWorker();
  const response = await fetchAudio(worker);
  assert.equal(response.status, 200);
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), audioBytes);
  assert.equal(worker.network.length, 0);
});

test('serves explicit, open-ended and suffix byte ranges offline', async () => {
  const worker = startWorker();
  for (const [range, expected, bytes] of [
    ['bytes=1-2', 'bytes 1-2/5', [8, 7]],
    ['bytes=2-', 'bytes 2-4/5', [7, 6, 5]],
    ['bytes=-2', 'bytes 3-4/5', [6, 5]],
    ['bytes=1-30', 'bytes 1-4/5', [8, 7, 6, 5]],
  ]) {
    const response = await fetchAudio(worker, range);
    assert.equal(response.status, 206);
    assert.equal(response.headers.get('Content-Type'), 'audio/mpeg');
    assert.equal(response.headers.get('Content-Range'), expected);
    assert.equal(response.headers.get('Content-Length'), `${bytes.length}`);
    assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], bytes);
  }
  assert.equal(worker.network.length, 0);
});

test('rejects an out-of-bounds range with the full length', async () => {
  const response = await fetchAudio(startWorker(), 'bytes=20-');
  assert.equal(response.status, 416);
  assert.equal(response.headers.get('Content-Range'), 'bytes */5');
});

test('forwards a cache miss with the original Range header', async () => {
  const worker = startWorker({ cached: false });
  const response = await fetchAudio(worker, 'bytes=1-2');
  assert.equal(response.status, 206);
  assert.equal(worker.network.length, 1);
  assert.equal(worker.network[0].headers.get('Range'), 'bytes=1-2');
});


test('serves a range when an uncached origin returns the full recording', async () => {
  const worker = startWorker({ cached: false, ignoreNetworkRange: true });
  const response = await fetchAudio(worker, 'bytes=0-1');
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('Content-Range'), 'bytes 0-1/5');
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [9, 8]);
});
