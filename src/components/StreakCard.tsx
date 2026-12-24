import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { EASE } from '../motion';
import { actsOf, useStore } from '../store';
import { useDerived } from '../lib/derived';
import { usePeak } from './PeakBanner';
import { useNav } from '../nav';
import { addDays, dayKey, requiredDays } from '../lib/ranking';
import { Mood, buddySays } from '../lib/buddy';
import { enableReminders } from '../lib/reminders';
import { FireAvatar } from './FireAvatar';
import { Icon, Press, T, haptic } from './ui';
import { C } from '../theme';

const DAY_LETTERS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const pad = (n: number) => String(n).padStart(2, '0');

/** El avatar se mueve según el ánimo: salta (hype/proud), respira (calm), tiembla (warn), se queda quieto (sad). */
function Buddy({ mood, size }: { mood: Mood; size: number }) {
  const profile = useStore((s) => s.profile);
  const y = useSharedValue(0);
  const r = useSharedValue(0);
  useEffect(() => {
    const dur = mood === 'hype' ? 380 : mood === 'proud' ? 520 : mood === 'warn' ? 260 : 1400;
    const amp = mood === 'sad' ? -2 : mood === 'calm' ? -4 : mood === 'warn' ? -3 : -9;
    y.value = withRepeat(withSequence(withTiming(amp, { duration: dur, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: dur, easing: Easing.in(Easing.quad) })), -1);
    r.value = mood === 'warn' ? withRepeat(withSequence(withTiming(-4, { duration: 110 }), withTiming(4, { duration: 110 }), withTiming(0, { duration: 110 }), withTiming(0, { duration: 900 })), -1) : withTiming(0, { duration: 200 });
  }, [mood]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${r.value}deg` }] }));
  const ring = mood === 'warn' ? C.fire : mood === 'sad' ? C.mute : C.primary;
  return (
    <Animated.View style={st}>
      <FireAvatar cfg={profile.avatar} size={size} ring={ring} fire={mood === 'proud' || mood === 'warn'} />
    </Animated.View>
  );
}

/** Tarjeta de racha estilo Duolingo: el avatar te habla, la semana, y un botón para entrenar. */
export function StreakCard() {
  const profile = useStore((s) => s.profile);
  const workouts = useStore((s) => s.workouts);
  const activities = useStore((s) => s.activities);
  const plan = useStore((s) => s.plan);
  const weekActs = useStore((s) => s.weekActs);
  const sportDays = useStore((s) => s.sportDays);
  const rem = useStore((s) => s.reminders);
  const closedDays = useStore((s) => s.closedDays);
  const setRem = useStore((s) => s.setReminders);
  const go = useNav((s) => s.go);
  const d = useDerived();
  const peak = usePeak();
  const [msg, setMsg] = useState('');

  const days = new Set([...workouts.map((w) => w.day), ...activities.map((a) => a.day)]);
  const free = Object.keys(actsOf({ weekActs, sportDays })).map(Number);
  const req = requiredDays(plan, free);
  const now = new Date();
  const todayK = dayKey(now);
  const last = [...days].sort().pop();
  const daysSinceLast = last ? Math.max(0, Math.round((new Date(todayK).getTime() - new Date(last).getTime()) / 86400000)) : null;

  const say = buddySays({
    name: profile.name, streak: d.streak.current, trainedToday: d.streak.trainedToday, freeToday: d.streak.freeToday, closedToday: d.streak.closedToday,
    hour: now.getHours(), peak: !!peak.peak, daysSinceLast,
  }, todayK);

  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => {
    const dt = addDays(monday, i);
    const k = dayKey(dt);
    const done = days.has(k);
    const isToday = k === todayK;
    const past = k < todayK;
    const required = req.includes(dt.getDay());
    const closed = closedDays.includes(k);
    return { k, letter: DAY_LETTERS[dt.getDay()], done, isToday, closed, missed: past && required && !done && !closed, required };
  });

  const toggle = async () => {
    haptic('light');
    if (rem.on) { setRem({ on: false }); setMsg('Recordatorios desactivados.'); return; }
    const ok = await enableReminders();
    if (ok) { setRem({ on: true }); setMsg(`Listo, te aviso a las ${pad(rem.hour)}:${pad(rem.minute)} los días que entrenás.`); }
    else setMsg('No pude activar los avisos. Revisá el permiso de notificaciones del celular (en el navegador y en Expo Go pueden no estar disponibles).');
  };

  const warn = say.mood === 'warn';
  const col = warn ? C.fire : C.primary;
  const showCta = !d.streak.trainedToday && !d.streak.freeToday;

  return (
    <Animated.View entering={FadeInDown.delay(10).duration(380).easing(EASE)} style={{ marginTop: 16, borderRadius: 24, overflow: 'hidden', borderWidth: 1.5, borderColor: col + '55' }}>
      <LinearGradient colors={[col + '26', C.surface]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Buddy mood={say.mood} size={82} />
          <View style={{ flex: 1 }}>
            <View style={{ backgroundColor: C.surface2, borderRadius: 18, padding: 13, borderWidth: 1, borderColor: C.line }}>
              <T size={14} weight="700" style={{ lineHeight: 20 }}>{say.text}</T>
            </View>
            <View style={{ position: 'absolute', left: -6, top: 28, width: 14, height: 14, backgroundColor: C.surface2, borderLeftWidth: 1, borderBottomWidth: 1, borderColor: C.line, transform: [{ rotate: '45deg' }] }} />
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="flame" size={30} color={d.streak.current > 0 ? C.fire : C.mute} />
            <View>
              <T size={26} weight="900" color={d.streak.current > 0 ? C.fire : C.mute} style={{ lineHeight: 28 }}>{d.streak.current}</T>
              <T size={10.5} weight="800" color={C.sub} style={{ letterSpacing: 0.5 }}>{d.streak.current === 1 ? 'DÍA DE RACHA' : 'DÍAS DE RACHA'}</T>
            </View>
          </View>
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', marginLeft: 6 }}>
            {week.map((w) => (
              <View key={w.k} style={{ alignItems: 'center', gap: 4 }}>
                <T size={10} weight="800" color={w.isToday ? C.text : C.mute}>{w.letter}</T>
                <View style={{
                  width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: w.done ? C.fire : w.missed ? C.danger + '30' : C.surface3,
                  borderWidth: w.isToday ? 2 : 0, borderColor: w.done ? '#FFD9B8' : C.primary,
                  opacity: !w.done && !w.required && !w.isToday ? 0.5 : 1,
                }}>
                  {w.closed && !w.done ? <Icon name="lock" size={12} color={C.gold} stroke={2.4} /> : w.done ? <Icon name="check" size={15} color="#2A1300" stroke={3.2} /> : w.missed ? <Icon name="close" size={13} color={C.danger} stroke={3} /> : null}
                </View>
              </View>
            ))}
          </View>
        </View>

        {showCta && (
          <Press onPress={() => { haptic('medium'); go('entreno'); }} style={{ marginTop: 14, backgroundColor: col, borderRadius: 16, paddingVertical: 13, alignItems: 'center' }}>
            <T size={14} weight="900" color="#06101F" style={{ letterSpacing: 0.6 }}>{warn ? 'SALVAR MI RACHA' : 'ENTRENAR AHORA'}</T>
          </Press>
        )}

        <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Press onPress={toggle} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: rem.on ? C.primary + '2A' : C.surface2 }}>
            <Icon name="bell" size={15} color={rem.on ? C.primary2 : C.sub} />
            <T size={12} weight="800" color={rem.on ? C.primary2 : C.sub}>{rem.on ? `Aviso ${pad(rem.hour)}:${pad(rem.minute)}` : 'Activar recordatorios'}</T>
          </Press>
          {rem.on && (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[-30, 30].map((dm) => (
                <Press key={dm} onPress={() => { haptic('light'); const t = (((rem.hour * 60 + rem.minute + dm) % 1440) + 1440) % 1440; setRem({ hour: Math.floor(t / 60), minute: t % 60 }); }} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: C.surface2 }}>
                  <T size={12} weight="800" color={C.sub}>{dm < 0 ? '−30 min' : '+30 min'}</T>
                </Press>
              ))}
            </View>
          )}
        </View>
        {!!msg && <T size={11.5} color={C.sub} style={{ marginTop: 8, lineHeight: 16 }}>{msg}</T>}
      </LinearGradient>
    </Animated.View>
  );
}
