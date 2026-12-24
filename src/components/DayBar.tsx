import React, { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { EASE } from '../motion';
import { useStore } from '../store';
import { Icon, Press, T } from './ui';
import { addDays, dayKey, fromKey } from '../lib/ranking';
import { C } from '../theme';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const WD = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const WDN = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MON3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const dayLabel = (k: string) => {
  const t = dayKey();
  if (k === t) return 'Hoy';
  if (k === dayKey(addDays(new Date(), -1))) return 'Ayer';
  const d = fromKey(k);
  return `${WDN[d.getDay()]} ${d.getDate()} ${MON3[d.getMonth()]}`;
};

/** Calendario para elegir un día (no deja elegir días futuros). */
export function DayPicker({ visible, value, marked, onPick, onClose }: { visible: boolean; value: string; marked: Set<string>; onPick: (k: string) => void; onClose: () => void }) {
  const [m, setM] = useState(() => { const d = fromKey(value); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const first = m.getDay();
  const dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const keyOf = (d: number) => dayKey(new Date(m.getFullYear(), m.getMonth(), d));
  const today = dayKey();
  const nextOk = new Date(m.getFullYear(), m.getMonth() + 1, 1) <= new Date();
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: '#000B', justifyContent: 'center', padding: 22 }}>
        <Pressable onPress={() => undefined}>
          <Animated.View entering={ZoomIn.duration(300).easing(EASE)} style={{ backgroundColor: C.surface, borderRadius: 26, padding: 18, borderWidth: 1, borderColor: C.line }}>
            <T size={18} weight="900">¿Qué día entrenaste?</T>
            <T size={12} color={C.sub} style={{ marginTop: 2, marginBottom: 12 }}>Elegí el día para anotarlo. Los puntos verdes ya tienen algo anotado.</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Press onPress={() => setM(new Date(m.getFullYear(), m.getMonth() - 1, 1))} style={{ padding: 8 }}><Icon name="left" size={20} /></Press>
              <T size={16} weight="900">{MONTHS[m.getMonth()]} {m.getFullYear()}</T>
              <Press onPress={() => nextOk && setM(new Date(m.getFullYear(), m.getMonth() + 1, 1))} style={{ padding: 8, opacity: nextOk ? 1 : 0.25 }}><Icon name="right" size={20} /></Press>
            </View>
            <View style={{ flexDirection: 'row' }}>
              {WD.map((w, i) => <T key={i} size={12} weight="800" color={C.mute} style={{ flex: 1, textAlign: 'center', marginBottom: 4 }}>{w}</T>)}
            </View>
            {Array.from({ length: cells.length / 7 }, (_, r) => (
              <View key={r} style={{ flexDirection: 'row' }}>
                {cells.slice(r * 7, r * 7 + 7).map((d, c) => {
                  if (!d) return <View key={c} style={{ flex: 1, height: 42 }} />;
                  const k = keyOf(d);
                  const future = k > today;
                  const sel = k === value;
                  return (
                    <Pressable key={c} disabled={future} onPress={() => onPick(k)} style={{ flex: 1, height: 42, alignItems: 'center', justifyContent: 'center', opacity: future ? 0.25 : 1 }}>
                      <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? C.primary : 'transparent', borderWidth: k === today && !sel ? 2 : 0, borderColor: C.primary2 }}>
                        <T size={14} weight="800" color={sel ? '#06101F' : C.text}>{d}</T>
                      </View>
                      {marked.has(k) && <View style={{ position: 'absolute', bottom: 2, width: 5, height: 5, borderRadius: 3, backgroundColor: C.mint }} />}
                    </Pressable>
                  );
                })}
              </View>
            ))}
            <Pressable onPress={onClose} style={{ alignItems: 'center', padding: 12, marginTop: 6 }}><T size={14} weight="700" color={C.sub}>Cancelar</T></Pressable>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Fila "¿Cuándo?": Hoy / Ayer / Anteayer / otro día. Sirve para anotar cosas que te olvidaste. */
export function DayBar() {
  const logDay = useStore((s) => s.logDay);
  const set = useStore((s) => s.setLogDay);
  const workouts = useStore((s) => s.workouts);
  const activities = useStore((s) => s.activities);
  const [open, setOpen] = useState(false);
  const today = dayKey();
  const cur = logDay ?? today;
  const y1 = dayKey(addDays(new Date(), -1));
  const y2 = dayKey(addDays(new Date(), -2));
  const other = cur !== today && cur !== y1 && cur !== y2;
  const closedDays = useStore((s) => s.closedDays);
  const toggleClosed = useStore((s) => s.toggleClosed);
  const marked = new Set([...workouts.map((w) => w.day), ...activities.map((a) => a.day)]);
  const isClosed = closedDays.includes(cur);
  const hasWork = marked.has(cur);
  const Opt = ({ label, on, onPress, icon }: { label: string; on: boolean; onPress: () => void; icon?: boolean }) => (
    <Press onPress={onPress} scale={0.95} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 14, backgroundColor: on ? C.primary + '26' : C.surface, borderWidth: 1, borderColor: on ? C.primary : C.line }}>
      {icon && <Icon name="calendar" size={14} color={on ? C.primary2 : C.sub} />}
      <T size={13} weight="800" color={on ? C.primary2 : C.sub}>{label}</T>
    </Press>
  );
  return (
    <View style={{ marginTop: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <T size={12} weight="800" color={C.mute} style={{ letterSpacing: 0.8 }}>¿CUÁNDO?</T>
        <Opt label="Hoy" on={cur === today} onPress={() => set(null)} />
        <Opt label="Ayer" on={cur === y1} onPress={() => set(y1)} />
        <Opt label="Anteayer" on={cur === y2} onPress={() => set(y2)} />
        <Opt label={other ? dayLabel(cur) : 'Otro día'} on={other} icon onPress={() => setOpen(true)} />
      </View>
      {!hasWork && (
        <Press onPress={() => toggleClosed(cur)} scale={0.97} style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: isClosed ? C.gold + '22' : C.surface, borderWidth: 1, borderColor: isClosed ? C.gold : C.line }}>
          <Icon name="lock" size={18} color={isClosed ? C.gold : C.sub} />
          <View style={{ flex: 1 }}>
            <T size={13} weight="800" color={isClosed ? C.gold : C.text}>{isClosed ? 'Gimnasio cerrado este día' : '¿El gimnasio está cerrado?'}</T>
            <T size={11.5} color={C.sub}>{isClosed ? 'No corta tu racha (tampoco suma). Tocá para sacarlo.' : 'Marcalo y ese día no te corta la racha.'}</T>
          </View>
        </Press>
      )}
      {cur !== today && <T size={12} color={C.gold} weight="700" style={{ marginTop: 8 }}>Se va a anotar el {dayLabel(cur).toLowerCase()}, no hoy.</T>}
      <DayPicker visible={open} value={cur} marked={marked} onClose={() => setOpen(false)} onPick={(k) => { set(k === today ? null : k); setOpen(false); }} />
    </View>
  );
}
