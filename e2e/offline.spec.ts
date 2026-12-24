import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { APP, child, open, openSettings } from './support.ts';

test('works without a network and never asks another server', async ({ page, context }) => {
  const others: string[] = [];
  page.on('request', (r) => {
    if (!/^(blob|data):/.test(r.url()) && !r.url().startsWith(APP)) others.push(r.url());
  });
  await open(page, [child(9)]);
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: /^Geschafft/ }).click();
  await openSettings(page);
  await expect(page.getByRole('heading', { name: 'Einstellungen' })).toBeVisible();
  expect(others).toEqual([]);
});

for (const grade of [1, 9])
  test(`axe finds no serious issue in grade ${grade}`, async ({ page }) => {
    await open(page, [child(grade)]);
    const check = async () => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      const serious = violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''));
      expect(serious.map((v) => [v.id, v.nodes.map((n) => n.html)])).toEqual([]);
    };
    await check();
    await page.getByRole('button', { name: /Abzeichen geschafft/ }).click();
    await check();
    await page.keyboard.press('Escape');
    await openSettings(page);
    await check();
  });

test('keeps the suggested topics without a network', async ({ page, context }) => {
  const data = child(5);
  data.profile.region = 'DE-BE';
  await open(page, [data]);
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Aufgaben für heute' })).toBeVisible();
  await openSettings(page);
  await page.getByRole('link', { name: 'Pakete ansehen' }).click();
  await expect(page.getByText('Mathe', { exact: true })).toBeVisible();
});
