import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRecipeSearchUrl,
  DEFAULT_QUERY,
  parseRecipeQuery,
} from '../lib/recipe-query.mjs';

test('defaults and unsupported parameters', () => {
  assert.deepEqual(parseRecipeQuery(), DEFAULT_QUERY);
  assert.deepEqual(
    parseRecipeQuery({
      category: 'unknown',
      maxMinutes: '999',
      sort: 'bad',
      extra: 'x',
    }),
    DEFAULT_QUERY,
  );
});

test('normalizes combined criteria and repeated values', () => {
  assert.deepEqual(
    parseRecipeQuery({
      q: ' coconut  cumin ',
      category: [' SEAFOOD', 'meat'],
      maxMinutes: '30',
      sort: 'TITLE',
      page: '2',
    }),
    {
      q: 'coconut cumin',
      category: 'seafood',
      maxMinutes: 30,
      sort: 'title',
      page: 2,
    },
  );
});

test('rejects malformed page and duration values', () => {
  for (const page of ['0', '-2', '2.5', '2abc', 'NaN', '9007199254740992']) {
    assert.equal(parseRecipeQuery({ page }).page, 1);
  }

  for (const maxMinutes of ['-10', 'banana', '3e1', '999']) {
    assert.equal(parseRecipeQuery({ maxMinutes }).maxMinutes, null);
  }

  assert.equal(parseRecipeQuery({ page: '999' }).page, 999);
  assert.equal(parseRecipeQuery({ q: 'x'.repeat(150) }).q.length, 120);
});

test('serializes compact URLs and round trips encoded text', () => {
  assert.equal(buildRecipeSearchUrl(DEFAULT_QUERY), '/posts');

  const query = parseRecipeQuery({
    q: 'lemon & garlic',
    category: 'seafood',
    maxMinutes: '30',
    sort: 'quickest',
    page: '2',
  });
  const url = buildRecipeSearchUrl(query);
  assert.equal(
    url,
    '/posts?q=lemon+%26+garlic&category=seafood&maxMinutes=30&sort=quickest&page=2',
  );
  assert.deepEqual(
    parseRecipeQuery(new URL(url, 'http://localhost').searchParams),
    query,
  );
});

test('uses the first value of every repeated URL field', () => {
  const repeated = new URLSearchParams('q=first&q=second&category=seafood&category=meatless&maxMinutes=30&maxMinutes=15&sort=title&sort=quickest&page=2&page=3&extra=ignored');
  assert.deepEqual(parseRecipeQuery(repeated), {
    q: 'first', category: 'seafood', maxMinutes: 30, sort: 'title', page: 2,
  });
  assert.deepEqual(parseRecipeQuery({ q: ['first', 'second'], category: ['seafood', 'meatless'], maxMinutes: ['30', '15'], sort: ['title', 'quickest'], page: ['2', '3'] }), parseRecipeQuery(repeated));
});

test('limits Unicode code points and rejects noncanonical numeric fields', () => {
  const text = '🍋'.repeat(121);
  assert.equal(Array.from(parseRecipeQuery({ q: text }).q).length, 120);
  for (const page of ['01', '1e2', '+2', 'Infinity', '1.0']) assert.equal(parseRecipeQuery({ page }).page, 1);
  for (const maxMinutes of ['30.0', '+30', '030']) assert.equal(parseRecipeQuery({ maxMinutes }).maxMinutes, null);
  assert.equal(parseRecipeQuery({ page: '9007199254740991' }).page, Number.MAX_SAFE_INTEGER);
});
