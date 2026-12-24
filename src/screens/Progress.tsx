import React, { useEffect, useMemo, useState } from 'react';
import { EASE } from '../motion';
import { useNav } from '../nav';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import Animated, {
  Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, ZoomIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvatarConfig, Profile as ProfileT, defaultAvatarFor, useStore } from '../store';
import Compare from './Compare';
import { useDerived } from '../lib/derived';
import { FireAvatar } from '../components/FireAvatar';
import { Avatar } from '../components/Avatar';
import { AvatarCreator } from '../components/AvatarCreator';
import { RankBadge } from '../components/badges';
import { LineChart } from '../components/charts';
import { NumField, PrimaryButton, TextField } from '../components/inputs';
import { Bar, Card, Chip, Count, Icon, Press, Screen, SectionTitle, Segmented, T } from '../components/ui';
import { EXERCISES, GROUPS, byId, groupName } from '../data/exercises';
import { ACTIVITIES, GOALS } from '../lib/nutrition';
import { addDays, dayKey, fmt, fromKey, predictDays, rankInfo } from '../lib/ranking';
import { C, RANKS, RANK_MIN } from '../theme';
import { dayLabel } from '../components/DayBar';
import { AccountSection } from '../components/AccountSection';
import { fmtDur, kindOf } from '../lib/cardio';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const WD = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

function Flame({ size = 64, on }: { size?: number; on: boolean }) {
  const k = useSharedValue(0);
  useEffect(() => {
    if (!on) { k.value = 0; return; }
    k.value = withRepeat(withSequence(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 700, easing: Easing.inOut(Easing.quad) })), -1);
  }, [on]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: 1 + k.value * 0.14 }, { rotate: `${(k.value - 0.5) * 6}deg` }] }));
  const glow = useAnimatedStyle(() => ({ opacity: 0.1 + k.value * 0.2, transform: [{ scale: 1 + k.value * 0.3 }] }));
  return (
    <View style={{ width: size * 1.6, height: size * 1.6, alignItems: 'center', justifyContent: 'center' }}>
      {on && <Animated.View style={[{ position: 'absolute', width: size * 1.4, height: size * 1.4, borderRadius: size, backgroundColor: C.fire }, glow]} />}
      <Animated.View style={st}><Icon name="flame" size={size} color={on ? '#FFD27A' : C.mute} stroke={on ? 1.6 : 2} /></Animated.View>
    </View>
  );
}

