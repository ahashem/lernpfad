import { expect, test, type Page } from '@playwright/test';
import { at, goal } from '../tests/unit/fixtures.ts';
import { APP, child, open, openSettings } from './support.ts';

/** Set up in July 2026 for the Klasse that began in August. */
const summerChild = (grade: number) => {
  const d = child(grade);
  d.profile.createdAt = at('2026-07-10');
  d.goals.push(goal('old', d.goals[0]!.sections, { title: 'Test ohne Termin' }));
  return d;
};
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const toToday = async (page: Page) => {
  await page.goto(`${APP}#/`); // without a reload, so that parent mode stays
  await expect(page.getByRole('region', { name: 'Aufgaben für heute' })).toBeVisible();
};

test('a parent starts the year, keeps the Klasse and undoes it', async ({ page }) => {
  await open(page, [summerChild(6)]);
  await button(page, 'Neues Schuljahr starten').click();
  await expect(page.getByRole('status')).toHaveText(/^Hol eine erwachsene Person dazu/);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await openSettings(page);
  await toToday(page);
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

  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await page.getByText('Frühere Schuljahre (1)').click();
  const old = page.getByRole('button', { name: /^Test ohne Termin(?! bearbeiten)/ });
  await expect(old).toContainText('Schuljahr 2025/26');
  const subjects = page.getByRole('group', { name: 'Fächer' });
  await expect(subjects.getByRole('button', { name: /^Fach/ })).toHaveCount(2);

  await page.getByRole('button', { name: /^Einstellungen/ }).click();
  await button(page, 'Start des Schuljahres rückgängig machen').click();
  await page.goto(`${APP}#/ziele`);
  await expect(old).toBeVisible();
  await expect(subjects.getByRole('button', { name: /^Fach/ })).toHaveCount(3);
});

test('a student without an edit gate starts the year with a weekly routine', async ({ page }) => {
  await open(page, [summerChild(9)]);
  await button(page, 'Neues Schuljahr starten').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Wöchentliche Routine anlegen').selectOption('Fach 2');
  await dialog.getByRole('button', { name: 'Schuljahr starten' }).click();
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await expect(page.getByRole('button', { name: /^Routine Fach 2(?! bearbeiten)/ })).toContainText(
    'jede Woche',
  );
});
