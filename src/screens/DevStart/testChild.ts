import { SUGGESTIONS } from '../../config/subjects.ts';
import { adoptPack } from '../../db/adopt.ts';
import { exportBackup } from '../../db/backup.ts';
import { checkPack } from '../../db/pack.ts';
import { keepPack } from '../../db/shelf.ts';
import { stageOf } from '../../config/stages.ts';
import { addDays } from '../../domain/dates.ts';
import {
  SCHOOL_TYPES,
  type Day,
  type ID,
  type OfficialPack,
  type SchoolType,
} from '../../domain/types.ts';
import { t } from '../../i18n/index.ts';
import { choicesOf, partsOf } from '../../ui/Share/choices.ts';
import { gradeValues, startDraft, type Draft } from '../Onboarding/draft.ts';
import { save } from '../Onboarding/Onboarding.tsx';

/** Marks the children this page may delete. The setup does not offer it, so no family's child has it. */
export const TEST_EMOJI = '🧪';

/** The setup form for this Klasse, filled in with a name and a day for the first goal, and without the tour. */
const filled = (grade: number, today: Day): Draft => ({
  ...startDraft(),
  ...gradeValues(grade),
  nickname: t.shelf.klasse(grade),
  emoji: TEST_EMOJI,
  date: addDays(today, 14),
  intro: [],
});

export const plainChild = (grade: number, today: Day): Promise<ID> =>
  save(filled(grade, today), true);

/** The region of the official packs, and the Klasse in which all school types can be chosen. */
export const schoolTypeChild = (schoolType: SchoolType, today: Day): Promise<ID> =>
  save({ ...filled(5, today), region: 'DE-BE', schoolType }, true);

/** Lives where the pack applies and has its subjects, so every topic is offered. */
export function officialChild(
  { regions, schoolType: type, pack: { grade, subjects } }: OfficialPack,
  today: Day,
): Promise<ID> {
  const draft = filled(grade!, today);
  const keys = SUGGESTIONS[draft.stage].all.filter((key) => subjects.some((s) => s.key === key));
  const schoolType = SCHOOL_TYPES.find((x) => x === type)!;
  return save({ ...draft, region: regions[0]!, schoolType, keys }, true);
}

/** Takes over a whole pack, as the form does with every entry ticked. Week 1 is this week. */
export async function adoptingChild(file: unknown, today: Day): Promise<ID> {
  const pack = checkPack(file),
    { grade } = pack;
  const id = await save({ ...filled(grade!, today), keys: [] }, false);
  await keepPack(pack);
  const data = (await exportBackup([id])).profiles[0]!;
  // The child has no subjects yet, so each one of the pack is new.
  const targets = pack.subjects.map(({ name }) => (name ? null : undefined));
  const ticks = { off: new Set<string>(), picked: {}, start: today, targets };
  const perDay = stageOf(data.profile).planPerDay;
  const choices = choicesOf(pack, data, ticks, { today, perDay, already: t.adopt.already });
  await adoptPack(id, pack, partsOf(pack, targets, choices), today);
  return id;
}
