import { EXERCISES } from '../data/exercises';
import { TIER_MIN, TIERS } from '../theme';
import { Bests, clamp, tierIndex } from './ranking';

/**
 * Ligas: dependen SOLO de los tiers de tus ejercicios.
 * Cada ejercicio vale su tier (D=1 … X=8) más lo avanzado dentro de ese tier (0–1). Los que no hiciste valen 0.
 * Se promedia siempre sobre un mínimo de 10 ejercicios distintos; si registraste más, se cuentan todos.
 * Los puntos de liga son ese promedio × 10.
 */
export const MIN_SLOTS = 10;

export type League = { id: string; name: string; min: number; c1: string; c2: string; motto: string };
export const LEAGUES: League[] = [
  { id: 'F', name: 'Liga F', min: 0, c1: '#A89C90', c2: '#5E554E', motto: 'Largada' },
  { id: 'E', name: 'Liga E', min: 18, c1: '#F0AE66', c2: '#8F4E1C', motto: 'Bronce' },
  { id: 'D', name: 'Liga D', min: 28, c1: '#EAF1FA', c2: '#8493A9', motto: 'Plata' },
  { id: 'C', name: 'Liga C', min: 38, c1: '#FFE680', c2: '#C48A0A', motto: 'Oro' },
  { id: 'B', name: 'Liga B', min: 48, c1: '#74F5D0', c2: '#0C8A6B', motto: 'Esmeralda' },
  { id: 'A', name: 'Liga A', min: 58, c1: '#FF8F8F', c2: '#B01229', motto: 'Rubí · los mejores' },
  { id: 'S', name: 'Liga S', min: 68, c1: '#C9A6FF', c2: '#4D7CFF', motto: 'Solo la élite' },
];

/** Valor de un ejercicio según su score: tier (1–8) + avance dentro del tier. */
export function exerciseValue(score: number) {
  const i = tierIndex(score);
  const lo = TIER_MIN[i];
  const hi = TIER_MIN[i + 1] ?? 100;
  return i + 1 + clamp((score - lo) / (hi - lo), 0, 1);
}

export type LeagueInfo = {
  idx: number; league: League; next: League | null;
  pts: number; counted: number; slots: number; missing: number;
  /** progreso 0–1 hasta la próxima liga */
  progress: number; toNext: number;
};

export function leagueInfo(bests: Bests): LeagueInfo {
  const known = new Set(EXERCISES.map((e) => e.id));
  const vals = Object.entries(bests).filter(([id]) => known.has(id)).map(([, b]) => exerciseValue(b.score));
  const slots = Math.max(MIN_SLOTS, vals.length);
  const pts = (vals.reduce((a, v) => a + v, 0) / slots) * 10;
  let idx = 0;
  LEAGUES.forEach((l, i) => { if (pts >= l.min) idx = i; });
  const next = LEAGUES[idx + 1] ?? null;
  const lo = LEAGUES[idx].min;
  return {
    idx, league: LEAGUES[idx], next, pts, counted: vals.length, slots, missing: Math.max(0, MIN_SLOTS - vals.length),
    progress: next ? clamp((pts - lo) / (next.min - lo), 0, 1) : 1, toNext: next ? Math.max(0, next.min - pts) : 0,
  };
}

/** Texto corto de lo que pide cada liga (promedio de tus ejercicios). */
export const leagueNeed = (i: number) => (i === 0 ? 'Punto de partida' : `10 ejercicios en tier ${TIERS[i - 1]}, casi llegando a ${TIERS[i]}`);
