import { expect, test } from '@playwright/test';
import type { Backup } from '../src/db/backup.ts';
import { backupFile, child, download, open, openSettings } from './support.ts';

test.use({ hasTouch: true });

test('a tap on the scrim closes the dialog and presses nothing under it', async ({ page }) => {
  await open(page, [child(9)]);
  const button = page.getByRole('button', { name: /^Profil wechseln/ }),
    dialog = page.getByRole('dialog');
  const { x, y } = (await button.boundingBox())!;
  await button.click();
  await dialog.getByRole('heading').hover();
  await page.mouse.down();
  await page.mouse.move(x + 5, y + 5);
  await page.mouse.up();
  await expect(dialog).toBeVisible();
  await page.touchscreen.tap(x + 5, y + 5);
  await expect(button).toBeFocused();
  await expect(dialog).toHaveCount(0);
});

test('a file picker that is closed without a choice leaves the dialog open', async ({ page }) => {
  await open(page, [child(9)]);
  await openSettings(page);
  await page.getByRole('button', { name: 'Sicherung laden' }).click();
  await page.getByLabel('Datei auswählen').dispatchEvent('cancel', { bubbles: true });
  await expect(page.getByRole('dialog', { name: 'Sicherung laden' })).toBeVisible();
});

test('an edited goal is only discarded after asking, and saved before it is shared', async ({
  page,
}) => {
  await open(page, [child(9)]);
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  const editor = page.getByRole('dialog', { name: 'Ziel bearbeiten' }),
    ask = page.getByRole('dialog', { name: 'Änderungen verwerfen?' }),
    title = editor.getByRole('textbox', { name: 'Schritt', exact: true }).first();
  await title.fill('Neuer Name');
  await expect(editor.getByRole('button', { name: 'Als Pfad-Datei teilen' })).toBeDisabled();
  await expect(editor.getByRole('button', { name: 'Als geschafft ablegen' })).toBeDisabled();
  // On a repeated Escape the browser closes a dialog without letting the page prevent it.
  for (let i = 0; i < 5; i++) await page.keyboard.press('Escape');
  await ask.getByRole('button', { name: 'Weiter bearbeiten' }).click();
  await expect(title).toBeVisible();
  await expect(title).toHaveValue('Neuer Name');
  await editor.getByRole('button', { name: 'Abbrechen' }).click();
  await ask.getByRole('button', { name: 'Verwerfen' }).click();
  await expect(editor).toBeHidden();
  await expect(page.getByRole('button', { name: /^1\. Schritt 1/ })).toBeVisible();
});

test('a tap beside the dialog keeps typed homework', async ({ page }) => {
  await open(page, [child(9)]);
  await page.getByRole('button', { name: 'Hausaufgabe' }).click();
  const text = page.getByLabel('Was ist zu tun?');
  await text.fill('Arbeitsblatt');
  await page.mouse.click(5, 5);
  await expect(text).toHaveValue('Arbeitsblatt');
});

test('a double click saves homework, a path and a copied profile only once', async ({ page }) => {
  await open(page, [child(9)]);
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Hausaufgabe' }).click();
  await page.getByLabel('Was ist zu tun?').fill('Arbeitsblatt');
  await page.getByRole('button', { name: 'Eintragen' }).dblclick();
  await expect(dialog).toHaveCount(0);

  await page.getByRole('button', { name: 'Bearbeiten' }).first().click();
  const path = await download(page, 'Als Pfad-Datei teilen');
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await openSettings(page);
  await page.getByRole('button', { name: 'Pfad-Datei laden' }).click();
  await page
    .getByLabel('Datei auswählen')
    .setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(path) });
  await page.getByRole('button', { name: 'Als neues Ziel anlegen' }).dblclick();
  await expect(dialog).toHaveCount(0);
  const { profiles } = JSON.parse(await download(page, 'Sicherung speichern')) as Backup;
  expect(profiles[0]!.goals).toHaveLength(3);

  await page.getByRole('button', { name: 'Sicherung laden' }).click();
  await page.getByLabel('Datei auswählen').setInputFiles(backupFile(profiles));
  await page.getByRole('radio', { name: 'Als Kopie hinzufügen' }).click();
  await page.getByRole('button', { name: 'Jetzt laden' }).dblclick();
  await expect(dialog).toHaveCount(0);
  await openSettings(page);
  const all = JSON.parse(await download(page, 'Sicherung für alle Kinder')) as Backup;
  expect(all.profiles).toHaveLength(2);
});
