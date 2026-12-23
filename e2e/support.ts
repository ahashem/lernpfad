import { expect, type Page } from '@playwright/test';
import { STAGES, stageForGrade } from '../src/config/stages.ts';
import type { ProfileData } from '../src/domain/types.ts';
import { data, goal, section, step } from '../tests/unit/fixtures.ts';

/** In a folder, as on GitHub Pages. */
export const APP = 'http://localhost:4173/lernpfad/';
const NOW = new Date('2026-12-22T10:00:00+01:00');

/** A child of this grade with one test that has this many steps, in sections of up to five. */
export function child(grade: number, steps = 7, subjects = 3): ProfileData {
  const stage = stageForGrade(grade),
    base = data(),
    { skin, weekGoal, tasksPerDay, editGate, scaleId } = STAGES[stage];
  const all = Array.from({ length: steps }, (_, i) =>
    step(`s${i + 1}`, 2, { title: `Schritt ${i + 1}` }),
  );
  const sections = Array.from({ length: Math.ceil(steps / 5) }, (_, i) =>
    section(`Teil ${i + 1}`, all.slice(i * 5, i * 5 + 5)),
  );
  return {
    ...base,
    profile: {
      ...base.profile,
      createdAt: NOW.getTime(), // set up in the running school year
      grade,
      stage,
      skin,
      weekGoal,
      tasksPerDay,
      editGate,
      scaleId,
      motto: 'Mein Weg 1',
    },
    subjects: Array.from({ length: subjects }, (_, i) => ({
      ...base.subjects[0]!,
      id: `sub${i + 1}`,
      key: `x-${i + 1}`,
      name: `Fach ${i + 1}`,
      short: `Fach ${i + 1}`,
      order: i,
    })),
    goals: [goal('g', sections, { title: 'Test 1', date: '2027-01-20' })],
  };
}

export const backupFile = (profiles: ProfileData[]) => ({
  name: 'backup.json',
  mimeType: 'application/json',
  buffer: Buffer.from(
    JSON.stringify({ format: 'lernpfad-backup', version: 1, exportedAt: 0, profiles }),
  ),
});

export async function open(page: Page, profiles: ProfileData[], app = APP): Promise<void> {
  await page.clock.setFixedTime(NOW);
  await page.goto(app);
  await page.getByRole('button', { name: 'Ich habe eine Sicherung' }).click();
  await page.getByLabel('Datei auswählen').setInputFiles(backupFile(profiles));
  await page.getByRole('button', { name: 'Jetzt laden' }).click();
  await expect(page.getByRole('region', { name: 'Aufgaben für heute' })).toBeVisible();
}

/** A step opens as a sheet with a tap on its stop. */
export async function openFirstStep(page: Page, title = 'Schritt 1'): Promise<void> {
  await page.getByRole('button', { name: new RegExp(`^1\\. ${title}`) }).click();
}

/** Grades with an edit gate open the parent mode by holding the button. */
export async function openParents(page: Page): Promise<void> {
  const gate = page.getByRole('button', { name: /^Eltern/ });
  if (await gate.isVisible()) {
    await gate.focus();
    await page.keyboard.down('Enter');
    // Held until the app reacts: a fixed wait lets go too early when the page is busy.
    await expect(page.getByRole('button', { name: /^Eltern\./ })).toHaveCount(0);
    await page.keyboard.up('Enter');
  }
}

export async function openSettings(page: Page): Promise<void> {
  await openParents(page);
  await page.getByRole('button', { name: /^Einstellungen/ }).click();
}

export async function download(page: Page, button: string): Promise<string> {
  const file = page.waitForEvent('download');
  await page.getByRole('button', { name: button, exact: true }).click();
  const chunks: Buffer[] = [];
  for await (const chunk of await (await file).createReadStream()) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString();
}
