import { expect, test } from '@playwright/test';
import type { Backup } from '../src/db/backup.ts';
import { exportPath } from '../src/db/pathfile.ts';
import { APP, child, download, open, openSettings } from './support.ts';

test('saving, deleting and loading a backup brings everything back', async ({ page }) => {
  await open(page, [child(9)]);
  const plan = page.getByRole('region', { name: 'Aufgaben für heute' }).getByRole('checkbox');
  await page.getByRole('button', { name: /^Geschafft/ }).click();
  await expect(plan.first()).toBeChecked();
  const xp = page.getByText(/· \d+\sXP$/);
  const before = await xp.innerText();
  await openSettings(page);
  const text = await download(page, 'Sicherung speichern');

  await page.getByLabel(/Gib zur Bestätigung/).fill('Fuchs');
  await page.getByRole('button', { name: 'Profil löschen' }).click();
  await page.getByRole('button', { name: 'Ich habe eine Sicherung' }).click();
  await page
    .getByLabel('Datei auswählen')
    .setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await page.getByRole('button', { name: 'Jetzt laden' }).click();
  await expect(xp).toHaveText(before);
  await expect(plan.first()).toBeChecked();

  await openSettings(page);
  const again = JSON.parse(await download(page, 'Sicherung speichern')) as Backup;
  expect(again.profiles).toEqual((JSON.parse(text) as Backup).profiles);
});

test('taking a tick back and setting it again leaves one record', async ({ page }) => {
  await open(page, [child(9)]);
  const task = page
    .getByRole('region', { name: 'Aufgaben für heute' })
    .getByRole('checkbox')
    .first();
  for (const on of [true, false, true]) {
    await task.click();
    await expect(task).toBeChecked({ checked: on });
    await page.waitForTimeout(550); // two quick taps count as one
  }
  await openSettings(page);
  const { profiles } = JSON.parse(await download(page, 'Sicherung speichern')) as Backup;
  expect(profiles[0]!.ticks).toHaveLength(1);
});

test('a broken file changes nothing and says so', async ({ page }) => {
  await open(page, [child(9)]);
  await openSettings(page);
  await page.getByRole('button', { name: 'Sicherung laden' }).click();
  await page.getByLabel('Datei auswählen').setInputFiles({
    name: 'b.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      '{"format":"lernpfad-backup","version":1,"profiles":[{"profile":{"id":"p"}}]}',
    ),
  });
  await expect(page.getByRole('alert')).toHaveText(/beschädigt/);
  await page.goto(APP);
  await expect(page.getByRole('heading', { name: 'Test 1' })).toBeVisible();
});

test('without a database the app keeps running and says that nothing is saved', async ({
  page,
}) => {
  await page.addInitScript(() => {
    IDBObjectStore.prototype.put = IDBObjectStore.prototype.add = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await open(page, [child(9)]);
  const task = page
    .getByRole('region', { name: 'Aufgaben für heute' })
    .getByRole('checkbox')
    .first();
  await task.click();
  await expect(task).toBeChecked();
  await expect(page.getByRole('alert')).toHaveText('Fortschritt wird gerade nicht gespeichert.');
});

test('a year typed with two digits is refused and the message names the date', async ({ page }) => {
  const c = child(9);
  await open(page, [c]);
  await openSettings(page);
  await page.getByRole('button', { name: 'Pfad-Datei laden' }).click();
  const path = exportPath(c.goals[0]!, c.subjects[0]!, c.profile);
  await page.getByLabel('Datei auswählen').setInputFiles({
    name: 'p.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(path)),
  });
  await page.getByLabel('Termin').fill('0027-01-20');
  await page.getByRole('button', { name: 'Als neues Ziel anlegen' }).click();
  const dialog = page.getByRole('dialog', { name: 'Pfad-Datei laden' });
  // The dialog's own status: a screen reader hears nothing from outside an open dialog.
  await expect(dialog.getByRole('status').getByText(/prüfe das Datum/)).toBeAttached();
});
