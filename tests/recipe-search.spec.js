import test, { expect } from '@playwright/test';

const region = page => page.getByRole('region', { name: 'Recipe results' });
const cards = page => region(page).getByRole('listitem');
const status = page => region(page).getByRole('status');
const nav = page => page.getByRole('navigation', { name: 'Recipe pagination' });
const links = page => region(page).getByRole('link').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
const submit = page => page.getByRole('button', { name: 'Find recipes' }).click();

test('pagination returns distinct recipe sets', async ({ page }) => {
  await page.goto('/posts');
  await expect(cards(page)).toHaveCount(9);
  const first = await links(page);
  await nav(page).getByRole('link', { name: 'Page 2' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(status(page)).toHaveText('Showing 10-18 of 45 recipes');
  await expect(cards(page)).toHaveCount(9);
  expect((await links(page)).filter(href => first.includes(href))).toEqual([]);
});

test('content search and combined filters return expected results', async ({ page }) => {
  await page.goto('/posts');
  await page.getByLabel('Search recipes').fill('cumin');
  await submit(page);
  await expect(cards(page)).toHaveCount(7);
  await page.getByLabel('Search recipes').fill('');
  await page.getByLabel('Category', { exact: true }).selectOption('seafood');
  await page.getByLabel('Cooking time').selectOption('30');
  await page.getByLabel('Sort by').selectOption('quickest');
  await submit(page);
  await expect(page).toHaveURL(/category=seafood/);
  await expect(page).toHaveURL(/maxMinutes=30/);
  await expect(status(page)).toHaveText('Showing 1-6 of 6 recipes');
  await expect(cards(page)).toHaveCount(6);
  await expect(cards(page).first()).toContainText('20 min');
  await expect(region(page).getByRole('link', { name: /Lemon Garlic Sheet-Pan Salmon/i })).toHaveCount(0);
});

test('applied criteria and pages survive refresh and browser history', async ({ page }) => {
  await page.goto('/posts');
  await page.getByLabel('Category', { exact: true }).selectOption('meatless');
  await submit(page);
  await expect(status(page)).toHaveText('Showing 1-9 of 25 recipes');
  await nav(page).getByRole('link', { name: 'Page 2' }).click();
  await expect(status(page)).toHaveText('Showing 10-18 of 25 recipes');
  const second = await links(page);
  await page.reload();
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue('meatless');
  await expect(status(page)).toHaveText('Showing 10-18 of 25 recipes');
  expect(await links(page)).toEqual(second);
  await page.goBack();
  await expect(status(page)).toHaveText('Showing 1-9 of 25 recipes');
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue('meatless');
  await page.goForward();
  await expect(status(page)).toHaveText('Showing 10-18 of 25 recipes');
  expect(await links(page)).toEqual(second);
  await page.getByLabel('Category', { exact: true }).selectOption('seafood');
  await submit(page);
  await expect(status(page)).toHaveText('Showing 1-7 of 7 recipes');
  expect(new URL(page.url()).searchParams.has('page')).toBe(false);
  await page.goBack();
  await expect(status(page)).toHaveText('Showing 10-18 of 25 recipes');
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue('meatless');
});

test('invalid parameters recover and empty state can be cleared', async ({ page }) => {
  await page.goto('/posts?category=bad&sort=bad&maxMinutes=-2&page=2abc');
  await expect(status(page)).toHaveText('Showing 1-9 of 45 recipes');
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue('all');
  await page.goto('/posts?page=999');
  await expect(status(page)).toHaveText('Showing 37-45 of 45 recipes');
  await page.goto('/posts?category=seafood&maxMinutes=15');
  await expect(region(page).getByRole('heading', { name: 'No recipes found' })).toBeVisible();
  await expect(region(page).getByText('Try another search term or fewer filters.')).toBeVisible();
  await expect(nav(page)).toHaveCount(0);
  await page.getByRole('link', { name: 'Clear filters' }).click();
  await expect(status(page)).toHaveText('Showing 1-9 of 45 recipes');
  await expect(page.getByLabel('Cooking time')).toHaveValue('');
});

test('title sorting covers every recipe once across all pages', async ({ page }) => {
  await page.goto('/posts?sort=title');
  const titles = [];
  const hrefs = [];
  for (let number = 1; number <= 5; number++) {
    await expect(nav(page).getByLabel(`Page ${number}`, { exact: true })).toHaveAttribute('aria-current', 'page');
    titles.push(...await region(page).getByRole('heading', { level: 3 }).allTextContents());
    hrefs.push(...await links(page));
    if (number < 5) {
      await expect(nav(page).getByRole('link', { name: 'Next' })).toHaveAttribute('href', `/posts?sort=title&page=${number + 1}`);
      await nav(page).getByRole('link', { name: 'Next' }).click();
    }
  }
  expect(titles).toHaveLength(45);
  expect(new Set(hrefs).size).toBe(45);
  expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, 'en')));
  await expect(nav(page).getByRole('link', { name: 'Next' })).toHaveCount(0);
  await nav(page).getByRole('link', { name: 'Previous' }).click();
  await expect(status(page)).toHaveText('Showing 28-36 of 45 recipes');
});

