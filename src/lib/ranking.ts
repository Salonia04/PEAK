import { EXERCISES, GROUPS, GroupId, StatId, Exercise, PlyoEx, WeightEx, Cfg, byId, cfgMult } from '../data/exercises';
import { RANK_MIN, RANKS, TIER_MIN, TIERS } from '../theme';

export type Sex = 'M' | 'F' | 'X';
export type Best = { raw: number; score: number; kg?: number; reps?: number; value?: number; t: number; eq?: string; uni?: boolean };
export type Bests = Record<string, Best>;

export const sexFactor = (s: Sex) => (s === 'M' ? 1 : s === 'F' ? 0.68 : 0.85);
export const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));

/** 1RM estimado (Epley). Por encima de 15 reps la estimación no es fiable, se topea. */
export const e1rm = (load: number, reps: number) => (reps <= 1 ? load : load * (1 + Math.min(reps, 15) / 30));

export type SetInput = { kg?: number; reps?: number; value?: number };

/** Devuelve el valor "bruto" de una serie (1RM estimado o marca) o null si la serie no es válida. */
export function rawOf(ex: Exercise, s: SetInput, bw: number): number | null {
  if (ex.kind === 'plyo') {
    return s.value && s.value > 0 ? s.value : null;
  }
  const reps = s.reps ?? 0;
  const kg = s.kg ?? 0;
  if (reps <= 0) return null;
  if (ex.bw) return e1rm(bw + Math.max(0, kg), reps);
  if (kg <= 0) return null;
  return e1rm(kg, reps);
}

// ---- Cuerpo y escala ----
export type Scale = 'personal' | 'universal';
export type Body = { weight: number; height: number; sex: Sex; scale: Scale };
export const bodyOf = (p: { weight: number; height: number; sex: Sex; scale?: Scale }): Body => ({ weight: p.weight, height: p.height, sex: p.sex, scale: p.scale ?? 'personal' });

/** Peso "ideal" para la altura (IMC 22,5). */
export const idealWeight = (heightCm: number) => 22.5 * (heightCm / 100) ** 2;
/** Masa efectiva: mezcla el peso real con el esperable para la altura, así dos personas de igual peso pero distinta altura no puntúan igual. */
export const effMass = (b: Pick<Body, 'weight' | 'height'>) => 0.75 * b.weight + 0.25 * idealWeight(b.height);
/**
 * Divisor de tamaño. En escala "personal" la fuerza esperable crece con la masa^(2/3) (ley alométrica), así una persona de 55 kg
 * y una de 100 kg pueden llegar a los mismos tiers con marcas muy distintas. En escala "universal" todos se miden contra 75 kg:
 * los tiers pasan a ser kilos absolutos y se pueden comparar entre personas.
 */
export const sizeDiv = (b: Body) => (b.scale === 'universal' ? 75 : effMass(b) ** (2 / 3) * 75 ** (1 / 3));
const sexMul = (b: Body) => (b.scale === 'universal' ? 1 : sexFactor(b.sex));

/**
 * Peso corporal: el "1" de partida ya es tu propio peso, así que una dominada sola no puede valer la mitad de la escala.
 * Para estos ejercicios el puntaje mide cuánto pasás de BW_BASE veces tu peso (1RM estimado de peso + lastre, dividido por tu peso).
 * Con 70 kg: 1 dominada ≈ 10 pts, 3 reps ≈ 20, 10 reps ≈ 43, +20 kg × 5 ≈ 60.
 */
export const BW_BASE = 0.9;
const bwSex = (b: Body) => (b.scale === 'universal' ? 1 : 0.5 + 0.5 * sexFactor(b.sex));
const bwDiv = (b: Body) => (b.scale === 'universal' ? 75 : b.weight);

