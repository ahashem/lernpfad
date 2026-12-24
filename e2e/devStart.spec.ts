import { expect, test } from '@playwright/test';
import { APP, child, open } from './support.ts';

const HALF_YEAR = 'Klasse 5 Gymnasium, erstes Halbjahr';

test('a developer starts with a child that has a pack, and removes it again', async ({ page }) => {
  await page.goto('http://localhost:5173/#/dev/start');
  await page.getByRole('button', { name: HALF_YEAR }).click();
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await expect(page.getByRole('button', { name: /^Vokabeltest 1(?! bearbeiten)/ })).toHaveCount(2);

  await page.goto('http://localhost:5173/#/dev/start');
  await page.getByRole('button', { name: 'Testkinder löschen' }).click();
  await expect(page.getByRole('button', { name: 'Ich habe eine Sicherung' })).toBeVisible();
});

test('a child who is not a test child is never deleted', async ({ page }) => {
  await open(page, [child(5)], 'http://localhost:5173/');
  await page.goto('http://localhost:5173/#/dev/start');
  await page.getByRole('button', { name: HALF_YEAR }).click();
  await expect(page.getByRole('link', { name: 'Meine Ziele' })).toBeVisible();
  await page.goto('http://localhost:5173/#/dev/start');
  await page.getByRole('button', { name: 'Testkinder löschen' }).click();
  await expect(page.getByRole('region', { name: 'Aufgaben für heute' })).toBeVisible();
  await page.goto('http://localhost:5173/#/dev/start');
  await expect(page.getByText(`Jetzt hier: 🦊 ${child(5).profile.nickname}.`)).toBeVisible();
});

test('the built app has no page for test children', async ({ page }) => {
  await page.goto(`${APP}#/dev/start`);
  await expect(page.getByRole('button', { name: 'Ich habe eine Sicherung' })).toBeVisible();
  await expect(page.getByRole('button', { name: HALF_YEAR })).toHaveCount(0);
});