function Calendar({ days, streakDays, onPick }: { days: Set<string>; streakDays: Set<string>; onPick?: (k: string) => void }) {
  const [m, setM] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const first = m.getDay();
  const dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const keyOf = (d: number) => dayKey(new Date(m.getFullYear(), m.getMonth(), d));
  const today = dayKey();
  const countMonth = Array.from({ length: dim }, (_, i) => days.has(keyOf(i + 1))).filter(Boolean).length;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <Press onPress={() => setM(new Date(m.getFullYear(), m.getMonth() - 1, 1))} style={{ padding: 6 }}><Icon name="left" size={20} /></Press>
        <View style={{ alignItems: 'center' }}>
          <T size={17} weight="900">{MONTHS[m.getMonth()]} {m.getFullYear()}</T>
          <T size={12} color={C.sub}>{countMonth} {countMonth === 1 ? 'día entrenado' : 'días entrenados'}</T>
        </View>
        <Press onPress={() => setM(new Date(m.getFullYear(), m.getMonth() + 1, 1))} style={{ padding: 6 }}><Icon name="right" size={20} /></Press>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {WD.map((w, i) => <T key={i} size={12} weight="800" color={C.mute} style={{ flex: 1, textAlign: 'center', marginBottom: 6 }}>{w}</T>)}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row', marginBottom: 4 }}>
          {cells.slice(r * 7, r * 7 + 7).map((d, c) => {
            if (!d) return <View key={c} style={{ flex: 1, height: 42 }} />;
            const k = keyOf(d);
            const on = days.has(k);
            const inStreak = streakDays.has(k);
            const left = c > 0 && cells[r * 7 + c - 1] && days.has(keyOf(cells[r * 7 + c - 1]!));
            const right = c < 6 && cells[r * 7 + c + 1] && days.has(keyOf(cells[r * 7 + c + 1]!));
            const col = inStreak ? C.fire : C.primary;
            const isToday = k === today;
            return (
              <Pressable key={c} disabled={!onPick || k > today} onPress={() => onPick?.(k)} style={{ flex: 1, height: 42, alignItems: 'center', justifyContent: 'center' }}>
                {on && left && <View style={{ position: 'absolute', left: 0, width: '50%', height: 30, backgroundColor: col + '55' }} />}
                {on && right && <View style={{ position: 'absolute', right: 0, width: '50%', height: 30, backgroundColor: col + '55' }} />}
                <Animated.View entering={ZoomIn.delay((r * 7 + c) * 12).duration(380).easing(EASE)} style={{
                  width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: on ? col : 'transparent', borderWidth: isToday ? 2 : 0, borderColor: isToday ? (on ? '#fff' : C.primary2) : 'transparent',
                }}>
                  {on && inStreak && d && k === today ? <Icon name="flame" size={18} color="#fff" stroke={2.4} /> : <T size={14} weight="800" color={on ? '#06101F' : isToday ? C.primary2 : C.sub}>{d}</T>}
                </Animated.View>
              </Pressable>
            );
          })}
        </View>
      ))}
      {!!onPick && <T size={11} color={C.mute} style={{ textAlign: 'center', marginTop: 4 }}>Tocá un día para ver o anotar lo que hiciste</T>}
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 8, justifyContent: 'center' }}>
        <Legend color={C.fire} label="Racha actual" />
        <Legend color={C.primary} label="Entrenaste" />
      </View>
    </View>
  );
}
function DaySheet({ day, onClose }: { day: string | null; onClose: () => void }) {
  const workouts = useStore((s) => s.workouts);
  const activities = useStore((s) => s.activities);
  const setLogDay = useStore((s) => s.setLogDay);
  const go = useNav((s) => s.go);
  const goOthers = useNav((s) => s.goOthers);
  if (!day) return null;
  const ws = workouts.filter((w) => w.day === day);
  const as = activities.filter((a) => a.day === day);
  const empty = !ws.length && !as.length;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: '#000B', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => undefined}>
          <View style={{ backgroundColor: C.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 34, borderWidth: 1, borderColor: C.line }}>
            <T size={20} weight="900">{dayLabel(day)}</T>
            <T size={12} color={C.sub} style={{ marginTop: 2 }}>{empty ? 'No anotaste nada este día.' : 'Esto es lo que anotaste:'}</T>
            <View style={{ gap: 8, marginTop: 12 }}>
              {ws.map((w) => (
                <View key={w.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface2, borderRadius: 16, padding: 12 }}>
                  <Icon name="dumbbell" size={22} color={C.primary2} />
                  <View style={{ flex: 1 }}>
                    <T size={14} weight="800">{w.mode === 'pliometria' ? 'Pliometría' : w.mode === 'mixto' ? 'Mixto' : 'Musculación'}</T>
                    <T size={12} color={C.sub}>{w.items.length} {w.items.length === 1 ? 'ejercicio' : 'ejercicios'} · {w.sets} series · ~{w.durationMin} min</T>
                  </View>
                </View>
              ))}
              {as.map((a) => {
                const ki = kindOf(a.kind);
                return (
                  <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface2, borderRadius: 16, padding: 12 }}>
                    <T size={22}>{ki.emoji}</T>
                    <View style={{ flex: 1 }}>
                      <T size={14} weight="800">{a.kind === 'otro' && a.label ? a.label : ki.name}</T>
                      <T size={12} color={C.sub}>{fmtDur(a.minutes)}{a.km ? ` · ${String(a.km).replace('.', ',')} km` : ''} · {a.kcal} kcal</T>
                    </View>
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Press onPress={() => { setLogDay(day); onClose(); go('entreno'); }} style={{ flex: 1, backgroundColor: C.primary, borderRadius: 16, paddingVertical: 13, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'rgba(0,0,0,.28)' }}>
                <T size={13} weight="900" color="#06101F">+ ENTRENAMIENTO</T>
              </Press>
              <Press onPress={() => { setLogDay(day); onClose(); goOthers(); }} style={{ flex: 1, backgroundColor: C.fire, borderRadius: 16, paddingVertical: 13, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'rgba(0,0,0,.28)' }}>
                <T size={13} weight="900" color="#06101F">+ CARDIO / DEPORTE</T>
              </Press>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
const Legend = ({ color, label }: { color: string; label: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
    <T size={12} color={C.sub} weight="600">{label}</T>
  </View>
);

export default function Progress() {
  const st = useStore();
  const { workouts, exHistory, scoreHistory, weightLog } = st;
  const d = useDerived();
  const [wInput, setWInput] = useState('');
  const [series, setSeries] = useState<string>('overall');

  const activities = useStore((s) => s.activities);
  const [pickDay, setPickDay] = useState<string | null>(null);
  const days = useMemo(() => new Set([...workouts.map((w) => w.day), ...activities.map((a) => a.day)]), [workouts, activities]);
  const streakDays = d.streak.days;

  const totalVol = workouts.reduce((a, w) => a + w.volume, 0);
  const onFire = d.streak.current >= 3;


  // series para gráfico
  const seriesList = useMemo(() => {
    const out: { id: string; label: string }[] = [{ id: 'overall', label: 'Rango general' }];
    for (const g of GROUPS) if (scoreHistory.filter((h) => h.groups[g.id] > 0).length > 1) out.push({ id: `g:${g.id}`, label: g.name });
    for (const e of EXERCISES) if ((exHistory[e.id]?.length ?? 0) > 1) out.push({ id: `e:${e.id}`, label: e.name });
    return out;
  }, [scoreHistory, exHistory]);
  const chart = useMemo(() => {
    if (series === 'overall') return { data: scoreHistory.map((h) => ({ x: h.t, y: h.overall })), unit: ' pts', color: C.primary };
    if (series.startsWith('g:')) {
      const g = series.slice(2) as keyof typeof scoreHistory[number]['groups'];
      return { data: scoreHistory.filter((h) => h.groups[g] > 0).map((h) => ({ x: h.t, y: h.groups[g] })), unit: ' pts', color: C.violet };
    }
    const id = series.slice(2);
    const ex = byId(id);
    const arr = exHistory[id] ?? [];
    if (ex?.kind === 'plyo') return { data: arr.map((h) => ({ x: h.t, y: h.raw })), unit: ` ${ex.unit}`, color: C.mint };
    return { data: arr.map((h) => ({ x: h.t, y: h.raw })), unit: ' kg', color: C.mint };
  }, [series, scoreHistory, exHistory]);

  // predicciones
  const preds = useMemo(() => {
    const rows: { name: string; from: string; to: string; days: number | null; idx: number; c1: string }[] = [];
    for (const g of GROUPS) {
      const sc = d.groups[g.id];
      if (sc <= 0) continue;
      const r = rankInfo(sc);
      if (r.idx >= RANKS.length - 1) continue;
      const hist = scoreHistory.filter((h) => h.groups[g.id] > 0).map((h) => ({ t: h.t, v: h.groups[g.id] }));
      rows.push({ name: g.name, from: r.label, to: RANKS[r.idx + 1].name, days: predictDays(hist, RANK_MIN[r.idx + 1]), idx: r.idx + 1, c1: RANKS[r.idx + 1].c1 });
    }
    return rows.sort((a, b) => (a.days ?? 9999) - (b.days ?? 9999)).slice(0, 5);
  }, [d.groups, scoreHistory]);

  return (
    <Screen>
      <T size={30} weight="900">Progreso</T>
      <T size={13} color={C.sub} style={{ marginTop: 2 }}>Tu racha, calendario y evolución.</T>
      <View style={{ height: 14 }} />
      {/* Racha */}
      <Animated.View entering={FadeInDown.delay(140).duration(380).easing(EASE)} style={{ marginTop: 14 }}>
        <View style={{ borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: onFire ? C.fire + '88' : '#1B2030' }}>
          <LinearGradient colors={onFire ? ['#5A2A0E', '#1B1218'] : [C.surface, C.surface]} style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Flame on={d.streak.current > 0} />
            <View style={{ flex: 1 }}>
              <T size={13} weight="800" color={onFire ? '#FFB27A' : C.sub} style={{ letterSpacing: 1 }}>{onFire ? '¡ESTÁS EN RACHA!' : 'RACHA ACTUAL'}</T>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                <Count value={d.streak.current} style={{ color: onFire ? '#FFD27A' : C.text, fontSize: 44, fontWeight: '900' }} />
                <T size={16} weight="800" color={C.sub}>{d.streak.current === 1 ? 'día' : 'días'}</T>
              </View>
              <T size={12} color={C.sub}>Mejor racha: {d.streak.best} · {d.streak.trainedToday ? 'Hoy ya entrenaste ✓' : d.streak.freeToday ? 'Hoy es libre: no la perdés si descansás' : 'Entrená hoy para no perderla'}</T>
            </View>
          </LinearGradient>
        </View>
      </Animated.View>

      {/* Calendario */}
      <Card delay={200} style={{ marginTop: 14 }}><Calendar days={days} streakDays={streakDays} onPick={setPickDay} /></Card>

      <DaySheet day={pickDay} onClose={() => setPickDay(null)} />

      {/* Totales */}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        {[
          { l: 'Entrenos', v: workouts.length + activities.length, c: C.primary2 },
          { l: 'Volumen (t)', v: totalVol / 1000, c: C.mint, dec: 1 },
          { l: 'XP total', v: useStore.getState().xp, c: C.violet },
        ].map((x, i) => (
          <Animated.View key={x.l} entering={FadeInDown.delay(260 + i * 60).duration(380).easing(EASE)} style={{ flex: 1, backgroundColor: C.surface, borderRadius: 18, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#1B2030' }}>
            <Count value={x.v} decimals={x.dec ?? 0} style={{ color: x.c, fontSize: 22, fontWeight: '900' }} />
            <T size={11} weight="700" color={C.sub} style={{ marginTop: 2 }}>{x.l}</T>
          </Animated.View>
        ))}
      </View>

      {/* Predicciones */}
      <SectionTitle>Predicción de rango</SectionTitle>
      <Card delay={300}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <RankBadge idx={Math.min(7, d.rank.idx + 1)} size={60} unranked={d.overall === 0} />
          <View style={{ flex: 1 }}>
            <T size={12} weight="800" color={C.sub} style={{ letterSpacing: 1 }}>RANGO GENERAL</T>
            {d.nextAt ? (
              <T size={17} weight="900">
                {d.eta != null ? `${RANKS[d.rank.idx + 1].name} en ~${d.eta} días` : `Seguí entrenando para llegar a ${RANKS[d.rank.idx + 1].name}`}
              </T>
            ) : <T size={17} weight="900">¡Sos una leyenda!</T>}
            <T size={12} color={C.sub}>{d.eta != null ? 'Estimado según tu progreso de las últimas semanas.' : 'Necesito más entrenamientos para estimar tu ritmo.'}</T>
          </View>
        </View>
        {preds.length > 0 && (
          <View style={{ marginTop: 16, gap: 12 }}>
            <T size={13} weight="800" color={C.sub}>Músculos más cerca de subir</T>
            {preds.map((p) => (
              <View key={p.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.c1 }} />
                <T size={14} weight="800" style={{ flex: 1 }}>{p.name}</T>
                <T size={12} color={C.sub} weight="600">{p.from} →</T>
                <T size={13} weight="900" color={p.c1}>{p.to}</T>
                <T size={12} weight="700" color={C.mute} style={{ width: 54, textAlign: 'right' }}>{p.days == null ? '—' : p.days === 0 ? 'ya' : `~${p.days} d`}</T>
              </View>
            ))}
          </View>
        )}
      </Card>

      {/* Rendimiento */}
      <SectionTitle>Historial de rendimiento</SectionTitle>
      <Card delay={340}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 14 }}>
          {seriesList.map((s) => <Chip key={s.id} label={s.label} active={series === s.id} onPress={() => setSeries(s.id)} />)}
        </ScrollView>
        {chart.data.length > 1 ? (
          <LineChart key={series} data={chart.data} unit={chart.unit} color={chart.color} height={170} />
        ) : (
          <T size={13} color={C.mute} style={{ textAlign: 'center', paddingVertical: 30 }}>Entrená al menos dos veces para ver tu evolución.</T>
        )}
      </Card>

      {/* Peso corporal */}
      <SectionTitle>Peso corporal</SectionTitle>
      <Card delay={380}>
        {weightLog.length > 1 ? <LineChart data={weightLog.map((w) => ({ x: w.t, y: w.kg }))} unit=" kg" color={C.primary2} height={120} /> : (
          <T size={13} color={C.mute} style={{ textAlign: 'center', paddingBottom: 12 }}>Registrá tu peso para ver cómo evoluciona.</T>
        )}
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end', marginTop: 12 }}>
          <NumField label="Peso de hoy" value={wInput} onChange={setWInput} unit="kg" />
          <View style={{ width: 130 }}>
            <PrimaryButton label="Guardar" onPress={() => { const v = parseFloat(wInput); if (v > 25 && v < 300) { st.logWeight(v); setWInput(''); } }} />
          </View>
        </View>
      </Card>

    </Screen>
  );
}
