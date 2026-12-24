import { EXERCISES, GROUPS, GroupId, WeightEx, byId, Equip } from '../data/exercises';
import { Routine, RoutineBlock, RoutineItem } from '../data/routines';

export type CoachGoal = 'fuerza' | 'masa' | 'combo' | 'definicion' | 'rendimiento' | 'salud';
export type Level = 'principiante' | 'intermedio' | 'avanzado';
export type Gear = 'gym' | 'casa';

export const COACH_GOALS: { id: CoachGoal; name: string; emoji: string; desc: string; color: string }[] = [
  { id: 'masa', name: 'Ganar masa muscular', emoji: '💪', desc: 'Más volumen y músculo. Series de 6–15 repeticiones.', color: '#8B7BFF' },
  { id: 'combo', name: 'Músculo + potencia', emoji: '🚀', desc: 'Pesas para músculo y fuerza + saltos y sprints para rendir mejor. Ideal si jugás al fútbol.', color: '#FFC857' },
  { id: 'fuerza', name: 'Ganar fuerza', emoji: '🏋️', desc: 'Levantar más kilos. Pocas repeticiones, descansos largos.', color: '#FF5C6C' },
  { id: 'definicion', name: 'Perder grasa', emoji: '🔥', desc: 'Mantener músculo y gastar más. Descansos cortos.', color: '#FF8A3D' },
  { id: 'rendimiento', name: 'Rendimiento deportivo', emoji: '⚡', desc: 'Potencia, saltos y velocidad (fútbol y otros) + fuerza.', color: '#2EE6A6' },
  { id: 'salud', name: 'Salud y bienestar', emoji: '🌿', desc: 'Cuerpo completo, simple y sostenible.', color: '#3D9BFF' },
];
export const LEVELS: { id: Level; name: string }[] = [
  { id: 'principiante', name: 'Principiante' }, { id: 'intermedio', name: 'Intermedio' }, { id: 'avanzado', name: 'Avanzado' },
];
export const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const DAY_SHORT = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
export const DAY_ABBR = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];

export type Plan = {
  goal: CoachGoal; level: Level; minutes: number; days: number[]; gear: Gear; createdAt: number;
  routines: Routine[]; tips: string[]; weekly: Record<string, number>; sportDays?: number[];
  /** días que el usuario fijó a mano (el resto los completó el entrenador) */
  picks?: Record<number, Focus>;
  /** true si el plan lo armó o lo editó el usuario a mano */
  custom?: boolean;
  /** false = plan sin entrenador: series y repeticiones puestas por vos, sin correcciones ni sugerencias */
  coach?: boolean;
};

type Param = { cs: number; cr: string; as: number; ar: string; rest: string; restSec: number };
export const PARAMS: Record<CoachGoal, Param> = {
  fuerza: { cs: 4, cr: '3–6', as: 3, ar: '8–10', rest: '2–3 min', restSec: 150 },
  masa: { cs: 4, cr: '6–10', as: 3, ar: '10–15', rest: '60–90 s', restSec: 80 },
  combo: { cs: 4, cr: '6–8', as: 3, ar: '10–12', rest: '90 s', restSec: 90 },
  definicion: { cs: 3, cr: '8–12', as: 3, ar: '12–15', rest: '45–60 s', restSec: 50 },
  rendimiento: { cs: 4, cr: '4–6', as: 3, ar: '8–10', rest: '2 min', restSec: 120 },
  salud: { cs: 3, cr: '8–12', as: 2, ar: '10–15', rest: '60 s', restSec: 60 },
};

