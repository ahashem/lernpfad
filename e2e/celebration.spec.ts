import { expect, test } from '@playwright/test';
import { child, open, openFirstStep } from './support.ts';

test('one action shows one celebration, and "super" asks first', async ({ page }) => {
  await open(page, [child(6, 1)]); // one step: rating it super finishes step, section and goal at once
  await openFirstStep(page);
  await page.getByRole('button', { name: 'super', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Wirklich super?' })).toBeVisible();
  await page.getByRole('button', { name: 'Ja, ohne Hilfe' }).click();
  await expect(page.getByRole('heading', { name: 'Alles super!' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Wirklich super?' })).toHaveCount(0);
  const next = page.getByRole('button', { name: 'Weiter so!' });
  await expect(next).toHaveCount(1);
  await next.click();
  await expect(next).toHaveCount(0);
});

test('a tick and a better rating are named, and the child sets the week goal', async ({
  page,
  isMobile,
}) => {
  await open(page, [child(9)]);
  await openFirstStep(page);
  // The page's own region. An open step has a second one.
  const status = page.getByRole('status').last();
  await page.getByRole('region', { name: 'Meine Aufgaben' }).getByRole('checkbox').first().click();
  await expect(status).toContainText('+5 XP');
  const low = page.getByRole('button', { name: 'nicht so gut', exact: true });
  await low.click();
  await expect(low).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'ganz gut' }).click();
  await expect(status).toContainText('Von nicht so gut zu ganz gut');
  await page.keyboard.press('Escape'); // closes the sheet on a phone
  await page.getByRole('button', { name: /^Diese Woche/ }).click();
  // On a phone that opens the week, which holds the button for the goal.
  if (isMobile) await page.getByRole('button', { name: 'Wochenziel' }).click();
  await page.getByRole('button', { name: '6 Tage' }).click();
  await expect(page.getByRole('button', { name: /^Diese Woche 1 von 6 Lerntagen/ })).toBeVisible();
});
