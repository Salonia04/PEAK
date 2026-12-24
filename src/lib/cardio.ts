import { dayKey, rankInfo, tierIndex } from './ranking';
import { TIER_MIN } from '../theme';

// ---------- Actividades (cardio y deportes) ----------
export type ActKind = 'correr' | 'futbol' | 'boxeo' | 'bici' | 'natacion' | 'caminata' | 'otro';
export type Intensity = 1 | 2 | 3;
export type ActLog = {
  id: string; t: number; day: string; kind: ActKind; sub?: string; label?: string;
  minutes: number; km?: number; intensity: Intensity; kcal: number; xp: number;
};

export const INTENSITY = [
  { id: 1 as Intensity, name: 'Suave', f: 0.85 },
  { id: 2 as Intensity, name: 'Normal', f: 1 },
  { id: 3 as Intensity, name: 'Intenso', f: 1.15 },
];

export type KindInfo = {
  id: ActKind; name: string; emoji: string; color: string; met: number;
  subs?: { id: string; name: string; met: number }[]; subLabel?: string; distance?: boolean; hint: string;
};
export const KINDS: KindInfo[] = [
  { id: 'correr', name: 'Correr', emoji: '🏃', color: '#FF8A3D', met: 9, distance: true, hint: 'Iniciá y la app mide los km con el GPS.' },
  { id: 'futbol', name: 'Fútbol', emoji: '⚽', color: '#2EE6A6', met: 8, subLabel: 'Tipo de partido', hint: 'Elegí el tipo de partido y cuántos minutos jugaste.',
    subs: [{ id: 'f5', name: 'Fútbol 5', met: 8 }, { id: 'f7', name: 'Fútbol 7', met: 8 }, { id: 'f11', name: 'Fútbol 11', met: 8.5 }, { id: 'entreno', name: 'Entrenamiento', met: 7 }] },
  { id: 'boxeo', name: 'Boxeo', emoji: '🥊', color: '#FF5C6C', met: 8, subLabel: 'Qué hiciste', hint: 'Sumá el tiempo entrenado.',
    subs: [{ id: 'bolsa', name: 'Bolsa', met: 7.8 }, { id: 'sparring', name: 'Sparring', met: 9 }, { id: 'tecnica', name: 'Técnica y sombra', met: 5.5 }, { id: 'cuerda', name: 'Cuerda', met: 10 }] },
  { id: 'bici', name: 'Bici', emoji: '🚴', color: '#3D9BFF', met: 8, distance: true, hint: 'Iniciá y la app mide los km con el GPS.' },
  { id: 'natacion', name: 'Natación', emoji: '🏊', color: '#62B8F2', met: 8, distance: true, hint: 'Minutos y, si querés, los km (0,5 = 500 m).' },
  { id: 'caminata', name: 'Caminata', emoji: '🚶', color: '#8B7BFF', met: 3.8, distance: true, hint: 'Iniciá y la app mide los km con el GPS.' },
  { id: 'otro', name: 'Otro', emoji: '✨', color: '#FFC857', met: 6, hint: 'Cualquier otra actividad: ponele un nombre.' },
];
export const kindOf = (k: ActKind) => KINDS.find((x) => x.id === k)!;
/** Con estas actividades no se hacen pesas ese día y la pierna pesada del día anterior va liviana (la caminata no cuenta) */
export const blocksWeights = (k: ActKind) => k !== 'caminata';
/** Cómo se nombra en una frase: "hoy tenés partido", "hoy tenés boxeo" */
export const actWord = (k: ActKind) => (k === 'futbol' ? 'partido' : k === 'natacion' ? 'natación' : k === 'otro' ? 'otra actividad' : kindOf(k).name.toLowerCase());

