import { ExHistory } from './ranking';

const DAY = 86400000;

export type PeakSignal = { id: 'constancia' | 'pesos' | 'series'; text: string };
export type PeakInfo = { peak: boolean; signals: PeakSignal[]; sets7: number; prs14: number };

type W = { t: number; day: string; sets: number; volume: number };

/**
 * ¿Estás en tu mejor momento? Mira tres cosas de las últimas semanas:
 *  - constancia: racha de 7+ días y casi todos los días de entreno de las últimas 2 semanas cumplidos
 *  - pesos: 2+ ejercicios con marca nueva en 14 días, o tu rango general en su punto más alto y subiendo
 *  - series: esta semana igualás o superás tu mejor semana de las 4 anteriores (en series o en kilos movidos)
 * Hay "peak" cuando se cumplen al menos 2 de las 3 y entrenaste en los últimos 3 días.
 * Con poco historial (menos de 6 entrenos o 3 en las últimas 2 semanas) nunca aparece.
 */
export function peakInfo(a: {
  workouts: W[]; exHistory: ExHistory; scoreHistory: { t: number; overall: number }[];
  streak: number; requiredPerWeek: number; now?: number;
}): PeakInfo {
  const now = a.now ?? Date.now();
  const none: PeakInfo = { peak: false, signals: [], sets7: 0, prs14: 0 };
  const ws = a.workouts;
  if (ws.length < 6) return none;
  const in14 = ws.filter((w) => w.t > now - 14 * DAY && w.t <= now);
  if (in14.length < 3) return none;
  const last = Math.max(...ws.map((w) => w.t));
  if (now - last > 3 * DAY) return none;

  const signals: PeakSignal[] = [];

  // constancia
  const days14 = new Set(in14.map((w) => w.day)).size;
  const target14 = Math.max(2, a.requiredPerWeek * 2);
  const consistency = a.streak >= 7 && days14 >= Math.ceil(target14 * 0.85);
  if (consistency) signals.push({ id: 'constancia', text: `Racha de ${a.streak} días` });

  // pesos: marcas nuevas en 14 días
  let prs14 = 0;
  for (const h of Object.values(a.exHistory)) {
    const sorted = [...h].sort((x, y) => x.t - y.t);
    let max = -1;
    let hit = false;
    for (const e of sorted) {
      if (e.t > now - 14 * DAY && max >= 0 && e.score > max + 0.01) hit = true;
      max = Math.max(max, e.score);
    }
    if (hit) prs14++;
  }
  const sh = [...a.scoreHistory].sort((x, y) => x.t - y.t);
  const nowOv = sh.length ? sh[sh.length - 1].overall : 0;
  const allMax = sh.reduce((m, p) => Math.max(m, p.overall), 0);
  const before = [...sh].reverse().find((p) => p.t <= now - 14 * DAY);
  const risingTop = !!before && nowOv >= allMax - 0.01 && nowOv - before.overall >= 0.5;
  if (prs14 >= 2 || risingTop) {
    signals.push({ id: 'pesos', text: prs14 >= 2 ? `${prs14} ejercicios con marca nueva en 2 semanas` : 'Tu rango general está en su punto más alto' });
  }

  // series: esta semana vs. tus 4 semanas anteriores
  const win = (k: number) => ws.filter((w) => w.t > now - (k + 1) * 7 * DAY && w.t <= now - k * 7 * DAY);
  const sum = (l: W[], f: (w: W) => number) => l.reduce((x, w) => x + f(w), 0);
  const cur = win(0);
  const prev = [1, 2, 3, 4].map(win).filter((l) => l.length > 0);
  const sets7 = sum(cur, (w) => w.sets);
  if (prev.length >= 2 && sets7 >= 12) {
    const maxSets = Math.max(...prev.map((l) => sum(l, (w) => w.sets)));
    const maxVol = Math.max(...prev.map((l) => sum(l, (w) => w.volume)));
    const vol7 = sum(cur, (w) => w.volume);
    if (sets7 >= maxSets * 0.98 || vol7 >= maxVol * 0.98) {
      signals.push({ id: 'series', text: `${sets7} series esta semana, de tus mejores` });
    }
  }

  return { peak: signals.length >= 2, signals, sets7, prs14 };
}
