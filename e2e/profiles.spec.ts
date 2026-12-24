import { expect, test } from '@playwright/test';
import { APP, child, open, openSettings } from './support.ts';

test('a new child is set up in four steps, grade 1 with a habit first', async ({ page }) => {
  await page.goto(APP);
  await page.getByRole('button', { name: 'Jetzt starten' }).click();
  await page.getByLabel(/^Spitzname/).fill('Maus');
  await page.getByLabel('Klasse').selectOption('1');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByRole('radio', { name: 'Routine' })).toBeChecked();
  await page.getByRole('button', { name: 'Los geht es' }).click();
  // The parent gives the device to the child, which also closes parent mode.
  await expect(page.getByRole('main')).toContainText('Danach steht bereit10 Minuten lesen');
  await page.getByRole('button', { name: 'Ohne Rundgang weitergeben' }).click();
  await expect(page.getByRole('button', { name: 'Einstellungen' })).toBeHidden();
  await expect(page.getByRole('region', { name: 'Deine Woche' })).toBeVisible();

  const today = page.getByRole('region', { name: 'Aufgaben für heute' });
  await expect(today).toContainText('2 kleine Aufgaben');
  await today.getByRole('button', { name: 'Geschafft: 10 Minuten lesen' }).click();
  await expect(today.getByRole('button', { name: 'Geschafft: Ranzen packen' })).toBeVisible();
  await expect(today).toContainText('Deutsch 1/2');
});

test('only a family without data sees the introduction', async ({ page }) => {
  await page.goto(APP);
  const intro = page.getByRole('heading', { name: 'Mit kleinen Schritten zum nächsten Test' });
  await expect(intro).toBeVisible();
  await open(page, [child(6)]);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Aufgaben für heute' })).toBeVisible();
  await expect(intro).toHaveCount(0);
});

test('onboarding keeps a typed subject and the chosen one, and the grade can be corrected', async ({
  page,
}) => {
  await page.goto(APP);
  await page.getByRole('button', { name: 'Jetzt starten' }).click();
  await page.getByLabel(/^Spitzname/).fill('Maus');
  const next = page.getByRole('button', { name: 'Weiter' }),
    subject = page.getByRole('combobox', { name: 'Fach' });
  await next.click();
  await next.click();
  await page.getByLabel('Eigenes Fach').fill('Astronomie');
  await next.click();
  await subject.selectOption('Astronomie');
  await page.getByRole('button', { name: 'Zurück' }).click();
  await page.getByRole('button', { name: 'Deutsch', exact: true }).click();
  await next.click();
  await expect(subject).toHaveValue('Astronomie');
  await page.getByRole('button', { name: 'Los geht es' }).click();
  await page.getByRole('button', { name: 'Ohne Rundgang weitergeben' }).click();
  await expect(page.getByRole('heading', { name: /Astronomie/ }).first()).toBeVisible();

  await openSettings(page);
  await page.getByRole('combobox', { name: 'Klasse' }).selectOption('2');
  await expect(page.getByRole('combobox', { name: 'Stufe' })).toHaveValue('S1');
});

test('a lower grade does not lock out the person who corrects it', async ({ page }) => {
  await open(page, [child(9)]);
  await openSettings(page);
  await page.getByRole('combobox', { name: 'Klasse' }).selectOption('2');
  await expect(page.getByRole('combobox', { name: 'Stufe' })).toHaveValue('S1');
});

test('two children never share data', async ({ page }) => {
  const a = child(9),
    b = child(9);
  b.profile = { ...b.profile, id: 'p2', nickname: 'Eule', createdAt: 1 };
  b.subjects = b.subjects.map((s) => ({ ...s, id: `b-${s.id}`, profileId: 'p2' }));
  b.goals = b.goals.map((g) => ({ ...g, id: 'g2', profileId: 'p2', subjectId: 'b-sub1' }));
  await open(page, [a, b]);
  const done = page
    .getByRole('region', { name: 'Aufgaben für heute' })
    .getByRole('checkbox', { checked: true });
  await page.getByRole('button', { name: /^Geschafft/ }).click();
  await expect(done).toHaveCount(1);
  for (const [name, count] of [
    ['Eule', 0],
    ['Fuchs', 1],
  ] as const) {
    await page.getByRole('button', { name: /^Profil wechseln/ }).click();
    await page.getByRole('dialog').getByRole('button', { name }).click();
    await expect(
      page.getByRole('button', { name: `Profil wechseln, jetzt ${name}` }),
    ).toBeVisible();
    await expect(done).toHaveCount(count);
  }
});

