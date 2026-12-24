// Datos del widget de racha. Funciona tanto con el estado de la app como con lo guardado en el celular
// (el widget se dibuja sin abrir la app), así que no importa nada de React ni de la tienda.
import { addDays, dayKey, groupScores, overallScore, rankInfo, requiredDays, streakInfo, fromKey } from './ranking';
import { buddySays } from './buddy';
import { RANKS } from '../theme';

type St = {
  profile?: { name?: string }; workouts?: { day: string }[]; activities?: { day: string; t?: number }[]; plan?: { days: number[] } | null;
  weekActs?: Record<number, string>; sportDays?: number[]; closedDays?: string[]; bests?: Record<string, { score: number }>;
};

export type WidgetData = {
  name: string; streak: number; best: number; trainedToday: boolean; showCta: boolean; mood: string; avatar?: string; phrase: string; rankIdx: number; rankLabel: string; rankColor: string;
  week: { letter: string; done: boolean; today: boolean; closed: boolean; missed: boolean; future: boolean }[];
};

const LETTERS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

export function widgetDataOf(s: St, now = new Date()): WidgetData {
  const days = [...(s.workouts ?? []).map((w) => w.day), ...(s.activities ?? []).map((a) => a.day)];
  const closed = s.closedDays ?? [];
  const free = Object.keys({ ...Object.fromEntries((s.sportDays ?? []).map((d) => [d, 1])), ...(s.weekActs ?? {}) }).map(Number);
  const req = requiredDays(s.plan ?? null, free);
  const sk = streakInfo(days, req, closed);
  const todayK = dayKey(now);
  const set = new Set(days);
  const mon = addDays(now, -((now.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => {
    const dt = addDays(mon, i);
    const k = dayKey(dt);
    const done = set.has(k);
    const isClosed = closed.includes(k);
    return { letter: LETTERS[dt.getDay()], done, today: k === todayK, closed: isClosed && !done, future: k > todayK, missed: k < todayK && !done && !isClosed && req.includes(dt.getDay()) };
  });
  const overall = s.bests && Object.keys(s.bests).length ? overallScore(groupScores(s.bests as never)) : 0;
  const rank = rankInfo(overall);
  const last = days.length ? days.slice().sort().pop()! : null;
  const daysSinceLast = last ? Math.max(0, Math.round((fromKey(todayK).getTime() - fromKey(last).getTime()) / 86400000)) : null;
  const say = buddySays({
    name: s.profile?.name ?? '', streak: sk.current, trainedToday: sk.trainedToday, freeToday: sk.freeToday, closedToday: sk.closedToday,
    hour: now.getHours(), peak: false, daysSinceLast,
  }, todayK);
  return {
    name: s.profile?.name ?? '', streak: sk.current, best: sk.best, trainedToday: sk.trainedToday, showCta: !sk.trainedToday && !sk.freeToday, mood: say.mood, phrase: say.text,
    rankIdx: rank.idx, rankLabel: overall > 0 ? rank.label : 'Sin rango', rankColor: overall > 0 ? RANKS[rank.idx].c1 : '#566079', week,
  };
}
