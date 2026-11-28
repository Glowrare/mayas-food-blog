import test from 'node:test';
import assert from 'node:assert/strict';
import { getRecipeFixtures, makeRecipe } from './fixtures/recipes.mjs';
import { searchRecipes } from '../lib/recipe-search.mjs';
import { parseRecipeQuery } from '../lib/recipe-query.mjs';

const run = (params = {}, pageSize = 9, source = getRecipeFixtures()) =>
  searchRecipes(source, parseRecipeQuery(params), pageSize);
const ids = (result) => result.items.map((recipe) => recipe.slug);

test('searches across fields with normalized AND terms', () => {
  assert.deepEqual(ids(run({ q: 'COCONUT cumin' })), [
    'coconut-chickpea-curry',
  ]);
  assert.deepEqual(ids(run({ q: 'cumin' })), ['coconut-chickpea-curry']);
  assert.deepEqual(ids(run({ q: 'CAFE-spiced' })), ['cafe-spiced-lentils']);
  assert.equal(run({ q: 'coconut garlic' }).totalResults, 0);
  assert.equal(run({ q: '!!!' }).totalResults, 7);
  assert.deepEqual(ids(run({ q: 'QUICK easy' })), [
    'lemon-herb-chicken',
    'coconut-chickpea-curry',
    'garlic-shrimp-pasta',
    'tomato-basil-pasta',
    'cafe-spiced-lentils',
  ]);

  const source = [
    makeRecipe({ slug: 'creamy-soup', excerpt: 'Crème fraîche' }),
  ];
  assert.deepEqual(ids(run({ q: 'creme fraiche' }, 9, source)), ['creamy-soup']);
});

test('composes filters, includes boundaries and handles missing durations', () => {
  assert.deepEqual(
    ids(run({ q: 'pasta', category: 'meatless', maxMinutes: '30' })),
    ['tomato-basil-pasta'],
  );

  assert.deepEqual(ids(run({ category: 'chicken', maxMinutes: '30' })), [
    'lemon-herb-chicken',
  ]);

  assert.equal(run({ category: 'soups-stews' }).totalResults, 1);
  assert.equal(
    run({ category: 'soups-stews', maxMinutes: '60' }).totalResults,
    0,
  );
  assert.equal(run({ category: 'quick-easy' }).totalResults, 5);
  assert.equal(run({ category: 'meatless' }).totalResults, 4);
});

test('sorts deterministically without mutating inputs', () => {
  const source = getRecipeFixtures();
  const before = structuredClone(source);
  const search = params => run(params, 9, source);

  assert.deepEqual(ids(search({})), [
    'lemon-herb-chicken',
    'coconut-chickpea-curry',
    'garlic-shrimp-pasta',
    'tomato-basil-pasta',
    'slow-braised-beef',
    'garden-vegetable-soup',
    'cafe-spiced-lentils',
  ]);
  assert.deepEqual(ids(search({ sort: 'quickest' })), [
    'coconut-chickpea-curry',
    'garlic-shrimp-pasta',
    'cafe-spiced-lentils',
    'lemon-herb-chicken',
    'tomato-basil-pasta',
    'slow-braised-beef',
    'garden-vegetable-soup',
  ]);
  assert.deepEqual(ids(search({ sort: 'title' })), [
    'cafe-spiced-lentils',
    'coconut-chickpea-curry',
    'garden-vegetable-soup',
    'garlic-shrimp-pasta',
    'lemon-herb-chicken',
    'slow-braised-beef',
    'tomato-basil-pasta',
  ]);
  assert.deepEqual(
    ids(run({ sort: 'quickest' }, 9, [...source].reverse())),
    ids(search({ sort: 'quickest' })),
  );
  assert.deepEqual(source, before);

  const ties = [
    makeRecipe({ slug: 'z', title: 'Same Title' }),
    makeRecipe({ slug: 'a', title: 'Same Title' }),
  ];
  for (const sort of ['newest', 'title', 'quickest']) {
    assert.deepEqual(ids(run({ sort }, 9, ties)), ['a', 'z']);
  }
});

test('paginates filtered results and clamps high pages', () => {
  const result = run({ page: '999' }, 3);
  assert.deepEqual(ids(result), ['cafe-spiced-lentils']);
  assert.deepEqual(
    [result.totalResults, result.totalPages, result.page, result.start, result.end],
    [7, 3, 3, 7, 7],
  );
  assert.deepEqual(
    ids(run({ category: 'meatless', page: '2' }, 2)),
    ['garden-vegetable-soup', 'cafe-spiced-lentils'],
  );
  const allIds = [1, 2, 3].flatMap(page => ids(run({ page: String(page) }, 3)));
  assert.equal(allIds.length, 7);
  assert.equal(new Set(allIds).size, 7);
});

test('handles empty results and returns summaries only', () => {
  for (const result of [run({ q: 'unfindable' }), run({}, 9, [])]) {
    assert.deepEqual(result, {
      items: [], totalResults: 0, totalPages: 0, page: 1,
      pageSize: 9, start: 0, end: 0,
    });
  }
  const first = run().items[0];
  assert.equal(Object.hasOwn(first, 'content'), false);
  assert.equal(Object.hasOwn(first, 'searchText'), false);
  for (const size of [0, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => run({}, size), RangeError);
  }
});
