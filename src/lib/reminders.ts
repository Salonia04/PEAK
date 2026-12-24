import { Platform } from 'react-native';
import { useEffect } from 'react';
import { actsOf, useStore } from '../store';
import { dayKey, requiredDays } from './ranking';
import { useDerived } from './derived';
import { reminderText } from './buddy';

// expo-notifications se carga recién cuando activás los recordatorios (en Expo Go avisa que hay funciones que no soporta; en la app instalada anda completo).
let N: any = null;
function lib(): any {
  if (Platform.OS === 'web') return null;
  if (!N) { try { N = require('expo-notifications'); } catch { N = null; } }
  return N;
}

/** Pide permiso y prepara el canal. Devuelve true si se puede avisar. */
export async function enableReminders(): Promise<boolean> {
  const n = lib();
  if (!n) return false;
  try {
    let st = await n.getPermissionsAsync();
    if (!st.granted) st = await n.requestPermissionsAsync();
    if (Platform.OS === 'android') {
      await n.setNotificationChannelAsync('peak-racha', { name: 'Recordatorios de PEAK', importance: n.AndroidImportance.HIGH });
    }
    n.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
    return !!st.granted;
  } catch { return false; }
}

export async function cancelReminders() {
  const n = lib();
  if (!n) return;
  try { await n.cancelAllScheduledNotificationsAsync(); } catch { /* nada */ }
}

type Plan = { closed: string[]; on: boolean; hour: number; minute: number; name: string; streak: number; trainedToday: boolean; required: number[] };

/** Agenda los próximos 14 días (solo días de entrenamiento) y se reagenda cada vez que cambia algo. */
export async function scheduleReminders(p: Plan) {
  const n = lib();
  if (!n) return;
  try {
    await n.cancelAllScheduledNotificationsAsync();
    if (!p.on) return;
    n.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
    const now = new Date();
    for (let i = 0; i < 14; i++) {
      const base = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      if (!p.required.includes(base.getDay())) continue;
      if (i === 0 && p.trainedToday) continue;
      if (p.closed.includes(dayKey(base))) continue;
      const main = new Date(base); main.setHours(p.hour, p.minute, 0, 0);
      const last = new Date(main.getTime() + 150 * 60000);
      if (last.getDate() !== main.getDate()) last.setTime(main.getTime() + 45 * 60000);
      if (main.getTime() > now.getTime()) {
        const t = reminderText(p.name, 'main', i + base.getDay(), p.streak);
        await n.scheduleNotificationAsync({ content: { title: t.title, body: t.body }, trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: main, channelId: 'peak-racha' } });
      }
      if (last.getTime() > now.getTime() && (p.streak >= 2 || i > 0)) {
        const t = reminderText(p.name, 'last', i, i === 0 ? p.streak : 0);
        await n.scheduleNotificationAsync({ content: { title: t.title, body: t.body }, trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: last, channelId: 'peak-racha' } });
      }
    }
  } catch { /* sin permiso o sin soporte: seguimos sin avisos */ }
}

/** Mantiene los avisos al día (al abrir la app, al entrenar, al cambiar hora o plan). */
export function useReminderSync() {
  const rem = useStore((s) => s.reminders);
  const name = useStore((s) => s.profile.name);
  const plan = useStore((s) => s.plan);
  const weekActs = useStore((s) => s.weekActs);
  const sportDays = useStore((s) => s.sportDays);
  const closed = useStore((s) => s.closedDays);
  const d = useDerived();
  const free = Object.keys(actsOf({ weekActs, sportDays })).map(Number);
  const required = requiredDays(plan, free);
  const key = [rem.on, rem.hour, rem.minute, name, d.streak.current, d.streak.trainedToday, required.join(','), closed.join(','), dayKey()].join('|');
  useEffect(() => {
    scheduleReminders({ closed, on: rem.on, hour: rem.hour, minute: rem.minute, name, streak: d.streak.current, trainedToday: d.streak.trainedToday, required });
  }, [key]);
}
