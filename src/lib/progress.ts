import { e1rm } from './ranking';
import type { ExHistory, HistEntry } from './ranking';
import { GROUPS, WeightEx, byId, cfgOf } from '../data/exercises';
import type { Equip, GroupId } from '../data/exercises';
import type { Plan } from './coach';
import type { WorkoutLog } from '../store';

// ---------- Ciclo de 3 semanas: Marca → Volumen → Récord ----------
export type Phase = 0 | 1 | 2;
export const PHASES = [
  { id: 'marca', name: 'Marca', emoji: '🎯', color: '#3D9BFF', short: 'Igualá o superá tu última marca', how: 'Mismo peso que la última vez y 1 repetición más. Si ya llegaste al tope de repeticiones, subí el peso.' },
  { id: 'volumen', name: 'Volumen', emoji: '📈', color: '#8B7BFF', short: 'Menos kilos, más repeticiones', how: 'Bajás cerca de un 10% el peso y hacés más repeticiones. Construís músculo y te preparás para el récord.' },
  { id: 'record', name: 'Récord', emoji: '🏆', color: '#FFC857', short: 'A romper tu mejor marca', how: 'Tu mejor marca está en juego: más repeticiones con el mismo peso, o un poco más de peso.' },
] as const;

const DAY = 86400000;
export const weekStart = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // lunes
  return d.getTime();
};
const monIdx = (d: number) => (d + 6) % 7;

/** Desde cuándo cuenta el ciclo: el plan, o tu primer entreno, o hoy. */
export function cycleAnchor(plan: Plan | null | undefined, workouts: WorkoutLog[]): number {
  if (plan) return plan.createdAt;
  if (workouts.length) return workouts[0].t;
  return Date.now();
}
export function phaseAt(anchor: number, now = Date.now()): { phase: Phase; weekNo: number } {
  const weeks = Math.max(0, Math.round((weekStart(now) - weekStart(anchor)) / (7 * DAY)));
  const phase = (weeks % 3) as Phase;
  return { phase, weekNo: phase + 1 };
}

// ---------- Sugerencia por ejercicio ----------
export type Suggestion = {
  phase: Phase; fresh: boolean; kg?: number; reps: number; alt?: { kg: number; reps: number };
  last?: { kg: number; reps: number }; best?: { kg: number; reps: number }; note: string; bw: boolean;
};

const parseRange = (target: string) => {
  const m = /×\s*(\d+)(?:\s*[–-]\s*(\d+))?/.exec(target);
  if (!m) return null;
  const lo = +m[1];
  return { lo, hi: m[2] ? +m[2] : lo };
};
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const fix = (x: number) => Math.round(x * 100) / 100;
const stepFor = (eq: Equip, kg: number) => (eq === 'mancuerna' ? (kg < 12 ? 1 : 2) : eq === 'maquina' ? (kg < 40 ? 2.5 : 5) : 2.5);
const roundTo = (x: number, step: number) => fix(Math.round(x / step) * step);

export const fmtSet = (kg: number | undefined, reps: number, bw = false) =>
  kg == null ? `${reps} reps` : bw ? (kg > 0 ? `+${kg} kg × ${reps}` : `${reps} reps`) : `${kg} kg × ${reps}`;