test('clear filters and history restore every applied control', async ({ page }) => {
  const appliedUrl = '/posts?q=garlic&category=seafood&maxMinutes=30&sort=title';
  await page.goto(appliedUrl);
  const appliedStatus = await status(page).textContent();
  const appliedLinks = await links(page);
  expect(appliedLinks.length).toBeGreaterThan(0);
  await page.getByLabel('Search recipes').fill('unsubmitted draft');
  await page.getByLabel('Category', { exact: true }).selectOption('chicken');
  await page.getByLabel('Cooking time').selectOption('15');
  await page.getByLabel('Sort by').selectOption('quickest');
  await page.getByRole('link', { name: 'Clear filters' }).click();
  await expect(status(page)).toHaveText('Showing 1-9 of 45 recipes');
  await expect(page.getByLabel('Search recipes')).toHaveValue('');
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue('all');
  await expect(page.getByLabel('Cooking time')).toHaveValue('');
  await expect(page.getByLabel('Sort by')).toHaveValue('newest');
  await page.goBack();
  await expect(status(page)).toHaveText(appliedStatus);
  await expect(page.getByLabel('Search recipes')).toHaveValue('garlic');
  await expect(page.getByLabel('Category', { exact: true })).toHaveValue('seafood');
  await expect(page.getByLabel('Cooking time')).toHaveValue('30');
  await expect(page.getByLabel('Sort by')).toHaveValue('title');
  expect(await links(page)).toEqual(appliedLinks);
  await page.goForward();
  await expect(status(page)).toHaveText('Showing 1-9 of 45 recipes');
  await expect(page.getByLabel('Search recipes')).toHaveValue('');
});

test('mobile controls support keyboard submission without overflow or browser errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/posts');
  await expect(page.getByRole('search', { name: 'Recipe search' })).toBeVisible();
  await page.getByLabel('Search recipes').focus();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Category', { exact: true })).toBeFocused();
  await page.getByLabel('Category', { exact: true }).selectOption('seafood');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Cooking time')).toBeFocused();
  await page.getByLabel('Cooking time').selectOption('30');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Sort by')).toBeFocused();
  await page.getByLabel('Sort by').selectOption('title');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Find recipes' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(status(page)).toHaveText('Showing 1-6 of 6 recipes');
  const titles = await region(page).getByRole('heading', { level: 3 }).allTextContents();
  expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, 'en')));
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  expect(errors).toEqual([]);
});

test('search still submits a native GET without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto('/posts?page=2');
    await page.getByLabel('Search recipes').fill('cumin');
    await submit(page);
    await expect(status(page)).toHaveText('Showing 1-7 of 7 recipes');
    await expect(cards(page)).toHaveCount(7);
    expect(new URL(page.url()).searchParams.get('q')).toBe('cumin');
    expect(new URL(page.url()).searchParams.has('page')).toBe(false);
  } finally {
    await context.close();
  }
});
