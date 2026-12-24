import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { byId, EXERCISES, GroupId, groupName, GROUPS, WeightEx, PlyoEx, Equip, cfgOf, isTest } from './data/exercises';
import { ROUTINES, Routine, routineItems } from './data/routines';
import { Kind, adaptAll, baseRoutines, classify } from './lib/smart';
import type { Plan } from './lib/coach';
import { cycleAnchor, phaseAt, suggest, fmtSet, PHASES } from './lib/progress';
import {
  Bests, Sex, Scale, ExHistory, HistPoint, rawOf, scoreOf, groupScores, overallScore, rankInfo, levelOf, tierIndex, startingXp,
  dayKey, requiredDays, streakInfo, kgForRaw, addDays, bodyOf, rebuild,
} from './lib/ranking';
import { Activity, DayLog, Entry, Goal, emptyDay, workoutKcal } from './lib/nutrition';
import { Food, MealSlot, registerCustom } from './data/foods';
import { ActLog, ActKind, Intensity, blocksWeights, cardioInfo, fmtDur, gpsStep, makeActivity, kindOf } from './lib/cardio';
import { RANKS, TIER_COLOR, TIERS, C } from './theme';

export type AvatarConfig = {
  body: 0 | 1; // 0 masculino, 1 femenino
  skin: number; hair: number; hairColor: number; eyes: number; face: number; beard: number; freckles: number;
  glasses: number; head: number; headColor: number; ear: number; top: number; outfit: number; bg: number;
};
export type Profile = {
  name: string; sex: Sex; age: number; height: number; weight: number; goal: Goal; activity: Activity; avatar: AvatarConfig; scale: Scale;
};
export type Rival = {
  id: string; name: string; sex: Sex; height: number; weight: number; avatar: AvatarConfig;
  lifts: { id: string; raw: number; eq?: string; uni?: boolean }[]; level?: number;
};
export type GbWeek = { s: number; r: number; v: number; p: number; d: number; x: number };
/** Un gymbro: foto (código) de la otra persona. `wk` = sus semanas (clave = lunes) para armar la pulseada semanal. */
export type Gymbro = Rival & { xp: number; wk: Record<string, GbWeek>; td?: { day: string; x: number; sets: number }; t: number };
export type GbMedal = { id: string; gb: string; name: string; avatar: AvatarConfig; month: string; me: number; them: number };
export type SetEntry = { kg?: number; reps?: number; value?: number; done: boolean };
export type SessionGoal = { text: string; note: string; alt?: string; color: string; phase: string };
export type SessionItem = { exId: string; sets: SetEntry[]; eq?: Equip; uni?: boolean; target?: string; goal?: SessionGoal };
export type Draft = { mode: 'musculacion' | 'pliometria'; startedAt: number; items: SessionItem[]; routine?: string; rt?: Routine };
export type WorkoutLog = {
  id: string; day: string; t: number; mode: Draft['mode'] | 'mixto'; durationMin: number; kcal: number; xp: number;
  volume: number; sets: number; items: { exId: string; sets: SetEntry[]; eq?: Equip; uni?: boolean }[];
  /** tipo de sesión (push, pull, pierna…) y rutina de la que salió: sirve para que el entrenador aprenda */
  kind?: Kind; routine?: string;
};
export type RunState = { kind: ActKind; startedAt: number; accMs: number; runningSince: number | null; distM: number; last: { lat: number; lng: number; ts: number } | null; gps: 'on' | 'off' | 'denied'; acc?: number };
export type ActInput = { kind: ActKind; sub?: string; label?: string; minutes: number; km?: number; intensity: Intensity };
export type EventBadge = { kind: 'rank'; idx: number; label: string } | { kind: 'tier'; idx: number } | { kind: 'level'; level: number } | { kind: 'pr' };
export type GameEvent = { id: string; type: 'pr' | 'tier' | 'rank' | 'overall' | 'level'; title: string; sub: string; color: string; badge: EventBadge; xp?: number };

export const defaultAvatar: AvatarConfig = { body: 0, skin: 2, hair: 0, hairColor: 1, eyes: 1, face: 0, beard: 0, freckles: 0, glasses: 0, head: 0, headColor: 0, ear: 0, top: 0, outfit: 0, bg: 0 };
export const defaultAvatarFor = (sex: Sex): AvatarConfig => (sex === 'F' ? { ...defaultAvatar, body: 1, hair: 5, hairColor: 2, eyes: 2, outfit: 3, bg: 3 } : defaultAvatar);
export const defaultProfile: Profile = {
  name: '', sex: 'M', age: 24, height: 175, weight: 75, goal: 'ganar', activity: 'moderado', avatar: defaultAvatar, scale: 'personal',
};

