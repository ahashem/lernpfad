import { subjectPreset, freeSwatch, DEFAULT_ICON, type SubjectKey } from '../config/subjects.ts';
import { templateSections } from '../config/templates.ts';
import { badgesNow } from '../domain/badges.ts';
import { celebrate, type Celebration } from '../domain/celebrate.ts';
import { keepProgress } from '../domain/checklist.ts';
import { stageValues } from '../domain/newProfile.ts';
import { buildProgress, isOver } from '../domain/progress.ts';
import { buildPlan, resolvePlan, swapItem } from '../domain/today.ts';
import type { Ctx, Day, Goal, GoalType, ID, Level, Outcome, PlanItem, Profile, ProfileData, Subject } from '../domain/types.ts';
import { t } from '../i18n/index.ts';
import { write } from './index.ts';
import { insertProfile, loadProfile, removeProfile, type Tx } from './store.ts';

export const newId = (): ID => crypto.randomUUID();

/** Runs one action of the child: change, new badges, and the one celebration it deserves. */
async function act(profileId: ID, ctx: Ctx, fn: (tx: Tx, before: ProfileData) => Promise<void>): Promise<Celebration | null> {
  return write(async (tx) => {
    const before = await loadProfile(tx, profileId);
    if (!before) return null;
    await fn(tx, before);
    const changed = (await loadProfile(tx, profileId))!;
    const have = new Set(changed.earned.map((e) => e.badgeId));
    const fresh = [...badgesNow(changed, buildProgress(changed), ctx)].filter((b) => !have.has(b)).map((badgeId) => ({ profileId, badgeId, at: ctx.now }));
    if (fresh.length) await tx.add('earned', fresh);
    return celebrate(before, { ...changed, earned: [...changed.earned, ...fresh] }, ctx);
  });
}

export const setTick = (profileId: ID, ctx: Ctx, ref: PlanItem, on: boolean): Promise<Celebration | null> =>
  act(profileId, ctx, async (tx, d) => {
    const goal = d.goals.find((g) => g.id === ref.goalId);
    if (!goal) return;
    // One tick per task, and per day for daily routines. Checked inside the transaction.
    const same = d.ticks.filter((x) => x.goalId === ref.goalId && x.stepId === ref.stepId && x.taskId === ref.taskId && (!goal.daily || x.day === ctx.today));
    if (!on) { for (const x of same) await tx.del('ticks', x); return; }
    if (same.length) return;
    await tx.add('ticks', [{ id: newId(), profileId, ...ref, day: ctx.today, at: ctx.now }]);
    await tx.put('learnDays', { profileId, day: ctx.today });
  });

export const addRating = (profileId: ID, ctx: Ctx, goalId: ID, stepId: ID, level: Level, proof: boolean): Promise<Celebration | null> =>
  act(profileId, ctx, async (tx, d) => {
    const last = d.ratings.filter((r) => r.goalId === goalId && r.stepId === stepId).reduce((a, r) => Math.max(a, r.at), 0);
    await tx.add('ratings', [{ id: newId(), profileId, goalId, stepId, level, proof, at: Math.max(ctx.now, last + 1) }]);
    await tx.put('learnDays', { profileId, day: ctx.today });
  });

/** Removes ticks and ratings of one step. Learning days and badges stay. */
export const resetStep = (goalId: ID, stepId: ID): Promise<void> =>
  write(async (tx) => {
    for (const x of await tx.where('ticks', 'goalId', goalId)) if (x.stepId === stepId) await tx.del('ticks', x);
    for (const x of await tx.where('ratings', 'goalId', goalId)) if (x.stepId === stepId) await tx.del('ratings', x);
  });

export const openSection = (profileId: ID, goalId: ID, sectionId: ID): Promise<void> =>
  write(async (tx) => {
    const have = await tx.where('opened', 'goalId', goalId);
    if (!have.some((o) => o.sectionId === sectionId)) await tx.add('opened', [{ id: newId(), profileId, goalId, sectionId }]);
  });