// ejercicios por grupo, en orden de prioridad (el primero es el básico)
export const LIB: Record<GroupId, string[]> = {
  pecho: ['press_banca', 'press_inclinado', 'press_mancuernas', 'aperturas', 'fondos_pecho', 'pec_deck', 'press_pecho_maquina', 'cruce_poleas', 'flexiones'],
  espalda: ['dominadas', 'remo_barra', 'jalon', 'remo_polea', 'remo_mancuerna', 'remo_t', 'pullover_polea', 'jalon_cerrado', 'remo_apoyado'],
  hombros: ['press_militar', 'elev_laterales', 'vuelos_posteriores', 'face_pull', 'press_hombros_manc', 'press_arnold'],
  biceps: ['curl_barra', 'curl_martillo', 'curl_bayesian', 'curl_mancuernas', 'curl_polea', 'curl_inclinado'],
  triceps: ['ext_polea', 'press_frances', 'fondos_triceps', 'ext_diagonal', 'patada_triceps', 'ext_sobre_cabeza', 'fondos_banco'],
  antebrazos: ['curl_inverso', 'curl_munecas'],
  abdomen: ['crunch_polea', 'elev_piernas', 'crunch_suelo', 'rueda_abdominal'],
  cuadriceps: ['sentadilla', 'prensa', 'zancadas', 'ext_cuadriceps', 'aductores', 'hack', 'goblet', 'bulgara'],
  isquios: ['curl_femoral', 'curl_femoral_sentado', 'buenos_dias'],
  gluteos: ['hip_thrust', 'rumano', 'patada_polea', 'abduccion'],
  gemelos: ['gemelos_parado', 'gemelos_sentado', 'gemelos_prensa'],
};

type Slot = { g: GroupId; n: number };
type DayT = { name: string; emoji: string; color: string; slots: Slot[] };
const PUSH: DayT = { name: 'Push', emoji: '🟥', color: '#FF5C6C', slots: [{ g: 'pecho', n: 2 }, { g: 'hombros', n: 2 }, { g: 'triceps', n: 2 }] };
const PULL: DayT = { name: 'Pull', emoji: '🟦', color: '#3D9BFF', slots: [{ g: 'espalda', n: 3 }, { g: 'biceps', n: 2 }, { g: 'hombros', n: 1 }] };
const LEGS: DayT = { name: 'Pierna', emoji: '🟩', color: '#2EE6A6', slots: [{ g: 'cuadriceps', n: 2 }, { g: 'isquios', n: 2 }, { g: 'gluteos', n: 1 }, { g: 'gemelos', n: 1 }, { g: 'abdomen', n: 1 }] };
const UPPER: DayT = { name: 'Torso', emoji: '🟨', color: '#FFC857', slots: [{ g: 'pecho', n: 1 }, { g: 'espalda', n: 2 }, { g: 'hombros', n: 1 }, { g: 'biceps', n: 1 }, { g: 'triceps', n: 1 }] };
const LOWER: DayT = { name: 'Pierna y core', emoji: '🟩', color: '#2EE6A6', slots: [{ g: 'cuadriceps', n: 2 }, { g: 'isquios', n: 1 }, { g: 'gluteos', n: 1 }, { g: 'gemelos', n: 1 }, { g: 'abdomen', n: 1 }] };
const FULL: DayT = { name: 'Cuerpo completo', emoji: '🟪', color: '#8B7BFF', slots: [{ g: 'cuadriceps', n: 1 }, { g: 'pecho', n: 1 }, { g: 'espalda', n: 1 }, { g: 'hombros', n: 1 }, { g: 'isquios', n: 1 }, { g: 'abdomen', n: 1 }] };

export type Focus = 'pecho' | 'espalda' | 'pierna' | 'hombros_brazos' | 'push' | 'pull' | 'torso' | 'completo';
export const FOCUS: { id: Focus; name: string; emoji: string }[] = [
  { id: 'pecho', name: 'Pecho', emoji: '🟥' },
  { id: 'espalda', name: 'Espalda', emoji: '🟦' },
  { id: 'pierna', name: 'Pierna', emoji: '🟩' },
  { id: 'hombros_brazos', name: 'Hombros y brazos', emoji: '🟧' },
  { id: 'push', name: 'Push', emoji: '🟥' },
  { id: 'pull', name: 'Pull', emoji: '🟦' },
  { id: 'torso', name: 'Torso', emoji: '🟨' },
  { id: 'completo', name: 'Cuerpo completo', emoji: '🟪' },
];
const PECHO: DayT = { name: 'Pecho', emoji: '🟥', color: '#FF5C6C', slots: [{ g: 'pecho', n: 4 }, { g: 'triceps', n: 1 }] };
const ESPALDA: DayT = { name: 'Espalda', emoji: '🟦', color: '#3D9BFF', slots: [{ g: 'espalda', n: 4 }, { g: 'biceps', n: 1 }] };
const ARMS: DayT = { name: 'Hombros y brazos', emoji: '🟧', color: '#FF9F43', slots: [{ g: 'hombros', n: 2 }, { g: 'biceps', n: 2 }, { g: 'triceps', n: 2 }] };
const DAYT_OF: Record<Focus, DayT> = { pecho: PECHO, espalda: ESPALDA, pierna: LEGS, hombros_brazos: ARMS, push: PUSH, pull: PULL, torso: UPPER, completo: FULL };