/**
 * Curva fuerza → puntaje. `f` es tu 1RM estimado dividido por el nivel ÉLITE del ejercicio para tu cuerpo (ex.std = ratio élite).
 * Los puntos de anclaje salen de las tablas de fuerza de StrengthLevel (cientos de miles de levantadores):
 *   principiante ≈ 0,34 · novato ≈ 0,47 · intermedio ≈ 0,63 · avanzado ≈ 0,81 · élite ≈ 1,00 del nivel élite.
 * Hierro = por debajo de "principiante"; Bronce = principiante; Plata = novato/intermedio; Oro = intermedio/avanzado;
 * Platino = avanzado; Diamante = casi élite; Maestro = élite (top 5 %); Leyenda = por encima de élite.
 */
const CURVE: [number, number][] = [[0, 0], [0.34, 12], [0.47, 25], [0.63, 40], [0.81, 55], [0.92, 70], [1, 83], [1.12, 94], [1.22, 100]];
const curve = (f: number) => {
  if (f <= 0) return 0;
  for (let i = 1; i < CURVE.length; i++) {
    if (f <= CURVE[i][0]) { const [x0, y0] = CURVE[i - 1], [x1, y1] = CURVE[i]; return y0 + ((f - x0) / (x1 - x0)) * (y1 - y0); }
  }
  return 100;
};
const curveInv = (sc: number) => {
  if (sc <= 0) return 0;
  for (let i = 1; i < CURVE.length; i++) {
    if (sc <= CURVE[i][1]) { const [x0, y0] = CURVE[i - 1], [x1, y1] = CURVE[i]; return x0 + ((sc - y0) / (y1 - y0)) * (x1 - x0); }
  }
  return CURVE[CURVE.length - 1][0];
};

export function scoreOf(ex: Exercise, raw: number, b: Body, cfg?: Cfg): number {
  if (ex.kind === 'plyo') {
    return clamp(((raw - ex.lo) / (ex.hi - ex.lo)) * 100);
  }
  if (ex.bw) return clamp(((raw / bwDiv(b) - BW_BASE) / ((ex.std - BW_BASE) * bwSex(b))) * 100);
  return clamp(curve(raw / sizeDiv(b) / (ex.std * cfgMult(ex, cfg) * sexMul(b))));
}

/** Valor bruto necesario para llegar a cierto score. */
export function rawForScore(ex: Exercise, score: number, b: Body, cfg?: Cfg): number {
  if (ex.kind === 'plyo') return ex.lo + (score / 100) * (ex.hi - ex.lo);
  if (ex.bw) return (BW_BASE + (score / 100) * (ex.std - BW_BASE) * bwSex(b)) * bwDiv(b);
  return curveInv(score) * ex.std * cfgMult(ex, cfg) * sexMul(b) * sizeDiv(b);
}

/** Cuántos kg hay que mover (para cierta cantidad de reps) para igualar un 1RM estimado. */
export function kgForRaw(ex: WeightEx, raw: number, reps: number, bw: number) {
  const load = reps <= 1 ? raw : raw / (1 + Math.min(reps, 15) / 30);
  return Math.max(0, ex.bw ? load - bw : load);
}

export const tierIndex = (score: number) => {
  let idx = 0;
  TIER_MIN.forEach((m, i) => { if (score >= m) idx = i; });
  return idx;
};
export const tierName = (score: number) => TIERS[tierIndex(score)];

export const GROUP_IDS = GROUPS.map((g) => g.id);

