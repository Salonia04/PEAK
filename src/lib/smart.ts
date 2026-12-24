import { EXERCISES, GROUPS, GroupId, WeightEx } from '../data/exercises';
import { ROUTINES, Routine, RoutineBlock, RoutineItem, routineItems } from '../data/routines';
import type { Plan } from './coach';
import { ActLog, ActKind, actWord } from './cardio';
import { addDays, dayKey, fromKey } from './ranking';

// ======================================================================================
// Entrenador inteligente.
// Idea: las rutinas no están "pegadas" a un día. El entrenador mira qué sesiones te faltan esta semana
// (según lo que ya hiciste), elige la que toca hoy cuidando tu deporte del finde, y ajusta el contenido
// de cada rutina a lo que de verdad hacés.
// ======================================================================================

export type Kind = 'push' | 'pull' | 'legs' | 'upper' | 'full';
export const KIND_INFO: Record<Kind, { name: string; emoji: string; color: string }> = {
  push: { name: 'Push', emoji: '🟥', color: '#FF5C6C' },
  pull: { name: 'Pull', emoji: '🟦', color: '#3D9BFF' },
  legs: { name: 'Pierna', emoji: '🟩', color: '#2EE6A6' },
  upper: { name: 'Torso', emoji: '🟨', color: '#FFC857' },
  full: { name: 'Cuerpo completo', emoji: '🟪', color: '#8B7BFF' },
};

type LogItem = { exId: string; sets: { kg?: number; reps?: number; value?: number; done: boolean }[]; eq?: string; uni?: boolean };
export type LogLike = { id: string; day: string; t: number; kind?: Kind; routine?: string; items: LogItem[] };

const exOf = (id: string) => EXERCISES.find((e) => e.id === id);
const LEG_GROUPS: GroupId[] = ['cuadriceps', 'isquios', 'gluteos', 'gemelos'];
const PULL_SHOULDER = new Set(['face_pull', 'vuelos_posteriores']);

/** Qué tipo de sesión es, mirando los ejercicios con pesas. null si no hay suficientes. */
export function classify(exIds: string[]): Kind | null {
  let push = 0, pull = 0, legs = 0;
  for (const id of exIds) {
    const ex = exOf(id);
    if (!ex || ex.kind !== 'weight') continue;
    if (LEG_GROUPS.includes(ex.group)) legs++;
    else if (ex.group === 'pecho' || ex.group === 'triceps') push++;
    else if (ex.group === 'hombros') (PULL_SHOULDER.has(id) ? pull++ : push++);
    else if (ex.group === 'espalda' || ex.group === 'biceps' || ex.group === 'antebrazos') pull++;
  }
  const tot = push + pull + legs;
  if (tot < 2) return null;
  const l = legs / tot;
  if (l >= 0.5) return 'legs';
  if (l >= 0.25) return 'full';
  const u = push / (push + pull);
  if (u >= 0.7) return 'push';
  if (u <= 0.3) return 'pull';
  return 'upper';
}
export const kindOfRoutine = (r: Routine): Kind => classify(routineItems(r).map((i) => i.exId)) ?? 'full';
export const kindOfLog = (w: LogLike): Kind | null => w.kind ?? classify(w.items.filter((i) => i.sets.some((s) => s.done)).map((i) => i.exId));

// ---------------------------------------------------------------------------------------
// 1) Las rutinas se ajustan a lo que hacés
// ---------------------------------------------------------------------------------------
export type AdaptInfo = { kind: Kind; sessions: number; added: string[]; dropped: string[]; soft: string[]; resized: string[]; changed: boolean };
const nameOf = (id: string) => exOf(id)?.name ?? id;
const SESSIONS_LOOKBACK = 4;