/**
 * "Completar mi plan": los días que el usuario fijó quedan como están y los demás se llenan con lo que falta,
 * cuidando que la pierna no caiga pegada a otra pierna ni antes del partido.
 */
function completeWeek(days: number[], picks: Record<number, Focus>, sport: number[], few: boolean): DayT[] {
  const out: (DayT | null)[] = days.map((d) => (picks[d] ? DAYT_OF[picks[d]] : null));
  const counts: Record<string, number> = {};
  const addCounts = (t: DayT, k = 1) => t.slots.forEach((sl) => { counts[sl.g] = (counts[sl.g] ?? 0) + k; });
  out.forEach((t) => t && addCounts(t));
  const bad = (d: number) => sport.includes(d) || sport.includes((d + 1) % 7);
  const adj = (a: number, b: number) => { const x = Math.abs(a - b); return x === 1 || x === 6; };
  const cands = [PUSH, PULL, LEGS, UPPER, ARMS, ...(few ? [FULL] : [])];
  const main = (t: DayT) => t.slots.filter((x) => x.n >= 2).map((x) => x.g);
  out.forEach((cur, i) => {
    if (cur) return;
    let best = cands[0], bestSc = -Infinity;
    for (const t of cands) {
      let sc = 0;
      for (const sl of t.slots) { const c = counts[sl.g] ?? 0; sc += Math.min(sl.n, 2) * (c === 0 ? 3 : c === 1 ? 1 : 0); }
      if (isLegsT(t) && bad(days[i])) sc -= 100;
      out.forEach((o, j) => {
        if (!o || j === i || !adj(days[i], days[j])) return;
        if (isLegsT(t) && isLegsT(o)) sc -= 50;
        main(t).forEach((g) => { if (main(o).includes(g)) sc -= 4; });
        if (o === t) sc -= 3;
      });
      if (sc > bestSc) { bestSc = sc; best = t; }
    }
    out[i] = best; addCounts(best);
  });
  return out as DayT[];
}

function splitFor(n: number, level: Level, goal: CoachGoal): DayT[] {
  if (n <= 2) return [FULL, FULL];
  if (n === 3) return level === 'principiante' || goal === 'salud' || goal === 'definicion' ? [FULL, FULL, FULL] : [PUSH, PULL, LEGS];
  if (n === 4) return [UPPER, LOWER, UPPER, LOWER];
  if (n === 5) return [PUSH, PULL, LEGS, UPPER, LOWER];
  return [PUSH, PULL, LEGS, PUSH, PULL, LEGS];
}

const POWER_A: [string, number, string][] = [['box_jump', 4, '4 × 4'], ['skater', 3, '3 × 5 por lado'], ['sprint_15', 4, '4 × 10–15 m']];
const POWER_B: [string, number, string][] = [['salto_largo', 3, '3 × 4'], ['cambio_dir', 4, '4 rondas'], ['skipping', 3, '3 × 20 s']];

export const okFor = (ex: WeightEx, gear: Gear) => (gear === 'gym' ? true : ex.eq.some((e) => e === 'mancuerna' || e === 'corporal'));
export const eqFor = (ex: WeightEx, gear: Gear): Equip | undefined => (gear === 'gym' ? undefined : ex.eq.includes('mancuerna') ? 'mancuerna' : ex.eq.includes('corporal') ? 'corporal' : undefined);

