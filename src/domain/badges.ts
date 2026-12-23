import { CUPS, type BadgeId } from '../config/badges.ts';
import { wellCalibrated } from './calibration.ts';
import { addDays, toDay } from './dates.ts';
import {
  activeSections,
  activeSteps,
  complete,
  countStep,
  flatSteps,
  hasFaces,
  isTest,
  levelOf,
  type Progress,
} from './progress.ts';
import { daysThisWeek, routineRun } from './routine.ts';
import type { Ctx, ID, ProfileData } from './types.ts';

/** Steps per subject that were ever rated 3 or 4. An honest lower rating later never takes a cup away. */
export function safeStepsBySubject(d: ProfileData, p: Progress): Map<ID, number> {
  const out = new Map<ID, number>();
  const subjectOf = new Map(d.goals.map((g) => [g.id, g.subjectId]));
  for (const r of p.ratings.values()) {
    const subject = subjectOf.get(r.first.goalId);
    if (subject && r.best >= 3) out.set(subject, (out.get(subject) ?? 0) + 1);
  }
  return out;
}
/** 0 = none, 1 = bronze … 4 = diamond */
export const cupIndex = (steps: number): number => CUPS.filter((c) => steps >= c.steps).length;

export function badgesNow(d: ProfileData, p: Progress, ctx: Ctx): Set<BadgeId> {
  const out = new Set<BadgeId>();
  const add = (id: BadgeId, ok: boolean) => {
    if (ok) out.add(id);
  };

  add('first-rating', d.ratings.length > 0);
  for (const r of p.ratings.values()) {
    if (r.first.level !== 1) continue;
    add('improved', r.best > 1);
    add('leap', r.best === 4);
  }
  const subjects = new Set<ID>();
  for (const g of d.goals) {
    const steps = flatSteps(g);
    const levels = steps.map((s) => levelOf(p, g.id, s.step.id));
    const ticks = d.ticks.filter((t) => t.goalId === g.id);
    const ratings = d.ratings.filter((r) => r.goalId === g.id);
    if (g.subjectId && (ticks.length || ratings.length)) subjects.add(g.subjectId);

    if (hasFaces(g) && steps.length > 0) {
      add(
        'all-rated',
        levels.every((l) => l !== null),
      );
      add(
        'goal-super',
        levels.every((l) => l === 4),
      );
      add(
        'section-safe',
        activeSections(g).some((s) =>
          activeSteps(s).every((x) => (levelOf(p, g.id, x.id) ?? 0) >= 3),
        ),
      );
    }
    if (isTest(g) && g.date) {
      const latest = addDays(g.date, -7);
      add(
        'early-start',
        ticks.some((t) => t.day <= latest) || ratings.some((r) => toDay(new Date(r.at)) <= latest),
      );
    }
    const mocks = steps.filter(
      (s) => s.step.kind === 'mock' && complete(countStep(p, g, s.step, ctx.today)),
    ).length;
    add('mock-1', mocks >= 1);
    add('mock-2', mocks >= 2);
    add('calibrated', wellCalibrated(ratings, g, d.results));
    if (g.repeat === 'daily') {
      const days = new Set(ticks.map((t) => t.day)).size;
      add('routine-3', days >= 3);
      add('routine-30', days >= 30);
      // Chosen weekdays are a plan, and a plan counts no run.
      add('routine-run-7', !g.weekdays && routineRun(g, p, d.ticks, ctx) >= 7);
    }
  }
  add('three-subjects', subjects.size >= 3);
  add('week-goal', daysThisWeek(d.learnDays, ctx.today) >= d.profile.weekGoal);
  add('ticks-10', d.ticks.length >= 10);
  add('ticks-50', d.ticks.length >= 50);
  add('ticks-100', d.ticks.length >= 100);
  return out;
}
