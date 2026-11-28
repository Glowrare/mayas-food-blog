import test, { expect } from '@playwright/test';

test('archive is paginated and an article renders', async ({ page }) => {
  await page.goto('/posts');
  await expect(page.getByRole('heading', { name: 'All Posts' })).toBeVisible();

  await expect(
    page.getByRole('region', { name: 'Recipe results' }).getByRole('listitem'),
  ).toHaveCount(9);
  await expect(page.getByRole('status')).toHaveText(
    'Showing 1-9 of 45 recipes',
  );

  await page
    .getByLabel('Search recipes')
    .fill('Lemon Garlic Sheet-Pan Salmon');
  await page.getByRole('button', { name: 'Find recipes', exact: true }).click();
  await page
    .getByRole('region', { name: 'Recipe results' })
    .getByRole('link', { name: /Lemon Garlic Sheet-Pan Salmon/i })
    .click();

  await expect(page).toHaveURL(/\/posts\/lemon-garlic-sheet-pan-salmon$/);
  await expect(
    page.getByRole('heading', { name: /Lemon Garlic Sheet-Pan Salmon/i }),
  ).toBeVisible();
});
