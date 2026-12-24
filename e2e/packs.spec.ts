import { expect, test } from '@playwright/test';
import { APP, child, open, openParents, openSettings } from './support.ts';

/** The dev server, which runs with LERNPFAD_SHARE on. */
const DEV = 'http://localhost:5173/';

test('a parent finds the suggested topics in the settings and ticks them for a new test', async ({
  page,
}) => {
  const data = child(5);
  data.profile.region = 'DE-BE';
  data.subjects[0] = { ...data.subjects[0]!, key: 'ma', name: 'Mathe' };
  data.goals = [];
  await open(page, [data], DEV);
  await openSettings(page);
  await page.getByRole('link', { name: 'Pakete ansehen' }).click();
  await expect(page.getByRole('region', { name: 'Fundstücke' })).toBeVisible();
  await page.getByText('Mathe', { exact: true }).click();
  await page.getByRole('button', { name: 'Themen für eine Klassenarbeit wählen' }).click();
  await page.getByRole('checkbox', { name: 'Erste Schritte mit Brüchen' }).check();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByLabel('Welcher Test ist es?')).toContainText('Mathe');
});

test('a parent takes over part of a daily routine and the child finds it on Heute', async ({
  page,
  isMobile,
}) => {
  await open(page, [child(5)]);
  // A build without its switch holds no file of the Muslim pack.
  const file = await page.request.get(`${APP}packs/muslim.json`);
  expect(file.headers()['content-type']).not.toContain('json');
  await openParents(page);
  // On a phone the button sits in the week's sheet.
  if (isMobile) await page.getByRole('button', { name: /^Diese Woche/ }).click();
  await page.getByRole('button', { name: 'Etwas dazunehmen' }).click();
  await page.getByRole('link', { name: 'Fertige Routinen ansehen' }).click();
  const routines = page.getByRole('region', { name: 'Alltag' });
  await routines.getByText('Abend').click();
  await routines.getByRole('checkbox', { name: /^Handy/ }).uncheck();
  await routines.getByRole('button', { name: 'Montag' }).click();
  await routines.getByRole('button', { name: /übernehmen$/ }).click();
  await expect(routines.getByText('Läuft schon')).toBeVisible();
  await page.goto(`${APP}#/`);
  const today = page.getByRole('region', { name: 'Aufgaben für heute' });
  await expect(today.getByRole('button', { name: /^Abend/ })).toContainText('0/2');
});
