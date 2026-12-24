import { byId, cfgOf, Cfg } from '../data/exercises';
import { AvatarConfig, Profile, Rival, defaultAvatar, defaultAvatarFor } from '../store';
import { Bests, Body, Sex, bodyOf, computeStats, groupScores, levelOf, overallScore, rankInfo, scoreOf } from './ranking';

// ---- base64 propio (no dependemos de btoa/atob) ----
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function utf8(s: string) {
  const out: number[] = [];
  for (const ch of unescape(encodeURIComponent(s))) out.push(ch.charCodeAt(0));
  return out;
}
export function toB64(s: string) {
  const b = utf8(s);
  let o = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    o += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < b.length ? B64[n & 63] : '=');
  }
  return o;
}
export function fromB64(s: string) {
  const clean = s.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const a = [0, 1, 2, 3].map((k) => (i + k < clean.length ? B64.indexOf(clean[i + k]) : -1));
    const n = (a[0] << 18) | (a[1] << 12) | ((a[2] < 0 ? 0 : a[2]) << 6) | (a[3] < 0 ? 0 : a[3]);
    bytes.push((n >> 16) & 255);
    if (a[2] >= 0) bytes.push((n >> 8) & 255);
    if (a[3] >= 0) bytes.push(n & 255);
  }
  return decodeURIComponent(escape(String.fromCharCode(...bytes)));
}

const PREFIX = 'PEAK1.';

export function liftsOf(bests: Bests) {
  return Object.entries(bests).map(([id, b]) => ({ id, raw: Math.round(b.raw * 10) / 10, eq: b.eq, uni: b.uni || undefined }));
}

export function makeCode(profile: Profile, bests: Bests, xp: number) {
  const payload = { n: profile.name, s: profile.sex, h: profile.height, w: profile.weight, a: profile.avatar, x: xp, l: liftsOf(bests) };
  return PREFIX + toB64(JSON.stringify(payload));
}

export function parseCode(code: string): Rival | null {
  try {
    const t = code.trim();
    const i = t.indexOf(PREFIX);
    if (i < 0) return null;
    const p = JSON.parse(fromB64(t.slice(i + PREFIX.length)));
    if (!p || typeof p.h !== 'number' || typeof p.w !== 'number' || !Array.isArray(p.l)) return null;
    const lifts = (p.l as { id: string; raw: number; eq?: string; uni?: boolean }[]).filter((l) => byId(l.id) && l.raw > 0);
    return {
      id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      name: String(p.n || 'Rival').slice(0, 24), sex: (['M', 'F', 'X'].includes(p.s) ? p.s : 'M') as Sex,
      height: Math.max(120, Math.min(230, p.h)), weight: Math.max(30, Math.min(250, p.w)),
      avatar: { ...defaultAvatar, ...(p.a ?? {}) } as AvatarConfig, lifts, level: levelOf(+p.x || 0),
    };
  } catch {
    return null;
  }
}

/** Puntajes de unas marcas crudas con un cuerpo/escala dados. */
export function scoreLifts(body: Body, lifts: { id: string; raw: number; eq?: string; uni?: boolean }[]): Bests {
  const out: Bests = {};
  for (const l of lifts) {
    const ex = byId(l.id);
    if (!ex) continue;
    const cfg: Cfg | undefined = ex.kind === 'weight' ? cfgOf(ex, { eq: l.eq as Cfg['eq'], uni: l.uni }) : undefined;
    out[l.id] = { raw: l.raw, score: scoreOf(ex, l.raw, body, cfg), t: 0, eq: cfg?.eq, uni: cfg?.uni };
  }
  return out;
}

export function summarize(body: Body, lifts: { id: string; raw: number; eq?: string; uni?: boolean }[]) {
  const bests = scoreLifts(body, lifts);
  const groups = groupScores(bests);
  const overall = overallScore(groups);
  return { bests, groups, overall, rank: rankInfo(overall), stats: computeStats(bests, groups) };
}

export const bodyForRival = (r: Rival, scale: Body['scale']) => bodyOf({ weight: r.weight, height: r.height, sex: r.sex, scale });

export function sampleRivals(): Rival[] {
  const L = (xs: [string, number][]) => xs.map(([id, raw]) => ({ id, raw }));
  return [
    {
      id: 'demo-lucas', name: 'Lucas', sex: 'M', height: 186, weight: 96, level: 21,
      avatar: { ...defaultAvatar, hair: 1, hairColor: 1, skin: 1, beard: 3, top: 1, outfit: 4, bg: 4, eyes: 1 },
      lifts: L([['press_banca', 100], ['sentadilla', 130], ['peso_muerto', 160], ['press_militar', 65], ['curl_barra', 46], ['dominadas', 115], ['rumano', 120], ['hip_thrust', 150], ['salto_vertical', 52], ['sprint_30', 4.5]]),
    },
    {
      id: 'demo-sofi', name: 'Sofi', sex: 'F', height: 158, weight: 55, level: 14,
      avatar: { ...defaultAvatarFor('F'), hair: 8, hairColor: 4, eyes: 4, head: 2, headColor: 6, outfit: 8, bg: 0, freckles: 1 },
      lifts: L([['press_banca', 52], ['sentadilla', 92], ['peso_muerto', 112], ['press_militar', 36], ['curl_barra', 27], ['dominadas', 68], ['hip_thrust', 125], ['jalon', 52], ['salto_vertical', 47], ['sprint_30', 4.8]]),
    },
    {
      id: 'demo-tomi', name: 'Tomi', sex: 'M', height: 168, weight: 66, level: 11,
      avatar: { ...defaultAvatar, hair: 3, hairColor: 2, skin: 0, glasses: 1, top: 2, outfit: 1, bg: 1, eyes: 4 },
      lifts: L([['press_banca', 82], ['sentadilla', 110], ['peso_muerto', 135], ['press_militar', 55], ['curl_barra', 38], ['dominadas', 90], ['salto_vertical', 55], ['sprint_30', 4.5]]),
    },
  ];
}
