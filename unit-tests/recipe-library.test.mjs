import { parseRecipeQuery } from '../lib/recipe-query.mjs';
import { searchRecipes } from '../lib/recipe-search.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import matter from 'gray-matter';
import { toRecipeSummary } from '../lib/recipe-summary.mjs';
import { buildHomepageContent, filterRecipes } from '../lib/homepage-content.mjs';

test('the existing recipe library retains its selections, categories and images', () => {
  const postsDirectory = new URL('../posts/', import.meta.url);
  const recipes = readdirSync(postsDirectory)
    .filter(filename => filename.endsWith('.md'))
    .map(filename => {
      const { data, content } = matter(readFileSync(new URL(filename, postsDirectory), 'utf8'));
      return toRecipeSummary({ ...data, slug: filename.slice(0, -3), content });
    });
  const before = structuredClone(recipes);
  const home = buildHomepageContent(recipes);
  assert.equal(home.recipes.length, 45);
  assert.equal(home.leadStory.slug, 'lemon-garlic-sheet-pan-salmon');
  assert.deepEqual(home.editorsPick.map(recipe => recipe.slug), [
    'crispy-chickpea-grain-bowls',
    'smoky-paprika-chicken-thighs',
    'ginger-sesame-tofu-stir-fry',
  ]);
  assert.deepEqual(home.latestRecipes.map(recipe => recipe.slug), [
    'miso-butter-mushroom-pasta',
    'roasted-cauliflower-tahini-soup',
    'honey-lime-shrimp-tacos',
    'herbed-farro-stuffed-peppers',
  ]);
  const counts = Object.fromEntries(home.availableCategories.map(({ id }) => [
    id, filterRecipes(home.recipes, id).length,
  ]));
  assert.deepEqual(counts, {
    all: 45, 'quick-easy': 23, meatless: 25, chicken: 6,
    seafood: 7, meat: 7, 'soups-stews': 9, 'pasta-grains': 16,
  });
  assert.deepEqual(filterRecipes(home.recipes, 'soups-stews').map(recipe => recipe.slug), [
    'roasted-cauliflower-tahini-soup', 'coconut-lentil-dal', 'lemony-kale-white-bean-stew',
    'tomato-basil-soup', 'butternut-squash-sage-soup', 'smoky-black-bean-chili',
    'turkey-meatball-soup', 'chicken-tortilla-soup', 'coconut-curry-chickpeas',
  ]);
  for (const recipe of home.recipes) {
    assert.equal(Object.hasOwn(recipe, 'content'), false);
    assert.ok(existsSync(new URL(`../public/images/posts/${recipe.slug}/${recipe.image}`, import.meta.url)));
  }
  assert.deepEqual(recipes, before);
});

test('archive search covers the actual Markdown library', () => {
  const dir = new URL('../posts/', import.meta.url);
  const raw = readdirSync(dir).filter(name => name.endsWith('.md')).map(name => {
    const { data, content } = matter(readFileSync(new URL(name, dir), 'utf8'));
    return { ...data, slug: name.slice(0, -3), content };
  });
  const run = params => searchRecipes(raw, parseRecipeQuery(params));
  assert.equal(run({}).totalResults, 45);
  assert.equal(run({}).totalPages, 5);
  assert.equal(run({ category: 'seafood', maxMinutes: '30' }).totalResults, 6);
  assert.equal(run({ category: 'seafood', maxMinutes: '15' }).totalResults, 0);
  assert.equal(run({ category: 'meatless' }).totalResults, 25);
  assert.equal(run({ category: 'meatless', page: '3' }).items.length, 7);
  assert.equal(run({ q: 'cumin' }).totalResults, 7);
  const slugs = [1,2,3,4,5].flatMap(page => run({ page: String(page) }).items.map(item => item.slug));
  assert.equal(slugs.length, 45);
  assert.equal(new Set(slugs).size, 45);
  assert.deepEqual(new Set(slugs), new Set(raw.map(post => post.slug)));
});
