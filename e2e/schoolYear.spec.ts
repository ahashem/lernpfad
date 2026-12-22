import { expect, test, type Page } from '@playwright/test';
import { at, goal } from '../tests/unit/fixtures.ts';
import { child, open, openSettings } from './support.ts';

// The button is hidden in the build until the topics are released with it.
const DEV = 'http://localhost:5173/';
/** Set up in July 2026 for the Klasse that began in August. */
const summerChild = (grade: number) => {
  const d = child(grade);
  d.profile.createdAt = at('2026-07-10');
  d.goals = [d.goals[0]!, goal('old', d.goals[0]!.sections, { title: 'Test ohne Termin' })];
  return d;
};
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('a parent starts the year, keeps the Klasse and undoes it', async ({ page }) => {
  await open(page, [summerChild(6)], DEV);
  await button(page, 'Neues Schuljahr starten').click();
  await expect(page.getByRole('status')).toHaveText(/^Hol eine erwachsene Person dazu/);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await openSettings(page);
  await page.getByRole('link', { name: 'Zurück zum Pfad' }).click();
  await button(page, 'Neues Schuljahr starten').click();
  const dialog = page.getByRole('dialog', { name: 'Schuljahr 2026/27 starten' });
  await expect(dialog.getByRole('radio', { name: 'Klasse 7' })).toBeChecked();
  await expect(dialog.getByText(/^Aussehen: /)).toBeVisible();
  await dialog.getByRole('radio', { name: 'Klasse 6 behalten' }).click();
  await expect(dialog.getByText(/^Aussehen: /)).toHaveCount(0);
  await expect(dialog.getByRole('listitem')).toHaveText(['Test ohne Termin']);
  await dialog.getByRole('button', { name: 'Fach 3' }).click();
  await dialog.getByRole('button', { name: 'Schuljahr starten' }).click();

  await expect(button(page, 'Neues Schuljahr starten')).toHaveCount(0);
  const goals = page.getByRole('group', { name: 'Ziele' });
  await expect(goals.getByRole('button', { name: 'Test 1' })).toBeVisible();
  await goals.getByRole('button', { name: 'Frühere Schuljahre (1)' }).click();
  await expect(goals.getByRole('button', { name: 'Test ohne Termin' })).toContainText(
    'Schuljahr 2025/26',
  );
  const subjects = page.getByRole('navigation', { name: 'Fächer' });
  await expect(subjects.getByRole('button', { name: /^Fach/ })).toHaveCount(2);

  await button(page, 'Einstellungen').click();
  await button(page, 'Start des Schuljahres rückgängig machen').click();
  await page.getByRole('link', { name: 'Zurück zum Pfad' }).click();
  await expect(goals.getByRole('button', { name: 'Test ohne Termin' })).toBeVisible();
  await expect(subjects.getByRole('button', { name: /^Fach/ })).toHaveCount(3);
});

test('a student without an edit gate starts the year with a weekly routine', async ({ page }) => {
  await open(page, [summerChild(9)], DEV);
  await button(page, 'Neues Schuljahr starten').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Wöchentliche Routine anlegen').selectOption('Fach 2');
  await dialog.getByRole('button', { name: 'Schuljahr starten' }).click();
  await page.getByRole('button', { name: 'Routinen (1)' }).click();
  await expect(page.getByRole('button', { name: /^Routine Fach 2/ })).toContainText('jede Woche');
});