export function suggest(
  ex: WeightEx, item: { target: string; eq?: Equip; uni?: boolean }, hist: HistEntry[] | undefined, phase: Phase, now: number, bw: number,
): Suggestion | null {
  const rg = parseRange(item.target);
  if (!rg) return null;
  const { lo, hi } = rg;
  const cfg = cfgOf(ex, item);
  const def = ex.eq[0];
  const h = (hist ?? []).filter((e) => e.kg != null && !!e.reps && ((e.eq as Equip | undefined) ?? def) === cfg.eq && !!e.uni === cfg.uni);
  const isBw = !!ex.bw;
  if (!h.length) {
    const reps = phase === 1 ? Math.min(hi + 2, lo + 2) : lo;
    return {
      phase, fresh: true, reps, bw: isBw,
      note: `Primera vez con este ejercicio: elegí un peso con el que llegues a ${reps} repeticiones dejando 1–2 en reserva. Con eso te armo las próximas semanas.`,
    };
  }
  const load = (kg: number) => (isBw ? bw + kg : kg);
  const ee = (kg: number, reps: number) => e1rm(load(kg), reps);
  const repsAt = (e: number, kg: number) => Math.max(1, Math.floor((e / load(kg) - 1) * 30));
  const last = h[h.length - 1];
  const best = h.reduce((a, b) => (ee(b.kg!, b.reps!) > ee(a.kg!, a.reps!) ? b : a));
  const lk = last.kg!;
  const lr = last.reps!;
  const step = stepFor(cfg.eq, lk);
  const base = { phase, fresh: false, last: { kg: lk, reps: lr }, best: { kg: best.kg!, reps: best.reps! }, bw: isBw };

  const gap = (now - last.t) / DAY;
  if (gap >= 14) {
    if (isBw && lk === 0) return { ...base, kg: 0, reps: Math.max(lo, lr - 2), note: `Pasaron ${Math.round(gap / 7)} semanas desde la última vez: volvé con 2 repeticiones menos y retomamos.` };
    const kg = Math.max(0, roundTo(lk * 0.9, step));
    return { ...base, kg, reps: clamp(lr + 1, lo, hi), note: `Pasaron ${Math.round(gap / 7)} semanas desde la última vez: volvé con ~10% menos de peso y retomamos.` };
  }

  if (phase === 0) {
    if (lr >= hi) {
      const kg = isBw && lk === 0 ? step : roundTo(lk + step, step);
      return { ...base, kg, reps: lo, note: `La última vez llegaste a ${lr} repeticiones (tope). Subí a ${kg} kg y arrancá de ${lo}.` };
    }
    return { ...base, kg: lk, reps: Math.min(hi, lr + 1), note: `Igualá ${fmtSet(lk, lr, isBw)} y buscá 1 repetición más.` };
  }

  if (phase === 1) {
    if (isBw && lk === 0) {
      const reps = Math.min(hi + 6, lr + 2);
      return { ...base, kg: 0, reps, note: `Semana de volumen: mismo cuerpo, ${reps - lr} repeticiones más que la última vez.` };
    }
    let kg = roundTo(lk * 0.9, step);
    if (kg >= lk) kg = fix(lk - step);
    kg = Math.max(isBw ? 0 : step, kg);
    const reps = clamp(repsAt(ee(lk, lr), kg) - 1, lo + 1, hi + 5);
    return { ...base, kg, reps, note: `Semana de volumen: bajá de ${lk} a ${kg} kg y hacé ${reps} repeticiones. Cuesta menos pero acumulás más trabajo.` };
  }

  // Récord: superar el mejor e1RM un ~3%
  const bk = best.kg!;
  const br = best.reps!;
  const tgt = ee(bk, br) * 1.03;
  const bStep = stepFor(cfg.eq, bk);
  const repsB = clamp(Math.ceil((tgt / load(bk) - 1) * 30), br + 1, 20);
  const kgA = isBw && bk === 0 ? bStep : roundTo(bk + bStep, bStep);
  const repsA = clamp(Math.ceil((tgt / load(kgA) - 1) * 30), 1, 20);
  const heavier = br >= hi;
  return {
    ...base,
    kg: heavier ? kgA : bk, reps: heavier ? repsA : repsB,
    alt: heavier ? { kg: bk, reps: repsB } : { kg: kgA, reps: repsA },
    note: `Semana de récord: tu mejor marca es ${fmtSet(bk, br, isBw)}. ${heavier ? 'Ya tocaste el tope de repeticiones: probá más peso.' : 'Probá el mismo peso con más repeticiones.'}`,
  };
}

// ---------- Resumen de la semana ----------
export type Bubble = { icon: string; text: string };
export type WeekReport = {
  phase: Phase; weekNo: number; sessions: number; planned: number; plannedSoFar: number; volume: number; prevVolume: number;
  days: { day: number; planned: boolean; done: boolean; today: boolean }[]; bubbles: Bubble[];
};

const nf = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')} t` : `${Math.round(n)} kg`);