type Done = { sets: number; reps: number[]; eq?: string; uni?: boolean };
function doneMap(w: LogLike): Map<string, Done> {
  const m = new Map<string, Done>();
  for (const it of w.items) {
    const ds = it.sets.filter((s) => s.done);
    if (!ds.length) continue;
    m.set(it.exId, { sets: ds.length, reps: ds.map((s) => s.reps ?? 0).filter((r) => r > 0), eq: it.eq, uni: it.uni });
  }
  return m;
}
const setsText = (target: string, n: number) => (/^\d+(–\d+)?\s*×/.test(target) ? target.replace(/^\d+(–\d+)?\s*×/, `${n} ×`) : target);

/**
 * Ajusta una rutina con lo que hiciste en tus últimas sesiones del mismo tipo:
 *  - lo que sumaste (ejercicio que hiciste y no estaba) entra enseguida;
 *  - lo que salteás 2 veces seguidas sale; si lo salteaste una vez queda marcado;
 *  - las series y el equipo se acomodan a lo que usás.
 */
export function adaptRoutine(base: Routine, workouts: LogLike[]): { routine: Routine; info: AdaptInfo } {
  const kind = kindOfRoutine(base);
  const info: AdaptInfo = { kind, sessions: 0, added: [], dropped: [], soft: [], resized: [], changed: false };
  const sess = workouts
    .filter((w) => kindOfLog(w) === kind)
    .sort((a, b) => b.t - a.t)
    .slice(0, SESSIONS_LOOKBACK);
  info.sessions = sess.length;
  if (!sess.length) return { routine: base, info };
  const maps = sess.map(doneMap);
  const inTemplate = new Set(routineItems(base).map((i) => i.exId));

  const blocks: RoutineBlock[] = [];
  for (const b of base.blocks) {
    const items: RoutineItem[] = [];
    for (const it of b.items) {
      const ex = exOf(it.exId);
      if (!ex || ex.kind !== 'weight') { items.push(it); continue; } // la pliometría no se toca
      const present = maps.map((m) => m.has(it.exId));
      let misses = 0;
      while (misses < present.length && !present[misses]) misses++;
      if (misses >= 2) { info.dropped.push(nameOf(it.exId)); continue; }
      if (misses === 1) info.soft.push(nameOf(it.exId));
      let out = it;
      if (present[0]) {
        const last = maps[0].get(it.exId)!;
        const prev = maps[1]?.get(it.exId);
        const avg = prev ? Math.round((last.sets + prev.sets) / 2) : last.sets;
        const sets = Math.max(2, Math.min(6, avg));
        out = { ...it, sets, target: setsText(it.target, sets) };
        if (sets !== it.sets) info.resized.push(`${nameOf(it.exId)}: ${it.sets}→${sets} series`);
        if (last.eq) out = { ...out, eq: last.eq as RoutineItem['eq'], uni: last.uni };
      }
      items.push(out);
    }
    if (items.length) blocks.push({ ...b, items });
  }

  // ejercicios nuevos: los de la última sesión, o los que repetiste en 2 de las últimas 3
  const recent = maps.slice(0, 3);
  const seen = new Set<string>();
  const newcomers: { id: string; d: Done }[] = [];
  recent.forEach((m, si) => {
    for (const [id, d] of m) {
      if (inTemplate.has(id) || seen.has(id)) continue;
      const ex = exOf(id);
      if (!ex || ex.kind !== 'weight') continue;
      const count = recent.filter((x) => x.has(id)).length;
      const inLast = si === 0 && d.sets >= 2;
      if (inLast || count >= 2) { seen.add(id); newcomers.push({ id, d }); }
    }
  });
  for (const { id, d } of newcomers) {
    const ex = exOf(id) as WeightEx;
    const sets = Math.max(2, Math.min(5, d.sets));
    const lo = d.reps.length ? Math.min(...d.reps) : 10;
    const hi = d.reps.length ? Math.max(...d.reps) : 12;
    const item: RoutineItem = { exId: id, sets, target: `${sets} × ${lo === hi ? lo : `${lo}–${hi}`}`, ...(d.eq ? { eq: d.eq as RoutineItem['eq'] } : {}), ...(d.uni ? { uni: true } : {}) };
    // va con los ejercicios del mismo músculo; si no hay, en un bloque nuevo
    const bi = blocks.findIndex((b) => b.items.some((x) => (exOf(x.exId) as WeightEx | undefined)?.group === ex.group));
    if (bi >= 0) {
      const idx = blocks[bi].items.map((x) => (exOf(x.exId) as WeightEx | undefined)?.group).lastIndexOf(ex.group);
      blocks[bi] = { ...blocks[bi], items: [...blocks[bi].items.slice(0, idx + 1), item, ...blocks[bi].items.slice(idx + 1)] };
    } else {
      blocks.push({ title: GROUPS.find((g) => g.id === ex.group)?.name ?? 'Extra', items: [item] });
    }
    info.added.push(nameOf(id));
  }

  info.changed = !!(info.added.length || info.dropped.length || info.resized.length);
  return { routine: info.changed ? { ...base, blocks } : base, info };
}

