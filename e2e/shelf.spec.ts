import { deflateSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { halfYear } from '../tests/unit/halfYear.ts';
import { child, open, openParents } from './support.ts';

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
