import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createSubscribeHandler } from '../lib/newsletter/subscribe.mjs';
import { openSubscribers } from '../lib/newsletter/subscribers.mjs';
import { createRateLimiter } from '../lib/newsletter/rate-limit.mjs';
import { createTempDirectory } from './helpers/temp-directory.mjs';
import { createTestClock } from './helpers/clock.mjs';
import { makeNewsletterPayload, makeOversizedInput } from './fixtures/newsletter.mjs';

const request = (body, type = 'application/json') => new Request('http://localhost/api/newsletter/subscribe', {
  method: 'POST', headers: { 'Content-Type': type }, body,
});
const signup = overrides => request(JSON.stringify(makeNewsletterPayload(overrides)));
const noStorage = () => assert.fail('unexpected database access');
async function checkResponse(response, status) {
  assert.equal(response.status, status);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  const body = await response.json();
  assert.deepEqual(Object.keys(body), ['message']);
  assert.equal(typeof body.message, 'string');
  assert.doesNotMatch(body.message, /private|SQLITE|SELECT|ENOTDIR|EEXIST|stack|reader@example/i);
  return body;
}

test('identical public responses and one canonical persisted row', async t => {
  const { databasePath } = await createTempDirectory(t);
  const handle = createSubscribeHandler({ open: () => openSubscribers(databasePath) });
  const first = await checkResponse(await handle(signup()), 200);
  const readRows = () => {
    const db = new DatabaseSync(databasePath, { readOnly: true });
    try { return db.prepare('SELECT * FROM subscribers').all(); }
    finally { db.close(); }
  };
  const original = readRows();
  const duplicates = await Promise.all([
    handle(signup({ email: ' Reader@EXAMPLE.COM ' })), handle(signup()),
  ]);
  for (const duplicate of duplicates) assert.deepEqual(await checkResponse(duplicate, 200), first);
  assert.equal(original.length, 1);
  assert.equal(original[0].email, 'reader@example.com');
  assert.deepEqual(readRows(), original);
});

test('rejects bad requests before opening database and counts all attempts', async () => {
  const handle = createSubscribeHandler({ open: noStorage });
  for (const [input, expected] of [
    [request('{'), 400], [request('{}', 'text/plain'), 415],
    [signup({ email: makeOversizedInput(5000) }), 413],
    [signup({ consent: false }), 422], [signup({ email: 42 }), 422],
  ]) await checkResponse(await handle(input), expected);
  const blocked = await handle(signup());
  assert.ok(Number(blocked.headers.get('Retry-After')) > 0);
  await checkResponse(blocked, 429);

  // Independent buckets keep the validation assertions from being masked by 429.
  for (const payload of [
    { email: 'broken', consent: true }, { email: 'reader@example.com' },
    { email: 'reader@example.com', consent: 'true' }, null, [],
    makeNewsletterPayload({ extra: true }),
  ]) {
    const fresh = createSubscribeHandler({ open: noStorage });
    await checkResponse(await fresh(request(JSON.stringify(payload))), 422);
  }
  await checkResponse(await createSubscribeHandler({ open: noStorage })(
    new Request('http://localhost', { method: 'POST', body: '{}' }),
  ), 415);
});

test('injected and real SQLite storage failures are controlled without leaking details', async t => {
  const injected = createSubscribeHandler({ open: () => {
    throw Object.assign(new Error('private-path'), { code: 'ERR_SQLITE_ERROR' });
  } });
  await checkResponse(await injected(signup()), 503);

  // Real SQLite engine failure: insert into an existing read-only database.
  const { databasePath } = await createTempDirectory(t);
  openSubscribers(databasePath).close();
  let opened;
  const real = createSubscribeHandler({ open: () => {
    opened = new DatabaseSync(databasePath, { readOnly: true });
    return opened;
  } });
  await checkResponse(await real(signup()), 503);
  assert.equal(opened.isOpen, false);
  const db = new DatabaseSync(databasePath, { readOnly: true });
  try { assert.equal(db.prepare('SELECT count(*) AS count FROM subscribers').get().count, 0); }
  finally { db.close(); }
});

test('injected close failure returns a controlled response after success or insert failure', async () => {
  for (const failsInsert of [false, true]) {
    let closes = 0;
    const handle = createSubscribeHandler({ open: () => ({
      prepare() {
        if (failsInsert) throw Object.assign(new Error('private insert'), { code: 'ERR_SQLITE_ERROR' });
        return { run: () => ({ changes: 1 }) };
      },
      close() { closes++; throw new Error('private close'); },
    }) });
    await checkResponse(await handle(signup()), 500);
    assert.equal(closes, 1);
  }
});

