import { expect, test } from '@playwright/test';
import { child, open, openParents } from './support.ts';

/** The dev server, which runs with LERNPFAD_SHARE on. */
const APP = 'http://localhost:5173/';

test('a goal shared as a link becomes another goal after a grown-up takes it', async ({ page }) => {
  await open(page, [child(5)], APP);
  await openParents(page);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await page.getByRole('button', { name: 'Test 1 bearbeiten' }).click();
  await page.getByRole('button', { name: 'Als Link teilen' }).click();
  const link = await page.getByRole('textbox', { name: 'Link', exact: true }).inputValue();
  await page.goto(link);
  await page.reload(); // closes the parent mode, as on another device
  await expect(page.getByText('Schritt 7', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Übernehmen' })).toBeHidden();
  await openParents(page);
  await page.getByLabel('Termin').fill('2027-01-12');
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await expect(page.getByRole('button', { name: 'Test 1 bearbeiten' })).toHaveCount(2);
});
