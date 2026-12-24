import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { EASE } from '../motion';
import { useStore } from '../store';
import { Icon, Press, T, haptic } from './ui';
import { dayLabel } from './DayBar';
import { byId } from '../data/exercises';
import { ROUTINES } from '../data/routines';
import { fmtDur, kindOf } from '../lib/cardio';
import { dayKey, fmt } from '../lib/ranking';
import { C } from '../theme';

const hhmm = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

/** Lo que ya anotaste en el día elegido (hoy por defecto). Se puede seguir sumando abajo o borrar una sesión. */
export function DayDone() {
  const logDay = useStore((s) => s.logDay);
  const day = logDay ?? dayKey();
  const workouts = useStore((s) => s.workouts).filter((w) => w.day === day);
  const acts = useStore((s) => s.activities).filter((a) => a.day === day);
  const plan = useStore((s) => s.plan);
  const st = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [del, setDel] = useState<string | null>(null);
  if (!workouts.length && !acts.length) return null;

  const sets = workouts.reduce((a, w) => a + w.sets, 0);
  const vol = workouts.reduce((a, w) => a + w.volume, 0);
  const xp = workouts.reduce((a, w) => a + w.xp, 0) + acts.reduce((a, x) => a + x.xp, 0);
  const isToday = day === dayKey();
  const nameOf = (w: (typeof workouts)[number]) => {
    const r = [...(plan?.routines ?? []), ...ROUTINES].find((x) => x.id === w.routine);
    if (r) return { name: r.name, emoji: r.emoji };
    const names = w.items.map((it) => byId(it.exId)?.name ?? '').filter(Boolean);
    const list = names.length > 2 ? `${names.slice(0, 2).join(', ')} y ${names.length - 2} más` : names.join(' y ');
    return { name: list || 'Sesión libre', emoji: '🏋️' };
  };

  const Confirm = ({ id, onYes }: { id: string; onYes: () => void }) => del === id ? (
    <Animated.View entering={FadeIn.duration(200)} style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 10 }}>
      <T size={12} color={C.sub} style={{ lineHeight: 17 }}>Se borra la sesión y también el progreso que sumó: marcas, historial y XP. No se puede deshacer.</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Press onPress={() => setDel(null)} style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 14, backgroundColor: C.surface2 }}><T size={13} weight="800">Cancelar</T></Press>
        <Press onPress={() => { haptic('medium'); setDel(null); onYes(); }} style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 14, backgroundColor: C.danger }}><T size={13} weight="900" color="#fff">Borrar</T></Press>
      </View>
    </Animated.View>
  ) : null;

  return (
    <Animated.View entering={FadeInDown.duration(380).easing(EASE)} layout={LinearTransition.duration(260).easing(EASE)} style={{ marginTop: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <T size={13} weight="800" color={C.sub} style={{ letterSpacing: 0.8 }}>{isToday ? 'HECHO HOY' : `HECHO · ${dayLabel(day).toUpperCase()}`}</T>
        <T size={12} weight="800" color={C.violet}>+{xp} XP</T>
      </View>
      <T size={12} color={C.mute} style={{ marginTop: 2 }}>
        {workouts.length ? `${sets} ${sets === 1 ? 'serie' : 'series'} · ${fmt(vol)} kg movidos` : 'Solo actividades'}{isToday ? ' · mañana arranca de cero' : ''}
      </T>
      <View style={{ gap: 8, marginTop: 10 }}>
        {workouts.map((w) => {
          const n = nameOf(w);
          const on = open === w.id;
          return (
            <Animated.View key={w.id} layout={LinearTransition.duration(260).easing(EASE)} style={{ backgroundColor: C.surface, borderRadius: 18, borderWidth: 1, borderColor: '#1B2030', overflow: 'hidden' }}>
              <Press onPress={() => setOpen(on ? null : w.id)} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.primary + '22', alignItems: 'center', justifyContent: 'center' }}><T size={22}>{n.emoji}</T></View>
                <View style={{ flex: 1 }}>
                  <T size={14} weight="800" numberOfLines={1}>{n.name}</T>
                  <T size={12} color={C.sub} numberOfLines={1}>{hhmm(w.t)} · {w.items.length} {w.items.length === 1 ? 'ejercicio' : 'ejercicios'} · {w.sets} {w.sets === 1 ? 'serie' : 'series'}</T>
                </View>
                <T size={12} weight="800" color={C.violet}>+{w.xp}</T>
                <Press onPress={() => { haptic('light'); setDel(del === w.id ? null : w.id); }} style={{ padding: 6 }}><Icon name="trash" size={16} color={C.mute} /></Press>
                <View style={{ transform: [{ rotate: on ? '180deg' : '0deg' }] }}><Icon name="down" size={16} color={C.mute} /></View>
              </Press>
              {on && (
                <Animated.View entering={FadeIn.duration(220)} style={{ paddingHorizontal: 14, paddingBottom: 12, gap: 8 }}>
                  {w.items.map((it, i) => {
                    const ex = byId(it.exId);
                    return (
                      <View key={i}>
                        <T size={13} weight="800" numberOfLines={1}>{ex?.name ?? it.exId}</T>
                        <T size={12} color={C.sub} style={{ marginTop: 1 }}>
                          {it.sets.map((x) => (x.kg != null ? `${fmt(x.kg, x.kg % 1 ? 1 : 0)}×${x.reps ?? 0}` : `${x.value ?? x.reps ?? 0}`)).join('  ·  ')}
                        </T>
                      </View>
                    );
                  })}
                </Animated.View>
              )}
              <Confirm id={w.id} onYes={() => st.removeWorkout(w.id)} />
            </Animated.View>
          );
        })}
        {acts.map((a) => {
          const k = kindOf(a.kind);
          return (
            <Animated.View key={a.id} layout={LinearTransition.duration(260).easing(EASE)} style={{ backgroundColor: C.surface, borderRadius: 18, borderWidth: 1, borderColor: '#1B2030', overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: k.color + '22', alignItems: 'center', justifyContent: 'center' }}><T size={22}>{k.emoji}</T></View>
                <View style={{ flex: 1 }}>
                  <T size={14} weight="800" numberOfLines={1}>{a.kind === 'otro' && a.label ? a.label : k.name}</T>
                  <T size={12} color={C.sub} numberOfLines={1}>{hhmm(a.t)} · {fmtDur(a.minutes)}{a.km ? ` · ${String(a.km).replace('.', ',')} km` : ''}</T>
                </View>
                <T size={12} weight="800" color={C.violet}>+{a.xp}</T>
                <Press onPress={() => { haptic('light'); setDel(del === a.id ? null : a.id); }} style={{ padding: 6 }}><Icon name="trash" size={16} color={C.mute} /></Press>
              </View>
              <Confirm id={a.id} onYes={() => st.removeActivity(a.id)} />
            </Animated.View>
          );
        })}
      </View>
    </Animated.View>
  );
}