export function groupScores(bests: Bests): Record<GroupId, number> {
  const out = {} as Record<GroupId, number>;
  for (const g of GROUPS) {
    const scores = EXERCISES.filter((e) => e.group === g.id)
      .map((e) => bests[e.id]?.score)
      .filter((v): v is number => typeof v === 'number');
    out[g.id] = scores.length ? 0.7 * Math.max(...scores) + 0.3 * (scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  }
  return out;
}

export function overallScore(gs: Record<GroupId, number>): number {
  let sum = 0, wsum = 0;
  for (const g of GROUPS) { sum += gs[g.id] * g.weight; wsum += g.weight; }
  return sum / wsum;
}

export type RankInfo = {
  idx: number;
  name: string;
  div: '' | 'I' | 'II' | 'III';
  lp: number; // 0-99 dentro de la división
  label: string; // "Plata II"
  band: number; // 0-1 progreso dentro del rango
  nextAt: number | null; // score para el siguiente rango
  c1: string;
  c2: string;
};

export function rankInfo(score: number): RankInfo {
  let idx = 0;
  RANK_MIN.forEach((m, i) => { if (score >= m) idx = i; });
  const lo = RANK_MIN[idx];
  const hi = RANK_MIN[idx + 1] ?? 100;
  const band = clamp((score - lo) / (hi - lo), 0, 1);
  let div: RankInfo['div'] = '';
  let lp = Math.round(band * 99);
  if (idx < RANKS.length - 1) {
    const third = band * 3;
    const d = Math.min(2, Math.floor(third));
    div = (['I', 'II', 'III'] as const)[d]; // I es la más baja de cada rango y III la más alta
    lp = Math.round((third - d) * 99);
  }
  const r = RANKS[idx];
  return { idx, name: r.name, div, lp, label: div ? `${r.name} ${div}` : r.name, band, nextAt: RANK_MIN[idx + 1] ?? null, c1: r.c1, c2: r.c2 };
}

/** Un número que crece con cada división para detectar subidas. */
export const rankStep = (score: number) => {
  const r = rankInfo(score);
  const d = r.div === 'I' ? 0 : r.div === 'II' ? 1 : r.div === 'III' ? 2 : 2;
  return r.idx * 3 + d;
};

export function computeStats(bests: Bests, groups: Record<GroupId, number>, cardio = 0): Record<StatId, number> {
  const fuerza = overallScore(groups);
  const agg = (stat: PlyoEx['stat']) => {
    const sc = EXERCISES.filter((e): e is PlyoEx => e.kind === 'plyo' && e.stat === stat)
      .map((e) => bests[e.id]?.score)
      .filter((v): v is number => typeof v === 'number');
    return sc.length ? 0.7 * Math.max(...sc) + 0.3 * (sc.reduce((a, b) => a + b, 0) / sc.length) : 0;
  };
  const salto = agg('salto');
  return {
    fuerza,
    salto,
    agilidad: agg('agilidad'),
    velocidad: agg('velocidad'),
    resistencia: Math.max(agg('resistencia'), cardio),
    potencia: salto > 0 ? 0.5 * fuerza + 0.5 * salto : fuerza * 0.4,
  };
}

// ---- Nivel / XP ----
export const levelOf = (xp: number) => Math.floor(Math.sqrt(Math.max(0, xp) / 60)) + 1;
export const xpForLevel = (l: number) => 60 * (l - 1) * (l - 1);
export const levelProgress = (xp: number) => {
  const l = levelOf(xp);
  const a = xpForLevel(l);
  const b = xpForLevel(l + 1);
  return { level: l, into: xp - a, need: b - a, pct: (xp - a) / (b - a) };
};
export const startingXp = (overall: number) => Math.round(overall * 40);

// ---- Predicciones ----
/** Regresión lineal sobre los últimos puntos: días estimados hasta alcanzar el objetivo. */
export function predictDays(hist: { t: number; v: number }[], target: number): number | null {
  const pts = hist.slice(-10);
  if (pts.length < 2) return null;
  const t0 = pts[0].t;
  const xs = pts.map((p) => (p.t - t0) / 86400000);
  const ys = pts.map((p) => p.v);
  const n = pts.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
  if (den < 0.5) return null;
  const slope = num / den; // puntos por día
  if (slope <= 0.005) return null;
  const cur = ys[n - 1];
  if (cur >= target) return 0;
  return Math.min(365, Math.ceil((target - cur) / slope));
}

// ---- Fechas / racha ----
export const dayKey = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};
export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/** Días de semana (0 = domingo … 6 = sábado) en los que, si no entrenás, se corta la racha. */
export const DEFAULT_REQUIRED = [1, 2, 3, 4, 5];
/**
 * Con plan: solo cuentan tus días de entrenamiento (si entrenás 3 veces por semana, los otros días son de descanso).
 * Sin plan: de lunes a viernes. Los días que marcaste con un deporte (partido, boxeo…) también son libres.
 */