/**
 * Con dos rutinas del mismo tipo (Torso A y Torso B, por ejemplo) cada entrenamiento se le asigna a la que más se le parece,
 * para no sacar de A lo que solo hacés en B.
 */
export function adaptAll(routines: Routine[], workouts: LogLike[]) {
  const out: Routine[] = [];
  const infos: Record<string, AdaptInfo> = {};
  const byKind: Record<string, Routine[]> = {};
  routines.forEach((r) => { (byKind[kindOfRoutine(r)] ??= []).push(r); });
  const mine: Record<string, LogLike[]> = {};
  for (const w of workouts) {
    const k = kindOfLog(w);
    const group = k ? byKind[k] : null;
    if (!group?.length) continue;
    const ids = new Set(w.items.filter((i) => i.sets.some((x) => x.done)).map((i) => i.exId));
    let best = group[0], bestSc = -1;
    for (const r of group) {
      const its = new Set(routineItems(r).map((i) => i.exId));
      let inter = 0; ids.forEach((e) => { if (its.has(e)) inter++; });
      const sc = inter / Math.max(1, ids.size + its.size - inter) + (w.routine === r.id ? 2 : 0);
      if (sc > bestSc) { bestSc = sc; best = r; }
    }
    (mine[best.id] ??= []).push(w);
  }
  for (const r of routines) {
    const a = adaptRoutine(r, mine[r.id] ?? []);
    out.push(a.routine);
    infos[r.id] = a.info;
  }
  return { routines: out, infos };
}

export const baseRoutines = (plan: Plan | null | undefined): Routine[] => (plan?.routines.length ? plan.routines : ROUTINES);

// ---------------------------------------------------------------------------------------
// 2) Deporte del finde
// ---------------------------------------------------------------------------------------
/** Días de la semana (0 = domingo) en los que jugaste al menos 2 veces en las últimas 6 semanas. */
export function detectSportDays(acts: Pick<ActLog, 'kind' | 'day' | 'minutes'>[], now = new Date()): number[] {
  const since = dayKey(addDays(now, -42));
  const cnt: Record<number, number> = {};
  for (const a of acts) {
    if (a.kind !== 'futbol' || a.minutes < 30 || a.day < since) continue;
    const d = fromKey(a.day).getDay();
    cnt[d] = (cnt[d] ?? 0) + 1;
  }
  return Object.keys(cnt).map(Number).filter((d) => cnt[d] >= 2);
}
export const sportDaysOf = (manual: number[], acts: Pick<ActLog, 'kind' | 'day' | 'minutes'>[], now = new Date()) =>
  [...new Set([...manual, ...detectSportDays(acts, now)])].sort();

