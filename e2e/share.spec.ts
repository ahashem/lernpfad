import { expect, test } from '@playwright/test';
import { checkPack, linkCode, packLink, readPack } from '../src/db/pack.ts';
import { halfYear } from '../tests/unit/halfYear.ts';
import { child, open, openParents } from './support.ts';

/** The dev server, which runs with LERNPFAD_SHARE on. */
const APP = 'http://localhost:5173/';

test('a goal shared as a link becomes another goal after a grown-up takes it', async ({ page }) => {
  await open(page, [child(5)], APP);
  await openParents(page);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await page.getByRole('button', { name: 'Test 1 bearbeiten' }).click();
  await page.getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Als Datei teilen' })).toBeEnabled();
  const link = await page.getByRole('textbox', { name: 'Link', exact: true }).inputValue();
  // Another browser has to make the same link, or it could not open this one.
  expect(link).toBe(await packLink(await readPack(linkCode(link)!), APP));
  await page.goto(link);
  await page.reload(); // closes the parent mode, as on another device
  await expect(page.getByText('Schritt 7', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Übernehmen' })).toBeHidden();
  await openParents(page);
  await page.getByLabel('Termin').fill('2027-01-12');
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await expect(page.getByRole('button', { name: 'Test 1 bearbeiten' })).toHaveCount(2);
});

test('a shared half year shows every step and is taken over after a grown-up confirms', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, [child(5)], APP);
  await page.goto(await packLink(checkPack(halfYear), APP));
  await page.getByText('Mathe: 2 Tests, 1 Routine').click();
  await page.getByText('Klassenarbeit 1: Große Zahlen').click();
  await expect(page.getByText('Große Zahlen erklären', { exact: true })).toBeVisible();
  await expect(page.getByText('Große Zahlen: in eigenen Worten')).toBeVisible();
  await expect(page.getByRole('button', { name: 'übernehmen' })).toBeHidden();
  await openParents(page);
  await page.getByText('Mathe: 2 Tests, 1 Routine').click();
  await expect(page.getByRole('group', { name: '3-mal pro Woche: Di, Do, Fr' })).toBeVisible();
  await page.getByRole('button', { name: '27 Tests und 5 Routinen übernehmen' }).click();
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await expect(page.getByText('Klassenarbeit 1: Große Zahlen')).toBeVisible();
});

test('a parent shares a pack without the routine that was left unticked', async ({ page }) => {
  const mia = child(5);
  const [test1] = mia.goals;
  mia.goals.push({ ...test1!, id: 'r', type: 'routine', repeat: 'daily', title: 'Privates' });
  await open(page, [mia], APP);
  await openParents(page);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await page.getByRole('button', { name: 'Paket teilen' }).click();
  const link = await page.getByRole('textbox', { name: 'Link', exact: true }).inputValue();
  await page.goto(link);
  await expect(page.getByText('Test 1', { exact: true })).toBeVisible();
  await expect(page.getByText('Privates')).toHaveCount(0);
});
