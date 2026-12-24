import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { EASE } from '../motion';
import { useStore } from '../store';
import { useDerived } from '../lib/derived';
import { useSmart } from '../lib/useSmart';
import { DAY_NAMES, DAY_SHORT, replanForSport } from '../lib/coach';
import { ActKind, KINDS, actWord, blocksWeights, kindOf } from '../lib/cardio';
import { Press, T, haptic } from './ui';
import { C } from '../theme';

const ORDER = [1, 2, 3, 4, 5, 6, 0]; // lunes primero
const OPTIONS: { id: ActKind; label: string; emoji: string }[] = [
  { id: 'futbol', label: 'Partido', emoji: '⚽' },
  ...KINDS.filter((k) => k.id !== 'futbol').map((k) => ({ id: k.id, label: k.name, emoji: k.emoji })),
];

/** "Tu semana": qué hacés cada día fuera de las pesas (partido, boxeo…). Se cambia cuando quieras y el plan se acomoda solo. */
export function WeekActs() {
  const sm = useSmart();
  const d = useDerived();
  const plan = useStore((s) => s.plan);
  const setPlan = useStore((s) => s.setPlan);
  const setWeekAct = useStore((s) => s.setWeekAct);
  const profile = useStore((s) => s.profile);
  const [open, setOpen] = useState<number | null>(null);
  const [moved, setMoved] = useState(false);
  const today = new Date().getDay();
  const acts = sm.acts;
  const count = Object.keys(acts).length;

  const choose = (day: number, kind: ActKind | null) => {
    haptic('light');
    setWeekAct(day, kind);
    // el plan se acomoda con la nueva semana (si no armaste uno a mano, mueve las sesiones que caían en días con deporte)
    const st = useStore.getState();
    const p = st.plan;
    if (p) {
      const np = replanForSport(p, st.sportDays, d.groups, profile.goal);
      if (np !== p) { setPlan(np); if (!p.custom) setMoved(true); }
    }
    setOpen(null);
  };

  // frase con lo que implica la semana
  const heavy = sm.sportDays;
  const eves = heavy.map((x) => (x + 6) % 7).filter((x) => !heavy.includes(x));
  const effect = heavy.length
    ? `Sin pesas: ${heavy.map((x) => DAY_NAMES[x].toLowerCase()).join(', ')}. Pierna liviana: ${eves.length ? eves.map((x) => DAY_NAMES[x].toLowerCase()).join(', ') : '—'}.`
    : 'Marcá tus partidos o deportes y el entrenador cuida las piernas y reparte las sesiones.';

  return (
    <Animated.View entering={FadeInDown.delay(60).duration(380).easing(EASE)} style={{ marginTop: 16, backgroundColor: C.surface, borderRadius: 24, padding: 14, borderWidth: 1, borderColor: C.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T size={16} weight="900">Tu semana</T>
          <T size={12} color={C.sub} style={{ marginTop: 2 }}>Tocá un día y elegí qué hacés: partido, boxeo, correr…</T>
        </View>
        {count > 0 && <T size={11} weight="800" color={C.mute}>{count} {count === 1 ? 'día' : 'días'}</T>}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
        {ORDER.map((n) => {
          const k = acts[n];
          const info = k ? kindOf(k) : null;
          const sel = open === n;
          const detected = !!k && sm.detected.includes(n);
          return (
            <Press key={n} onPress={() => { haptic('light'); setOpen(sel ? null : n); }} scale={0.94} style={{ alignItems: 'center', width: 42 }}>
              <T size={11} weight="900" color={n === today ? C.primary2 : C.mute} style={{ marginBottom: 5 }}>{DAY_SHORT[n]}</T>
              <View style={{
                width: 42, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: sel ? 2 : 1.5,
                borderStyle: detected ? 'dashed' : 'solid',
                borderColor: sel ? C.primary : info ? info.color + '99' : n === today ? C.primary + '66' : C.line,
                backgroundColor: info ? info.color + '1F' : 'transparent',
              }}>
                {info ? <T size={20}>{info.emoji}</T> : <T size={16} weight="800" color={C.mute}>+</T>}
              </View>
            </Press>
          );
        })}
      </View>

      {open != null && (
        <Animated.View entering={FadeIn.duration(220)} style={{ marginTop: 14 }}>
          <T size={13} weight="900" style={{ marginBottom: 8 }}>{DAY_NAMES[open]}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Press onPress={() => choose(open, null)} scale={0.95} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: !acts[open] ? C.primary : C.line, backgroundColor: !acts[open] ? C.primary + '22' : 'transparent' }}>
              <T size={13} weight="800" color={!acts[open] ? C.primary2 : C.sub}>Nada</T>
            </Press>
            {OPTIONS.map((o) => {
              const on = acts[open] === o.id;
              const col = kindOf(o.id).color;
              return (
                <Press key={o.id} onPress={() => choose(open, o.id)} scale={0.95} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: on ? col : C.line, backgroundColor: on ? col + '26' : 'transparent' }}>
                  <T size={13} weight="800" color={on ? col : C.sub}>{o.emoji} {o.label}</T>
                </Press>
              );
            })}
          </View>
          {sm.detected.includes(open) && <T size={11} color={C.mute} style={{ marginTop: 8 }}>Este día lo detecté porque anotaste partidos seguido. Elegí otra cosa para fijarlo.</T>}
          {acts[open] && !blocksWeights(acts[open]) && <T size={11} color={C.mute} style={{ marginTop: 8 }}>La caminata no frena las pesas: ese día podés entrenar igual.</T>}
        </Animated.View>
      )}

      <T size={11} color={C.sub} style={{ marginTop: 12, lineHeight: 16 }}>{effect}</T>
      {moved && plan && !plan.custom && (
        <T size={11} weight="800" color={C.mint} style={{ marginTop: 6, lineHeight: 16 }}>✓ Acomodé tu plan a la nueva semana.</T>
      )}
    </Animated.View>
  );
}