export type CoachInput = {
  goal: CoachGoal; level: Level; minutes: number; days: number[]; gear: Gear;
  groups: Record<GroupId, number>; nutritionGoal?: 'perder' | 'mantener' | 'ganar'; sportDays?: number[];
  /** días fijados por el usuario: { 1: 'pecho', 2: 'espalda' }. Los días de `days` que no estén acá los completa el entrenador. */
  picks?: Record<number, Focus>;
};

export function autoLevel(overall: number): Level {
  return overall < 25 ? 'principiante' : overall < 55 ? 'intermedio' : 'avanzado';
}
export function defaultDays(n: number): number[] {
  switch (n) {
    case 2: return [2, 5];
    case 3: return [1, 3, 5];
    case 4: return [1, 2, 4, 5];
    case 5: return [1, 2, 3, 4, 5];
    default: return [1, 2, 3, 4, 5, 6];
  }
}

const isLegsT = (t: DayT) => t === LEGS || t === LOWER;
/** Acomoda los tipos de sesión en los días: la pierna pesada lejos del partido y nunca en días seguidos. */
function reorderForSport(types: DayT[], days: number[], sport: number[]): DayT[] {
  if (!sport.length) return types;
  const n = types.length;
  const bad = (d: number) => sport.includes(d) || sport.includes((d + 1) % 7);
  const adj = (a: number, b: number) => Math.abs(a - b) === 1 || Math.abs(a - b) === 6;
  const idx = types.map((_, i) => i);
  let best = types, bestScore = Infinity;
  const perm = (cur: number[], rest: number[]) => {
    if (!rest.length) {
      const arr = cur.map((k) => types[k]);
      let sc = 0;
      for (let i = 0; i < n; i++) {
        if (isLegsT(arr[i]) && bad(days[i])) sc += 100;
        if (isLegsT(arr[i]) && sport.includes((days[i] + 6) % 7)) sc += 3; // piernas cansadas justo después del partido
        for (let j = i + 1; j < n; j++) {
          if (isLegsT(arr[i]) && isLegsT(arr[j]) && adj(days[i], days[j])) sc += 50;
          if (arr[i] === arr[j] && adj(days[i], days[j])) sc += 8;
        }
        if (cur[i] !== i) sc += 1;
      }
      if (sc < bestScore) { bestScore = sc; best = arr; }
      return;
    }
    for (const k of rest) perm([...cur, k], rest.filter((x) => x !== k));
  };
  perm([], idx);
  return best;
}

