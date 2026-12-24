import { badgesNow } from '../domain/badges.ts';
import { celebrate, type Celebration } from '../domain/celebrate.ts';
import { buildProgress, complete, countGoal, samePeriod } from '../domain/progress.ts';
import { buildPlan, loadOf, resolvePlan, sameItem, swapItem, tasksOf } from '../domain/today.ts';
import type {
  Ctx,
  Day,
  Goal,
  ID,
  Outcome,
  PlanItem,
  ProfileData,
  Rating,
} from '../domain/types.ts';
import { write } from './index.ts';
import { newId } from './newId.ts';
import { loadProfile, type Tx } from './store.ts';

/** Runs one action of the child: change, new badges, and the one celebration it deserves. */
async function act(
  profileId: ID,
  ctx: Ctx,
  fn: (tx: Tx, before: ProfileData) => Promise<void>,
): Promise<Celebration | null> {
  return write(async (tx) => {
    const before = await loadProfile(tx, profileId);
    if (!before) return null;
    await fn(tx, before);
    const changed = (await loadProfile(tx, profileId))!;
    const have = new Set(changed.earned.map((e) => e.badgeId));
    const fresh = [...badgesNow(changed, buildProgress(changed), ctx)]
      .filter((b) => !have.has(b))
      .map((badgeId) => ({ profileId, badgeId, at: ctx.now }));
    if (fresh.length) await tx.add('earned', fresh);
    return celebrate(before, { ...changed, earned: [...changed.earned, ...fresh] }, ctx);
  });
}

/** Homework is over as soon as everything is ticked, and open again when something is left to do. */
export async function closeHomework(
  tx: Tx,
  goal: Goal,
  ctx: Pick<Ctx, 'today' | 'now'>,
): Promise<void> {
  const ticks = (await tx.where('ticks', 'goalId', goal.id)).filter((x) => !x.undoneAt);
  const { doneAt: _old, ...rest } = goal;
  await tx.put(
    'goals',
    complete(countGoal(buildProgress({ ticks, ratings: [] }), goal, ctx.today))
      ? { ...rest, doneAt: ctx.now }
      : rest,
  );
}

export const setTick = (
  profileId: ID,
  ctx: Ctx,
  ref: PlanItem,
  on: boolean,
): Promise<Celebration | null> =>
  act(profileId, ctx, async (tx, d) => {
    const goal = d.goals.find((g) => g.id === ref.goalId);
    if (!goal) return;
    // One row per task and period, checked inside the transaction. Taking a tick back marks the row, ticking again revives it.
    // After a routine changed from daily to weekly, one period can hold several rows.
    const rows = (await tx.where('ticks', 'goalId', goal.id)).filter(
      (x) =>
        x.stepId === ref.stepId &&
        x.taskId === ref.taskId &&
        samePeriod(goal.repeat, x.day, ctx.today),
    );
    const live = rows.filter((x) => !x.undoneAt);
    if (on === live.length > 0) return;
    for (const row of live) await tx.put('ticks', { ...row, undoneAt: ctx.now });
    if (on)
      await tx.put('ticks', {
        id: rows[0]?.id ?? newId(),
        profileId,
        ...ref,
        day: ctx.today,
        at: ctx.now,
      });
    if (goal.type === 'homework') await closeHomework(tx, goal, ctx);
    if (!on) return;
    await tx.put('learnDays', { profileId, day: ctx.today });
  });

export const addRating = (
  profileId: ID,
  ctx: Ctx,
  { goalId, stepId }: { goalId: ID; stepId: ID },
  { level, proof }: Pick<Rating, 'level' | 'proof'>,
): Promise<Celebration | null> =>
  act(profileId, ctx, async (tx, d) => {
    const last = d.ratings
      .filter((r) => r.goalId === goalId && r.stepId === stepId)
      .reduce((a, r) => Math.max(a, r.at), 0);
    await tx.add('ratings', [
      { id: newId(), profileId, goalId, stepId, level, proof, at: Math.max(ctx.now, last + 1) },
    ]);
    await tx.put('learnDays', { profileId, day: ctx.today });
    // With the first face, the note about faces has done its work.
    const { intro } = d.profile;
    if (intro?.includes('face'))
      await tx.put('profiles', { ...d.profile, intro: intro.filter((x) => x !== 'face') });
  });