test('injected filesystem and unexpected storage failures have controlled responses', async () => {
  for (const code of ['ENOTDIR', 'EEXIST', 'EPERM', 'ENOENT', 'EROFS', 'EMFILE',
    'ENFILE', 'EISDIR', 'EACCES', 'ENOSPC', 'ERR_SQLITE_ERROR', 'UNKNOWN', undefined]) {
    const handle = createSubscribeHandler({ open: () => {
      throw Object.assign(new Error('private path'), { code });
    } });
    await checkResponse(await handle(signup()), code && code !== 'UNKNOWN' ? 503 : 500);
  }
});

test('real invalid filesystem path returns service unavailable', async t => {
  const { directory } = await createTempDirectory(t);
  const parentFile = join(directory, 'parent-file');
  await writeFile(parentFile, 'synthetic');
  const handle = createSubscribeHandler({ open: () => openSubscribers(join(parentFile, 'child', 'signup.sqlite')) });
  await checkResponse(await handle(signup()), 503);
});

test('stream byte boundary ignores content-length and cancels overflow', async () => {
  for (const [length, expected] of [[4096, 422], [4097, 413]]) {
    let cancelled = false;
    const body = new ReadableStream({ start(controller) {
      controller.enqueue(new TextEncoder().encode(' '.repeat(length - 2) + '{}'));
      if (length === 4096) controller.close();
    }, cancel() { cancelled = true; return Promise.reject(new Error('private cancellation')); } });
    const streamed = new Request('http://localhost', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': '1' }, body, duplex: 'half' });
    await checkResponse(await createSubscribeHandler({ open: noStorage })(streamed), expected);
    assert.equal(cancelled, expected === 413);
    assert.equal(body.locked, false);
  }
  const handle = createSubscribeHandler({ open: noStorage });
  const bytes = new TextEncoder().encode(JSON.stringify({ email: 'é'.repeat(2100), consent: true }));
  assert.ok(bytes.length > 4096);
  await checkResponse(await handle(request(bytes)), 413);

  // A valid UTF-8 code point split between chunks must be decoded incrementally.
  const encoded = new TextEncoder().encode('{"email":"é@example.com","consent":true}');
  const split = encoded.indexOf(0xc3) + 1;
  const body = new ReadableStream({ start(controller) {
    controller.enqueue(encoded.slice(0, split)); controller.enqueue(encoded.slice(split)); controller.close();
  } });
  await checkResponse(await handle(new Request('http://localhost', { method: 'POST',
    headers: { 'Content-Type': 'Application/JSON; charset=utf-8' }, body, duplex: 'half' })), 422);
  assert.equal(body.locked, false);
});

test('invalid UTF-8, broken streams and empty JSON remain controlled', async () => {
  const handle = createSubscribeHandler({ open: noStorage });
  for (const input of [new Uint8Array([0xc3, 0x28]), new Uint8Array([0xc3]), '', undefined]) {
    await checkResponse(await handle(request(input)), 400);
  }
  const body = new ReadableStream({ start(controller) { controller.error(new Error('private transport')); } });
  await checkResponse(await handle(new Request('http://localhost', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body, duplex: 'half' })), 400);
  assert.equal(body.locked, false);
});

test('handler shares limiter across untrusted identities and recovers at exact expiry', async t => {
  const clock = createTestClock();
  const { databasePath } = await createTempDirectory(t);
  const handle = createSubscribeHandler({ take: createRateLimiter({ now: clock.now }), open: () => openSubscribers(databasePath) });
  for (let i = 0; i < 5; i++) {
    const attempt = request('{}');
    attempt.headers.set('X-Forwarded-For', '192.0.2.' + i);
    attempt.headers.set('X-Real-IP', '198.51.100.' + i);
    attempt.headers.set('Forwarded', 'for=203.0.113.' + i);
    await checkResponse(await handle(attempt), 422);
  }
  const blocked = await handle(signup());
  assert.equal(blocked.headers.get('Retry-After'), '60');
  await checkResponse(blocked, 429);
  clock.advance(59_999);
  const almost = await handle(signup());
  assert.equal(almost.headers.get('Retry-After'), '1');
  await checkResponse(almost, 429);
  clock.advance(1);
  await checkResponse(await handle(signup()), 200);
});
