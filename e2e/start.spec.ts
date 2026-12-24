import { expect, test } from '@playwright/test';
import { APP, child, open } from './support.ts';

// The service worker would answer for the app's script, which these tests hold back.
test.use({ serviceWorkers: 'block' });
const SCRIPT = '**/assets/index-*.js';

test('a new family sees the start page before the app has loaded', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((ok) => (release = ok));
  await page.route(SCRIPT, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(APP, { waitUntil: 'commit' });
  const title = page.getByRole('heading', { level: 1 }),
    start = page.getByRole('button', { name: 'Jetzt starten' });
  await expect(title).toBeVisible();
  await expect(start).toBeDisabled();
  release();
  await expect(start).toBeEnabled();
  await expect(title).toHaveCount(1);
});

test('a family with a child never sees the start page for new ones', async ({ page }) => {
  await open(page, [child(9)]);
  await page.route(SCRIPT, (route) => route.abort());
  await page.reload();
  await expect(page.locator('#start')).toBeHidden();
  await expect(page.locator('#start')).toBeAttached();
});
