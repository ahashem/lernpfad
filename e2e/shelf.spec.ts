import { deflateSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { exportPath } from '../src/db/pathfile.ts';
import { data, goal, section, step } from '../tests/unit/fixtures.ts';
import { halfYear } from '../tests/unit/halfYear.ts';
import { backupFile, child, open, openParents } from './support.ts';

/** The dev server, which runs with LERNPFAD_SHARE on. */
const APP = 'http://localhost:5173/';
const linkTo = (version: number) =>
  `${APP}#/pack/${version}.${deflateSync(JSON.stringify(halfYear)).toString('base64url')}`;

test('an opened pack is found again, also after a reload', async ({ page }) => {
  await open(page, [child(5)], APP);
  await page.goto(linkTo(2));
  await expect(page.getByRole('alert')).toContainText('neueren Version');
  await page.goto(`${APP}#/fundstuecke`);
  await expect(page.getByText('Noch nichts da.')).toBeVisible();
  await page.goto(linkTo(1));
  await expect(page.getByText('Mathe: 2 Tests, 1 Routine')).toBeVisible();
  await page.goto(linkTo(1));
  await page.goto(APP);
  await openParents(page);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await page.getByRole('link', { name: 'Fundstücke' }).click();
  await page.reload();
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await page.getByRole('link', { name: `${halfYear.title} ansehen` }).click();
  await expect(page.getByText('Mathe: 2 Tests, 1 Routine')).toBeVisible();
  await page.getByRole('link', { name: 'Zurück zu den Fundstücken' }).click();
  await page.getByRole('button', { name: `${halfYear.title} entfernen` }).click();
  await expect(page.getByText('Noch nichts da.')).toBeVisible();
});

test('a pasted link, a pack file and an old path file open before a child is set up', async ({
  page,
}) => {
  await page.goto(APP);
  await page.getByRole('link', { name: 'Geteiltes Paket öffnen' }).click();
  await page.getByLabel('Link einfügen').fill(`Schau mal: ${linkTo(1)} Liebe Grüße`);
  await page.getByRole('button', { name: 'Öffnen', exact: true }).click();
  await expect(page.getByText('Mathe: 2 Tests, 1 Routine')).toBeVisible();

  const { profile, subjects } = data();
  const mine = goal('g', [section('Teil', [step('s1')])], { title: 'Mein Test' });
  const files = [
    { pack: { ...halfYear, title: 'Aus der Datei' }, shows: 'Mathe: 2 Tests, 1 Routine' },
    { pack: exportPath(mine, subjects[0]!, profile), shows: 'Mein Test' },
  ];
  for (const { pack, shows } of files) {
    await page.goto(`${APP}#/fundstuecke`);
    await page.getByLabel('Datei öffnen').setInputFiles({
      name: 'paket.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(pack)),
    });
    await expect(page.getByText(shows).first()).toBeVisible();
  }
  await page.goto(`${APP}#/fundstuecke`);
  await expect(page.getByRole('listitem')).toHaveCount(3);
  await page.getByLabel('Datei öffnen').setInputFiles(backupFile([]));
  await expect(page.getByRole('alert')).toContainText('passt nicht zu Tagesetappe');
  await expect(page.getByRole('listitem')).toHaveCount(3);
});

test('an adopted pack is marked and can be taken back', async ({ page }) => {
  await open(page, [child(5)], APP);
  await page.goto(linkTo(1));
  await expect(page.getByText('Mathe: 2 Tests, 1 Routine')).toBeVisible();
  await openParents(page);
  await page.getByRole('button', { name: /Tests und 5 Routinen übernehmen/ }).click();
  await expect(page).toHaveURL(`${APP}#/`);
  await page.goto(`${APP}#/fundstuecke`);
  await expect(page.getByText(/^Übernommen für /)).toBeVisible();
  await page.getByRole('button', { name: `${halfYear.title} entfernen` }).click();
  await expect(page.getByRole('dialog')).toContainText('nicht mehr zusammen zurücknehmen');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /rückgängig machen$/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Klassenarbeit 1: Große Zahlen');
  await openParents(page);
  await dialog.getByRole('button', { name: 'Rückgängig machen' }).click();
  await expect(page.getByText(/^Angesehen, /)).toBeVisible();
});
