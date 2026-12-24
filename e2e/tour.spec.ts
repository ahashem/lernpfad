import { expect, test } from '@playwright/test';
import { APP, child, open } from './support.ts';

test('a child walks through the tour by keyboard and ends at the first task', async ({ page }) => {
  await open(page, [child(6)]);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await page.getByRole('button', { name: /^Profil wechseln/ }).click();
  await page.getByRole('button', { name: 'Rundgang zeigen' }).click();
  const tour = page.getByRole('dialog', { name: 'Rundgang' });
  await expect(tour).toContainText('Hallo Fuchs!');
  for (let stop = 1; stop < 6; stop++) {
    await expect(tour).toContainText(`${stop} von 6`);
    await page.keyboard.press('Enter');
  }
  await expect(tour).toContainText('Jetzt du!');
  await page.keyboard.press('Enter');
  await expect(tour).toBeHidden();
  await expect(page.getByRole('button', { name: /^Geschafft/ })).toBeFocused();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0);
});

test('a parent puts one habit into an empty plan and the tour ends at it', async ({ page }) => {
  await page.goto(APP);
  await page.getByRole('button', { name: 'Jetzt starten' }).click();
  await page.getByLabel(/^Spitzname/).fill('Mia');
  await page.getByLabel('Klasse').selectOption('1');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Weiter' }).click();
  await page.getByRole('button', { name: 'Später' }).click();
  await expect(page.getByRole('heading', { name: 'Was macht Mia heute zuerst?' })).toBeVisible();
  await page.getByRole('button', { name: /^Ranzen packen/ }).click();
  await page.getByRole('button', { name: 'Rundgang starten' }).click();
  const tour = page.getByRole('dialog', { name: 'Rundgang' });
  for (let stop = 1; stop < 4; stop++) {
    await expect(tour).toContainText(`${stop} von 4`);
    await page.keyboard.press('Enter');
  }
  await expect(tour).toContainText('Jetzt du!');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Geschafft: Ranzen packen' })).toBeFocused();
});

test('leaving the page with Back ends the tour', async ({ page }) => {
  await open(page, [child(6)]);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await page.getByRole('link', { name: 'Heute' }).click();
  await page.getByRole('button', { name: /^Profil wechseln/ }).click();
  await page.getByRole('button', { name: 'Rundgang zeigen' }).click();
  const tour = page.getByRole('dialog', { name: 'Rundgang' });
  await expect(tour).toBeVisible();
  await page.goBack();
  await expect(tour).toBeHidden();
  await page.goForward();
  await expect(page.getByRole('region', { name: 'Aufgaben für heute' })).toBeVisible();
  await expect(tour).toBeHidden();
});

test('a tour asked for during the handover starts at once', async ({ page }) => {
  await page.goto(APP);
  await page.getByRole('button', { name: 'Jetzt starten' }).click();
  await page.getByLabel(/^Spitzname/).fill('Mia');
  await page.getByLabel('Klasse').selectOption('2');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Weiter' }).click();
  await page.getByRole('button', { name: 'Los geht es' }).click();
  await page.getByRole('button', { name: /^Profil wechseln/ }).click();
  await page.getByRole('button', { name: 'Rundgang zeigen' }).click();
  await expect(page.getByRole('dialog', { name: 'Rundgang' })).toBeVisible();
});

test('from Klasse 7 the tour is offered once, and two notes follow', async ({ page }) => {
  await page.goto(APP);
  await page.getByRole('button', { name: 'Jetzt starten' }).click();
  await page.getByLabel(/^Spitzname/).fill('Maus');
  await page.getByLabel('Klasse').selectOption('9');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Weiter' }).click();
  await page.getByRole('button', { name: 'Los geht es' }).click();
  const start = page.getByRole('button', { name: 'Rundgang starten' });
  await expect(start).toBeVisible();
  await page.reload();
  await start.click();
  const tour = page.getByRole('dialog', { name: 'Rundgang' });
  await expect(tour).toContainText('1 von 5');
  await page.keyboard.press('Escape');
  await expect(tour).toBeHidden();
  await expect(start).toBeHidden();

  const note = page.getByRole('note');
  await page.getByRole('button', { name: /^Geschafft/ }).click();
  await expect(note).toContainText('Jedes Gesicht bringt gleich viele XP.');
  await page.waitForTimeout(550); // two quick taps count as one
  await page.getByRole('button', { name: 'ganz gut', exact: true }).click();
  await expect(note).toContainText('Morgen steht unter „Heute“ die nächste Aufgabe.');
  await page.getByRole('button', { name: 'Alles klar' }).click();
  await expect(note).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Fertig für heute!' })).toBeVisible();
  await expect(note).toHaveCount(0);
});
