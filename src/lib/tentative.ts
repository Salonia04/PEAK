import { GROUPS, GroupId, WeightEx, byId, cfgOf, groupName } from '../data/exercises';
import { Plan } from './coach';
import { repsOf } from './planStats';
import { Bests, bodyOf, groupScores, overallScore, rankInfo, rawOf, scoreOf, tierIndex } from './ranking';

export type TentItem = { exId: string; name: string; group: GroupId; kg: number; reps: number; score: number; better?: boolean };
export type Tentative = {
  items: TentItem[];
  groups: { id: GroupId; name: string; now: number; tent: number }[];
  overall: { now: number; tent: number };
  tentGroups: Record<GroupId, number>;
  tentBests: Bests;
};

type P = { weight: number; height: number; sex: 'M' | 'F' | 'X'; scale?: 'personal' | 'universal' };

/** Rangos "tentativos": salen de los kilos y repeticiones que anotaste en el plan (sin entrenador), mezclados con tus marcas reales. */
export function tentativeRanks(plan: Plan | null | undefined, bests: Bests, profile: P): Tentative {
  const body = bodyOf(profile);
  const byEx = new Map<string, TentItem>();
  for (const r of plan?.routines ?? []) {
    for (const b of r.blocks) {
      for (const it of b.items) {
        const ex = byId(it.exId);
        if (!ex || ex.kind !== 'weight' || !(it.kg && it.kg > 0)) continue;
        const reps0 = parseInt(repsOf(it.target).match(/\d+/)?.[0] ?? '', 10); // si pusiste un rango (8–12) cuenta el más bajo
        if (!Number.isFinite(reps0) || reps0 <= 0) continue;
        const w = ex as WeightEx;
        const raw = rawOf(w, { kg: it.kg, reps: reps0 }, profile.weight);
        if (raw == null) continue;
        const score = scoreOf(w, raw, body, cfgOf(w, { eq: it.eq, uni: it.uni }));
        const prev = byEx.get(it.exId);
        if (!prev || score > prev.score) byEx.set(it.exId, { exId: it.exId, name: w.name, group: w.group, kg: it.kg, reps: reps0, score });
      }
    }
  }
  const items = [...byEx.values()].map((i) => ({ ...i, better: (bests[i.exId]?.score ?? -1) > i.score })).sort((a, b) => b.score - a.score);
  const merged: Bests = { ...bests };
  for (const i of items) {
    if ((merged[i.exId]?.score ?? -1) < i.score) merged[i.exId] = { raw: 0, score: i.score, kg: i.kg, reps: i.reps, t: 0 };
  }
  const gNow = groupScores(bests), gTent = groupScores(merged);
  const groups = GROUPS.map((g) => ({ id: g.id, name: groupName(g.id), now: gNow[g.id], tent: gTent[g.id] })).filter((g) => g.tent > 0 && g.tent > g.now + 0.01);
  return { items, groups, overall: { now: overallScore(gNow), tent: overallScore(gTent) }, tentGroups: gTent, tentBests: merged };
}
export { rankInfo, tierIndex };
