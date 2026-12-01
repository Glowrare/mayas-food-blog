const { test, expect } = require('@playwright/test');
const { DatabaseSync } = require('node:sqlite');
const { resolve } = require('node:path');

test('newsletter signup, duplicate and recoverable failure', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const email = page.getByLabel('Email address', { exact: true });
  const consent = page.locator('#newsletter-consent');
  const button = page.getByRole('button', { name: 'Subscribe', exact: true });
  const status = page.locator('#newsletter-status');
  await expect(consent).not.toBeChecked();
  await email.fill('reader@example.com');
  await consent.check();
  const firstResponse = page.waitForResponse(response => response.url().endsWith('/api/newsletter/subscribe'));
  await button.click();
  const first = await firstResponse;
  expect(first.status()).toBe(200);
  expect(first.headers()['cache-control']).toBe('no-store');
  await expect(status).toContainText('signup request');
  await expect(email).toHaveValue('');
  await expect(consent).not.toBeChecked();

  const post = (data) => request.post('/api/newsletter/subscribe', { data });
  const duplicate = await post({ email: ' Reader@EXAMPLE.COM ', consent: true });
  expect(duplicate.status()).toBe(200);
  expect(await duplicate.json()).toEqual(await first.json());
  expect((await post({ email: 'broken', consent: true })).status()).toBe(422);
  expect(
    (await post({ email: 'another@example.org' })).status(),
  ).toBe(422);
  expect(
    (await post({ email: 'x'.repeat(5000), consent: true })).status(),
  ).toBe(413);
  await email.fill('blocked@example.com');
  await consent.check();
  const blockedResponse = page.waitForResponse(response => response.url().endsWith('/api/newsletter/subscribe'));
  await button.click();
  const blocked = await blockedResponse;
  expect(blocked.status()).toBe(429);
  expect(Number(blocked.headers()['retry-after'])).toBeGreaterThan(0);
  expect(blocked.headers()['cache-control']).toBe('no-store');
  await expect(page.locator('#newsletter-error')).toContainText(
    'Too many requests',
  );
  await expect(email).toHaveValue('blocked@example.com');
  await expect(consent).toBeChecked();
  await expect(button).toBeEnabled();
  const db = new DatabaseSync(resolve('test-temp/newsletter-browser.sqlite'), { readOnly: true });
  try {
    const rows = db.prepare('SELECT * FROM subscribers').all();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ email: 'reader@example.com', status: 'subscribed', consent_version: 'v1' });
    expect(rows[0].created_at).toBe(rows[0].consented_at);
  } finally { db.close(); }
});

test('native validation, keyboard submission, pending guard and network failure', async ({ page }) => {
  let attempts = 0;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  // Only transport failure is mocked; the preceding scenario uses real storage.
  await page.route('**/api/newsletter/subscribe', async route => {
    attempts++;
    await gate;
    await route.abort('failed');
  });
  await page.goto('/');
  const email = page.getByLabel('Email address', { exact: true });
  const consent = page.locator('#newsletter-consent');
  const form = page.locator('form').filter({ has: email });
  const button = form.getByRole('button');
  await expect(email).toHaveAttribute('maxlength', '254');
  await expect(page.locator('#newsletter-status')).toHaveAttribute('aria-live', 'polite');
  await expect(page.locator('#newsletter-error')).toHaveAttribute('aria-live', 'assertive');
  await button.click();
  await expect(email).toBeFocused();
  expect(attempts).toBe(0);
  await email.fill('keyboard@example.com');
  await email.press('Enter');
  await expect(consent).toBeFocused();
  expect(attempts).toBe(0);
  await page.keyboard.press('Space');
  await email.focus();
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(consent).toBeFocused();
  await email.press('Enter');
  await expect.poll(() => attempts).toBe(1);
  await expect(email).toBeDisabled();
  await expect(consent).toBeDisabled();
  await expect(button).toBeDisabled();
  await expect(button).toHaveText('Subscribing...');
  await form.evaluate(form => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  expect(attempts).toBe(1);
  release();
  await expect(page.locator('#newsletter-error')).toContainText('temporarily unavailable');
  await expect(email).toHaveValue('keyboard@example.com');
  await expect(consent).toBeChecked();
  await expect(button).toBeEnabled();
  await expect(email).toBeEnabled();
  await expect(consent).toBeEnabled();
  await expect(email).not.toHaveAttribute('aria-invalid');
  await expect(page.locator('#newsletter-status')).toHaveText('');

  // A further attempt proves the in-flight guard was released and clears the old error.
  await email.press('Enter');
  await expect.poll(() => attempts).toBe(2);
  await expect(page.locator('#newsletter-error')).toContainText('temporarily unavailable');
  await expect(email).toHaveValue('keyboard@example.com');
  await expect(consent).toBeChecked();
  await expect(button).toBeEnabled();
});