export const saveLookBack = (profileId: ID, ctx: Ctx, goalId: ID, outcomes: Map<ID, Outcome>, note: string): Promise<Celebration | null> =>
  act(profileId, ctx, async (tx, d) => {
    const goal = d.goals.find((g) => g.id === goalId);
    if (!goal) return;
    const have = d.results.filter((r) => r.goalId === goalId);
    const last = have.reduce((a, r) => Math.max(a, r.at), 0);
    await tx.add('results', [...outcomes].map(([sectionId, outcome]) => ({ id: newId(), profileId, goalId, sectionId, outcome, at: Math.max(ctx.now, last + 1) })));
    const { resultNote: _old, ...rest } = goal;
    await tx.put('goals', { ...rest, ...(note.trim() ? { resultNote: note.trim() } : {}), updatedAt: ctx.now });
  });

/* ---------- today ---------- */

/** Built once per day and then left alone, unless nothing of it is left. */
export const ensurePlan = (profileId: ID, today: Day, force = false): Promise<void> =>
  write(async (tx) => {
    const d = await loadProfile(tx, profileId);
    if (!d) return;
    const plan = d.plans.find((p) => p.day === today);
    if (plan && !force && resolvePlan(d, plan.items, today, buildProgress(d)).length > 0) return;
    const items = buildPlan(d, today, d.profile.tasksPerDay);
    if (items.length || force) await tx.put('plans', { profileId, day: today, items });
  });

/** False if there is nothing to swap in. */
export const swapTask = (profileId: ID, today: Day, item: PlanItem, shown: readonly PlanItem[]): Promise<boolean> =>
  write(async (tx) => {
    const d = await loadProfile(tx, profileId);
    const plan = d?.plans.find((p) => p.day === today);
    const index = plan?.items.findIndex((i) => i.goalId === item.goalId && i.stepId === item.stepId && i.taskId === item.taskId) ?? -1;
    if (!d || !plan || index < 0) return false;
    const items = swapItem(d, today, plan.items, index, shown);
    if (items) await tx.put('plans', { ...plan, items });
    return items !== null;
  });

/* ---------- profiles, subjects, goals ---------- */

export function makeSubject(profileId: ID, source: SubjectKey | { name: string }, order: number, existing: readonly Subject[], core = false): Subject {
  const taken = existing.filter((s) => !s.archived).map((s) => s.color);
  const base = { id: newId(), profileId, core, order, archived: false, books: [] };
  if (typeof source === 'string') {
    const p = subjectPreset(source)!;
    const [name, short] = t.subject[source];
    return { ...base, key: source, name, short, color: freeSwatch(p.color, taken), icon: p.icon };
  }
  const name = source.name.trim();
  return { ...base, key: `x-${base.id.slice(0, 8)}`, name, short: name.slice(0, 7), color: freeSwatch('slate', taken), icon: DEFAULT_ICON };
}

export function makeGoal(profileId: ID, subjectId: ID, type: GoalType, title: string, date: Day | null, now = Date.now()): Goal {
  return {
    id: newId(), profileId, subjectId, type, title, target: '', date, locked: false, provisional: false, placeholder: true,
    daily: type === 'routine', source: '', sections: templateSections(type, newId), createdAt: now, updatedAt: now,
  };
}
export const defaultTitle = (type: GoalType, subject: string, examWord: string): string => t.goalTitle[type](subject, examWord);

export interface NewProfile {
  nickname: string; emoji: string; grade: number; region: string | null; scaleId: string;
  subjects: (SubjectKey | { name: string })[]; core: readonly SubjectKey[];
  goal: { type: GoalType; subject: number; date: Day | null } | null;
}
export async function createProfile(input: NewProfile): Promise<ID> {
  const now = Date.now(), id = newId();
  const profile: Profile = {
    id, nickname: input.nickname.trim(), emoji: input.emoji, grade: input.grade, ...stageValues(input.grade), region: input.region, scaleId: input.scaleId, createdAt: now, updatedAt: now,
  };
  const subjects: Subject[] = [];
  for (const s of input.subjects) subjects.push(makeSubject(id, s, subjects.length, subjects, typeof s === 'string' && input.core.includes(s)));
  const chosen = input.goal ? subjects[input.goal.subject] : undefined;
  const goals = input.goal && chosen
    ? [makeGoal(id, chosen.id, input.goal.type, defaultTitle(input.goal.type, chosen.name, t.stage[profile.stage].exam), input.goal.date, now)] : [];
  await write((tx) => insertProfile(tx, { profile, subjects, goals, ticks: [], ratings: [], opened: [], results: [], learnDays: [], earned: [], plans: [] }));
  return id;
}

