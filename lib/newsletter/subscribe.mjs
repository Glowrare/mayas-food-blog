import { createRateLimiter } from './rate-limit.mjs';
import { insertSubscriber, openSubscribers } from './subscribers.mjs';
import { validateSignup } from './validation.mjs';

const MAX_BYTES = 4096;
const unavailableCodes = new Set([
  'ERR_SQLITE_ERROR',
  'EACCES',
  'EPERM',
  'ENOSPC',
  'ENOTDIR',
  'EISDIR',
  'EEXIST',
  'ENOENT',
  'EROFS',
  'EMFILE',
  'ENFILE',
]);
const reply = (status, message, headers = {}) =>
  Response.json(
    { message },
    { status, headers: { 'Cache-Control': 'no-store', ...headers } },
  );

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return '';

  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0,
    text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) {
        // Do not await cancellation of a potentially slow peer
        void reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

export function createSubscribeHandler({
  take = createRateLimiter(),
  open = openSubscribers,
} = {}) {
  return async function subscribe(request) {
    const decision = take();
    if (!decision.allowed)
      return reply(429, 'Too many requests. Try again shortly.', {
        'Retry-After': String(decision.retryAfter),
      });
    if (
      request.headers
        .get('content-type')
        ?.split(';')[0]
        .trim()
        .toLowerCase() !== 'application/json'
    )
      return reply(415, 'Expected JSON.');

    let payload;
    try {
      const text = await readBody(request);
      if (text === null) return reply(413, 'Request too large.');
      payload = JSON.parse(text);
    } catch {
      return reply(400, 'Invalid JSON.');
    }

    const signup = validateSignup(payload);
    if (!signup) return reply(422, 'Enter a valid email and provide consent');
    let db, response;
    try {
      db = open();
      insertSubscriber(db, signup.email);
      response = reply(200, 'Thank you. Your signup request has been received');
    } catch (error) {
      // SQLite operational failures are not exposed to clients
      response = reply(
        unavailableCodes.has(error?.code) ? 503 : 500,
        'Signup is temporarily unavailable. Please try again',
      );
    } finally {
      try {
        db?.close();
      } catch {
        response = reply(
          500,
          'Signup is temporarily unavailable. Please try again',
        );
      }
    }
    return response;
  };
}
