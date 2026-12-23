import { expect, test } from '@playwright/test';
import { child, open, openSettings } from './support.ts';

/** The dev server, which runs with LERNPFAD_PACKS and LERNPFAD_SHARE on. */
const APP = 'http://localhost:5173/';

test('a parent finds the official topics in the settings and ticks them for a new test', async ({
  page,
}) => {
  const data = child(5);
  data.profile.region = 'DE-BE';
  data.subjects[0] = { ...data.subjects[0]!, key: 'ma', name: 'Mathe' };
  data.goals = [];
  await open(page, [data], APP);
  await openSettings(page);
  await page.getByRole('link', { name: 'Pakete ansehen' }).click();
  await expect(page.getByRole('region', { name: 'Fundstücke' })).toBeVisible();
  await page.getByText('Mathe', { exact: true }).click();
  await page.getByRole('button', { name: 'Themen für eine Klassenarbeit wählen' }).click();
  await page.getByRole('checkbox', { name: 'Erste Schritte mit Brüchen' }).check();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByLabel('Welcher Test ist es?')).toContainText('Mathe');
});