const HEAVY_LEG = new Set(['sentadilla', 'sentadilla_frontal', 'sentadilla_smith', 'sentadilla_sumo', 'prensa', 'hack', 'bulgara', 'zancadas', 'goblet', 'rumano', 'buenos_dias', 'hip_thrust', 'gemelos_prensa', 'peso_muerto', 'peso_muerto_sumo']);
/** Versión liviana de una sesión con piernas: sin los ejercicios pesados, pocas series. */
export function lightLegs(r: Routine): Routine | null {
  const blocks: RoutineBlock[] = [];
  for (const b of r.blocks) {
    const items = b.items
      .filter((i) => {
        const ex = exOf(i.exId);
        return ex && ex.kind === 'weight' && !HEAVY_LEG.has(i.exId) && (LEG_GROUPS.includes(ex.group) || ex.group === 'abdomen');
      })
      .map((i) => ({ ...i, sets: Math.min(2, i.sets), target: `2 × 12–15 · liviana` }));
    if (items.length) blocks.push({ ...b, items });
  }
  if (routineItems({ ...r, blocks }).length < 2) return null;
  return { ...r, id: `${r.id}-light`, name: `${r.name.replace(/\s*\+.*$/, '')} liviana`, blocks };
}

// ---------------------------------------------------------------------------------------
// 3) Qué toca hoy
// ---------------------------------------------------------------------------------------
export type Slot = { routine: Routine; kind: Kind; day: number; done: boolean };
const monIdx = (d: number) => (d + 6) % 7; // lunes = 0
export const weekStart = (now: Date) => addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), -monIdx(now.getDay()));

/** Una rutina de torso completo la "cumple" un push o un pull; una de cuerpo completo cumple cualquiera menos pierna pura. */
const absorbs = (slot: Kind, done: Kind) => (slot === 'upper' && (done === 'push' || done === 'pull')) || (slot === 'full' && done !== 'legs');

export function weekSlots(routines: Routine[], workouts: LogLike[], now: Date): Slot[] {
  const slots: Slot[] = [...routines].sort((a, b) => monIdx(a.day) - monIdx(b.day)).map((r) => ({ routine: r, kind: kindOfRoutine(r), day: r.day, done: false }));
  const from = dayKey(weekStart(now));
  const mine = workouts.filter((w) => w.day >= from && w.day <= dayKey(now)).sort((a, b) => a.t - b.t);
  for (const w of mine) {
    const k = kindOfLog(w);
    if (!k) continue;
    const s = slots.find((x) => !x.done && x.kind === k) ?? slots.find((x) => !x.done && absorbs(x.kind, k));
    if (s) s.done = true;
  }
  return slots;
}

export type Today = {
  state: 'trained' | 'session' | 'rest';
  routine?: Routine;
  kind?: Kind;
  light?: boolean;
  /** la sesión elegida no es la que tocaba por día */
  moved?: boolean;
  reasons: string[];
  others: Routine[];
  weekDone: number;
  weekTotal: number;
  slots: Slot[];
};

const isLegsLike = (k: Kind) => k === 'legs' || k === 'full';
const heavyActivity = (a: Pick<ActLog, 'kind' | 'minutes' | 'km'>) => (a.kind === 'futbol' && a.minutes >= 30) || (a.kind === 'correr' && ((a.km ?? 0) >= 8 || a.minutes >= 50));

