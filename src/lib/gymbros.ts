import { AvatarConfig, GbMedal, GbWeek, Gymbro, defaultAvatar, useStore } from '../store';
import { actsOf } from '../store';
import { addDays, bodyOf, clamp, dayKey, fromKey, levelOf, requiredDays } from './ranking';
import { fromB64, liftsOf, toB64 } from './share';
import { byId } from '../data/exercises';
import { RANKS } from '../theme';
import type { Sex } from './ranking';

type S = ReturnType<typeof useStore.getState>;

const PREFIX = 'PEAKG1.';
export const WEEKS_KEPT = 8;

/** lunes de la semana de una fecha (clave YYYY-MM-DD) */
export const weekOf = (d: Date | string) => {
  const x = typeof d === 'string' ? fromKey(d) : d;
  const wd = (x.getDay() + 6) % 7; // lunes = 0
  return dayKey(addDays(x, -wd));
};
export const weekEnd = (wk: string) => dayKey(addDays(fromKey(wk), 6));
/** mes (YYYY-MM) al que cuenta una semana: el del jueves, como el ISO */
export const monthOfWeek = (wk: string) => dayKey(addDays(fromKey(wk), 3)).slice(0, 7);
export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const monthLabel = (m: string) => `${MONTHS[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;

/** Mis estadísticas de las últimas semanas (se mandan dentro del código y se usan para la pulseada). */
export function myWeeks(s: S, n = WEEKS_KEPT, now = new Date()): Record<string, GbWeek> {
  const out: Record<string, GbWeek> = {};
  const cur = fromKey(weekOf(now));
  const free = Object.keys(actsOf({ weekActs: s.weekActs, sportDays: s.sportDays })).map(Number);
  const reqDays = requiredDays(s.plan, free);
  const hist = s.scoreHistory;
  const overallAt = (t: number) => { let v = 0; for (const h of hist) { if (h.t <= t) v = h.overall; else break; } return v; };
  // récords: marcas que superan la mejor anterior de ese ejercicio
  const prT: number[] = [];
  for (const id of Object.keys(s.exHistory)) {
    let max = 0;
    for (const e of [...s.exHistory[id]].sort((a, b) => a.t - b.t)) { if (max > 0 && e.score > max + 0.05) prT.push(e.t); if (e.score > max) max = e.score; }
  }
  const allDays = [...s.workouts.map((w) => w.day), ...s.activities.map((a) => a.day)].sort();
  const firstWk = allDays.length ? weekOf(allDays[0]) : null;
  for (let i = 0; i < n; i++) {
    const start = addDays(cur, -7 * i);
    const wk = dayKey(start);
    if (i > 0 && (!firstWk || wk < firstWk)) continue; // antes de empezar a usar la app no cuenta
    const keys = new Set(Array.from({ length: 7 }, (_, k) => dayKey(addDays(start, k))));
    const ws = s.workouts.filter((w) => keys.has(w.day));
    const as = s.activities.filter((a) => keys.has(a.day));
    const t0 = start.getTime(), t1 = addDays(start, 7).getTime();
    const closed = [...keys].filter((k) => s.closedDays.includes(k)).length;
    const req = Math.max(1, reqDays.length - Math.min(closed, reqDays.length));
    const days = new Set([...ws.map((w) => w.day), ...as.map((a) => a.day)]);
    const dOv = Math.max(0, overallAt(t1 - 1) - overallAt(t0 - 1));
    if (!days.size && i > 0 && !prT.some((t) => t >= t0 && t < t1)) { out[wk] = { s: 0, r: req, v: 0, p: 0, d: 0, x: 0 }; continue; }
    out[wk] = {
      s: days.size, r: req, v: Math.round(ws.reduce((a, w) => a + w.volume, 0)),
      p: prT.filter((t) => t >= t0 && t < t1).length, d: Math.round(dOv * 10) / 10,
      x: ws.reduce((a, w) => a + w.xp, 0) + as.reduce((a, x) => a + x.xp, 0),
    };
  }
  return out;
}

export function myToday(s: S, now = new Date()) {
  const day = dayKey(now);
  const ws = s.workouts.filter((w) => w.day === day);
  const as = s.activities.filter((a) => a.day === day);
  return { day, x: ws.reduce((a, w) => a + w.xp, 0) + as.reduce((a, x) => a + x.xp, 0), sets: ws.reduce((a, w) => a + w.sets, 0) };
}

// ---------- Puntaje semanal: se mide contra uno mismo, así el peso, la altura y el plan de cada uno no importan ----------
export const PARTS = [
  { id: 'cum', label: 'Constancia', hint: 'Días entrenados vs. los que pedía tu plan', max: 40 },
  { id: 'pro', label: 'Avance', hint: 'Puntos de rango que subiste en la semana', max: 30 },
  { id: 'rec', label: 'Récords', hint: 'Marcas personales nuevas (hasta 3)', max: 15 },
  { id: 'vol', label: 'Carga', hint: 'Volumen vs. tu promedio de otras semanas', max: 15 },
] as const;
export type PartId = (typeof PARTS)[number]['id'];

export function weekScore(w: GbWeek | undefined, all: Record<string, GbWeek>, wk: string) {
  const parts: Record<PartId, number> = { cum: 0, pro: 0, rec: 0, vol: 0 };
  if (!w) return { total: 0, parts };
  parts.cum = clamp(w.s / Math.max(1, w.r), 0, 1) * 40;
  parts.pro = clamp(w.d / 2, 0, 1) * 30;
  parts.rec = (Math.min(w.p, 3) / 3) * 15;
  const prev = Object.entries(all).filter(([k, v]) => k < wk && v.v > 0).map(([, v]) => v.v);
  const avg = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : 0;
  parts.vol = avg > 0 ? (Math.min(1.15, w.v / avg) / 1.15) * 15 : w.v > 0 ? 7.5 : 0;
  const total = Math.round((parts.cum + parts.pro + parts.rec + parts.vol) * 10) / 10;
  return { total, parts };
}

// ---------- Código para compartir ----------
export function makeGbCode(s: S, gbId: string) {
  const p = s.profile;
  const payload = {
    i: gbId, n: p.name, s: p.sex, h: p.height, w: p.weight, a: p.avatar, x: s.xp, l: liftsOf(s.bests),
    k: myWeeks(s), d: myToday(s), t: Date.now(),
  };
  return PREFIX + toB64(JSON.stringify(payload));
}

export function parseGbCode(code: string): Gymbro | null {
  try {
    const t = code.trim();
    const i = t.indexOf(PREFIX);
    if (i < 0) return null;
    const p = JSON.parse(fromB64(t.slice(i + PREFIX.length)));
    if (!p || typeof p.i !== 'string' || typeof p.h !== 'number' || typeof p.w !== 'number' || !Array.isArray(p.l)) return null;
    const lifts = (p.l as { id: string; raw: number; eq?: string; uni?: boolean }[]).filter((l) => byId(l.id) && l.raw > 0);
    const wk: Record<string, GbWeek> = {};
    for (const [k, v] of Object.entries((p.k ?? {}) as Record<string, GbWeek>)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v) continue;
      wk[k] = { s: +v.s || 0, r: Math.max(1, +v.r || 1), v: +v.v || 0, p: +v.p || 0, d: +v.d || 0, x: +v.x || 0 };
    }
    return {
      id: String(p.i).slice(0, 40), name: String(p.n || 'Gymbro').slice(0, 24), sex: (['M', 'F', 'X'].includes(p.s) ? p.s : 'M') as Sex,
      height: Math.max(120, Math.min(230, p.h)), weight: Math.max(30, Math.min(250, p.w)),
      avatar: { ...defaultAvatar, ...(p.a ?? {}) } as AvatarConfig, lifts, level: levelOf(+p.x || 0), xp: +p.x || 0, wk,
      td: p.d && typeof p.d.day === 'string' ? { day: p.d.day, x: +p.d.x || 0, sets: +p.d.sets || 0 } : undefined, t: +p.t || Date.now(),
    };
  } catch {
    return null;
  }
}

export const bodyPersonal = (p: { weight: number; height: number; sex: Sex }) => bodyOf({ ...p, scale: 'personal' });

// ---------- Resultados semanales y medallas ----------
export type WeekRow = { wk: string; me: number; them: number; winner: 'me' | 'them' | 'draw' };
export const decide = (me: number, them: number): WeekRow['winner'] => (Math.abs(me - them) < 1 ? 'draw' : me > them ? 'me' : 'them');

/** Semanas terminadas que se pueden comparar (las dos personas tienen datos de esa semana). */
export function finishedWeeks(mine: Record<string, GbWeek>, g: Gymbro, now = new Date()): WeekRow[] {
  const today = dayKey(now);
  const rows: WeekRow[] = [];
  for (const wk of Object.keys(mine)) {
    if (!g.wk[wk] || weekEnd(wk) >= today) continue;
    const me = weekScore(mine[wk], mine, wk).total;
    const them = weekScore(g.wk[wk], g.wk, wk).total;
    if (me === 0 && them === 0) continue;
    rows.push({ wk, me, them, winner: decide(me, them) });
  }
  return rows.sort((a, b) => (a.wk < b.wk ? 1 : -1));
}

export type MonthRow = { month: string; me: number; them: number; weeks: number; done: boolean; winner: 'me' | 'them' | 'draw' | null };
export function monthTally(rows: Record<string, { me: number; them: number }>, now = new Date()): MonthRow[] {
  const curMonth = monthOfWeek(weekOf(now));
  const by: Record<string, { me: number; them: number; pm: number; pt: number; weeks: number }> = {};
  for (const [wk, r] of Object.entries(rows)) {
    const m = monthOfWeek(wk);
    const b = (by[m] ??= { me: 0, them: 0, pm: 0, pt: 0, weeks: 0 });
    b.weeks++; b.pm += r.me; b.pt += r.them;
    const w = decide(r.me, r.them);
    if (w === 'me') b.me++; else if (w === 'them') b.them++;
  }
  return Object.entries(by).map(([month, b]) => {
    const done = month < curMonth;
    const winner = !done ? null : b.me !== b.them ? (b.me > b.them ? 'me' : 'them') : Math.abs(b.pm - b.pt) < 1 ? 'draw' : b.pm > b.pt ? 'me' : 'them';
    return { month, me: b.me, them: b.them, weeks: b.weeks, done, winner } as MonthRow;
  }).sort((a, b) => (a.month < b.month ? 1 : -1));
}

/** Guarda las semanas terminadas y reparte las medallas de los meses cerrados. Se llama al abrir la app / Gymbros. */
export function syncGymbros(now = new Date()) {
  const s = useStore.getState();
  if (!s.gymbros.length) return;
  const mine = myWeeks(s, 12, now);
  const gbWeeks = { ...s.gbWeeks };
  const medals = [...s.medals];
  let changed = false;
  for (const g of s.gymbros) {
    const saved = { ...(gbWeeks[g.id] ?? {}) };
    for (const r of finishedWeeks(mine, g, now)) {
      if (!saved[r.wk]) { saved[r.wk] = { me: r.me, them: r.them }; changed = true; }
    }
    gbWeeks[g.id] = saved;
    for (const m of monthTally(saved, now)) {
      if (!m.done || m.weeks < 2 || m.winner !== 'me') continue;
      const id = `${g.id}:${m.month}`;
      if (medals.some((x) => x.id === id)) continue;
      medals.push({ id, gb: g.id, name: g.name, avatar: g.avatar, month: m.month, me: m.me, them: m.them } as GbMedal);
      changed = true;
    }
  }
  if (changed) useStore.setState({ gbWeeks, medals });
}

/** Nivel de una medalla contra un gymbro: la 1ª es Bronce, la 2ª Plata… */
export function medalLevel(all: GbMedal[], m: GbMedal) {
  const n = all.filter((x) => x.gb === m.gb && x.month <= m.month).length;
  return Math.min(n, RANKS.length - 1);
}
