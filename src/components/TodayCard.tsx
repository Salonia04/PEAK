import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { EASE } from '../motion';
import { useStore } from '../store';
import { useNav } from '../nav';
import { useSmart } from '../lib/useSmart';
import { KIND_INFO } from '../lib/smart';
import { PHASES, cycleAnchor, phaseAt } from '../lib/progress';
import { Icon, Press, T, haptic } from './ui';
import { dayKey } from '../lib/ranking';
import { C } from '../theme';

/** Tarjeta "Hoy": lo único que necesitás saber para arrancar. La sesión se elige según lo que ya hiciste esta semana. */
export function TodayCard() {
  const plan = useStore((s) => s.plan);
  const workouts = useStore((s) => s.workouts);
  const addRoutine = useStore((s) => s.addRoutine);
  const go = useNav((s) => s.go);
  const closedToday = useStore((s) => s.closedDays).includes(dayKey());
  const sm = useSmart();
  const [why, setWhy] = useState(false);
  const t = sm.today;
  const { phase } = phaseAt(cycleAnchor(plan, workouts));
  const P = PHASES[phase];
  const kindInfo = t.kind ? KIND_INFO[t.kind] : null;
  const col = t.state === 'session' ? (kindInfo?.color ?? C.primary) : C.primary;

  let title = 'Hoy descansás';
  let sub = t.reasons[0] ?? 'El músculo crece mientras descansás. Si querés, podés entrenar algo libre.';
  let cta = 'ENTRENAR LIBRE';
  if (t.state === 'trained') { title = '¡Hoy ya entrenaste!'; sub = 'Buen trabajo. Comé bien y descansá para recuperar.'; cta = 'VER ENTRENAR'; }
  else if (t.state === 'session' && t.routine) { title = t.routine.name; sub = plan?.coach === false ? 'Tu plan, con tus series y repeticiones' : `Semana de ${P.name.toLowerCase()}: ${P.short.toLowerCase()}`; cta = 'EMPEZAR'; }
  if (closedToday && t.state !== 'trained') { title = 'Gimnasio cerrado hoy'; sub = 'Tu racha está a salva: hoy no cuenta ni suma. Si igual querés, entrená algo en casa.'; cta = 'ENTRENAR LIBRE'; }
  const details = t.state === 'session' && !closedToday && plan?.coach !== false ? t.reasons : [];

  return (
    <Animated.View entering={FadeInDown.delay(30).duration(380).easing(EASE)} style={{ marginTop: 16, borderRadius: 24, overflow: 'hidden', borderWidth: 1.5, borderColor: col + '66' }}>
      <LinearGradient colors={[col + '30', C.surface]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 13 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: col + '30', alignItems: 'center', justifyContent: 'center' }}>
            {t.state === 'trained' ? <Icon name="check" size={24} color={C.mint} stroke={3} /> : <T size={19}>{t.state === 'session' ? (t.routine?.emoji ?? kindInfo?.emoji) : '😴'}</T>}
          </View>
          <View style={{ flex: 1 }}>
            <T size={11} weight="900" color={col} style={{ letterSpacing: 0.8 }}>HOY{t.weekTotal > 0 ? ` · SEMANA ${t.weekDone}/${t.weekTotal}` : ''}</T>
            <T size={16} weight="900" numberOfLines={1}>{title}</T>
            <T size={11.5} color={C.sub} numberOfLines={2} style={{ marginTop: 1 }}>{sub}</T>
          </View>
        </View>
        {t.weekTotal > 0 && (
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
            {t.slots.map((sl, i) => (
              <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: sl.done ? C.mint : sl.routine.id === t.routine?.id.replace('-light', '') ? '#FFFFFF' : C.surface3 }} />
            ))}
          </View>
        )}
        {!!details.length && (
          <Press onPress={() => setWhy((v) => !v)} style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T size={12} weight="800" color={col}>{why ? 'Ocultar' : '¿Por qué esta sesión?'}</T>
            <Icon name={why ? 'down' : 'right'} size={13} color={col} />
          </Press>
        )}
        {why && details.map((d, i) => <T key={i} size={12} color={C.sub} style={{ marginTop: 6, lineHeight: 17 }}>• {d}</T>)}
        <Press
          onPress={() => { haptic('medium'); if (t.state === 'session' && t.routine) addRoutine(t.routine); go('entreno'); }}
          style={{ marginTop: 10, backgroundColor: t.state === 'session' ? col : C.surface3, borderRadius: 13, paddingVertical: 9, alignItems: 'center' }}
        >
          <T size={13} weight="900" color={t.state === 'session' ? '#06101F' : C.text} style={{ letterSpacing: 0.6 }}>{cta}</T>
        </Press>
      </LinearGradient>
    </Animated.View>
  );
}
