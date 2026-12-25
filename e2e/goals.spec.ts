import { expect, test } from '@playwright/test';
import { goal, section, step, tick } from '../tests/unit/fixtures.ts';
import type { Backup } from '../src/db/backup.ts';
import { child, download, open, openFirstStep, openParents, openSettings } from './support.ts';

const MONDAY = '2026-12-21';

test('a test that is past is only called done when it was done', async ({ page }) => {
  const d = child(9),
    s = [section('A', [step('a', 1)])];
  d.goals.push(
    goal('t1', s, { title: 'Test 2', date: MONDAY }),
    goal('t2', s, { title: 'Test 3', date: MONDAY }),
    goal('p1', s, { title: 'Plakat', type: 'project', date: MONDAY }),
    goal('p2', s, { title: 'Vortrag', type: 'project', date: MONDAY }),
  );
  d.ticks = [tick('t2', 'a', 'at1'), tick('p2', 'a', 'at1')];
  await open(page, [d]);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  const chip = (name: string) =>
    page.getByRole('button', { name: new RegExp(`^${name}(?! bearbeiten)`) });
  await expect(chip('Plakat')).toContainText('noch offen');
  await page.getByText('Vorbei (3)').click();
  await expect(chip('Test 2')).toContainText('vorbei');
  await expect(chip('Test 3')).toContainText('geschafft');
  await expect(chip('Vortrag')).toContainText('geschafft');
});

test('homework opens and closes when its tasks are edited', async ({ page }) => {
  const d = child(9);
  d.goals = [
    goal('h', [section('A', [step('a', 1)])], { title: 'Blatt', type: 'homework', date: MONDAY }),
  ];
  await open(page, [d]);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  const chip = page.getByRole('button', { name: /^Blatt(?! bearbeiten)/ }),
    edit = page.getByRole('button', { name: 'Blatt bearbeiten' }),
    save = page.getByRole('button', { name: 'Speichern' });
  await chip.click(); // homework has no path: its row opens the tasks
  await page.getByRole('region', { name: 'Meine Aufgaben' }).getByRole('checkbox').click();
  await page.keyboard.press('Escape'); // closes the sheet on a phone
  await page.getByText('Vorbei (1)').click();
  await expect(chip).toContainText('geschafft');
  await edit.click();
  await page.getByRole('button', { name: 'Schritt hinzufügen' }).click();
  await page.getByRole('textbox', { name: 'Schritt', exact: true }).last().fill('Nummer 2');
  await save.click();
  await expect(chip).toContainText('noch offen');
  await edit.click();
  await page.getByRole('button', { name: 'Schritt: Nummer 2, Entfernen' }).click();
  await save.click();
  await page.getByText('Vorbei (1)').click();
  await expect(chip).toContainText('geschafft');
});

test('a routine that became weekly can be unticked', async ({ page }) => {
  const d = child(9);
  d.goals = [goal('r', [section('A', [step('a', 1)])], { type: 'routine', repeat: 'weekly' })];
  d.ticks = [tick('r', 'a', 'at1', MONDAY), tick('r', 'a', 'at1')];
  await open(page, [d]);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await page.getByRole('button', { name: /^Goal r(?! bearbeiten)/ }).click();
  await openFirstStep(page, 'Title a');
  const task = page.getByRole('region', { name: 'Meine Aufgaben' }).getByRole('checkbox');
  await expect(task).toBeChecked();
  await task.click();
  await expect(task).not.toBeChecked();
});

test('every goal is two taps away from Heute on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const d = child(5);
  for (let i = 2; i <= 12; i++)
    d.goals.push(goal(`t${i}`, [section('A', [step('a', 1)])], { title: `Test ${i}` }));
  await open(page, [d]);
  await expect(page.getByRole('heading', { name: 'Test 1' })).toBeVisible();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await expect(page.getByRole('heading', { name: 'Meine Ziele' })).toBeInViewport();
  await page.getByRole('button', { name: /^Test 2(?!\d)/ }).click();
  await expect(page.getByRole('heading', { name: 'Test 2' })).toBeInViewport();
  await page.getByRole('link', { name: 'Heute' }).click();
  await expect(page.getByRole('heading', { name: 'Test 1' })).toBeVisible();
});