/** MET de la actividad (qué tan intensa es respecto de estar en reposo). */
export function metOf(kind: ActKind, sub: string | undefined, intensity: Intensity, minutes: number, km?: number): number {
  const k = kindOf(kind);
  if (kind === 'correr') {
    if (km && km > 0 && minutes > 0) return Math.max(6, Math.min(16, km / (minutes / 60)));
    return k.met * INTENSITY[intensity - 1].f;
  }
  const base = k.subs?.find((s) => s.id === sub)?.met ?? k.met;
  if (kind === 'bici') return [6, 8, 10][intensity - 1];
  if (kind === 'natacion') return [6, 8, 10][intensity - 1];
  if (kind === 'caminata') return [3, 3.8, 4.8][intensity - 1];
  return base * INTENSITY[intensity - 1].f;
}
/** Minutos "intensos" equivalentes: 1 min a 8 MET = 1. */
export const weighted = (a: Pick<ActLog, 'kind' | 'sub' | 'intensity' | 'minutes' | 'km'>) => (a.minutes * metOf(a.kind, a.sub, a.intensity, a.minutes, a.km)) / 8;

export function makeActivity(
  input: { kind: ActKind; sub?: string; label?: string; minutes: number; km?: number; intensity: Intensity }, bw: number, when: Date, id: string,
): ActLog {
  const met = metOf(input.kind, input.sub, input.intensity, input.minutes, input.km);
  const kcal = Math.round(met * bw * (input.minutes / 60));
  const w = weighted(input);
  const xp = Math.max(5, Math.round(w * 0.9));
  return { id, t: when.getTime(), day: dayKey(when), ...input, kcal, xp };
}

export const fmtDur = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
};
export const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0').padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
};
export const fmtPace = (minutes: number, km: number) => {
  if (!km || !minutes) return '—';
  const p = minutes / km;
  const m = Math.floor(p);
  const s = Math.round((p - m) * 60);
  return `${s === 60 ? m + 1 : m}:${String(s === 60 ? 0 : s).padStart(2, '0')} /km`;
};

// ---------- Puntaje de cardio ----------
// 1) Constancia: minutos intensos por semana (promedio de las últimas 4 semanas).
// 2) Rendimiento: tu mejor carrera, llevada a su equivalente de 5 km (fórmula de Riegel).
// Tu puntaje de cardio es el mayor de los dos.
const DAY = 86400000;
const LOAD_K = 260;
export const loadScoreOf = (w: number) => 100 * (1 - Math.exp(-Math.max(0, w) / LOAD_K));
export const loadForScore = (s: number) => -LOAD_K * Math.log(1 - Math.min(99.5, s) / 100);

// (minutos del 5K, puntaje)
const FIVEK: [number, number][] = [[50, 0], [40, 10], [35, 20], [30, 35], [27, 45], [25, 55], [23, 65], [21, 76], [19, 88], [17, 100]];
export function fiveKScore(min: number): number {
  if (min >= FIVEK[0][0]) return 0;
  if (min <= FIVEK[FIVEK.length - 1][0]) return 100;
  for (let i = 0; i < FIVEK.length - 1; i++) {
    const [t0, s0] = FIVEK[i];
    const [t1, s1] = FIVEK[i + 1];
    if (min <= t0 && min >= t1) return s0 + ((t0 - min) / (t0 - t1)) * (s1 - s0);
  }
  return 0;
}
export function fiveKForScore(score: number): number {
  if (score <= 0) return FIVEK[0][0];
  for (let i = 0; i < FIVEK.length - 1; i++) {
    const [t0, s0] = FIVEK[i];
    const [t1, s1] = FIVEK[i + 1];
    if (score >= s0 && score <= s1) return t0 - ((score - s0) / (s1 - s0)) * (t0 - t1);
  }
  return FIVEK[FIVEK.length - 1][0];
}
const SEX_F = 1.1; // tiempo de referencia más holgado para mujeres