type State = {
  onboarded: boolean;
  profile: Profile;
  bests: Bests;
  exHistory: ExHistory;
  rivals: Rival[];
  gbId: string | null;
  gymbros: Gymbro[];
  gbWeeks: Record<string, Record<string, { me: number; them: number }>>;
  customFoods: Food[];
  medals: GbMedal[];
  rankMedals: Record<string, number>;
  plan: Plan | null;
  tourSeen: boolean;
  scoreHistory: HistPoint[];
  workouts: WorkoutLog[];
  activities: ActLog[];
  sportDays: number[];
  /** actividad fija de cada día de la semana (0 = domingo): partido, boxeo, etc. Se puede cambiar cuando quieras */
  weekActs: Record<number, ActKind>;
  run: RunState | null;
  logDay: string | null;
  /** ocultar la fila de rutinas en Entrenar */
  hideRoutines: boolean;
  closedDays: string[]; // días con el gimnasio cerrado
  accentAuto: boolean;
  reminders: { on: boolean; hour: number; minute: number };
  xp: number;
  nutrition: Record<string, DayLog>;
  waterLog: Record<string, number>; // ml de agua fuera de las comidas, por día
  weightLog: { t: number; kg: number }[];
  draft: Draft | null;
  lastImproved: { t: number; groups: GroupId[]; events: number } | null;
  events: GameEvent[];
};

type Actions = {
  finishOnboarding: (p: Profile, lifts: { exId: string; kg: number; reps: number }[]) => void;
  updateProfile: (p: Partial<Profile>) => void;
  startDraft: (mode: Draft['mode']) => void;
  setMode: (mode: Draft['mode']) => void;
  addExercise: (exId: string) => void;
  setItemCfg: (idx: number, patch: { eq?: Equip; uni?: boolean }) => void;
  addRoutine: (routine: string | Routine) => void;
  setSportDays: (days: number[]) => void;
  setWeekAct: (day: number, kind: ActKind | null) => void;
  addRival: (r: Rival) => void;
  setPlan: (p: Plan | null) => void;
  setTourSeen: () => void;
  removeRival: (id: string) => void;
  ensureGbId: () => string;
  addGymbro: (g: Gymbro) => void;
  removeGymbro: (id: string) => void;
  removeExercise: (idx: number) => void;
  addSet: (idx: number) => void;
  removeSet: (idx: number, sIdx: number) => void;
  updateSet: (idx: number, sIdx: number, patch: Partial<SetEntry>) => void;
  discardDraft: () => void;
  finishWorkout: () => number;
  setLogDay: (day: string | null) => void;
  addActivity: (a: ActInput) => number;
  removeActivity: (id: string) => void;
  /** borra un entrenamiento y le quita el progreso que sumó (marcas, historial y XP) */
  removeWorkout: (id: string) => void;
  startRun: (kind: ActKind, gps: 'on' | 'off' | 'denied') => void;
  addRunPoint: (p: { lat: number; lng: number; ts: number; acc: number }) => void;
  setRunGps: (g: 'on' | 'off' | 'denied') => void;
  pauseRun: () => void;
  resumeRun: () => void;
  cancelRun: () => void;
  popEvent: () => void;
  addFood: (day: string, slot: MealSlot, e: Entry) => void;
  addCustomFood: (f: Food) => void;
  addWater: (day: string, ml: number) => void;
  removeFood: (day: string, slot: MealSlot, idx: number) => void;
  logWeight: (kg: number) => void;
  setHideRoutines: (v: boolean) => void;
  setAccentAuto: (v: boolean) => void;
  toggleClosed: (day: string) => void;
  setReminders: (p: Partial<{ on: boolean; hour: number; minute: number }>) => void;
  loadDemo: () => void;
  reset: () => void;
};

const initial: State = {
  onboarded: false, profile: defaultProfile, bests: {}, exHistory: {}, scoreHistory: [], workouts: [], activities: [], sportDays: [], weekActs: {}, run: null, logDay: null, hideRoutines: false, closedDays: [], accentAuto: true, reminders: { on: false, hour: 19, minute: 0 }, xp: 0,
  nutrition: {}, customFoods: [], waterLog: {}, weightLog: [], draft: null, lastImproved: null, events: [], rivals: [], gbId: null, gymbros: [], gbWeeks: {}, medals: [], rankMedals: {}, plan: null, tourSeen: false,
};

let evSeq = 0;
const evId = () => `e${Date.now()}_${evSeq++}`;

type Core = Pick<State, 'bests' | 'exHistory' | 'scoreHistory' | 'workouts' | 'xp' | 'lastImproved'>;

/** Aplica un entrenamiento y devuelve el nuevo estado + eventos de celebración. Pura. */
const mixedMode = (d: Draft): WorkoutLog['mode'] => {
  const kinds = new Set(d.items.map((i) => { const e = byId(i.exId); return e && isTest(e) ? 'plyo' : 'weight'; }));
  return kinds.size > 1 ? 'mixto' : kinds.has('plyo') ? 'pliometria' : 'musculacion';
};

