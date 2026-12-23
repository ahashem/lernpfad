import { expect, test } from '@playwright/test';
import { child, open, openParents } from './support.ts';

/** The dev server, which runs with LERNPFAD_SHARE on. */
const APP = 'http://localhost:5173/';

test('a date entered by a child lands on the waiting test, and another test stays possible', async ({
  page,
}) => {
  const profile = child(5);
  const waiting = { ...profile.goals[0]!, date: null, locked: true };
  profile.goals = [
    { ...waiting, id: 'a', title: 'Brüche', expectedWeek: '2027-03-01' },
    { ...waiting, id: 'b', title: 'Winkel', expectedWeek: '2027-01-11' },
  ];
  await open(page, [profile], APP);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  const add = page.getByRole('button', { name: /eintragen$/ }),
    which = page.getByLabel('Welcher Test ist es?'),
    save = page.getByRole('button', { name: 'Eintragen', exact: true });
  await add.click();
  await page.getByLabel('Termin').fill('2027-01-13');
  await expect(which).toHaveValue('b');
  await save.click();
  await add.click();
  await page.getByLabel('Termin').fill('2027-02-02');
  await which.selectOption({ label: 'Ein anderer Test' });
  await save.click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await openParents(page);
  await expect(page.getByRole('button', { name: / bearbeiten$/ })).toHaveCount(3);
  await expect(page.getByText('etwa 1. März bis 5. März')).toBeVisible();
});