export const updateProfile = (id: ID, patch: Partial<Omit<Profile, 'id'>>): Promise<void> =>
  write(async (tx) => {
    const p = await tx.get('profiles', id);
    if (p) await tx.put('profiles', { ...p, ...patch, updatedAt: Date.now() });
  });
export const deleteProfile = (id: ID): Promise<void> => write((tx) => removeProfile(tx, id));

export const saveSubject = (s: Subject): Promise<void> => write((tx) => tx.put('subjects', s));
export const moveSubject = (profileId: ID, id: ID, by: -1 | 1): Promise<void> =>
  write(async (tx) => {
    const list = (await tx.where('subjects', 'profileId', profileId)).filter((s) => !s.archived).sort((a, b) => a.order - b.order);
    const i = list.findIndex((s) => s.id === id), a = list[i], b = list[i + by];
    if (!a || !b) return;
    list[i] = b; list[i + by] = a;
    for (const [order, s] of list.entries()) if (s.order !== order) await tx.put('subjects', { ...s, order });
  });

/** Editing keeps every ID. Steps and tasks with progress that were removed stay behind as archived. */
export const saveGoal = (goal: Goal): Promise<void> =>
  write(async (tx) => {
    const old = await tx.get('goals', goal.id);
    const now = Date.now();
    if (!old) { await tx.add('goals', [{ ...goal, createdAt: now, updatedAt: now }]); return; }
    const ticks = await tx.where('ticks', 'goalId', goal.id), ratings = await tx.where('ratings', 'goalId', goal.id);
    const used = { steps: new Set([...ticks, ...ratings].map((r) => r.stepId)), tasks: new Set(ticks.map((x) => x.taskId)) };
    await tx.put('goals', { ...goal, sections: keepProgress(old.sections, goal.sections, used), updatedAt: now });
  });

export const setGoalDone = (id: ID, done: boolean): Promise<void> =>
  write(async (tx) => {
    const g = await tx.get('goals', id);
    if (!g) return;
    const { doneAt: _old, ...rest } = g;
    await tx.put('goals', { ...rest, ...(done ? { doneAt: Date.now() } : {}), updatedAt: Date.now() });
  });

export const deleteGoal = (id: ID): Promise<void> =>
  write(async (tx) => {
    const g = await tx.get('goals', id);
    if (!g) return;
    await tx.del('goals', g);
    for (const name of ['ticks', 'ratings', 'opened', 'results'] as const) await tx.delWhere(name, 'goalId', id);
    for (const p of await tx.where('plans', 'profileId', g.profileId))
      if (p.items.some((i) => i.goalId === id)) await tx.put('plans', { ...p, items: p.items.filter((i) => i.goalId !== id) });
  });

/* ---------- new school year ---------- */

export const openGoals = (d: ProfileData, today: Day): Goal[] => d.goals.filter((g) => !isOver(g, today));

/** Old goals are put away; XP, badges and cups stay because no record is touched. */
export const startSchoolYear = (id: ID, grade: number, useStage: boolean): Promise<void> =>
  write(async (tx) => {
    const p = await tx.get('profiles', id);
    if (!p) return;
    const now = Date.now();
    for (const g of await tx.where('goals', 'profileId', id)) if (g.doneAt === undefined) await tx.put('goals', { ...g, doneAt: now, updatedAt: now });
    const { overrides, ...rest } = p;
    await tx.put('profiles', { ...rest, ...(useStage ? stageValues(grade) : overrides ? { overrides } : {}), grade, updatedAt: now });
  });