export function applyWorkout(s: Core & { profile: Profile }, draft: Draft, when: Date, durationMin: number, required?: number[], actDays: string[] = []) {
  const { profile } = s;
  const bw = profile.weight;
  const body = bodyOf(profile);
  const beforeGroups = groupScores(s.bests);
  const beforeOverall = overallScore(beforeGroups);
  const beforeLevel = levelOf(s.xp);

  const bests: Bests = { ...s.bests };
  const exHistory: ExHistory = { ...s.exHistory };
  const events: GameEvent[] = [];
  const prs: GameEvent[] = [];
  let xp = 0;
  let sets = 0;
  let volume = 0;
  const t = when.getTime();

  for (const item of draft.items) {
    const ex = byId(item.exId);
    if (!ex) continue;
    const cfg = ex.kind === 'weight' ? cfgOf(ex, item) : undefined;
    let bestRaw = 0;
    let bestSet: SetEntry | null = null;
    for (const st of item.sets) {
      if (!st.done) continue;
      const raw = rawOf(ex, st, bw);
      if (raw == null) continue;
      sets++;
      xp += ex.kind === 'plyo' ? 10 : 8;
      if (ex.kind === 'weight') volume += (st.kg ?? 0) * (st.reps ?? 0);
      if (raw > bestRaw) { bestRaw = raw; bestSet = st; }
    }
    if (!bestSet) continue;
    const score = scoreOf(ex, bestRaw, body, cfg);
    const old = bests[ex.id];
    exHistory[ex.id] = [...(exHistory[ex.id] ?? []), { t, raw: bestRaw, score, kg: bestSet.kg, reps: bestSet.reps, value: bestSet.value, eq: cfg?.eq, uni: cfg?.uni }];
    if (!old || score > old.score + 1e-6) {
      bests[ex.id] = { raw: bestRaw, score, kg: bestSet.kg, reps: bestSet.reps, value: bestSet.value, t, eq: cfg?.eq, uni: cfg?.uni };
      xp += 40;
      const oldTier = old ? tierIndex(old.score) : -1;
      const newTier = tierIndex(score);
      const detail = ex.kind === 'plyo'
        ? `${ex.name}: ${bestSet.value} ${ex.unit}`
        : `${ex.name}: ${bestSet.kg ?? 0} kg × ${bestSet.reps}`;
      if (old && newTier > oldTier) {
        xp += 80;
        events.push({ id: evId(), type: 'tier', title: `¡Tier ${TIERS[newTier]}!`, sub: ex.name, color: TIER_COLOR[newTier], badge: { kind: 'tier', idx: newTier } });
      } else {
        prs.push({ id: evId(), type: 'pr', title: old ? '¡Nuevo récord!' : '¡Primer registro!', sub: detail, color: C.mint, badge: { kind: 'pr' } });
      }
    }
  }

  const afterGroups = groupScores(bests);
  const afterOverall = overallScore(afterGroups);
  const improved: GroupId[] = [];
  for (const g of GROUPS) {
    if (afterGroups[g.id] > beforeGroups[g.id] + 0.05) improved.push(g.id);
    const a = rankInfo(beforeGroups[g.id]);
    const b = rankInfo(afterGroups[g.id]);
    if (b.idx > a.idx && beforeGroups[g.id] > 0) {
      xp += 120;
      events.push({ id: evId(), type: 'rank', title: `${groupName(g.id)} sube a ${b.name}`, sub: 'Nuevo rango muscular', color: RANKS[b.idx].c1, badge: { kind: 'rank', idx: b.idx, label: b.label } });
    }
  }
  const ra = rankInfo(beforeOverall);
  const rb = rankInfo(afterOverall);
  if (rb.idx > ra.idx && s.workouts.length + s.scoreHistory.length > 0) {
    xp += 300;
    events.push({ id: evId(), type: 'overall', title: `¡Rango ${rb.name}!`, sub: 'Tu rango general subió', color: RANKS[rb.idx].c1, badge: { kind: 'rank', idx: rb.idx, label: rb.label } });
  }
  if (prs.length) {
    const first = prs[0];
    events.push(prs.length > 1 ? { ...first, title: `${prs.length} récords nuevos`, sub: prs.map((p) => p.sub.split(':')[0]).slice(0, 3).join(' · ') } : first);
  }

  const dk = dayKey(when);
  const already = s.workouts.some((w) => w.day === dk);
  if (!already) {
    const days = [...s.workouts.map((w) => w.day), ...actDays, dk];
    xp += 10 * Math.min(streakInfo(days, required).current, 10);
  }
  const newXp = s.xp + xp;
  const newLevel = levelOf(newXp);
  if (newLevel > beforeLevel) {
    events.push({ id: evId(), type: 'level', title: `Nivel ${newLevel}`, sub: '¡Subiste de nivel!', color: C.violet, badge: { kind: 'level', level: newLevel }, xp });
  }
  // orden de prioridad: nivel > rango general > rango muscular > tier > récord
  const prio = { level: 0, overall: 1, rank: 2, tier: 3, pr: 4 } as const;
  events.sort((a, b) => prio[a.type] - prio[b.type]);
  const shown = events.slice(0, 4);
  if (shown.length) shown[0] = { ...shown[0], xp: shown[0].xp ?? xp };

  const log: WorkoutLog = {
    id: `w${t}`, day: dk, t, mode: mixedMode(draft), durationMin, kcal: workoutKcal(draft.mode, bw, durationMin), xp,
    volume, sets, items: draft.items.map((i) => ({ exId: i.exId, sets: i.sets.filter((x) => x.done), eq: i.eq, uni: i.uni })).filter((i) => i.sets.length > 0),
  };
  const kind = classify(log.items.map((i) => i.exId));
  if (kind) log.kind = kind;
  if (draft.routine) log.routine = draft.routine;

  return {
    next: {
      bests, exHistory, xp: newXp,
      workouts: [...s.workouts, log],
      scoreHistory: [...s.scoreHistory, { t, overall: afterOverall, groups: afterGroups }],
      lastImproved: { t, groups: improved, events: shown.length },
    },
    events: shown,
    gained: xp,
  };
}