test('a child enters the next test from Klasse 5 on, without parent mode', async ({ page }) => {
  await open(page, [child(5)]);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await page.getByRole('button', { name: 'Klassenarbeit eintragen' }).click();
  await page.getByLabel('Termin').fill('2027-01-12');
  await page.getByRole('button', { name: 'Eintragen', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Klassenarbeit Fach 1/ })).toBeVisible();
});

test('in Klasse 4 only a parent enters a test', async ({ page }) => {
  await open(page, [child(4)]);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await expect(page.getByRole('heading', { name: 'Meine Ziele' })).toBeVisible();
  await expect(page.getByRole('button', { name: /eintragen|Neues Ziel/ })).toHaveCount(0);
});

test('before anything is entered the day is never called free', async ({ page }) => {
  const d = child(1);
  d.goals = [];
  d.profile.tasksByWeekday = [0, 0, 0, 0, 0, 0, 0];
  await open(page, [d]);
  await expect(page.getByText('Heute frei')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Deine Woche' })).toBeVisible();
  // In Klasse 1 only homework is for the child alone.
  await expect(page.getByRole('button', { name: /mit Eltern$/ })).toHaveCount(2);
  await page.getByRole('button', { name: /^Eine Hausaufgabe/ }).click();
  await expect(page.getByLabel('Was ist zu tun?')).toBeVisible();
});

test('homework for a later day can be started today', async ({ page }) => {
  const d = child(6);
  d.goals = [];
  await open(page, [d]);
  const today = page.getByRole('region', { name: 'Aufgaben für heute' });
  await today.getByRole('button', { name: /^Eine Hausaufgabe/ }).click();
  await page.getByLabel('Was ist zu tun?').fill('Arbeitsblatt');
  await page.getByLabel('Bis wann?').fill('2026-12-25');
  await page.getByRole('button', { name: 'Eintragen' }).click();
  await expect(today).toContainText('„Arbeitsblatt“ hat noch Zeit bis Fr., 25. Dezember.');
  await today.getByRole('button', { name: 'Schon heute anfangen' }).click();
  await expect(today).toContainText('Fach 1, in 3 Tagen');
  await today.getByRole('button', { name: 'Geschafft: Arbeitsblatt' }).click();
  await expect(today.getByRole('heading', { name: 'Fertig für heute!' })).toBeVisible();
});

test('from Klasse 5 a child plans the week alone, up to two things a day', async ({
  page,
  isMobile,
}) => {
  await open(page, [child(6)]);
  const today = page.getByRole('region', { name: 'Aufgaben für heute' });
  const dialog = page.getByRole('dialog');
  // On a phone the button sits in the week's sheet.
  const openPlan = async () => {
    if (isMobile) await page.getByRole('button', { name: /^Diese Woche/ }).click();
    await page.getByRole('button', { name: /^(Etwas dazunehmen|Plan ändern)$/ }).click();
  };
  const add = async (what: string) => {
    await openPlan();
    await dialog.getByLabel('Oder in deinen Worten').fill(what);
    await dialog.getByRole('button', { name: 'Dienstag', exact: true }).click();
    await dialog.getByRole('button', { name: 'In meine Woche' }).click();
    await expect(dialog).toBeHidden();
  };
  await add('Flöte üben'); // the clock stands on a Tuesday
  await add('Vokabeln');
  await openPlan();
  await expect(dialog.getByRole('button', { name: 'Dienstag, schon voll' })).toBeDisabled();
  await page.keyboard.press('Escape');

  await today.getByRole('checkbox', { name: 'Flöte üben' }).click();
  await expect(today.getByRole('checkbox', { name: 'Flöte üben' })).toBeChecked();
  await page.reload();
  await expect(today.getByRole('checkbox', { name: 'Flöte üben' })).toBeChecked();

  // Taking one out frees its day, and taking that back keeps the tick.
  await openPlan();
  await dialog.getByRole('button', { name: 'Flöte üben: Herausnehmen' }).click();
  await expect(dialog.getByRole('button', { name: 'Dienstag', exact: true })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Flöte üben: Zurückholen' }).click();
  await dialog.getByRole('button', { name: 'Vokabeln: Herausnehmen' }).click();
  await page.keyboard.press('Escape');
  await expect(today.getByRole('checkbox', { name: 'Flöte üben' })).toBeChecked();
  await expect(today.getByRole('checkbox', { name: 'Vokabeln' })).toHaveCount(0);

  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await page.getByText('Vorbei (1)').click();
  await expect(page.getByRole('button', { name: /^Vokabeln Herausgenommen/ })).toBeVisible();
});

test('a routine without a subject can be changed and deleted', async ({ page }) => {
  const d = child(9),
    over = { type: 'routine', repeat: 'daily', title: 'Gebete', subjectId: undefined } as const;
  d.goals = [goal('r', [section('Gebete', [step('Fajr', 1)])], over)];
  await open(page, [d]);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await page.getByRole('button', { name: 'Gebete bearbeiten' }).click();
  await page.getByRole('textbox', { name: 'Titel' }).fill('Gebet');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await page.getByRole('button', { name: 'Gebet bearbeiten' }).click();
  await page.getByRole('button', { name: 'Löschen' }).click();
  await page
    .getByRole('dialog', { name: 'Löschen' })
    .getByRole('button', { name: 'Löschen' })
    .click();
  await expect(page.getByRole('button', { name: 'Gebet bearbeiten' })).toBeHidden();
});

test('a routine on chosen weekdays is listed only on those days', async ({ page }) => {
  await open(page, [child(9)]);
  await page.getByRole('link', { name: 'Meine Ziele' }).click();
  await openParents(page);
  await page.getByRole('button', { name: 'Neues Ziel' }).click();
  await page.getByRole('combobox', { name: 'Art', exact: true }).selectOption('routine');
  await page.getByLabel('Mittwoch').check(); // the clock stands on a Tuesday
  await page.getByRole('button', { name: 'Speichern' }).click();
  const today = page.getByRole('region', { name: 'Aufgaben für heute' });
  await page.getByRole('link', { name: 'Heute' }).click();
  await expect(today.getByText('Routinen')).toBeHidden();

  await page.clock.setFixedTime(new Date('2026-12-23T10:00:00+01:00'));
  await page.reload();
  await expect(today.getByRole('button', { name: /^Fach 1 0\// })).toBeVisible();

  await openSettings(page);
  const { profiles } = JSON.parse(await download(page, 'Sicherung speichern')) as Backup;
  expect(profiles[0]!.goals.at(-1)!.weekdays).toEqual([2]);
});

test('after a test the child is offered to go on every week, and may say not now', async ({
  page,
}) => {
  const d = child(6);
  d.goals[0]!.date = '2026-12-21';
  await open(page, [d]);
  const offer = page.getByRole('region', { name: 'Was möchtest du jede Woche weitermachen?' });
  await offer.getByRole('button', { name: /^10 Minuten wiederholen/ }).click();
  await offer.getByRole('button', { name: 'Weiter: Tage wählen' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Oder in deinen Worten')).toHaveValue('10 Minuten wiederholen');
  await page.keyboard.press('Escape');
  await offer.getByRole('button', { name: 'Jetzt nicht' }).click();
  await expect(offer).toBeHidden();
  await page.reload();
  await expect(page.getByRole('region', { name: 'Deine Woche' })).toBeVisible();
  await expect(offer).toBeHidden();
});
