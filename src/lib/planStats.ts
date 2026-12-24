import { GROUPS, GroupId, WeightEx, byId, isTest } from '../data/exercises';
import { Routine, RoutineBlock, RoutineItem } from '../data/routines';
import { CoachGoal, DAY_ABBR, DAY_NAMES, LIB, PARAMS, Plan, eqFor, okFor } from './coach';
import { KIND_INFO, classify } from './smart';

/* ───────── helpers de plan ───────── */

const ids = (r: Routine) => r.blocks.flatMap((b) => b.items.map((i) => i.exId));
const isW = (id: string): id is string => { const e = byId(id); return !!e && !isTest(e); };
const gOf = (id: string): GroupId | null => { const e = byId(id); return e && e.group ? e.group : null; };
const adj = (a: number, b: number) => { const x = Math.abs(a - b); return x === 1 || x === 6; };

export function setsByGroup(routines: Routine[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of routines) for (const b of r.blocks) for (const it of b.items) { const g = gOf(it.exId); if (g) out[g] = (out[g] ?? 0) + it.sets; }
  return out;
}

export const estMinutes = (r: Routine, goal: CoachGoal) => {
  const P = PARAMS[goal];
  let m = 8;
  for (const b of r.blocks) for (const it of b.items) {
    const w = byId(it.exId)?.kind === 'weight';
    m += w ? (it.sets * (P.restSec + 40)) / 60 + 1 : it.sets * 1.2 + 1;
  }
  return Math.round(m);
};

/** texto de series × reps según objetivo */
export function targetFor(goal: CoachGoal, exId: string, sets: number, main: boolean): string {
  const P = PARAMS[goal];
  const ex = byId(exId) as WeightEx;
  const reps = ex?.bw ? (goal === 'fuerza' ? '5–8' : '8–12') : main ? P.cr : P.ar;
  return `${sets} × ${reps} · descanso ${P.rest}`;
}

/** Vuelve a calcular nombre, color, tiempo y series por músculo después de editar */
export function refresh(plan: Plan): Plan {
  const routines = plan.routines
    .filter((r) => r.blocks.some((b) => b.items.length))
    .map((r) => {
      const k = classify(ids(r).filter(isW));
      const info = k ? KIND_INFO[k] : null;
      const plyo = ids(r).some((id) => { const e = byId(id); return !!e && isTest(e); });
      const base = info ? info.name : 'Mi rutina';
      const out: Routine = { ...r, short: DAY_ABBR[r.day], name: `${base}${plyo ? ' + Potencia' : ''}`, emoji: info?.emoji ?? '⬜', color: info?.color ?? '#7C8AA5' };
      (out as Routine & { minutes?: number }).minutes = estMinutes(out, plan.goal);
      return out;
    })
    .sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7));
  const weekly = setsByGroup(routines);
  return { ...plan, routines, weekly, days: routines.map((r) => r.day) };
}

export function emptyPlan(goal: CoachGoal = 'masa', coach = true): Plan {
  return { coach, goal, level: 'intermedio', minutes: 60, days: [], gear: 'gym', createdAt: Date.now(), routines: [], tips: [], weekly: {}, custom: true };
}

function blockFor(r: Routine, exId: string): { title: string } {
  const g = gOf(exId);
  const name = g ? GROUPS.find((x) => x.id === g)!.name : 'Potencia';
  return { title: name };
}

