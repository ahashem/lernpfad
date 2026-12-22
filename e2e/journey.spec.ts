import { expect, test } from '@playwright/test';
import { child, open } from './support.ts';

test('a ticked task is still ticked after a reload', async ({ page }) => {
  await open(page, [child(6)]);
  const first = page
    .getByRole('region', { name: 'Aufgaben für heute' })
    .getByRole('checkbox')
    .first();
  await page.getByRole('button', { name: /^Geschafft/ }).dblclick();
  await expect(first).toBeChecked();
  await page.reload();
  await expect(first).toBeChecked();
});

for (const steps of [1, 7, 13, 60])
  test(`the map shows ${steps} steps and 15 subjects on a small phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, [child(1, steps, 15)]);
    await expect(page.getByRole('group', { name: /^Lernpfad/ }).getByRole('button')).toHaveCount(
      steps,
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  });

test('a step opens on a phone as a sheet and gives the focus back', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page, [child(6)]);
  const stop = page.getByRole('button', { name: /^2\. Schritt 2/ });
  await stop.click();
  await expect(page.getByRole('dialog').getByText('Wie sicher bist du jetzt?')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(stop).toBeFocused();
});

test('a map with 60 steps is drawn again in under 50 ms', async ({ page }) => {
  await open(page, [child(6, 60)]);
  const stop = page.getByRole('button', { name: /^3\. Schritt 3/ });
  const ms = await stop.evaluate(async (el) => {
    const start = performance.now();
    (el as HTMLButtonElement).click();
    while (!el.hasAttribute('aria-current')) await Promise.resolve();
    return performance.now() - start;
  });
  expect(ms).toBeLessThan(50);
});

test('a child ticks the big task and rates it in the same card', async ({ page }) => {
  await open(page, [child(6)]);
  const card = page.getByRole('region', { name: 'Aufgaben für heute' }).getByRole('article');
  await card.getByRole('button', { name: /^Geschafft/ }).dblclick();
  await page.getByRole('button', { name: 'Weiter so!' }).click(); // the first badge
  await expect(card.getByRole('checkbox')).toBeChecked();
  await page.waitForTimeout(550); // two quick taps count as one
  await card.getByRole('button', { name: 'ganz gut' }).click();
  await expect(card.getByRole('button', { name: /^Geschafft/ })).toBeVisible();
});

test('tasks and path share the first screen of a laptop and of a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, [child(6)]);
  const next = page.getByRole('button', { name: /^1\. Schritt 1/ });
  await expect(next).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { name: 'Test 1' })).toBeInViewport();
});