function newItem(bests: Bests, exId: string, ri?: { sets: number; target: string; eq?: Equip; uni?: boolean; kg?: number; kgAt?: number }, ctx?: { hist: ExHistory; anchor: number; bw: number }): SessionItem {
  const ex = byId(exId);
  const last = bests[exId];
  const n = ri?.sets ?? 1;
  if (ex.kind === 'plyo') {
    return { exId, target: ri?.target, sets: Array.from({ length: n }, () => ({ value: last?.value, done: false })) };
  }
  const cfg = cfgOf(ex, { eq: ri?.eq ?? (last?.eq as Equip | undefined), uni: ri?.uni ?? last?.uni });
  const sameCfg = last && last.eq === cfg.eq && !!last.uni === cfg.uni;
  let goal: SessionGoal | undefined;
  let pre: { kg?: number; reps?: number } = sameCfg ? { kg: last?.kg, reps: last?.reps } : {};
  // plan sin entrenador: los kilos que anotaste en el plan, salvo que después hayas anotado otro peso en un entrenamiento
  if (ri?.kg && ri.kg > 0 && (!last || (ri.kgAt ?? 0) > last.t)) {
    const r0 = parseInt((ri.target.match(/[×x]\s*(\d+)/)?.[1]) ?? '', 10);
    pre = { kg: ri.kg, reps: Number.isFinite(r0) ? r0 : pre.reps };
  }
  if (ri && ctx) {
    const { phase } = phaseAt(ctx.anchor);
    const sg = suggest(ex, { target: ri.target, eq: cfg.eq, uni: cfg.uni }, ctx.hist[exId], phase, Date.now(), ctx.bw);
    if (sg) {
      const P = PHASES[sg.phase];
      goal = { text: sg.fresh ? `${sg.reps} reps con peso a elección` : fmtSet(sg.kg, sg.reps, sg.bw), note: sg.note, alt: sg.alt ? fmtSet(sg.alt.kg, sg.alt.reps, sg.bw) : undefined, color: P.color, phase: P.name };
      if (!sg.fresh) pre = { kg: sg.kg, reps: sg.reps };
    }
  }
  return {
    exId, eq: cfg.eq, uni: cfg.uni, target: ri?.target, goal,
    sets: Array.from({ length: n }, () => ({ kg: pre.kg, reps: pre.reps, done: false })),
  };
}

/** Momento en que se anota algo: ahora, o (si se eligió un día anterior) ese día a la tarde. */
function whenOf(day: string | null): Date {
  if (!day || day >= dayKey()) return new Date();
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 19, 0, 0);
}

