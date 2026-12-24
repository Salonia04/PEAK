import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EASE } from '../motion';
import { useStore } from '../store';
import { useDerived } from '../lib/derived';
import { Bar, Chip, Icon, Press, Segmented, T } from '../components/ui';
import { PrimaryButton } from '../components/inputs';
import { EQUIP_LABEL, GROUPS, byId, cfgOf, WeightEx } from '../data/exercises';
import { kindOf, actWord } from '../lib/cardio';
import { COACH_GOALS, CoachGoal, FOCUS, Focus, DAY_NAMES, DAY_SHORT, Gear, LEVELS, Level, Plan, autoLevel, buildPlan, defaultDays, routineMinutes } from '../lib/coach';
import { Routine } from '../data/routines';
import { PHASES, Phase, cycleAnchor, fmtSet, phaseAt, suggest, weekReport } from '../lib/progress';
import { haptic } from '../components/ui';
import { useSmart } from '../lib/useSmart';
import { PlanAnalysis } from '../components/PlanAnalysis';
import { PlanEditor } from '../components/PlanEditor';
import { TentativeRanks } from '../components/TentativeRanks';
import { applyFix } from '../lib/planStats';
import { GroupId } from '../data/exercises';
import { C } from '../theme';

const ORDER = [1, 2, 3, 4, 5, 6, 0]; // lunes primero
const MINUTES = [45, 60, 75, 90];

function Label({ children }: { children: React.ReactNode }) {
  return <T size={12} weight="800" color={C.sub} style={{ letterSpacing: 0.8, marginTop: 22, marginBottom: 10 }}>{String(children).toUpperCase()}</T>;
}

type Choice = 'rest' | 'auto' | 'partido' | Focus;
const CHOICES: { id: Choice; label: string; emoji: string; color: string }[] = [
  { id: 'auto', label: 'Automático', emoji: '✨', color: C.primary },
  ...FOCUS.map((f) => ({ id: f.id as Choice, label: f.name, emoji: f.emoji, color: C.primary })),
  { id: 'partido', label: 'Partido / deporte', emoji: '⚽', color: '#FFC857' },
  { id: 'rest', label: 'Descanso', emoji: '😴', color: C.mute },
];
const choiceInfo = (c: Choice) => CHOICES.find((x) => x.id === c) ?? CHOICES[CHOICES.length - 1];