export type CardioInfo = {
  weeklyMin: number; weeklyWeighted: number; loadScore: number;
  best5k: number | null; perfScore: number; bestRun: { km: number; minutes: number; t: number } | null;
  score: number; rank: ReturnType<typeof rankInfo>; tier: number; sessions28: number;
};
export function cardioInfo(acts: ActLog[], sex: 'M' | 'F', now = Date.now()): CardioInfo {
  const since = now - 28 * DAY;
  const recent = acts.filter((a) => a.t >= since && a.t <= now + DAY);
  const weeklyMin = recent.reduce((a, x) => a + x.minutes, 0) / 4;
  const weeklyWeighted = recent.reduce((a, x) => a + weighted(x), 0) / 4;
  const loadScore = loadScoreOf(weeklyWeighted);
  let best5k: number | null = null;
  let bestRun: CardioInfo['bestRun'] = null;
  for (const a of acts) {
    if (a.kind !== 'correr' || !a.km || a.km < 1.5 || a.minutes < 8) continue;
    const t5 = (a.minutes * Math.pow(5 / a.km, 1.06)) / (sex === 'F' ? SEX_F : 1);
    if (best5k == null || t5 < best5k) { best5k = t5; bestRun = { km: a.km, minutes: a.minutes, t: a.t }; }
  }
  const perfScore = best5k != null ? fiveKScore(best5k) : 0;
  const score = Math.max(loadScore, perfScore);
  return { weeklyMin, weeklyWeighted, loadScore, best5k, perfScore, bestRun, score, rank: rankInfo(score), tier: tierIndex(score), sessions28: recent.length };
}

/** Lo que te falta para el próximo tier de cada una de las dos medidas. */
export function nextTierNeeds(info: CardioInfo, sex: 'M' | 'F') {
  const nl = Math.min(7, tierIndex(info.loadScore) + 1);
  const loadNeed = tierIndex(info.loadScore) >= 7 ? null : { tier: nl, perWeek: Math.round(loadForScore(TIER_MIN[nl])) };
  const np = Math.min(7, tierIndex(info.perfScore) + 1);
  const perfNeed = info.perfScore > 0 || info.best5k != null ? (tierIndex(info.perfScore) >= 7 ? null : { tier: np, min5k: fiveKForScore(TIER_MIN[np]) * (sex === 'F' ? SEX_F : 1) }) : { tier: 0, min5k: fiveKForScore(TIER_MIN[1]) * (sex === 'F' ? SEX_F : 1) };
  return { loadNeed, perfNeed };
}

// ---------- GPS ----------
export type GpsPt = { lat: number; lng: number; ts: number };
export const TRACKABLE: ActKind[] = ['correr', 'caminata', 'bici'];
export function haversine(a: GpsPt, b: GpsPt) {
  const R = 6371000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
/**
 * Suma un punto de GPS a la distancia recorrida. Descarta lecturas imprecisas, saltos imposibles y el "temblor" del GPS cuando estás quieto.
 * Devuelve el mismo estado si el punto no sirve.
 */
export function gpsStep(distM: number, last: GpsPt | null, p: GpsPt & { acc: number }, kind: ActKind = 'correr') {
  if (p.acc > 35) return { distM, last, accepted: false };
  const pt = { lat: p.lat, lng: p.lng, ts: p.ts };
  if (!last) return { distM, last: pt, accepted: true };
  const dt = (p.ts - last.ts) / 1000;
  if (dt <= 0) return { distM, last, accepted: false };
  const d = haversine(last, pt);
  const maxV = kind === 'bici' ? 20 : 8; // m/s
  if (d / dt > maxV) return { distM, last, accepted: false };
  if (d < Math.max(6, p.acc)) return { distM, last, accepted: false }; // menos que el margen de error del GPS = ruido
  return { distM: distM + d, last: pt, accepted: true };
}
export const fmtKm = (m: number) => (m / 1000).toFixed(2).replace('.', ',');
export const fmtSpeed = (minutes: number, km: number) => (!km || !minutes ? '—' : `${(km / (minutes / 60)).toFixed(1).replace('.', ',')} km/h`);