export function requiredDays(plan: { days: number[] } | null | undefined, freeDays: number[] = []) {
  const base = plan?.days?.length ? plan.days : DEFAULT_REQUIRED;
  return base.filter((d) => !freeDays.includes(d));
}

/**
 * Racha flexible: los días que entrenás suman; un día que no entrenás solo la corta si era un día "obligatorio"
 * (de tu plan). Los días de descanso o de fin de semana sin entrenar no la cortan, y si entrenás en uno, suma igual.
 */
export function streakInfo(keys: string[], required: number[] = DEFAULT_REQUIRED, closedDays: string[] = []) {
  const set = new Set(keys);
  const closed = new Set(closedDays); // gimnasio cerrado: ese día ni corta la racha ni suma
  const req = new Set(required);
  const today = new Date();
  const todayK = dayKey(today);
  const sorted = [...set].sort();
  const first = sorted.length ? fromKey(sorted[0]) : null;
  const run: string[] = [];
  if (first) {
    let d = set.has(todayK) ? today : addDays(today, -1);
    while (d.getTime() >= first.getTime()) {
      const k = dayKey(d);
      if (set.has(k)) run.push(k);
      else if (closed.has(k)) { /* gym cerrado: se saltea */ }
      else if (req.has(d.getDay())) break;
      d = addDays(d, -1);
    }
  }
  // mejor racha histórica
  let best = 0, cnt = 0;
  if (first) {
    for (let d = new Date(first); dayKey(d) < todayK || dayKey(d) === todayK; d = addDays(d, 1)) {
      const k = dayKey(d);
      if (set.has(k)) { cnt++; best = Math.max(best, cnt); }
      else if (k !== todayK && !closed.has(k) && req.has(d.getDay())) cnt = 0;
    }
  }
  const trainedToday = set.has(todayK);
  return {
    current: run.length, best, trainedToday,
    /** hoy es un día libre (descanso/finde): no entrenar no corta la racha */
    freeToday: !trainedToday && (closed.has(todayK) || !req.has(today.getDay())),
    closedToday: closed.has(todayK),
    days: new Set(run),
  };
}

export const fmt = (n: number, d = 0) => n.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: d });
export const exName = (id: string) => byId(id)?.name ?? id;

// ---- Reconstrucción de marcas al cambiar peso/altura/escala ----
export type HistEntry = { t: number; raw: number; score: number; kg?: number; reps?: number; value?: number; eq?: string; uni?: boolean };
export type ExHistory = Record<string, HistEntry[]>;
export type HistPoint = { t: number; overall: number; groups: Record<GroupId, number> };

/** Recalcula todos los puntajes desde las marcas crudas con el cuerpo/escala actuales. */
export function rebuild(body: Body, hist: ExHistory) {
  const exHistory: ExHistory = {};
  const bests: Bests = {};
  const flat: { id: string; e: HistEntry }[] = [];
  for (const id of Object.keys(hist)) {
    const ex = byId(id);
    if (!ex) continue;
    exHistory[id] = hist[id].map((e) => {
      const score = scoreOf(ex, e.raw, body, ex.kind === 'weight' ? { eq: e.eq as Cfg['eq'], uni: e.uni } : undefined);
      const ne = { ...e, score };
      flat.push({ id, e: ne });
      const old = bests[id];
      if (!old || score >= old.score) bests[id] = { raw: e.raw, score, kg: e.kg, reps: e.reps, value: e.value, t: e.t, eq: e.eq, uni: e.uni };
      return ne;
    });
  }
  flat.sort((a, b) => a.e.t - b.e.t);
  const running: Bests = {};
  const scoreHistory: HistPoint[] = [];
  for (let i = 0; i < flat.length; i++) {
    const { id, e } = flat[i];
    const old = running[id];
    if (!old || e.score >= old.score) running[id] = { raw: e.raw, score: e.score, t: e.t };
    if (i === flat.length - 1 || flat[i + 1].e.t !== e.t) {
      const groups = groupScores(running);
      scoreHistory.push({ t: e.t, overall: overallScore(groups), groups });
    }
  }
  return { bests, exHistory, scoreHistory };
}