export function addItem(plan: Plan, day: number, exId: string, sets?: number): Plan {
  const g = gOf(exId);
  const s = sets ?? (g === 'abdomen' || g === 'gemelos' ? 3 : 3);
  const base = plan.routines.find((r) => r.day === day) ?? { id: `my${day}`, day, short: DAY_ABBR[day], name: 'Mi rutina', emoji: '⬜', color: '#7C8AA5', blocks: [] as RoutineBlock[] };
  if (ids(base).includes(exId)) return plan;
  const inGroup = base.blocks.find((b) => b.title === blockFor(base, exId).title);
  const main = !inGroup;
  const eq = byId(exId)?.kind === 'weight' ? eqFor(byId(exId) as WeightEx, plan.gear) : undefined;
  const item: RoutineItem = byId(exId)?.kind === 'weight'
    ? { exId, sets: s, target: plan.coach === false ? `${s} × 10` : targetFor(plan.goal, exId, s, main), ...(eq ? { eq } : {}) }
    : { exId, sets: s, target: `${s} series` };
  const blocks: RoutineBlock[] = inGroup
    ? base.blocks.map((b) => (b === inGroup ? { ...b, items: [...b.items, item] } : b))
    : [...base.blocks, { title: blockFor(base, exId).title, items: [item] }];
  const nr: Routine = { ...base, blocks };
  const routines = plan.routines.some((r) => r.day === day) ? plan.routines.map((r) => (r.day === day ? nr : r)) : [...plan.routines, nr];
  return refresh({ ...plan, routines, custom: true });
}

export function removeItem(plan: Plan, day: number, exId: string): Plan {
  const routines = plan.routines.map((r) => (r.day !== day ? r : { ...r, blocks: r.blocks.map((b) => ({ ...b, items: b.items.filter((i) => i.exId !== exId) })).filter((b) => b.items.length) }));
  return refresh({ ...plan, routines, custom: true });
}

/** Plan sin entrenador: series y repeticiones exactas, como las escribas. */
export const repsOf = (target: string) => (target.match(/[×x]\s*([^·]+?)\s*(?:·|$)/)?.[1] ?? '').trim();
export function setSolo(plan: Plan, day: number, exId: string, f: { sets?: number; reps?: string; kg?: number | null }): Plan {
  const routines = plan.routines.map((r) => (r.day !== day ? r : {
    ...r, blocks: r.blocks.map((b) => ({
      ...b, items: b.items.map((i) => {
        if (i.exId !== exId) return i;
        const sets = Math.max(1, Math.min(10, f.sets ?? i.sets));
        const reps = f.reps ?? repsOf(i.target);
        const kgPart = f.kg === undefined ? { kg: i.kg, kgAt: i.kgAt } : f.kg && f.kg > 0 ? { kg: f.kg, kgAt: Date.now() } : { kg: undefined, kgAt: undefined };
        return { ...i, ...kgPart, sets, target: byId(i.exId)?.kind === 'plyo' ? `${sets} series` : `${sets} × ${reps}` };
      }),
    })),
  }));
  return refresh({ ...plan, routines, custom: true });
}

export function setSets(plan: Plan, day: number, exId: string, sets: number): Plan {
  const n = Math.max(1, Math.min(8, sets));
  const routines = plan.routines.map((r) => (r.day !== day ? r : {
    ...r, blocks: r.blocks.map((b) => ({
      ...b, items: b.items.map((i, idx) => (i.exId !== exId ? i : { ...i, sets: n, target: byId(i.exId)?.kind === 'weight' ? targetFor(plan.goal, i.exId, n, idx === 0) + (i.target.includes('descanso') ? '' : '') : `${n} series` })),
    })),
  }));
  return refresh({ ...plan, routines, custom: true });
}

/* ───────── análisis ───────── */

export type Fix = { kind: 'add'; day: number; exId: string; sets: number } | { kind: 'remove'; day: number; exId: string };
export type Insight = { id: string; tone: 'good' | 'warn' | 'tip'; icon: string; title: string; text: string; fix?: Fix; fixLabel?: string };
export type GroupStat = { id: GroupId; name: string; sets: number; freq: number; min: number; max: number; status: 'none' | 'low' | 'ok' | 'high' };
export type DayStat = { day: number; name: string; routineName: string; emoji: string; color: string; exercises: number; sets: number; minutes: number; over: boolean };
export type Analysis = {
  score: number; label: string; total: number; sessions: number; plyo: number;
  groups: GroupStat[]; days: DayStat[];
  ratios: { label: string; a: string; b: string; av: number; bv: number; ok: boolean; hint: string }[];
  insights: Insight[];
};

