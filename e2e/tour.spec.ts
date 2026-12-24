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

test('from Klasse 7 the tour is offered and starts only on request', async ({ page }) => {
  await page.goto(APP);
  await page.getByRole('button', { name: 'Jetzt starten' }).click();
  await page.getByLabel(/^Spitzname/).fill('Maus');
  await page.getByLabel('Klasse').selectOption('9');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Weiter' }).click();
  await page.getByRole('button', { name: 'Später' }).click();
  await page.getByRole('button', { name: 'Rundgang starten' }).click();
  const tour = page.getByRole('dialog', { name: 'Rundgang' });
  await expect(tour).toContainText('Deine Woche');
  await page.keyboard.press('Escape');
  await expect(tour).toBeHidden();
  await expect(page.getByRole('button', { name: 'Rundgang starten' })).toBeHidden();
});