/** Takes back ticks and ratings of one step. Learning days and badges stay. */
export const resetStep = (goalId: ID, stepId: ID): Promise<void> =>
  write(async (tx) => {
    const undoneAt = Date.now(),
      mine = (x: { stepId: ID; undoneAt?: number }) => x.stepId === stepId && !x.undoneAt;
    for (const x of await tx.where('ticks', 'goalId', goalId))
      if (mine(x)) await tx.put('ticks', { ...x, undoneAt });
    for (const x of await tx.where('ratings', 'goalId', goalId))
      if (mine(x)) await tx.put('ratings', { ...x, undoneAt });
  });

export const openSection = (profileId: ID, goalId: ID, sectionId: ID): Promise<void> =>
  write(async (tx) => {
    const have = await tx.where('opened', 'goalId', goalId);
    if (!have.some((o) => o.sectionId === sectionId))
      await tx.add('opened', [{ id: newId(), profileId, goalId, sectionId }]);
  });

export const saveLookBack = (
  profileId: ID,
  ctx: Ctx,
  goalId: ID,
  { outcomes, note }: { outcomes: Map<ID, Outcome>; note: string },
): Promise<Celebration | null> =>
  act(profileId, ctx, async (tx, d) => {
    const goal = d.goals.find((g) => g.id === goalId);
    if (!goal) return;
    const have = d.results.filter((r) => r.goalId === goalId);
    const last = have.reduce((a, r) => Math.max(a, r.at), 0);
    await tx.add(
      'results',
      [...outcomes].map(([sectionId, outcome]) => ({
        id: newId(),
        profileId,
        goalId,
        sectionId,
        outcome,
        at: Math.max(ctx.now, last + 1),
      })),
    );
    const { resultNote: _old, ...rest } = goal;
    await tx.put('goals', {
      ...rest,
      ...(note.trim() ? { resultNote: note.trim() } : {}),
      updatedAt: ctx.now,
    });
  });

/* ---------- today ---------- */

/** Built once per day and then left alone, unless nothing of it is left. */
export const ensurePlan = (profileId: ID, today: Day, force = false): Promise<void> =>
  write(async (tx) => {
    const d = await loadProfile(tx, profileId);
    if (!d) return;
    const plan = d.plans.find((p) => p.day === today);
    const kept = resolvePlan(d, plan?.items ?? [], today, buildProgress(d));
    if (!force && kept.length > 0) return;
    const done = kept.filter((r) => r.done).map((r) => r.item);
    const items = [...done, ...buildPlan(d, today, loadOf(d, today) - done.length)];
    if (items.length || force) await tx.put('plans', { profileId, day: today, items });
  });

/** Saves new homework and puts it into a plan that already stands, if it cannot wait for another day. */
export const addHomework = (goal: Goal, today: Day): Promise<void> =>
  write(async (tx) => {
    await tx.add('goals', [goal]);
    const d = (await loadProfile(tx, goal.profileId))!;
    const plan = d.plans.find((p) => p.day === today);
    if (!plan || loadOf(d, today) === 0) return;
    const fresh = buildPlan({ ...d, goals: [goal] }, today, 0);
    if (fresh.length) await tx.put('plans', { ...plan, items: [...plan.items, ...fresh] });
  });

/** The child begins homework that could still wait: what is left of it joins the tasks of today. */
export const startHomework = (goal: Goal, today: Day): Promise<void> =>
  write(async (tx) => {
    const d = await loadProfile(tx, goal.profileId);
    if (!d) return;
    const items = d.plans.find((p) => p.day === today)?.items ?? [];
    const left = resolvePlan(d, tasksOf(goal), today, buildProgress(d)).filter((r) => !r.done);
    const fresh = left.map((r) => r.item).filter((x) => !items.some((y) => sameItem(x, y)));
    await tx.put('plans', { profileId: d.profile.id, day: today, items: [...items, ...fresh] });
  });

/** False if there is nothing to swap in. */
export const swapTask = (
  profileId: ID,
  today: Day,
  item: PlanItem,
  shown: readonly PlanItem[],
): Promise<boolean> =>
  write(async (tx) => {
    const d = await loadProfile(tx, profileId);
    const plan = d?.plans.find((p) => p.day === today);
    if (!d || !plan) return false;
    const items = swapItem(d, today, { items: plan.items, item, shown });
    if (items) await tx.put('plans', { ...plan, items });
    return items !== null;
  });