const BASE: Partial<Record<GroupId, [number, number]>> = {
  pecho: [10, 20], espalda: [10, 20], cuadriceps: [8, 18], isquios: [6, 14], gluteos: [4, 12],
  hombros: [8, 16], biceps: [6, 14], triceps: [6, 14], gemelos: [6, 12], abdomen: [4, 10], antebrazos: [0, 8],
};
const SCALE: Record<CoachGoal, number> = { fuerza: 0.75, masa: 1, combo: 1, definicion: 0.9, rendimiento: 0.8, salud: 0.6 };
const MAJOR: GroupId[] = ['pecho', 'espalda', 'cuadriceps', 'isquios', 'hombros'];

export function rangeFor(g: GroupId, goal: CoachGoal): [number, number] {
  const [a, b] = BASE[g] ?? [0, 10];
  const k = SCALE[goal];
  return [Math.max(0, Math.round(a * k)), Math.max(2, Math.round(b * k))];
}

export function analyzePlan(plan: Plan, weak: GroupId[] = []): Analysis {
  const sets = setsByGroup(plan.routines);
  const sport = plan.sportDays ?? [];
  const freq: Record<string, number> = {};
  for (const r of plan.routines) for (const g of new Set(ids(r).map(gOf).filter(Boolean) as GroupId[])) freq[g] = (freq[g] ?? 0) + 1;

  const groups: GroupStat[] = GROUPS.filter((g) => g.id !== 'antebrazos').map((g) => {
    const [min, max] = rangeFor(g.id, plan.goal);
    const n = sets[g.id] ?? 0;
    return { id: g.id, name: g.name, sets: n, freq: freq[g.id] ?? 0, min, max, status: n === 0 ? 'none' : n < min ? 'low' : n > max ? 'high' : 'ok' };
  });

  const days: DayStat[] = plan.routines.map((r) => {
    const minutes = estMinutes(r, plan.goal);
    return {
      day: r.day, name: DAY_NAMES[r.day], routineName: r.name, emoji: r.emoji, color: r.color,
      exercises: ids(r).length, sets: r.blocks.reduce((a, b) => a + b.items.reduce((x, i) => x + i.sets, 0), 0), minutes, over: minutes > plan.minutes + 10,
    };
  });

  const g = (id: GroupId) => sets[id] ?? 0;
  const push = g('pecho') + g('hombros') + g('triceps');
  const pull = g('espalda') + g('biceps');
  const quad = g('cuadriceps'), ham = g('isquios') + g('gluteos') * 0.5;
  const upper = push + pull, lower = g('cuadriceps') + g('isquios') + g('gluteos') + g('gemelos');
  const ratios = [
    { label: 'Empujar vs tirar', a: 'Empuje', b: 'Tirón', av: push, bv: pull, ok: push === 0 || pull / Math.max(1, push) >= 0.75, hint: 'Lo ideal es tirar al menos tanto como empujás: cuida los hombros y la postura.' },
    { label: 'Cuádriceps vs isquios', a: 'Cuádriceps', b: 'Isquios + glúteo', av: quad, bv: Math.round(ham), ok: quad === 0 || ham / Math.max(1, quad) >= 0.6, hint: 'Isquios y glúteos fuertes protegen la rodilla y suman en sprints y fútbol.' },
    { label: 'Tren superior vs inferior', a: 'Superior', b: 'Inferior', av: upper, bv: lower, ok: upper === 0 || lower / Math.max(1, upper) >= 0.35, hint: 'Que la pierna no sea siempre la que sobra.' },
  ];

  const insights: Insight[] = [];
  let penalty = 0;
  const addDay = (grp: GroupId): number | null => {
    if (!plan.routines.length) return null;
    let best: { day: number; sc: number } | null = null;
    for (const r of plan.routines) {
      const total = r.blocks.reduce((a, b) => a + b.items.reduce((x, i) => x + i.sets, 0), 0);
      let sc = (ids(r).some((id) => gOf(id) === grp) ? 3 : 0) + (20 - total) / 10;
      for (const o of plan.routines) if (o !== r && adj(r.day, o.day) && ids(o).some((id) => gOf(id) === grp)) sc -= 2;
      if ((grp === 'cuadriceps' || grp === 'isquios' || grp === 'gluteos') && (sport.includes(r.day) || sport.includes((r.day + 1) % 7))) sc -= 100;
      if (estMinutes(r, plan.goal) > plan.minutes + 5) sc -= 4;
      if (!best || sc > best.sc) best = { day: r.day, sc };
    }
    return best?.day ?? null;
  };
  const pickEx = (grp: GroupId, day: number): string | null => {
    const r = plan.routines.find((x) => x.day === day);
    const have = new Set(r ? ids(r) : []);
    const all = new Set(plan.routines.flatMap(ids));
    const pool = LIB[grp].map((id) => byId(id)).filter((e): e is WeightEx => !!e && e.kind === 'weight' && okFor(e, plan.gear));
    return (pool.find((e) => !all.has(e.id) && !have.has(e.id)) ?? pool.find((e) => !have.has(e.id)))?.id ?? null;
  };
  const addFix = (grp: GroupId, n: number): { fix?: Fix; where?: string } => {
    const day = addDay(grp);
    if (day == null) return {};
    const exId = pickEx(grp, day);
    if (!exId) return {};
    return { fix: { kind: 'add', day, exId, sets: n }, where: `${DAY_NAMES[day].toLowerCase()} (${byId(exId).name})` };
  };

  if (plan.routines.length < 2) { penalty += 15; insights.push({ id: 'few', tone: 'warn', icon: '📅', title: 'Muy pocos días', text: 'Con 1 solo día por semana es difícil progresar. Intentá llegar a 3 o 4 días.' }); }

  // faltantes y flojos
  for (const s of groups) {
    const major = MAJOR.includes(s.id);
    if (s.status === 'none') {
      penalty += major ? 12 : 5;
      const f = addFix(s.id, 3);
      insights.push({ id: 'none-' + s.id, tone: 'warn', icon: '➕', title: `No entrenás ${s.name.toLowerCase()}`, text: `Hoy tiene 0 series por semana y lo recomendable es ${s.min}–${s.max}.${f.where ? ` Lo agregaría el ${f.where}.` : ''}`, fix: f.fix, fixLabel: 'Agregar' });
    } else if (s.status === 'low') {
      penalty += 4;
      const missing = s.min - s.sets;
      const f = addFix(s.id, Math.min(4, Math.max(2, missing)));
      insights.push({ id: 'low-' + s.id, tone: 'tip', icon: '⬆️', title: `Le faltan series a ${s.name.toLowerCase()}`, text: `Tenés ${s.sets} series por semana y para progresar conviene llegar a ${s.min}–${s.max}.${f.where ? ` Sumaría ${f.where}.` : ''}`, fix: f.fix, fixLabel: 'Agregar' });
    } else if (s.status === 'high') {
      penalty += 4;
      let rm: Fix | undefined;
      let bestN = -1;
      for (const r of plan.routines) { const its = r.blocks.flatMap((b) => b.items).filter((i) => gOf(i.exId) === s.id); const n = its.reduce((a, i) => a + i.sets, 0); if (its.length > 1 && n > bestN) { bestN = n; rm = { kind: 'remove', day: r.day, exId: its[its.length - 1].exId }; } }
      insights.push({ id: 'high-' + s.id, tone: 'warn', icon: '⚠️', title: `Mucho volumen de ${s.name.toLowerCase()}`, text: `${s.sets} series por semana es más de lo que se suele recuperar (${s.min}–${s.max}). Sacar un ejercicio te deja más energía para el resto.`, fix: rm, fixLabel: rm ? `Sacar ${byId(rm.exId).name}` : undefined });
    }
  }

  // frecuencia: un grupo grande con muchas series en un solo día
  for (const s of groups) {
    if (!MAJOR.includes(s.id) || s.freq !== 1 || s.sets < 9) continue;
    penalty += 2;
    insights.push({ id: 'freq-' + s.id, tone: 'tip', icon: '🔁', title: `${s.name} una sola vez por semana`, text: `Tenés ${s.sets} series en un solo día. Repartirlas en 2 días (por ejemplo ${Math.ceil(s.sets / 2)} y ${Math.floor(s.sets / 2)}) suele dar mejores resultados.` });
  }

  // desbalances
  for (const r of ratios) {
    if (r.ok) continue;
    penalty += 6;
    let fix: Fix | undefined; let fixLabel: string | undefined;
    const grp: GroupId = r.label.startsWith('Empujar') ? 'espalda' : r.label.startsWith('Cuádriceps') ? 'isquios' : 'cuadriceps';
    const f = addFix(grp, 3);
    if (f.fix) { fix = f.fix; fixLabel = 'Agregar'; }
    insights.push({ id: 'ratio-' + r.label, tone: 'warn', icon: '⚖️', title: `${r.label}: desparejo`, text: `${r.a} ${r.av} series vs ${r.b} ${r.bv}. ${r.hint}`, fix, fixLabel });
  }

  // duración de las sesiones
  for (const d of days) {
    if (d.over) {
      penalty += 3;
      const r = plan.routines.find((x) => x.day === d.day)!;
      const last = r.blocks[r.blocks.length - 1]?.items.slice(-1)[0];
      insights.push({ id: 'long-' + d.day, tone: 'warn', icon: '⏱️', title: `${d.name} se te hace largo`, text: `Tiene ${d.exercises} ejercicios y dura ~${d.minutes} min (tu límite es ${plan.minutes}).`, fix: last ? { kind: 'remove', day: d.day, exId: last.exId } : undefined, fixLabel: last ? `Sacar ${byId(last.exId).name}` : undefined });
    }
  }

  // mismo músculo grande en días seguidos
  const seen = new Set<string>();
  for (const a of plan.routines) for (const b of plan.routines) {
    if (a.day >= b.day && !(a.day === 6 && b.day === 0)) continue;
    if (!adj(a.day, b.day)) continue;
    for (const gr of ['pecho', 'espalda', 'cuadriceps', 'isquios'] as GroupId[]) {
      const sa = a.blocks.flatMap((x) => x.items).filter((i) => gOf(i.exId) === gr).reduce((x, i) => x + i.sets, 0);
      const sb = b.blocks.flatMap((x) => x.items).filter((i) => gOf(i.exId) === gr).reduce((x, i) => x + i.sets, 0);
      const k = [a.day, b.day, gr].join('-');
      if (sa >= 4 && sb >= 4 && !seen.has(k)) { seen.add(k); penalty += 3; insights.push({ id: 'rec-' + k, tone: 'warn', icon: '😮‍💨', title: `${GROUPS.find((x) => x.id === gr)!.name} dos días seguidos`, text: `El ${DAY_NAMES[a.day].toLowerCase()} y el ${DAY_NAMES[b.day].toLowerCase()} cargás fuerte el mismo músculo. Dejá ~48 h entre sesiones pesadas del mismo grupo.` }); }
    }
  }

  // partido
  for (const r of plan.routines) {
    const legs = r.blocks.flatMap((x) => x.items).filter((i) => ['cuadriceps', 'isquios', 'gluteos'].includes(gOf(i.exId) ?? '')).reduce((x, i) => x + i.sets, 0);
    if (legs >= 6 && sport.includes((r.day + 1) % 7)) { penalty += 4; insights.push({ id: 'sport-' + r.day, tone: 'warn', icon: '⚽', title: 'Pierna pesada antes del partido', text: `El ${DAY_NAMES[r.day].toLowerCase()} hacés pierna y al día siguiente jugás. Pasala a otro día o dejala liviana.` }); }
  }

  // puntos flojos del usuario
  for (const w of weak.slice(0, 2)) {
    const s = groups.find((x) => x.id === w);
    if (!s || s.status === 'none' || s.status === 'high' || s.sets > s.max - 2) continue;
    const f = addFix(w, 2);
    insights.push({ id: 'weak-' + w, tone: 'tip', icon: '🎯', title: `${s.name} es tu punto más flojo`, text: `Está por debajo del resto de tus rangos. ${s.sets} series por semana sirve, pero 2 más lo ayudarían a alcanzar al resto.`, fix: f.fix, fixLabel: 'Agregar' });
  }

  // potencia
  const plyo = plan.routines.reduce((a, r) => a + ids(r).filter((id) => { const e = byId(id); return !!e && isTest(e); }).length, 0);
  if ((plan.goal === 'rendimiento' || plan.goal === 'combo') && plyo === 0) {
    penalty += 6;
    const r = plan.routines.find((x) => !sport.includes((x.day + 1) % 7) && !sport.includes(x.day)) ?? plan.routines[0];
    insights.push({ id: 'power', tone: 'warn', icon: '⚡', title: 'Falta la potencia', text: 'Tu objetivo incluye rendimiento pero no tenés saltos ni sprints. Sumá un salto al cajón o sprints cortos al empezar un día de torso.', fix: r ? { kind: 'add', day: r.day, exId: 'box_jump', sets: 4 } : undefined, fixLabel: 'Agregar salto al cajón' });
  }

  // lo bueno
  const good: Insight[] = [];
  if (groups.every((x) => x.status !== 'none')) good.push({ id: 'g-all', tone: 'good', icon: '✅', title: 'Cubrís todo el cuerpo', text: 'No hay ningún grupo grande sin entrenar.' });
  if (ratios[0].ok && push + pull > 0) good.push({ id: 'g-pp', tone: 'good', icon: '✅', title: 'Buen equilibrio empuje / tirón', text: `${push} series de empuje y ${pull} de tirón.` });
  const okN = groups.filter((x) => x.status === 'ok').length;
  if (okN >= 6) good.push({ id: 'g-ok', tone: 'good', icon: '✅', title: `${okN} músculos en el rango ideal`, text: 'Tenés el volumen justo para progresar sin pasarte.' });
  if (!days.some((d) => d.over) && days.length) good.push({ id: 'g-time', tone: 'good', icon: '✅', title: 'Sesiones del largo justo', text: `Ninguna pasa tu límite de ${plan.minutes} min.` });

  const order = { warn: 0, tip: 1, good: 2 } as const;
  const sorted = [...insights, ...good.slice(0, 3)].sort((a, b) => order[a.tone] - order[b.tone]);
  const total = Object.values(sets).reduce((a, b) => a + b, 0);
  const score = plan.routines.length ? Math.max(15, Math.min(100, Math.round(100 - penalty))) : 0;
  const label = !plan.routines.length ? 'Todavía vacío' : score >= 85 ? 'Muy completo' : score >= 70 ? 'Bien armado' : score >= 50 ? 'Se puede mejorar' : 'Le faltan cosas';
  return { score, label, total, sessions: plan.routines.length, plyo, groups, days, ratios, insights: sorted };
}

export function applyFix(plan: Plan, fix: Fix): Plan {
  return fix.kind === 'add' ? addItem(plan, fix.day, fix.exId, fix.sets) : removeItem(plan, fix.day, fix.exId);
}