export function buildPlan(inp: CoachInput): Plan {
  const sport = inp.sportDays ?? [];
  let days = [...inp.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)); // lunes primero
  const free = days.filter((d) => !sport.includes(d)); // el día de partido no se entrena con pesas
  if (free.length >= 2) days = free;
  const n = Math.max(2, Math.min(6, days.length));
  const P = PARAMS[inp.goal];
  const picks = inp.picks ?? {};
  const hasPicks = days.some((d) => picks[d]);
  const split = hasPicks ? completeWeek(days, picks, sport, n <= 3) : reorderForSport(splitFor(n, inp.level, inp.goal), days, sport);
  // puntos débiles: los 2 grupos con menor puntaje (ignora antebrazos)
  const ranked = GROUPS.filter((g) => g.id !== 'antebrazos').map((g) => ({ id: g.id, name: g.name, v: inp.groups[g.id] ?? 0 })).sort((a, b) => a.v - b.v);
  const weak = ranked.slice(0, 2).map((r) => r.id);
  const hasData = ranked.some((r) => r.v > 0);

  const powerDays = inp.goal === 'rendimiento' || inp.goal === 'combo' ? 2 : 0;
  // la potencia va en días de torso o cuerpo completo, lejos del partido; la más "pesada" nunca justo antes del partido
  const nearSport = (d: number) => sport.includes(d) || sport.includes((d + 1) % 7) || sport.includes((d + 6) % 7);
  const powerIdx = new Set<number>();
  if (powerDays > 0) {
    if (n <= 2) split.slice(0, n).forEach((_, i) => powerIdx.add(i));
    else {
      const cand = split.slice(0, n).map((t, i) => i).filter((i) => !isLegsT(split[i]));
      cand.sort((a, b) => Number(nearSport(days[a])) - Number(nearSport(days[b])) || a - b);
      if (cand.length) powerIdx.add(cand[0]);
      const second = cand.slice(1).find((i) => Math.abs(i - cand[0]) >= 2) ?? cand[1];
      if (second != null) powerIdx.add(second);
    }
  }
  let powerCount = 0;
  const perEx = (sets: number) => (sets * (P.restSec + 40)) / 60 + 1;
  const weekly: Record<string, number> = {};
  const seen: Record<string, number> = {};
  const routines: Routine[] = [];

  split.slice(0, n).forEach((t, i) => {
    const variant = (seen[t.name] = (seen[t.name] ?? 0) + 1) - 1;
    const day = days[i];
    const blocks: RoutineBlock[] = [];
    let minutesUsed = 8; // entrada en calor
    const hasPower = powerIdx.has(i);
    if (hasPower) {
      const heavy = !sport.includes((day + 1) % 7) && !sport.includes(day) && powerCount % 2 === 0;
      powerCount++;
      const pw = heavy ? POWER_A : POWER_B;
      blocks.push({ title: `Potencia (${heavy ? 'fresco, antes de pesas' : 'menos carga neural'})`, items: pw.map(([exId, sets, target]) => ({ exId, sets, target })) });
      minutesUsed += pw.reduce((acc, [, sets]) => acc + sets * 1.2 + 1, 0); // misma cuenta que usa el análisis del plan
    }
    // ejercicios de fuerza
    const budget = inp.minutes - minutesUsed - (inp.level === 'principiante' ? 5 : 0);
    const picks: { g: GroupId; ex: WeightEx; main: boolean }[] = [];
    let slots = [...t.slots];
    // cuerpo completo con poco tiempo: cada día arranca por músculos distintos, así en la semana entran todos
    if (t === FULL && variant > 0) { const r = (variant * 2) % slots.length; slots = [...slots.slice(r), ...slots.slice(0, r)]; }
    // los puntos débiles pasan primero dentro del día
    slots.sort((a, b) => Number(weak.includes(b.g)) - Number(weak.includes(a.g)));
    for (const s of slots) {
      const pool = LIB[s.g].map((id) => byId(id)).filter((e): e is WeightEx => !!e && e.kind === 'weight' && okFor(e, inp.gear));
      if (!pool.length) continue;
      for (let k = 0; k < s.n; k++) {
        const ex = pool[(k + (variant % 2)) % pool.length];
        if (!picks.some((p) => p.ex.id === ex.id)) picks.push({ g: s.g, ex, main: k === 0 });
      }
    }
    if (inp.goal === 'definicion' || inp.goal === 'rendimiento' || inp.goal === 'combo') {
      const ab = LIB.abdomen.map((id) => byId(id) as WeightEx).filter((e) => okFor(e, inp.gear));
      if (i % 2 === 1 && ab[0] && !picks.some((p) => p.g === 'abdomen')) picks.push({ g: 'abdomen', ex: ab[0], main: false });
    }
    // recortar por tiempo (saca del final, que es lo menos prioritario)
    // el "principal" con series pesadas solo aplica a los grandes; abdomen, gemelos y brazos van con series de accesorio
    const BIG: GroupId[] = ['pecho', 'espalda', 'hombros', 'cuadriceps', 'isquios', 'gluteos'];
    const sets = (p: { g: GroupId; main: boolean }) => Math.min(5, (p.main && BIG.includes(p.g) ? P.cs : Math.max(2, P.as - (inp.level === 'principiante' ? 1 : 0))) + (weak.includes(p.g) && hasData ? 1 : 0));
    let total = picks.reduce((a, p) => a + perEx(sets(p)), 0);
    // mínimo de ejercicios según el tiempo: con poco tiempo prefiere pocos ejercicios bien hechos a pasarse de hora
    const floor = hasPower ? 3 : inp.minutes >= 75 ? 5 : inp.minutes >= 60 ? 4 : 3;
    // al recortar se sacan primero los ejercicios repetidos del mismo músculo (el 2.º de pecho, el 3.º de espalda…);
    // así ningún músculo se queda sin entrenar solo porque el día es corto
    while (picks.length > floor && total > budget) {
      let k = -1;
      for (let j = picks.length - 1; j >= 0; j--) if (picks.some((q, m) => m < j && q.g === picks[j].g)) { k = j; break; }
      if (k < 0) k = picks.length - 1;
      total -= perEx(sets(picks[k]));
      picks.splice(k, 1);
    }
    // agrupar por músculo
    const byG: Record<string, RoutineItem[]> = {};
    for (const p of picks) {
      const s = sets(p);
      const reps = p.ex.bw ? (inp.goal === 'fuerza' ? '5–8' : '8–12') : p.main ? P.cr : P.ar;
      const eq = eqFor(p.ex, inp.gear);
      (byG[p.g] ??= []).push({ exId: p.ex.id, sets: s, target: `${s} × ${reps} · descanso ${P.rest}`, ...(eq ? { eq } : {}) });
      weekly[p.g] = (weekly[p.g] ?? 0) + s;
      minutesUsed += perEx(s);
    }
    for (const g of Object.keys(byG)) blocks.push({ title: GROUPS.find((x) => x.id === g)!.name + (weak.includes(g as GroupId) && hasData ? ' · punto a mejorar' : ''), items: byG[g] });
    const name = `${t.name}${(t.name === 'Cuerpo completo' || t.name === 'Torso' || t.name === 'Pierna y core') && !hasPicks ? ` ${String.fromCharCode(65 + variant % 3)}` : ''}`;
    routines.push({ id: `plan${i}`, day, short: DAY_ABBR[day], name: `${name}${hasPower ? ' + Potencia' : ''}`, emoji: t.emoji, color: t.color, blocks });
    (routines[routines.length - 1] as Routine & { minutes?: number }).minutes = Math.round(minutesUsed);
  });

  // consejos
  const tips: string[] = [];
  const g = COACH_GOALS.find((x) => x.id === inp.goal)!;
  tips.push(`Descansá ${P.rest} entre series y dejá 1–2 repeticiones "en reserva" (no llegues al fallo siempre).`);
  tips.push(inp.goal === 'fuerza' ? 'Cuando completes todas las series con el tope de repeticiones, subí el peso de a poquito (2–5%).' : 'Cuando completes todas las series con el tope de repeticiones, subí un poco el peso la próxima vez.');
  if (hasData) tips.push(`Tus puntos a mejorar hoy son ${ranked.slice(0, 2).map((r) => r.name).join(' y ')}: les puse una serie extra y los puse primeros en el día, cuando tenés más energía.`);
  else tips.push('Como todavía no tenés marcas, empezá con pesos livianos y anotá tus primeras series: así el entrenador ajusta mejor el próximo plan.');
  const wantNut = inp.goal === 'masa' || inp.goal === 'fuerza' ? 'ganar' : inp.goal === 'definicion' ? 'perder' : 'mantener';
  if (inp.nutritionGoal && inp.nutritionGoal !== wantNut && inp.goal !== 'rendimiento' && inp.goal !== 'salud') {
    tips.push(`En Nutrición tu objetivo está en "${inp.nutritionGoal}", pero este plan va mejor con "${wantNut}". Cambialo en Perfil → Editar.`);
  }
  if (inp.goal === 'definicion') tips.push('Sumá 2–3 caminatas rápidas o sesiones de cardio suave por semana y cuidá la proteína.');
  const legsEve = days.some((d, i) => isLegsT(split[i]) && sport.includes((d + 1) % 7));
  if (sport.length && !legsEve) tips.push(`Como jugás el ${sport.map((d) => DAY_NAMES[d].toLowerCase()).join(' y el ')}, la pierna pesada quedó lejos del partido y la potencia más fuerte la puse a mitad de semana. Si un día de pierna cae justo antes del partido, la app te va a proponer una versión liviana.`);
  if (inp.goal === 'combo') tips.push('Primero la potencia (con las piernas frescas, pocas repeticiones) y después las pesas. Si un día llegás muy cansado, salteá la potencia, no las pesas.');
  if (inp.goal === 'rendimiento') tips.push('Hacé la potencia con las piernas frescas y pocas repeticiones: lo que importa es la calidad, no cansarte.');
  if (hasPicks) {
    const fixed = days.filter((d) => picks[d]).length;
    if (fixed < n) tips.push(`Los días que fijaste quedaron como pediste (${fixed}); los otros ${n - fixed} los completé con lo que te faltaba para cubrir todo el cuerpo.`);
    if (sport.length) days.forEach((d, i) => { if (isLegsT(split[i]) && sport.includes((d + 1) % 7)) tips.push(`Fijaste pierna el ${DAY_NAMES[d].toLowerCase()}, justo antes del partido. Ese día la app te va a proponer una versión liviana para que llegues fresco.`); });
  }
  if (n >= 5) tips.push('Con 5–6 días, escuchá al cuerpo: si llegás muy cansado, sacá una serie a cada ejercicio esa semana.');
  if (n <= 3 && days.length > 1) {
    const gaps = days.map((d, i) => ((days[(i + 1) % days.length] - d + 7) % 7));
    if (Math.min(...gaps) === 1 && n === 3 && split[0].name !== 'Cuerpo completo') tips.push('Intentá dejar al menos un día libre entre sesiones de la misma zona.');
  }
  void g;
  return { goal: inp.goal, level: inp.level, minutes: inp.minutes, days, gear: inp.gear, createdAt: Date.now(), routines, tips, weekly, sportDays: sport, ...(hasPicks ? { picks: Object.fromEntries(days.filter((d) => picks[d]).map((d) => [d, picks[d]])) as Record<number, Focus> } : {}) };
}