test('renaming a step by hand or by pasting keeps its progress', async ({ page }) => {
  await open(page, [child(9)]);
  await page.getByRole('button', { name: /^Geschafft/ }).click();
  // As below: a click during the redraw after the tick can miss its button.
  await expect(page.getByRole('region', { name: 'Wie sicher bist du jetzt?' })).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('textbox', { name: 'Schritt', exact: true }).first().fill('Neuer Name');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(
    page.getByRole('button', { name: /^1\. Neuer Name.*1 von 2 erledigt/ }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Einfügen' }).click();
  const list = page.getByLabel('Checkliste als Text');
  await list.fill((await list.inputValue()).replace('Neuer Name', 'Noch ein Name'));
  await expect(
    page.getByText('7 Schritte behalten ihren Fortschritt, 0 neu, 0 entfallen'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(
    page.getByRole('button', { name: /^1\. Noch ein Name.*1 von 2 erledigt/ }),
  ).toBeVisible();
});

test('a pasted chat message replaces the template and gives tasks for today', async ({ page }) => {
  const fresh = child(9);
  fresh.goals[0]!.placeholder = true;
  await open(page, [fresh]);
  const today = page.getByRole('region', { name: 'Aufgaben für heute' });
  await today.getByRole('button', { name: /^Geschafft/ }).click();
  // Wait for the tick to be saved and drawn, so that the next click does not race the redraw.
  await expect(today.getByRole('region', { name: 'Wie sicher bist du jetzt?' })).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Text einfügen' }).click();
  await page
    .getByLabel('Checkliste als Text')
    .fill('Hallo zusammen,\nThemen: Brüche kürzen S. 48, Winkel messen\nTaschenrechner mitbringen');
  await expect(page.getByRole('region', { name: 'Nicht als Schritt erkannt' })).toContainText(
    'Hallo zusammen,',
  );
  await page
    .getByRole('button', { name: 'Als Schritt übernehmen: Taschenrechner mitbringen' })
    .click();
  await page.getByRole('button', { name: 'Liste', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Schritt', exact: true })).toHaveCount(3);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(
    page.getByRole('button', { name: /^1\. Brüche kürzen.*0 von 1 erledigt/ }),
  ).toBeVisible();
  await expect(today).toContainText('S. 48');
});

test('a day without tasks is a free day, and homework is added without parent mode', async ({
  page,
}) => {
  const free = child(6);
  free.profile.tasksByWeekday = [3, 0, 3, 3, 3, 0, 0];
  await open(page, [free]);
  await expect(page.getByRole('heading', { name: 'Heute frei' })).toBeVisible();
  await page.getByRole('button', { name: 'Hausaufgabe' }).click();
  await page.getByLabel('Was ist zu tun?').fill('Arbeitsblatt');
  await page.getByRole('button', { name: 'Eintragen' }).click();
  await expect(page.getByRole('heading', { name: 'Arbeitsblatt' }).first()).toBeVisible();
});

test('homework for tomorrow joins the plan of a day that is already finished', async ({ page }) => {
  await open(page, [child(1)]);
  const today = page.getByRole('region', { name: 'Aufgaben für heute' });
  await today.getByRole('button', { name: /^Geschafft/ }).click();
  await page.getByRole('button', { name: 'Weiter so!' }).click();
  await expect(today.getByRole('heading', { name: 'Fertig für heute!' })).toBeVisible();
  await page.waitForTimeout(550); // two quick taps count as one
  await today.getByRole('button', { name: 'Später' }).click();
  await expect(today).toContainText('1 Aufgabe geschafft');
  await page.getByRole('button', { name: 'Hausaufgabe' }).click();
  await page.getByLabel('Was ist zu tun?').fill('Arbeitsblatt');
  await page.getByRole('button', { name: 'Eintragen' }).click();
  await expect(today.getByRole('button', { name: /^Geschafft/ })).toBeVisible();
  await expect(today.getByRole('heading', { name: 'Fertig für heute!' })).toBeHidden();
});

test('a wrong tick is taken back on the finished day', async ({ page }) => {
  await open(page, [child(1)]);
  const today = page.getByRole('region', { name: 'Aufgaben für heute' });
  await today.getByRole('button', { name: /^Geschafft/ }).click();
  await page.getByRole('button', { name: 'Weiter so!' }).click();
  await page.waitForTimeout(550); // two quick taps count as one
  await today.getByRole('button', { name: 'Später' }).click();
  await today.getByText('1 Aufgabe geschafft').click();
  await today.getByRole('checkbox', { checked: true }).click();
  await expect(today.getByRole('button', { name: /^Geschafft/ })).toBeVisible();
  await expect(today.getByRole('heading', { name: 'Fertig für heute!' })).toBeHidden();
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true });

  // A tap leaves the field and clicks before the page is drawn again, unlike a mouse click.
  test('a tap right after typing keeps what was typed', async ({ page }) => {
    await open(page, [child(9)]);
    await openSettings(page);
    await page.locator('summary', { hasText: 'Fach 1' }).tap();
    const name = page.getByRole('textbox', { name: 'Name', exact: true }).first(),
      red = page.getByRole('button', { name: 'Rot', exact: true }).first();
    await name.fill('Latein');
    await red.tap();
    const minutes = page.getByRole('spinbutton', { name: 'Minuten pro Aufgabe' }),
      spacing = page.getByRole('checkbox', { name: 'Mehr Abstand im Text' });
    await minutes.fill('25');
    await spacing.tap();
    await expect(spacing).toBeChecked();
    await page.goto(APP);
    await openSettings(page);
    await expect(page.locator('summary', { hasText: 'Latein' })).toBeVisible();
    await expect(minutes).toHaveValue('25');
  });
});

test('an instruction stays on the screen until the next action', async ({ page }) => {
  await open(page, [child(5)]);
  await page.getByRole('button', { name: /^Eltern/ }).click();
  const hint = page.getByRole('status').getByText('Für Erwachsene: kurz gedrückt halten.');
  // Longer than a short message lives.
  await page.waitForTimeout(2500);
  await expect(hint).toBeAttached();
  await page.getByRole('heading', { name: 'Heute' }).click();
  await expect(hint).toHaveCount(0);
});