export function weekReport(input: { plan: Plan | null; workouts: WorkoutLog[]; exHistory: ExHistory; bw: number }, now = Date.now()): WeekReport {
  const { plan, workouts, exHistory, bw } = input;
  const ws = weekStart(now);
  const prevWs = ws - 7 * DAY;
  const anchor = cycleAnchor(plan, workouts);
  const { phase, weekNo } = phaseAt(anchor, now);
  const next = PHASES[((phase + 1) % 3) as Phase];
  const cur = PHASES[phase];
  const today = new Date(now).getDay();
  const todayIdx = monIdx(today);

  const thisW = workouts.filter((w) => w.t >= ws);
  const prevW = workouts.filter((w) => w.t >= prevWs && w.t < ws);
  const volume = thisW.reduce((a, w) => a + w.volume, 0);
  const prevVolume = prevW.reduce((a, w) => a + w.volume, 0);
  const doneDays = new Set(thisW.map((w) => new Date(w.t).getDay()));
  const planDays = new Set((plan?.routines ?? []).map((r) => r.day));
  const days = [1, 2, 3, 4, 5, 6, 0].map((d) => ({ day: d, planned: planDays.has(d), done: doneDays.has(d), today: d === today }));
  const planned = planDays.size;
  const plannedSoFar = (plan?.routines ?? []).filter((r) => monIdx(r.day) <= todayIdx).length;
  const missed = (plan?.routines ?? []).filter((r) => monIdx(r.day) < todayIdx && !doneDays.has(r.day));

  // récords de la semana (contra todo lo anterior a este lunes)
  const prs: { name: string; from: string; to: string }[] = [];
  for (const id of Object.keys(exHistory)) {
    const ex = byId(id);
    if (!ex || ex.kind !== 'weight') continue;
    const hs = exHistory[id];
    const before = hs.filter((e) => e.t < ws && e.kg != null && e.reps);
    const week = hs.filter((e) => e.t >= ws && e.kg != null && e.reps);
    if (!before.length || !week.length) continue;
    const bb = before.reduce((a, b) => (b.raw > a.raw ? b : a));
    const wb = week.reduce((a, b) => (b.raw > a.raw ? b : a));
    if (wb.raw > bb.raw * 1.001) prs.push({ name: ex.name, from: fmtSet(bb.kg, bb.reps!, !!ex.bw), to: fmtSet(wb.kg, wb.reps!, !!ex.bw) });
  }

  // series por grupo (hechas vs plan)
  const done: Record<string, number> = {};
  for (const w of thisW) for (const it of w.items) { const ex = byId(it.exId); if (ex?.kind === 'weight') done[ex.group] = (done[ex.group] ?? 0) + it.sets.length; }
  const low: string[] = [];
  if (plan && todayIdx >= 4) {
    for (const g of GROUPS) {
      const p = plan.weekly[g.id as GroupId] ?? 0;
      if (p >= 6 && (done[g.id] ?? 0) < p * 0.5) low.push(g.name.toLowerCase());
    }
  }

  const bubbles: Bubble[] = [];
  bubbles.push({ icon: cur.emoji, text: `Semana ${weekNo} de 3 del ciclo: ${cur.name.toUpperCase()}. ${cur.how}` });
  if (planned) {
    const s = thisW.length;
    if (s === 0) bubbles.push({ icon: '👋', text: plannedSoFar > 0 && missed.length ? `Todavía no entrenaste esta semana. Podés arrancar hoy con ${missed[0].name}: lo importante es no cortar la racha.` : `Esta semana tenés ${planned} sesiones planeadas. Todavía no arrancaste: cuando entrenes te voy contando cómo vas.` });
    else if (s >= planned) bubbles.push({ icon: '✅', text: `¡Cumpliste tu semana! ${s} de ${planned} sesiones. Descansá bien y comé suficiente proteína.` });
    else bubbles.push({ icon: '💪', text: `Llevás ${s} de ${planned} sesiones esta semana.${missed.length ? ` Te quedó pendiente ${missed.map((m) => m.name).join(' y ')}: si podés, recuperalo.` : ''}` });
  } else if (thisW.length) {
    bubbles.push({ icon: '💪', text: `Llevás ${thisW.length} ${thisW.length === 1 ? 'sesión' : 'sesiones'} esta semana.` });
  }
  if (prs.length) bubbles.push({ icon: '🏆', text: prs.slice(0, 3).map((p) => `${p.name}: ${p.from} → ${p.to}`).join('. ') + '. ¡Eso es progreso real!' });
  else if (thisW.length) bubbles.push({ icon: '📊', text: phase === 2 ? 'Todavía no rompiste ninguna marca. Esta semana es la de récord: ¡es el momento!' : 'Todavía no rompiste marcas esta semana. En volumen es normal: la mejora se ve en la semana de récord.' });
  if (volume > 0 && prevVolume > 0) {
    const pct = Math.round(((volume - prevVolume) / prevVolume) * 100);
    bubbles.push({ icon: pct >= 0 ? '📈' : '📉', text: `Volumen levantado: ${nf(volume)} (${pct >= 0 ? '+' : ''}${pct}% vs la semana pasada).${phase === 1 && pct < 0 ? ' En semana de volumen deberías subirlo: sumá repeticiones.' : ''}` });
  } else if (volume > 0) bubbles.push({ icon: '📈', text: `Volumen levantado: ${nf(volume)}.` });
  if (low.length) bubbles.push({ icon: '🎯', text: `Te falta trabajo de ${low.slice(0, 3).join(', ')}: llevás menos de la mitad de lo planeado.` });
  bubbles.push({ icon: '🔜', text: `La semana que viene toca ${next.name.toUpperCase()}: ${next.short.toLowerCase()}.` });
  void bw;
  return { phase, weekNo, sessions: thisW.length, planned, plannedSoFar, volume, prevVolume, days, bubbles };
}