/* ── Cada perfil guarda sus datos bajo su propia clave. 'default' es el perfil que ya existía (clave original). ── */
let activeKey: string | null = null;
export const setActiveKey = (k: string | null) => { activeKey = k; };
const keyOf = (name: string) => (activeKey == null ? null : activeKey === 'default' ? name : `${name}::${activeKey}`);
export const storageKeyFor = (id: string, name = 'peak-store-v2') => (id === 'default' ? name : `${name}::${id}`);
const perProfile = {
  getItem: (n: string) => { const k = keyOf(n); return k ? AsyncStorage.getItem(k) : null; },
  setItem: (n: string, v: string) => { const k = keyOf(n); return k ? AsyncStorage.setItem(k, v) : undefined; },
  removeItem: (n: string) => { const k = keyOf(n); return k ? AsyncStorage.removeItem(k) : undefined; },
};

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,

      finishOnboarding: (p, lifts) => {
        const hist: ExHistory = {};
        const now = Date.now();
        for (const l of lifts) {
          const ex = byId(l.exId);
          if (!ex || ex.kind !== 'weight' || l.kg <= 0 || l.reps <= 0) continue;
          const raw = rawOf(ex, { kg: l.kg, reps: l.reps }, p.weight);
          if (raw == null) continue;
          const cfg = cfgOf(ex);
          hist[ex.id] = [{ t: now, raw, score: 0, kg: l.kg, reps: l.reps, eq: cfg.eq, uni: cfg.uni }];
        }
        const r = rebuild(bodyOf(p), hist);
        const overall = r.scoreHistory.length ? r.scoreHistory[r.scoreHistory.length - 1].overall : 0;
        set({
          onboarded: true, profile: p, bests: r.bests, exHistory: r.exHistory, xp: startingXp(overall),
          scoreHistory: r.scoreHistory.length ? r.scoreHistory : [{ t: now, overall: 0, groups: groupScores({}) }], weightLog: [{ t: now, kg: p.weight }],
        });
      },
      updateProfile: (p) => set((s) => {
        const profile = { ...s.profile, ...p };
        const changed = (['weight', 'height', 'sex', 'scale'] as const).some((k) => profile[k] !== s.profile[k]);
        if (!changed) return { profile };
        const r = rebuild(bodyOf(profile), s.exHistory);
        return { profile, bests: r.bests, exHistory: r.exHistory, scoreHistory: r.scoreHistory.length ? r.scoreHistory : s.scoreHistory };
      }),

      startDraft: (mode) => set((s) => (s.draft ? s : { draft: { mode, startedAt: Date.now(), items: [] } })),
      setMode: (mode) => set((s) => (s.draft ? { draft: { ...s.draft, mode } } : s)),
      addExercise: (exId) => set((s) => {
        const ex = byId(exId);
        const d = s.draft ?? { mode: isTest(ex) ? 'pliometria' as const : 'musculacion' as const, startedAt: Date.now(), items: [] };
        if (d.items.some((i) => i.exId === exId)) return { draft: d };
        if (d.items.length === 0) d.startedAt = Date.now();
        return { draft: { ...d, items: [...d.items, newItem(s.bests, exId)] } };
      }),
      setItemCfg: (idx, patch) => set((s) => {
        if (!s.draft) return s;
        const items = s.draft.items.map((it, i) => (i === idx ? { ...it, ...patch, sets: it.sets.map((x) => ({ ...x, done: false })) } : it));
        return { draft: { ...s.draft, items } };
      }),
      addRoutine: (arg) => set((s) => {
        const r = typeof arg === 'string' ? [...adaptAll(baseRoutines(s.plan), s.workouts).routines, ...ROUTINES].find((x) => x.id === arg) : arg;
        if (!r) return s;
        const d: Draft = s.draft ?? { mode: 'musculacion', startedAt: Date.now(), items: [] };
        const items = [...d.items];
        for (const ri of routineItems(r)) {
          if (items.some((i) => i.exId === ri.exId)) continue;
          items.push(newItem(s.bests, ri.exId, ri, s.plan?.coach === false ? undefined : { hist: s.exHistory, anchor: cycleAnchor(s.plan, s.workouts), bw: s.profile.weight }));
        }
        return { draft: { ...d, mode: 'musculacion', items, startedAt: d.items.length ? d.startedAt : Date.now(), routine: r.id, rt: r } };
      }),
      setSportDays: (days) => set((s) => {
        const cur = actsOf(s);
        const acts: Record<number, ActKind> = {};
        for (const d of days) acts[d] = cur[d] ?? 'futbol';
        return { weekActs: acts, sportDays: Object.keys(acts).map(Number).filter((d) => blocksWeights(acts[d])).sort() };
      }),
      setWeekAct: (day, kind) => set((s) => {
        const acts = { ...actsOf(s) };
        if (kind) acts[day] = kind; else delete acts[day];
        return { weekActs: acts, sportDays: Object.keys(acts).map(Number).filter((d) => blocksWeights(acts[d])).sort() };
      }),
      setPlan: (p) => set({ plan: p }),
      setTourSeen: () => set({ tourSeen: true }),
      addRival: (r) => set((s) => ({ rivals: [...s.rivals.filter((x) => x.id !== r.id), r] })),
      removeRival: (id) => set((s) => ({ rivals: s.rivals.filter((x) => x.id !== id) })),
      ensureGbId: () => {
        const cur = get().gbId;
        if (cur) return cur;
        const id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        set({ gbId: id });
        return id;
      },
      addGymbro: (g) => set((s) => {
        const old = s.gymbros.find((x) => x.id === g.id);
        return { gymbros: old ? s.gymbros.map((x) => (x.id === g.id ? { ...g, wk: { ...old.wk, ...g.wk } } : x)) : [...s.gymbros, g] };
      }),
      removeGymbro: (id) => set((s) => ({ gymbros: s.gymbros.filter((x) => x.id !== id) })),
      removeExercise: (idx) => set((s) => (s.draft ? { draft: { ...s.draft, items: s.draft.items.filter((_, i) => i !== idx) } } : s)),
      addSet: (idx) => set((s) => {
        if (!s.draft) return s;
        const items = s.draft.items.map((it, i) => {
          if (i !== idx) return it;
          const prev = it.sets[it.sets.length - 1];
          return { ...it, sets: [...it.sets, { kg: prev?.kg, reps: prev?.reps, value: prev?.value, done: false }] };
        });
        return { draft: { ...s.draft, items } };
      }),
      removeSet: (idx, sIdx) => set((s) => {
        if (!s.draft) return s;
        const items = s.draft.items.map((it, i) => (i === idx ? { ...it, sets: it.sets.filter((_, j) => j !== sIdx) } : it));
        return { draft: { ...s.draft, items } };
      }),
      updateSet: (idx, sIdx, patch) => set((s) => {
        if (!s.draft) return s;
        const items = s.draft.items.map((it, i) => (i === idx ? { ...it, sets: it.sets.map((x, j) => (j === sIdx ? { ...x, ...patch } : x)) } : it));
        return { draft: { ...s.draft, items } };
      }),
      discardDraft: () => set({ draft: null }),

      finishWorkout: () => {
        const s = get();
        if (!s.draft) return 0;
        // sin cronómetro: la duración se estima por las series hechas
        const done = s.draft.items.reduce((a, it) => a + it.sets.filter((x) => x.done).length, 0);
        const minutes = Math.min(120, Math.max(20, Math.round(5 + done * 2.8)));
        const when = whenOf(s.logDay);
        const back = dayKey(when) !== dayKey();
        const { next, events, gained } = applyWorkout(s, s.draft, when, minutes, requiredDays(s.plan, Object.keys(actsOf(s)).map(Number)), s.activities.map((a) => a.day));
        if (back) {
          // un entrenamiento de un día pasado se inserta en orden y se recalculan marcas e historial
          const hist: ExHistory = {};
          for (const id of Object.keys(next.exHistory)) hist[id] = [...next.exHistory[id]].sort((a, b) => a.t - b.t);
          const r = rebuild(bodyOf(s.profile), hist);
          set({ ...next, bests: r.bests, exHistory: r.exHistory, scoreHistory: r.scoreHistory.length ? r.scoreHistory : next.scoreHistory, workouts: [...next.workouts].sort((a, b) => a.t - b.t), draft: null, events, logDay: null });
          return gained;
        }
        set({ ...next, draft: null, events, logDay: null });
        return gained;
      },
      setHideRoutines: (v) => set({ hideRoutines: v }),
      setAccentAuto: (v) => set({ accentAuto: v }),
      toggleClosed: (day) => set((s) => ({ closedDays: s.closedDays.includes(day) ? s.closedDays.filter((d) => d !== day) : [...s.closedDays, day] })),
      setReminders: (p) => set((st) => ({ reminders: { ...st.reminders, ...p } })),
      setLogDay: (day) => set((s) => ({ logDay: day && day >= dayKey() ? null : day })),
      addActivity: (a) => {
        const s = get();
        const when = whenOf(s.logDay);
        const act = makeActivity(a, s.profile.weight, when, `a${when.getTime()}_${evSeq++}`);
        const before = cardioInfo(s.activities, s.profile.sex === 'F' ? 'F' : 'M');
        const acts = [...s.activities, act].sort((x, y) => x.t - y.t);
        const after = cardioInfo(acts, s.profile.sex === 'F' ? 'F' : 'M');
        const k = kindOf(a.kind);
        const events: GameEvent[] = [];
        let xp = act.xp;
        const dk = dayKey(when);
        if (!s.workouts.some((w) => w.day === dk) && !s.activities.some((x) => x.day === dk)) xp += 10;
        if (before.score > 0 && after.tier > before.tier) { xp += 80; events.push({ id: evId(), type: 'tier', title: `¡Cardio ${TIERS[after.tier]}!`, sub: 'Tu cardio subió de tier', color: TIER_COLOR[after.tier], badge: { kind: 'tier', idx: after.tier } }); }
        if (before.score > 0 && after.rank.idx > before.rank.idx) { xp += 150; events.push({ id: evId(), type: 'rank', title: `Cardio sube a ${after.rank.name}`, sub: 'Nuevo rango de cardio', color: RANKS[after.rank.idx].c1, badge: { kind: 'rank', idx: after.rank.idx, label: after.rank.label } }); }
        const subName = k.subs?.find((x) => x.id === a.sub)?.name;
        const detail = `${a.kind === 'otro' && a.label ? a.label : subName ?? k.name} · ${fmtDur(a.minutes)}${a.km ? ` · ${String(a.km).replace('.', ',')} km` : ''}`;
        events.push({ id: evId(), type: 'pr', title: '¡Actividad guardada!', sub: detail, color: k.color, badge: { kind: 'pr' }, xp });
        const prio = { level: 0, overall: 1, rank: 2, tier: 3, pr: 4 } as const;
        events.sort((x, y) => prio[x.type] - prio[y.type]);
        const newXp = s.xp + xp;
        if (levelOf(newXp) > levelOf(s.xp)) events.unshift({ id: evId(), type: 'level', title: `Nivel ${levelOf(newXp)}`, sub: '¡Subiste de nivel!', color: C.violet, badge: { kind: 'level', level: levelOf(newXp) }, xp });
        set({ activities: acts, xp: newXp, events: events.slice(0, 3), run: null, logDay: null });
        return xp;
      },
      removeActivity: (id) => set((s) => {
        const a = s.activities.find((x) => x.id === id);
        return a ? { activities: s.activities.filter((x) => x.id !== id), xp: Math.max(0, s.xp - a.xp) } : {};
      }),
      removeWorkout: (id) => set((s) => {
        const w = s.workouts.find((x) => x.id === id);
        if (!w) return {};
        // se sacan las marcas que dejó esa sesión y se recalcula todo con lo que queda
        const hist: ExHistory = {};
        for (const ex of Object.keys(s.exHistory)) {
          const keep = s.exHistory[ex].filter((e) => e.t !== w.t);
          if (keep.length) hist[ex] = keep;
        }
        const r = rebuild(bodyOf(s.profile), hist);
        return {
          workouts: s.workouts.filter((x) => x.id !== id),
          exHistory: r.exHistory, bests: r.bests, scoreHistory: r.scoreHistory,
          xp: Math.max(0, s.xp - w.xp), lastImproved: null,
        };
      }),
      startRun: (kind, gps) => set((s) => (s.run ? s : { run: { kind, startedAt: Date.now(), accMs: 0, runningSince: Date.now(), distM: 0, last: null, gps } })),
      addRunPoint: (p) => set((s) => {
        if (!s.run || !s.run.runningSince) return s;
        const r = gpsStep(s.run.distM, s.run.last, p, s.run.kind);
        return { run: { ...s.run, distM: r.distM, last: r.last, acc: p.acc } };
      }),
      setRunGps: (g) => set((s) => (s.run ? { run: { ...s.run, gps: g } } : s)),
      pauseRun: () => set((s) => (s.run && s.run.runningSince ? { run: { ...s.run, accMs: s.run.accMs + (Date.now() - s.run.runningSince), runningSince: null, last: null } } : s)),
      resumeRun: () => set((s) => (s.run && !s.run.runningSince ? { run: { ...s.run, runningSince: Date.now(), last: null } } : s)),
      cancelRun: () => set({ run: null }),
      popEvent: () => set((s) => ({ events: s.events.slice(1) })),

      addCustomFood: (f) => { registerCustom([f]); set((s) => ({ customFoods: [...(s.customFoods ?? []), f] })); },
      addFood: (day, slot, e) => set((s) => {
        const d = s.nutrition[day] ?? emptyDay();
        const list = d[slot];
        const ix = list.findIndex((x) => x.foodId === e.foodId);
        const newList = ix >= 0 ? list.map((x, i) => (i === ix ? { ...x, qty: x.qty + e.qty } : x)) : [...list, e];
        return { nutrition: { ...s.nutrition, [day]: { ...d, [slot]: newList } } };
      }),
      addWater: (day, ml) => set((s) => ({ waterLog: { ...s.waterLog, [day]: Math.max(0, Math.min(8000, (s.waterLog[day] ?? 0) + ml)) } })),
      removeFood: (day, slot, idx) => set((s) => {
        const d = s.nutrition[day] ?? emptyDay();
        return { nutrition: { ...s.nutrition, [day]: { ...d, [slot]: d[slot].filter((_, i) => i !== idx) } } };
      }),
      logWeight: (kg) => set((s) => {
        const profile = { ...s.profile, weight: kg };
        const r = rebuild(bodyOf(profile), s.exHistory);
        return { weightLog: [...s.weightLog, { t: Date.now(), kg }], profile, bests: r.bests, exHistory: r.exHistory, scoreHistory: r.scoreHistory.length ? r.scoreHistory : s.scoreHistory };
      }),

      loadDemo: () => {
        // Genera ~7 semanas de historial para ver gráficos, racha y calendario.
        const s0 = get();
        const profile = s0.onboarded ? s0.profile : { ...defaultProfile, name: 'Demo' };
        let core: Core & { profile: Profile } = { profile, bests: {}, exHistory: {}, scoreHistory: [], workouts: [], xp: 0, lastImproved: null };
        const plan: { ids: string[]; mode: Draft['mode'] }[] = [
          { ids: ['press_banca', 'press_inclinado', 'ext_polea', 'elev_laterales'], mode: 'musculacion' },
          { ids: ['dominadas', 'remo_barra', 'curl_barra', 'curl_martillo'], mode: 'musculacion' },
          { ids: ['sentadilla', 'rumano', 'hip_thrust', 'gemelos_parado'], mode: 'musculacion' },
          { ids: ['salto_vertical', 'box_jump', 'sprint_30', 'escalera'], mode: 'pliometria' },
        ];
        const base: Record<string, number> = { // 1RM aprox. inicial
          press_banca: 50, press_inclinado: 40, ext_polea: 30, elev_laterales: 6, dominadas: 0, remo_barra: 45, curl_barra: 22,
          curl_martillo: 10, sentadilla: 60, rumano: 60, hip_thrust: 70, gemelos_parado: 60,
        };
        const today = new Date();
        const start = -48;
        let k = 0;
        for (let off = start; off <= -1; off++) {
          const day = addDays(today, off);
          const dow = day.getDay();
          const skip = dow === 0 || (dow === 6 && off % 2 === 0) || off === -17;
          if (skip) continue;
          const p = plan[k++ % plan.length];
          const prog = (off - start) / 48;
          const items: SessionItem[] = p.ids.map((id) => {
            const ex = byId(id);
            if (ex.kind === 'plyo') {
              const v = (ex as PlyoEx).lo + ((ex as PlyoEx).hi - (ex as PlyoEx).lo) * (0.22 + 0.3 * prog);
              const val = (ex as PlyoEx).unit === 's' ? Math.round(v * 100) / 100 : Math.round(v);
              return { exId: id, sets: [{ value: val, done: true }, { value: val, done: true }] };
            }
            const w = base[id] * (1 + 0.45 * prog);
            const kg = Math.max(0, Math.round(w / 2.5) * 2.5);
            return { exId: id, sets: [{ kg, reps: 8, done: true }, { kg, reps: 6, done: true }, { kg: Math.max(0, kg - 2.5), reps: 8, done: true }] };
          });
          day.setHours(19, 0, 0, 0);
          const res = applyWorkout(core, { mode: p.mode, startedAt: day.getTime(), items }, day, 55);
          core = { ...core, ...res.next };
        }
        // últimos 3 días seguidos para ver la racha
        set({
          ...core, onboarded: true, profile, events: [], draft: null,
          weightLog: s0.weightLog.length ? s0.weightLog : [{ t: Date.now(), kg: profile.weight }],
        });
      },
      reset: () => set({ ...initial }),
    }),
    {
      name: 'peak-store-v2',
      version: 3, // 3: curva de fuerza con estándares reales (los rangos bajan a su nivel justo); 1: estándares recalibrados (polea y máquina); 2: peso corporal con base 0,9 y tiers nuevos → se recalculan las marcas guardadas
      migrate: (persisted: any, version: number) => {
        if (version < 3 && persisted?.profile && persisted?.exHistory) {
          try {
            const r = rebuild(bodyOf(persisted.profile), persisted.exHistory);
            return { ...persisted, bests: r.bests, exHistory: r.exHistory, scoreHistory: r.scoreHistory.length ? r.scoreHistory : persisted.scoreHistory };
          } catch { return persisted; }
        }
        return persisted;
      },
      storage: createJSONStorage(() => perProfile),
      skipHydration: true,
      partialize: (s) => {
        const { events, ...rest } = s;
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(rest)) if (typeof v !== 'function') out[k] = v;
        return out as never;
      },
    },
  ),
);

/** estado limpio (para cambiar de perfil sin mezclar datos) */
export const initialSnapshot = useStore.getState();

/** agenda de actividades por día, incluyendo los días de partido guardados antes de que existiera la agenda */
export function actsOf(s: { weekActs?: Record<number, ActKind>; sportDays: number[] }): Record<number, ActKind> {
  const out: Record<number, ActKind> = {};
  for (const d of s.sportDays) out[d] = 'futbol';
  return { ...out, ...(s.weekActs ?? {}) };
}

export { kgForRaw, EXERCISES };
export type { WeightEx };
