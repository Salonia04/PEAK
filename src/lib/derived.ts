import { useMemo } from 'react';
import { actsOf, useStore } from '../store';
import { computeStats, groupScores, levelProgress, overallScore, predictDays, rankInfo, requiredDays, streakInfo } from './ranking';
import { RANK_MIN } from '../theme';
import { cardioInfo } from './cardio';

export function useDerived() {
  const bests = useStore((s) => s.bests);
  const xp = useStore((s) => s.xp);
  const history = useStore((s) => s.scoreHistory);
  const workouts = useStore((s) => s.workouts);
  const activities = useStore((s) => s.activities);
  const sex = useStore((s) => s.profile.sex);
  const plan = useStore((s) => s.plan);
  const weekActs = useStore((s) => s.weekActs);
  const sportDays = useStore((s) => s.sportDays);
  const closedDays = useStore((s) => s.closedDays);
  return useMemo(() => {
    const groups = groupScores(bests);
    const overall = overallScore(groups);
    const rank = rankInfo(overall);
    const cardio = cardioInfo(activities, sex === 'F' ? 'F' : 'M');
    const stats = computeStats(bests, groups, cardio.score);
    const lvl = levelProgress(xp);
    const days = [...workouts.map((w) => w.day), ...activities.map((a) => a.day)];
    const free = Object.keys(actsOf({ weekActs, sportDays })).map(Number);
    const streak = streakInfo(days, requiredDays(plan, free), closedDays);
    const nextAt = RANK_MIN[rank.idx + 1];
    const eta = nextAt ? predictDays(history.map((h) => ({ t: h.t, v: h.overall })), nextAt) : null;
    return { groups, overall, rank, stats, lvl, streak, eta, cardio, nextAt: nextAt ?? null };
  }, [bests, xp, history, workouts, activities, sex, plan, weekActs, sportDays, closedDays]);
}