export default function Coach({ visible, onClose, onLoaded, initial }: { visible: boolean; onClose: () => void; onLoaded: () => void; initial?: 'analysis' | 'editor' | null }) {
  const ins = useSafeAreaInsets();
  const d = useDerived();
  const plan = useStore((s) => s.plan);
  const setPlan = useStore((s) => s.setPlan);
  const profile = useStore((s) => s.profile);
  const addRoutine = useStore((s) => s.addRoutine);
  const sportStore = useStore((s) => s.sportDays);
  const setSportDays = useStore((s) => s.setSportDays);
  const [editing, setEditing] = useState(false);
  const [goal, setGoal] = useState<CoachGoal>(plan?.goal ?? (profile.goal === 'perder' ? 'definicion' : profile.goal === 'ganar' ? 'masa' : 'salud'));
  const [level, setLevel] = useState<Level>(plan?.level ?? autoLevel(d.overall));
  const [week, setWeek] = useState<Record<number, Choice>>(() => {
    const sp = sportStore;
    const w: Record<number, Choice> = {};
    const base = plan?.days ?? defaultDays(4);
    for (let n = 0; n < 7; n++) w[n] = sp.includes(n) ? 'partido' : base.includes(n) ? (plan?.picks?.[n] ?? 'auto') : 'rest';
    return w;
  });
  const [openDay, setOpenDay] = useState<number | null>(null);
  const days = ORDER.filter((n) => week[n] !== 'rest' && week[n] !== 'partido');
  const sport = ORDER.filter((n) => week[n] === 'partido');
  const picks = Object.fromEntries(days.filter((n) => week[n] !== 'auto').map((n) => [n, week[n] as Focus])) as Record<number, Focus>;
  const nFixed = Object.keys(picks).length;
  const [minutes, setMinutes] = useState(plan?.minutes ?? 60);
  const [gear, setGear] = useState<Gear>(plan?.gear ?? 'gym');
  const [open, setOpen] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState(false);
  const [editor, setEditor] = useState(false);
  const [soloNew, setSoloNew] = useState(false);
  React.useEffect(() => { if (visible && initial === 'analysis' && plan) setAnalysis(true); if (visible && initial === 'editor') setEditor(true); }, [visible, initial]);
  const weak = useMemo(() => (Object.entries(d.groups) as [GroupId, number][]).filter(([g, v]) => v > 0 && g !== 'antebrazos').sort((a, b) => a[1] - b[1]).slice(0, 2).map(([g]) => g), [d.groups]);

  const exHistory = useStore((s) => s.exHistory);
  const workouts = useStore((s) => s.workouts);
  const report = useMemo(() => weekReport({ plan, workouts, exHistory, bw: profile.weight }), [plan, workouts, exHistory, profile.weight]);
  const showForm = !plan || editing;
  const setDay = (n: number, c: Choice) => {
    if (c !== 'rest' && c !== 'partido' && days.length >= 6 && (week[n] === 'rest' || week[n] === 'partido')) return;
    setWeek((w) => ({ ...w, [n]: c })); setOpenDay(null);
  };
  const generate = () => {
    haptic('medium');
    setSportDays(sport);
    setPlan(buildPlan({ goal, level, minutes, days, gear, groups: d.groups, nutritionGoal: profile.goal, sportDays: sport, picks }));
    setEditing(false); setOpen(null);
  };
  const goalInfo = COACH_GOALS.find((g) => g.id === (plan?.goal ?? goal))!;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingBottom: 10 }}>
          <View>
            <T size={26} weight="900">Entrenador personal</T>
            <T size={13} color={C.sub}>{showForm ? 'Contame tu objetivo y cuándo podés entrenar' : 'Tu plan, armado para vos'}</T>
          </View>
          <Press onPress={onClose} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
        </View>

        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 60 }}>
          {showForm ? (
            <Animated.View entering={FadeIn.duration(250)}>
              <Press onPress={() => { haptic('light'); setSoloNew(true); setEditor(true); }} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, backgroundColor: '#FFC8571A', borderWidth: 1.5, borderColor: '#FFC85766' }}>
                <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: '#FFC85730', alignItems: 'center', justifyContent: 'center' }}><T size={24}>📝</T></View>
                <View style={{ flex: 1 }}>
                  <T size={16} weight="900">Sin entrenador</T>
                  <T size={12} color={C.sub} style={{ marginTop: 2, lineHeight: 16 }}>Armás todo vos: ejercicios, series y repeticiones de cada día. Sin correcciones ni sugerencias del entrenador.</T>
                </View>
                <Icon name="right" size={18} color={C.mute} />
              </Press>
              <Press onPress={() => { haptic('light'); setSoloNew(false); setEditor(true); }} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, backgroundColor: '#FFC8571A', borderWidth: 1.5, borderColor: '#FFC85766' }}>
                <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: '#FFC85730', alignItems: 'center', justifyContent: 'center' }}><T size={24}>✍️</T></View>
                <View style={{ flex: 1 }}>
                  <T size={16} weight="900">Armar mi plan con entrenador</T>
                  <T size={12} color={C.sub} style={{ marginTop: 2, lineHeight: 16 }}>Elegís vos los ejercicios de cada día y el entrenador te dice qué le falta o le sobra.</T>
                </View>
                <Icon name="right" size={18} color={C.mute} />
              </Press>
              <T size={12} weight="800" color={C.mute} style={{ textAlign: 'center', marginTop: 14 }}>— o que lo arme el entrenador —</T>

              <Label>Tu objetivo</Label>
              <View style={{ gap: 10 }}>
                {COACH_GOALS.map((g) => {
                  const on = goal === g.id;
                  return (
                    <Press key={g.id} onPress={() => setGoal(g.id)} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, backgroundColor: on ? g.color + '1F' : C.surface, borderWidth: 1.5, borderColor: on ? g.color : C.line }}>
                      <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: g.color + '28', alignItems: 'center', justifyContent: 'center' }}><T size={24}>{g.emoji}</T></View>
                      <View style={{ flex: 1 }}>
                        <T size={16} weight="900">{g.name}</T>
                        <T size={12} color={C.sub} style={{ marginTop: 2, lineHeight: 16 }}>{g.desc}</T>
                      </View>
                      {on && <Icon name="check" size={22} color={g.color} stroke={3} />}
                    </Press>
                  );
                })}
              </View>

              <Label>Tu semana</Label>
              <T size={12} color={C.sub} style={{ marginBottom: 10, lineHeight: 17 }}>
                Elegí qué querés entrenar cada día. Lo que dejes en "Automático" lo completa el entrenador con lo que te falte.
              </T>
              <View style={{ backgroundColor: C.surface, borderRadius: 22, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
                {ORDER.map((n, idx) => {
                  const c = week[n];
                  const isOpen = openDay === n;
                  const info = choiceInfo(c);
                  const warnLegs = c === 'pierna' && sport.includes((n + 1) % 7);
                  return (
                    <View key={n} style={{ borderTopWidth: idx ? 1 : 0, borderTopColor: C.line }}>
                      <Press onPress={() => setOpenDay(isOpen ? null : n)} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, gap: 12 }}>
                        <T size={14} weight="900" style={{ width: 84 }}>{DAY_NAMES[n]}</T>
                        <View style={{ flex: 1, flexDirection: 'row' }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: info.color + '22', borderRadius: 11, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: info.color + '55' }}>
                            <T size={12}>{info.emoji}</T><T size={12} weight="800" color={info.color === C.mute ? C.sub : info.color}>{info.label}</T>
                          </View>
                        </View>
                        <Icon name={isOpen ? 'down' : 'right'} size={16} color={C.mute} />
                      </Press>
                      {warnLegs && <T size={11} color="#FFC857" style={{ paddingHorizontal: 14, paddingBottom: 8, marginTop: -4 }}>Pierna justo antes del partido: ese día te la propongo liviana.</T>}
                      {isOpen && (
                        <View style={{ paddingHorizontal: 12, paddingBottom: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                          {CHOICES.map((o) => {
                            const on = c === o.id;
                            return (
                              <Press key={o.id} onPress={() => setDay(n, o.id)} scale={0.95} style={{ paddingHorizontal: 11, paddingVertical: 8, borderRadius: 13, backgroundColor: on ? o.color : C.surface2, borderWidth: 1, borderColor: on ? o.color : C.line }}>
                                <T size={12} weight="800" color={on ? '#06101F' : C.sub}>{o.emoji} {o.label}</T>
                              </Press>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
              <T size={12} color={C.mute} style={{ marginTop: 8, lineHeight: 17 }}>
                {days.length < 2 ? 'Elegí al menos 2 días de pesas.' : `${days.length} días de pesas${nFixed ? ` · ${nFixed} fijados por vos` : ''}${days.length - nFixed ? ` · ${days.length - nFixed} los completa el entrenador` : ''}.${sport.length ? ' ⚽ El día de partido no hay pesas.' : ''}`}
              </T>
              {nFixed > 0 && (
                <Press onPress={() => setWeek((w) => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, v === 'rest' || v === 'partido' ? v : 'auto'])) as Record<number, Choice>)} style={{ marginTop: 8 }}>
                  <T size={12} weight="800" color={C.primary2}>Que el entrenador elija todo</T>
                </Press>
              )}

              <Label>Tiempo por sesión</Label>
              <Segmented options={MINUTES.map((m) => ({ id: String(m), label: `${m} min` }))} value={String(minutes)} onChange={(v) => setMinutes(+v)} />

              <Label>Tu nivel</Label>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
                {LEVELS.map((l) => <Chip key={l.id} label={l.name + (l.id === autoLevel(d.overall) ? ' · sugerido' : '')} active={level === l.id} onPress={() => setLevel(l.id)} />)}
              </View>

              <Label>Dónde entrenás</Label>
              <Segmented options={[{ id: 'gym', label: 'Gimnasio completo' }, { id: 'casa', label: 'Mancuernas y cuerpo' }]} value={gear} onChange={(v) => setGear(v as Gear)} />

              <View style={{ marginTop: 28 }}>
                <PrimaryButton label={plan ? 'ARMAR UN PLAN NUEVO' : 'ARMAR MI PLAN'} onPress={generate} disabled={days.length < 2} />
                {!!plan && <Press onPress={() => setEditing(false)} style={{ alignItems: 'center', marginTop: 14 }}><T size={14} weight="800" color={C.sub}>Volver a mi plan</T></Press>}
              </View>
            </Animated.View>
          ) : plan ? (
            <PlanView plan={plan} color={goalInfo.color} open={open} setOpen={setOpen} report={report} hist={exHistory} bw={profile.weight} anchor={cycleAnchor(plan, workouts)}
              onLoad={(r) => { haptic('medium'); addRoutine(r); onLoaded(); onClose(); }}
              onRedo={() => setEditing(true)} onClear={() => { setPlan(null); setEditing(false); }} onAnalysis={() => setAnalysis(true)} onEdit={() => { setSoloNew(false); setEditor(true); }} />
          ) : null}
        </ScrollView>
        {plan && <PlanAnalysis visible={analysis} plan={plan} weak={weak} onClose={() => setAnalysis(false)} onApply={(fix) => setPlan(applyFix(plan, fix))} />}
        <PlanEditor visible={editor} solo={soloNew} onClose={() => { setEditor(false); setSoloNew(false); }} onSaved={() => { setEditing(false); setOpen(null); }} />
      </View>
    </Modal>
  );
}

function PlanView({ plan, color, open, setOpen, onLoad, onRedo, onClear, onAnalysis, onEdit, report, hist, bw, anchor }: {
  report: ReturnType<typeof weekReport>; hist: Record<string, import('../lib/ranking').HistEntry[]>; bw: number; anchor: number;
  plan: Plan; color: string; open: string | null; setOpen: (v: string | null) => void; onLoad: (r: Routine) => void; onRedo: () => void; onClear: () => void; onAnalysis: () => void; onEdit: () => void;
}) {
  const g = COACH_GOALS.find((x) => x.id === plan.goal)!;
  const sm = useSmart();
  const today = new Date().getDay();
  const maxW = Math.max(12, ...Object.values(plan.weekly));
  const solo = plan.coach === false;
  return (
    <View>
      <Animated.View entering={FadeInDown.duration(380).easing(EASE)} style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: color + '55' }}>
        <LinearGradient colors={[color + '38', '#0B0E18']} style={{ padding: 18 }}>
          <T size={30}>{g.emoji}</T>
          <T size={22} weight="900" style={{ marginTop: 6 }}>{solo ? 'Mi plan · sin entrenador' : g.name}</T>
          <T size={13} color={C.sub} style={{ marginTop: 4 }}>{plan.routines.length} sesiones por semana · ~{plan.minutes} min · {LEVELS.find((l) => l.id === plan.level)!.name} · {plan.gear === 'gym' ? 'Gimnasio' : 'Mancuernas y cuerpo'}</T>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }}>
            {[1, 2, 3, 4, 5, 6, 0].map((n) => {
              const r = plan.routines.find((x) => x.day === n);
              return (
                <View key={n} style={{ alignItems: 'center', width: 40 }}>
                  <T size={11} weight="800" color={n === today ? C.text : C.mute}>{DAY_SHORT[n]}</T>
                  <View style={{ marginTop: 6, width: 34, height: 34, borderRadius: 12, backgroundColor: r ? r.color + '33' : '#ffffff08', borderWidth: 1.5, borderColor: r ? r.color : n === today ? C.line : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {r ? <T size={15}>{r.emoji}</T> : plan.sportDays?.includes(n) ? <T size={14}>⚽</T> : <T size={11} weight="800" color={C.mute}>–</T>}
                  </View>
                </View>
              );
            })}
          </View>
        </LinearGradient>
      </Animated.View>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        {!solo && <Press onPress={() => { haptic('light'); onAnalysis(); }} scale={0.97} style={{ flex: 1.4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: color, borderRadius: 16, paddingVertical: 13, borderBottomWidth: 3, borderBottomColor: 'rgba(0,0,0,0.28)' }}>
          <Icon name="chart" size={18} color="#06101F" stroke={2.4} /><T size={14} weight="900" color="#06101F">Análisis del plan</T>
        </Press>}
        <Press onPress={() => { haptic('light'); onEdit(); }} scale={0.97} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.surface2, borderRadius: 16, paddingVertical: 13, borderWidth: 1, borderColor: C.line }}>
          <Icon name="edit" size={16} color={C.text} /><T size={14} weight="800">Editar</T>
        </Press>
      </View>

      {!solo && <WeekCard report={report} />}

      {sm.sportDays.length > 0 && (
        <View style={{ marginTop: 14, flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: '#FFC85718', borderRadius: 18, padding: 12, borderWidth: 1, borderColor: '#FFC85755' }}>
          <T size={22}>{kindOf(sm.acts[sm.sportDays[0]] ?? 'futbol').emoji}</T>
          <T size={12} color={C.text} style={{ flex: 1, lineHeight: 17 }}>
            Tu semana: {sm.sportDays.map((d) => `${DAY_NAMES[d].toLowerCase()} ${actWord(sm.acts[d] ?? 'futbol')}`).join(' y ')}{sm.detected.length ? ` (${sm.detected.map((d) => DAY_NAMES[d].toLowerCase()).join(' y ')} lo detecté por tus partidos anotados)` : ''}. Esos días no hay pesas y la pierna del día anterior va liviana. Lo cambiás en Entrenar → Tu semana.
          </T>
        </View>
      )}

      {sm.routines.some((r) => sm.infos[r.id]?.changed || sm.infos[r.id]?.soft.length) && (
        <View>
          <T size={19} weight="900" style={{ marginTop: 24, marginBottom: 4 }}>Lo que aprendí de vos</T>
          <T size={12} color={C.sub} style={{ marginBottom: 12, lineHeight: 17 }}>Tus rutinas se ajustan solas según lo que hacés de verdad: sumo lo que repetís y saco lo que dejás de hacer.</T>
          <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 16, gap: 14, borderWidth: 1, borderColor: C.line }}>
            {sm.routines.map((r) => {
              const i = sm.infos[r.id];
              if (!i || (!i.changed && !i.soft.length)) return null;
              return (
                <View key={r.id}>
                  <T size={13} weight="900" color={r.color}>{r.emoji} {r.name}</T>
                  {i.added.map((x) => <T key={'a' + x} size={12} color={C.mint} style={{ marginTop: 3 }}>+ Sumé {x}</T>)}
                  {i.dropped.map((x) => <T key={'d' + x} size={12} color={C.danger} style={{ marginTop: 3 }}>− Saqué {x} (no lo hacés hace 2 sesiones)</T>)}
                  {i.soft.map((x) => <T key={'s' + x} size={12} color={C.sub} style={{ marginTop: 3 }}>· {x}: lo salteaste la última vez, si lo volvés a saltear lo saco</T>)}
                  {i.resized.map((x) => <T key={'r' + x} size={12} color={C.primary2} style={{ marginTop: 3 }}>↻ {x}</T>)}
                </View>
              );
            })}
          </View>
        </View>
      )}

      {solo && <TentativeRanks plan={plan} />}

      <T size={19} weight="900" style={{ marginTop: 24, marginBottom: 12 }}>{solo ? 'Tu plan, a tu manera' : 'Consejos de tu entrenador'}</T>
      <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 16, gap: 12, borderWidth: 1, borderColor: C.line }}>
        {plan.tips.map((t, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ marginTop: 2 }}><Icon name="spark" size={16} color={color} /></View>
            <T size={13} color={C.text} style={{ flex: 1, lineHeight: 19 }}>{t}</T>
          </View>
        ))}
      </View>

      <T size={19} weight="900" style={{ marginTop: 24, marginBottom: 12 }}>Tu semana</T>
      <View style={{ gap: 10 }}>
        {plan.routines.map((r0, ri) => {
          const r = sm.routines.find((x) => x.id === r0.id) ?? r0;
          const isOpen = open === r.id;
          const isToday = r.day === today;
          const mins = routineMinutes(r);
          return (
            <Animated.View key={r.id} entering={FadeInDown.delay(ri * 50).duration(360).easing(EASE)} style={{ backgroundColor: C.surface, borderRadius: 22, borderWidth: 1.5, borderColor: isToday ? r.color : C.line, overflow: 'hidden' }}>
              <Press onPress={() => setOpen(isOpen ? null : r.id)} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
                <View style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: r.color + '28', alignItems: 'center', justifyContent: 'center' }}><T size={22}>{r.emoji}</T></View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <T size={11} weight="900" color={r.color} style={{ letterSpacing: 0.8 }}>{DAY_NAMES[r.day].toUpperCase()}</T>
                    {isToday && <View style={{ backgroundColor: r.color, borderRadius: 7, paddingHorizontal: 6, paddingVertical: 1 }}><T size={9} weight="900" color="#06101F">HOY</T></View>}
                  </View>
                  <T size={16} weight="900" numberOfLines={1}>{r.name}</T>
                  <T size={12} color={C.sub}>{r.blocks.reduce((a, b) => a + b.items.length, 0)} ejercicios{mins ? ` · ~${mins} min` : ''}{plan.picks?.[r.day] ? ' · 📌 fijada por vos' : ''}</T>
                </View>
                <Icon name={isOpen ? 'down' : 'right'} size={18} color={C.mute} />
              </Press>
              {isOpen && (
                <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
                  {r.blocks.map((b) => (
                    <View key={b.title} style={{ marginTop: 10 }}>
                      <T size={11} weight="900" color={r.color} style={{ letterSpacing: 0.8 }}>{b.title.toUpperCase()}</T>
                      {b.items.map((it) => {
                        const ex = byId(it.exId);
                        const c = ex.kind === 'weight' ? cfgOf(ex as WeightEx, it) : null;
                        const [t1, t2] = it.target.split(' · ');
                        const sg = ex.kind === 'weight' && !solo ? suggest(ex as WeightEx, { target: it.target, eq: it.eq, uni: it.uni }, hist[it.exId], report.phase, Date.now(), bw) : null;
                        return (
                          <View key={it.exId} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
                            <View style={{ flex: 1 }}>
                              <T size={14} weight="800">{ex.name}</T>
                              <T size={11} color={C.mute}>{c && !(ex as WeightEx).bw ? EQUIP_LABEL[c.eq] : ex.kind === 'plyo' ? 'Pliometría' : 'Peso corporal'}{t2 ? ` · ${t2}` : ''}</T>
                              {sg && <T size={12} weight="800" color={PHASES[sg.phase].color} style={{ marginTop: 2 }}>🎯 {sg.fresh ? `${sg.reps} reps, peso a elección` : fmtSet(sg.kg, sg.reps, sg.bw)}</T>}
                            </View>
                            <View style={{ backgroundColor: C.surface3, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 }}><T size={12} weight="800" color={C.primary2}>{it.kg ? `${it.kg} kg · ${t1}` : t1}</T></View>
                          </View>
                        );
                      })}
                    </View>
                  ))}
                  <View style={{ marginTop: 14 }}><PrimaryButton label="CARGAR EN ENTRENAR" onPress={() => onLoad(r)} color={r.color} /></View>
                </View>
              )}
            </Animated.View>
          );
        })}
      </View>

      <T size={19} weight="900" style={{ marginTop: 24, marginBottom: 4 }}>Series por músculo, por semana</T>
      <T size={12} color={C.sub} style={{ marginBottom: 12 }}>Entre 10 y 20 series por músculo suele ser un buen rango para progresar.</T>
      <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 16, gap: 11, borderWidth: 1, borderColor: C.line }}>
        {GROUPS.filter((x) => (plan.weekly[x.id] ?? 0) > 0).sort((a, b) => plan.weekly[b.id] - plan.weekly[a.id]).map((x) => (
          <View key={x.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
              <T size={13} weight="800">{x.name}</T>
              <T size={13} weight="900" color={color}>{plan.weekly[x.id]}</T>
            </View>
            <Bar value={plan.weekly[x.id] / maxW} color={color} height={6} />
          </View>
        ))}
      </View>

      <View style={{ marginTop: 24, gap: 4 }}>
        <PrimaryButton label="CAMBIAR OBJETIVO O DÍAS" onPress={onRedo} color={C.surface2} textColor={C.text} />
        <Press onPress={onClear} style={{ alignItems: 'center', paddingTop: 14 }}><T size={13} weight="700" color={C.danger}>Borrar este plan</T></Press>
      </View>
    </View>
  );
}