export function suggestToday(args: {
  routines: Routine[]; workouts: LogLike[]; activities: Pick<ActLog, 'kind' | 'day' | 'minutes' | 'km'>[]; sportDays: number[]; acts?: Record<number, ActKind>; now?: Date;
}): Today {
  const now = args.now ?? new Date();
  const todayK = dayKey(now);
  const yK = dayKey(addDays(now, -1));
  const dow = now.getDay();
  const slots = weekSlots(args.routines, args.workouts, now);
  const base = { weekDone: slots.filter((s) => s.done).length, weekTotal: slots.length, slots, others: [] as Routine[], reasons: [] as string[] };

  if (args.workouts.some((w) => w.day === todayK)) return { ...base, state: 'trained' };

  const pending = slots.filter((s) => !s.done);
  const word = (d: number) => actWord(args.acts?.[d] ?? 'futbol');
  const sportToday = args.sportDays.includes(dow);
  const sportTomorrow = args.sportDays.includes((dow + 1) % 7);
  const sportYesterday = args.sportDays.includes((dow + 6) % 7) || args.activities.some((a) => a.day === yK && heavyActivity(a));
  const playedToday = args.activities.some((a) => a.day === todayK && heavyActivity(a));
  const yWorkout = args.workouts.filter((w) => w.day === yK).map(kindOfLog).filter(Boolean)[0] as Kind | undefined;

  if (sportToday || playedToday) {
    return { ...base, state: 'rest', reasons: [playedToday ? 'Hoy ya jugaste: eso cuenta como tu entrenamiento del día.' : `Hoy tenés ${word(dow)}: llegá fresco. Si querés, un poco de movilidad o algo suave.`], others: pending.map((s) => s.routine) };
  }
  if (!pending.length) {
    return { ...base, state: 'rest', reasons: ['¡Completaste todas las sesiones de la semana! Descansá o hacé algo libre.'] };
  }
  const todayIdx = monIdx(dow);
  // la sesión que tiene fijada hoy va primero; después las que quedaron atrasadas
  const eligible = pending.filter((s) => monIdx(s.day) <= todayIdx).sort((a, b) => Number(b.day === dow) - Number(a.day === dow));
  if (!eligible.length) {
    const next = pending[0];
    return { ...base, state: 'rest', reasons: [`Hoy no tenés sesión. Lo próximo es ${next.routine.name} (${['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][next.day]}).`], others: pending.map((s) => s.routine) };
  }

  const problem = (s: Slot): { text: string; hard: boolean } | null => {
    if (isLegsLike(s.kind) && sportTomorrow) return { text: `Mañana tenés ${word((dow + 1) % 7)}: hoy evitamos la pierna pesada para que llegues fresco.`, hard: true };
    if (isLegsLike(s.kind) && sportYesterday) return { text: args.sportDays.includes((dow + 6) % 7) ? `Ayer tuviste ${word((dow + 6) % 7)}: las piernas todavía están cargadas.` : 'Ayer jugaste: las piernas todavía están cargadas.', hard: true };
    if (s.kind === 'legs' && yWorkout === 'legs') return { text: 'Ayer hiciste pierna: hoy toca descansarla.', hard: true };
    if (yWorkout && s.kind === yWorkout) return { text: `Ayer ya hiciste ${KIND_INFO[yWorkout].name}.`, hard: false };
    return null;
  };

  const notes: string[] = [];
  let pick: Slot | undefined;
  for (const s of eligible) {
    const p = problem(s);
    if (!p) { pick = s; break; }
    notes.push(p.text);
  }
  let light = false;
  let routine: Routine | undefined;
  if (!pick) {
    // todas tienen un problema: si alguna solo es "repetida de ayer", va esa; si es pierna, versión liviana
    const soft = eligible.find((s) => !problem(s)!.hard);
    if (soft) pick = soft;
    else {
      const legSlot = eligible.find((s) => isLegsLike(s.kind)) ?? eligible[0];
      const lg = lightLegs(legSlot.routine);
      if (lg) { pick = legSlot; routine = lg; light = true; }
      else return { ...base, state: 'rest', reasons: [...new Set(notes)], others: pending.map((s) => s.routine) };
    }
  }
  const chosen = pick!;
  const reasons: string[] = [];
  const doneNames = slots.filter((s) => s.done).map((s) => KIND_INFO[s.kind].name);
  const moved = chosen !== eligible[0] || chosen.day !== dow;
  if (doneNames.length) reasons.push(`Esta semana ya hiciste ${doneNames.join(' y ')}.`);
  if (chosen.day !== dow) reasons.push(`Te quedó pendiente ${KIND_INFO[chosen.kind].name} (tocaba el ${['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][chosen.day]}).`);
  if (notes.length && chosen !== eligible[0]) reasons.push(...[...new Set(notes)]);
  if (light) reasons.push(...[...new Set(notes)], 'Hoy va una versión liviana: sin sentadilla ni peso muerto.');
  if (!reasons.length) reasons.push('Es la sesión que toca según tu semana.');
  return {
    ...base, state: 'session', routine: routine ?? chosen.routine, kind: chosen.kind, light, moved, reasons,
    others: pending.filter((s) => s !== chosen).map((s) => s.routine),
  };
}
