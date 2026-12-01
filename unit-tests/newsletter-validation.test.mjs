import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyEmails,
  falseConsentPayload,
  invalidConsents,
  makeNewsletterPayload,
  malformedEmails,
  missingConsentPayload,
  missingEmailPayload,
  mixedCaseEmails,
  nonStringEmails,
  plusEmails,
  validEmails,
  whitespaceEmails,
} from './fixtures/newsletter.mjs';
import { validateSignup } from '../lib/newsletter/validation.mjs';

test('canonical valid email, including plus addressing', () => {
  for (const email of [
    ...validEmails,
    ...mixedCaseEmails,
    ...whitespaceEmails,
    ...plusEmails,
  ]) {
    assert.deepEqual(validateSignup(makeNewsletterPayload({ email })), {
      email: email.trim().toLowerCase(),
    });
  }
});

test('common-address policy enforces raw, local, label and total length boundaries', () => {
  const maxEmail = 'a'.repeat(64) + '@' + 'b'.repeat(63) + '.' + 'c'.repeat(63) + '.' + 'd'.repeat(61);
  assert.equal(maxEmail.length, 254);
  for (const email of [maxEmail, 'r'.repeat(64) + '@example.com', 'a@' + 'b'.repeat(63) + '.com',
    'a@b.co', 'a_b+weekly@example.com', "o'reilly@example.com", "reader'.weekly@example.com"]) {
    assert.deepEqual(validateSignup(makeNewsletterPayload({ email })), { email });
  }
  assert.deepEqual(validateSignup(makeNewsletterPayload({ email: 'K@example.com' })), { email: 'k@example.com' });
  const base = 'a@example.com';
  assert.deepEqual(validateSignup(makeNewsletterPayload({ email: ' '.repeat(512 - base.length) + base })), { email: base });
  for (const email of [maxEmail + 'e', 'r'.repeat(65) + '@example.com', 'a@' + 'b'.repeat(64) + '.com',
    'a@b.c', 'a@b.12', 'a@b-.com', 'a@b..com', 'a.@example.com', '.a@example.com', 'a b@example.com',
    'é@example.com', 'a@éxample.com', 'a@example.com\u0000', ' '.repeat(513 - base.length) + base,
    "reader'@example.com", 'reader/weekly@example.com', 'missing-domain']) {
    assert.equal(validateSignup(makeNewsletterPayload({ email })), null, email);
  }
});

test('rejects malformed inputs and absent consent', () => {
  const invalid = [
    ...emptyEmails,
    ...malformedEmails,
    ...nonStringEmails,
    'a..b@example.com',
    'a@-example.com',
    'a@b-.com',
    'a@sub-.example.com',
    'x'.repeat(65) + '@example.com',
  ].map((email) => makeNewsletterPayload({ email }));

  invalid.push(
    ...invalidConsents.map((consent) => makeNewsletterPayload({ consent })),
    missingEmailPayload,
    missingConsentPayload,
    falseConsentPayload,
    null,
    [],
    42,
    makeNewsletterPayload({ extra: true }),
  );

  for (const value of invalid) {
    assert.equal(validateSignup(value), null);
  }
});
