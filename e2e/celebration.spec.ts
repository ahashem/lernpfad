import { expect, test } from '@playwright/test';
import { child, open } from './support.ts';

test('one action shows one celebration, and "super" asks first', async ({ page }) => {
  await open(page, [child(6, 1)]); // one step: rating it super finishes step, section and goal at once
  await page.getByRole('button', { name: 'super', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Wirklich super?' })).toBeVisible();
  await page.getByRole('button', { name: 'Ja, ohne Hilfe' }).click();
  await expect(page.getByRole('heading', { name: 'Alles super!' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await page.getByRole('button', { name: 'Weiter so!' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