function WeekCard({ report }: { report: ReturnType<typeof weekReport> }) {
  const cur = PHASES[report.phase];
  return (
    <View style={{ marginTop: 24 }}>
      <T size={19} weight="900" style={{ marginBottom: 4 }}>Tu semana con el coach</T>
      <T size={12} color={C.sub} style={{ marginBottom: 12 }}>Cada semana te propongo una meta distinta para que progreses sin estancarte.</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {PHASES.map((p, i) => {
          const on = i === report.phase;
          return (
            <View key={p.id} style={{ flex: 1, borderRadius: 16, padding: 10, backgroundColor: on ? p.color + '26' : C.surface, borderWidth: 1.5, borderColor: on ? p.color : C.line, opacity: on ? 1 : 0.65 }}>
              <T size={18}>{p.emoji}</T>
              <T size={13} weight="900" color={on ? p.color : C.text} style={{ marginTop: 4 }}>{p.name}</T>
              <T size={10} color={C.sub} style={{ marginTop: 2, lineHeight: 13 }} numberOfLines={3}>{i === 0 ? 'Igualar y sumar 1 rep' : i === 1 ? 'Menos kilos, más reps' : 'Romper tu mejor marca'}</T>
              {on && <View style={{ marginTop: 6, alignSelf: 'flex-start', backgroundColor: p.color, borderRadius: 7, paddingHorizontal: 6, paddingVertical: 1 }}><T size={9} weight="900" color="#06101F">ESTA SEMANA</T></View>}
            </View>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, backgroundColor: C.surface, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: C.line }}>
        {report.days.map((d) => (
          <View key={d.day} style={{ alignItems: 'center', width: 38 }}>
            <T size={11} weight="800" color={d.today ? C.text : C.mute}>{DAY_SHORT[d.day]}</T>
            <View style={{ marginTop: 6, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: d.done ? cur.color : 'transparent', borderWidth: 1.5, borderColor: d.done ? cur.color : d.planned ? cur.color + '88' : C.line, borderStyle: d.planned && !d.done ? 'dashed' : 'solid' }}>
              {d.done && <Icon name="check" size={14} color="#06101F" stroke={3} />}
            </View>
          </View>
        ))}
      </View>

      <View style={{ marginTop: 14, gap: 10 }}>
        {report.bubbles.map((b, i) => (
          <Animated.View key={i} entering={FadeInDown.delay(i * 60).duration(360).easing(EASE)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}><T size={16}>{b.icon}</T></View>
            <View style={{ flex: 1, backgroundColor: C.surface, borderRadius: 18, borderTopLeftRadius: 6, padding: 12, borderWidth: 1, borderColor: C.line }}>
              <T size={13} color={C.text} style={{ lineHeight: 19 }}>{b.text}</T>
            </View>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}