export const routineMinutes = (r: Routine) => (r as Routine & { minutes?: number }).minutes ?? 0;
export const allRoutines = (plan: Plan | null | undefined, base: Routine[]) => [...(plan?.routines ?? []), ...base];
export { EXERCISES };


/**
 * Cuando cambia tu semana (por ejemplo pasás el partido del sábado al domingo), el plan se acomoda solo:
 * las sesiones que caían en un día con deporte se mueven al día libre más cercano y se vuelve a ordenar
 * para que la pierna pesada quede lejos. Si armaste el plan a mano, no se toca: solo se actualizan los avisos.
 */
export function replanForSport(plan: Plan, sport: number[], groups: Record<GroupId, number>, nutritionGoal?: 'perder' | 'mantener' | 'ganar'): Plan {
  const same = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
  if (same(plan.sportDays ?? [], sport)) return plan;
  if (plan.custom) return { ...plan, sportDays: sport };
  const used = new Set<number>();
  const remap: Record<number, number> = {};
  const dist = (a: number, b: number) => { const d = Math.abs(a - b); return Math.min(d, 7 - d); };
  for (const d of plan.days) if (!sport.includes(d)) { used.add(d); remap[d] = d; }
  for (const d of plan.days) {
    if (remap[d] != null) continue;
    const free = [0, 1, 2, 3, 4, 5, 6].filter((x) => !sport.includes(x) && !used.has(x))
      .sort((a, b) => dist(a, d) - dist(b, d) || ((a + 6) % 7) - ((b + 6) % 7));
    const to = free[0] ?? d;
    used.add(to); remap[d] = to;
  }
  const days = plan.days.map((d) => remap[d]);
  const picks = plan.picks ? Object.fromEntries(Object.entries(plan.picks).map(([k, v]) => [remap[Number(k)], v])) as Record<number, Focus> : undefined;
  const np = buildPlan({ goal: plan.goal, level: plan.level, minutes: plan.minutes, days, gear: plan.gear, groups, nutritionGoal, sportDays: sport, picks });
  return { ...np, createdAt: plan.createdAt };
}
