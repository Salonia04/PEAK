import React, { useEffect, useMemo, useState } from 'react';
import { EASE } from '../motion';
import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { WeekActs } from '../components/WeekActs';
import { Chip, Icon, Press, Screen, Segmented, T, haptic } from '../components/ui';
import { PrimaryButton } from '../components/inputs';
import { TierBadge } from '../components/badges';
import { Picker } from '../components/ExercisePicker';
import { EQUIP_LABEL, EXERCISES, Exercise, GROUPS, WeightEx, byId, cfgOf, groupName } from '../data/exercises';
import { ROUTINES, Routine } from '../data/routines';
import Coach from './Coach';
import { COACH_GOALS, DAY_NAMES } from '../lib/coach';
import { PHASES, cycleAnchor, phaseAt } from '../lib/progress';
import { SessionItem } from '../store';
import { Others } from '../components/Others';
import { DayBar, dayLabel } from '../components/DayBar';
import { PeakBanner } from '../components/PeakBanner';
import { DayDone } from '../components/DayDone';
import { useNav } from '../nav';
import { useSmart } from '../lib/useSmart';
import { rawOf, tierIndex } from '../lib/ranking';
import { C, TIER_COLOR } from '../theme';

function SetInput({ value, onChange, placeholder, width = 70 }: { value?: number; onChange: (n: number | undefined) => void; placeholder?: string; width?: number }) {
  const [txt, setTxt] = useState(value != null ? String(value) : '');
  useEffect(() => { setTxt(value != null ? String(value) : ''); }, [value]);
  return (
    <TextInput
      value={txt}
      onChangeText={(t) => {
        const c = t.replace(',', '.').replace(/[^0-9.]/g, '');
        setTxt(c);
        onChange(c === '' || c === '.' ? undefined : parseFloat(c));
      }}
      keyboardType="decimal-pad"
      placeholder={placeholder}
      placeholderTextColor={C.mute}
      selectTextOnFocus
      style={{ width, textAlign: 'center', backgroundColor: C.surface3, color: C.text, fontSize: 17, fontWeight: '800', borderRadius: 12, paddingVertical: 10 }}
    />
  );
}

const kgHint = (ex: WeightEx, it: SessionItem) => {
  if (ex.bw) return 'kg extra (0 = peso corporal)';
  const c = cfgOf(ex, it);
  if (c.uni) return c.eq === 'mancuerna' ? 'kg de la mancuerna · un lado' : 'kg del lado que trabajás';
  if (c.eq === 'mancuerna') return 'kg por mancuerna';
  if (c.eq === 'polea') return 'kg en la polea';
  if (c.eq === 'maquina') return 'kg en la máquina';
  return 'kg totales (barra + discos)';
};

function Pill({ label, active, onPress, color = C.primary }: { label: string; active: boolean; onPress: () => void; color?: string }) {
  return (
    <Press onPress={onPress} scale={0.94} style={{
      paddingHorizontal: 11, paddingVertical: 6, borderRadius: 12, marginRight: 6, borderWidth: 1,
      backgroundColor: active ? color + '26' : 'transparent', borderColor: active ? color : C.line,
    }}>
      <T size={12} weight="800" color={active ? color : C.sub}>{label}</T>
    </Press>
  );
}

function EquipRow({ ex, it, idx }: { ex: WeightEx; it: SessionItem; idx: number }) {
  const setCfg = useStore((s) => s.setItemCfg);
  const c = cfgOf(ex, it);
  if (ex.bw) return null;
  return (
    <>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, flexGrow: 0 }} contentContainerStyle={{ alignItems: 'center' }}>
      {ex.eq.length > 1 && ex.eq.map((e) => <Pill key={e} label={EQUIP_LABEL[e]} active={c.eq === e} onPress={() => setCfg(idx, { eq: e })} />)}
      {ex.eq.length > 1 && <View style={{ width: 1, height: 18, backgroundColor: C.line, marginRight: 8, marginLeft: 2 }} />}
      <Pill label="Unilateral" active={c.uni} color={C.violet} onPress={() => setCfg(idx, { uni: !c.uni })} />
      {ex.eq.length === 1 && <T size={11} color={C.mute} style={{ marginLeft: 4 }}>{EQUIP_LABEL[c.eq]}</T>}
    </ScrollView>
    {(c.eq === 'maquina' || !!ex.note) && (
      <T size={11} color={C.mute} style={{ marginTop: 8, lineHeight: 15 }}>
        {ex.note ?? 'Máquina: anotá solo lo que cargás (placas o pila). El peso propio de la máquina no se cuenta: el cálculo ya lo ajusta.'}
      </T>
    )}
    </>
  );
}

function RCard({ r, on, isToday, tuned, onPick }: { r: Routine; on: boolean; isToday: boolean; tuned: boolean; onPick: (r: Routine) => void }) {
  return (
    <Press onPress={() => onPick(r)} scale={0.96} style={{
      width: 168, borderRadius: 20, padding: 14, backgroundColor: C.surface, borderWidth: 1.5, borderColor: on ? r.color : isToday ? r.color + '88' : C.line,
      overflow: 'hidden',
    }}>
      <View style={{ position: 'absolute', right: -18, top: -18, width: 70, height: 70, borderRadius: 35, backgroundColor: r.color, opacity: 0.16 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T size={22}>{r.emoji}</T>
        {isToday && <View style={{ backgroundColor: r.color, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}><T size={10} weight="900" color="#06101F">HOY</T></View>}
      </View>
      <T size={11} weight="800" color={r.color} style={{ marginTop: 8, letterSpacing: 0.6 }}>{['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'][r.day]}</T>
      <T size={15} weight="900" style={{ marginTop: 2 }} numberOfLines={2}>{r.name}</T>
      <T size={11} color={C.sub} style={{ marginTop: 4 }}>{r.blocks.reduce((a, b) => a + b.items.length, 0)} ejercicios{tuned ? ' · ✨ ajustada a vos' : ''}</T>
    </Press>
  );
}

function RoutineCards({ onPick, current }: { onPick: (r: Routine) => void; current?: string }) {
  const plan = useStore((s) => s.plan);
  const hidden = useStore((s) => s.hideRoutines);
  const setHidden = useStore((s) => s.setHideRoutines);
  const sm = useSmart();
  const [more, setMore] = useState(false);
  const rows: { label: string; list: Routine[] }[] = [];
  const hasPlan = !!plan?.routines.length;
  rows.push({ label: hasPlan ? 'TU PLAN DEL ENTRENADOR' : 'TUS RUTINAS', list: sm.routines });
  if (hasPlan && more) rows.push({ label: 'OTRAS RUTINAS', list: sm.others });
  const todayId = sm.today.routine?.id.replace('-light', '');
  return (
    <View>
      {rows.map((row, ri) => (
        <View key={row.label} style={{ marginTop: 18 }}>
          {ri === 0 ? (
            <Press onPress={() => { haptic('light'); setHidden(!hidden); }} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: hidden ? 0 : 10 }}>
              <T size={12} weight="800" color={C.sub} style={{ letterSpacing: 0.8 }}>{row.label}</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: C.surface2 }}>
                <T size={11} weight="800" color={C.primary2}>{hidden ? 'Mostrar' : 'Ocultar'}</T>
                <View style={{ transform: [{ rotate: hidden ? '0deg' : '180deg' }] }}><Icon name="down" size={13} color={C.primary2} /></View>
              </View>
            </Press>
          ) : (
            <T size={12} weight="800" color={C.sub} style={{ letterSpacing: 0.8, marginBottom: 10 }}>{row.label}</T>
          )}
          {!hidden && (
            <Animated.View entering={FadeIn.duration(220)}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ paddingHorizontal: 18, gap: 10 }}>
                {row.list.map((r) => <RCard key={r.id} r={r} on={current === r.id} isToday={r.id === todayId && sm.today.state === 'session'} tuned={!!sm.infos[r.id]?.changed} onPick={onPick} />)}
              </ScrollView>
            </Animated.View>
          )}
        </View>
      ))}
      {hasPlan && !hidden && (
        <Press onPress={() => setMore(!more)} style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <T size={12} weight="800" color={C.primary2}>{more ? 'Ocultar otras rutinas' : 'Ver otras rutinas'}</T>
          <Icon name={more ? 'down' : 'right'} size={14} color={C.primary2} />
        </Press>
      )}
    </View>
  );
}

function CoachCard({ onPress, onAnalysis }: { onPress: () => void; onAnalysis?: () => void }) {
  const plan = useStore((s) => s.plan);
  const workouts = useStore((s) => s.workouts);
  const g = plan ? COACH_GOALS.find((x) => x.id === plan.goal)! : null;
  const ph = PHASES[phaseAt(cycleAnchor(plan, workouts)).phase];
  const sm = useSmart();
  const t = sm.today;
  const col = g?.color ?? C.primary;
  const solo = plan?.coach === false;
  return (
    <Press onPress={onPress} scale={0.98} style={{ marginTop: 18, borderRadius: 22, overflow: 'hidden', borderWidth: 1.5, borderColor: col + '66' }}>
      <LinearGradient colors={[col + '30', C.surface]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }}>
        <View style={{ width: 50, height: 50, borderRadius: 17, backgroundColor: col + '30', alignItems: 'center', justifyContent: 'center' }}>
          <T size={26}>{g ? g.emoji : '🧠'}</T>
        </View>
        <View style={{ flex: 1 }}>
          <T size={11} weight="900" color={col} style={{ letterSpacing: 0.8 }}>{solo ? 'MI PLAN · SIN ENTRENADOR' : 'ENTRENADOR PERSONAL'}</T>
          <T size={16} weight="900" style={{ marginTop: 2 }} numberOfLines={1}>{plan ? (solo ? 'Mis series y repeticiones' : g!.name) : 'Armá tu plan a medida'}</T>
          <T size={12} color={C.sub} style={{ marginTop: 2 }} numberOfLines={2}>
            {plan ? `${solo ? '' : `Semana de ${ph.name.toLowerCase()} ${ph.emoji} · `}${t.state === 'session' && t.routine ? `hoy: ${t.routine.name}` : t.state === 'trained' ? 'hoy ya entrenaste' : 'hoy descansás'}` : 'Decime tu objetivo y qué días podés entrenar'}
          </T>
        </View>
        <Icon name="right" size={20} color={C.mute} />
      </LinearGradient>
      {plan && !solo && onAnalysis && (
        <Press onPress={onAnalysis} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderTopWidth: 1, borderTopColor: col + '33', backgroundColor: col + '12' }}>
          <Icon name="chart" size={16} color={col} stroke={2.4} /><T size={13} weight="900" color={col}>Ver análisis del plan</T>
        </Press>
      )}
    </Press>
  );
}

export default function Workout() {
  const ins = useSafeAreaInsets();
  const draft = useStore((s) => s.draft);
  const bests = useStore((s) => s.bests);
  const profile = useStore((s) => s.profile);
  const st = useStore();
  const [picker, setPicker] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [coach, setCoach] = useState(false);
  const [coachInit, setCoachInit] = useState<'analysis' | 'editor' | null>(null);
  const plan = useStore((s) => s.plan);
  const [uiMode, setUiMode] = useState<'musculacion' | 'pliometria' | 'otros'>('musculacion');
  const logDay = useStore((s) => s.logDay);
  const others = useNav((s) => s.others);
  const clearOthers = useNav((s) => s.clearOthers);
  useEffect(() => { if (others) { setUiMode('otros'); clearOthers(); } }, [others]);
  const isOthers = uiMode === 'otros';
  const mode: 'musculacion' | 'pliometria' = isOthers ? 'musculacion' : (draft?.mode ?? (uiMode as 'musculacion' | 'pliometria'));

  const doneSets = useMemo(() => (draft?.items ?? []).reduce((a, it) => a + it.sets.filter((s) => s.done).length, 0), [draft]);

  return (
    <View style={{ flex: 1 }}>
      <Screen bottom={170}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <T size={30} weight="900">Entrenar</T>
            <T size={14} color={C.sub} style={{ marginTop: 2 }}>{draft ? `${draft.items.length} ${draft.items.length === 1 ? 'ejercicio' : 'ejercicios'} · ${doneSets} ${doneSets === 1 ? 'serie hecha' : 'series hechas'}` : (isOthers ? 'Cardio y deportes' : logDay ? `Armá la sesión del ${dayLabel(logDay).toLowerCase()}` : 'Armá tu sesión de hoy')}</T>
          </View>
        </View>

        <View style={{ marginTop: 18 }}>
          <Segmented
            options={[{ id: 'musculacion', label: 'Musculación' }, { id: 'pliometria', label: 'Pliometría' }, { id: 'otros', label: 'Otros' }]}
            value={isOthers ? 'otros' : mode}
            onChange={(m) => { setUiMode(m as 'musculacion' | 'pliometria' | 'otros'); if (m !== 'otros') st.setMode(m as 'musculacion' | 'pliometria'); }}
          />
        </View>

        <DayBar />

        <DayDone />

        {isOthers ? (<><WeekActs /><Others /></>) : (<>

        <PeakBanner compact />

        <CoachCard onPress={() => { haptic('light'); setCoachInit(null); setCoach(true); }} onAnalysis={() => { haptic('light'); setCoachInit('analysis'); setCoach(true); }} />

        <WeekActs />

        <RoutineCards current={draft?.routine} onPick={(r) => { haptic('medium'); st.addRoutine(r.id); }} />

        {(!draft || draft.items.length === 0) && (
          <Animated.View entering={FadeInDown.duration(380).easing(EASE)} style={{ alignItems: 'center', paddingVertical: 50 }}>
            <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: C.primary + '1F', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={mode === 'musculacion' ? 'dumbbell' : 'bolt'} size={46} color={C.primary} />
            </View>
            <T size={20} weight="800" style={{ marginTop: 18 }}>{mode === 'musculacion' ? 'Sumá tu primer ejercicio' : 'Sumá tu primer test'}</T>
            <T size={14} color={C.sub} style={{ marginTop: 6, textAlign: 'center', paddingHorizontal: 30 }}>
              {mode === 'musculacion' ? 'Elegí el ejercicio, cargá kilos y repeticiones y al finalizar se actualiza todo.' : 'Registrá saltos, sprints y agilidad para subir tus stats.'}
            </T>
          </Animated.View>
        )}

        <View style={{ marginTop: 16, gap: 14 }}>
          {(draft?.items ?? []).map((it, idx) => {
            const ex = byId(it.exId);
            const prev = bests[it.exId];
            const routine = draft?.rt ?? [...(plan?.routines ?? []), ...ROUTINES].find((r) => r.id === draft?.routine);
            const blockOf = (id: string) => routine?.blocks.find((b) => b.items.some((x) => x.exId === id))?.title;
            const blk = blockOf(it.exId);
            const showBlock = !!blk && (idx === 0 || blockOf(draft!.items[idx - 1].exId) !== blk);
            return (
              <React.Fragment key={it.exId}>
              {showBlock && <T size={12} weight="900" color={routine!.color} style={{ letterSpacing: 0.8, marginTop: idx === 0 ? 0 : 8 }}>{blk!.toUpperCase()}</T>}
              <Animated.View layout={LinearTransition.duration(380).easing(EASE)} entering={FadeInDown.duration(380).easing(EASE)} exiting={FadeOut.duration(150)}>
                <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 14, borderWidth: 1, borderColor: '#1B2030' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <TierBadge idx={prev ? tierIndex(prev.score) : 0} size={38} locked={!prev} />
                    <View style={{ flex: 1 }}>
                      <T size={16} weight="800" numberOfLines={2}>{ex.name}</T>
                      <T size={12} color={C.sub} numberOfLines={1}>{ex.kind === 'plyo' ? ex.hint : `${groupName(ex.group)} · ${kgHint(ex, it)}`}</T>
                    </View>
                    {!!it.target && <View style={{ backgroundColor: C.surface3, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 }}><T size={11} weight="800" color={C.primary2}>{it.target.split(' · ')[0]}</T></View>}
                    <Press onPress={() => st.removeExercise(idx)} style={{ padding: 8 }}><Icon name="trash" size={18} color={C.mute} /></Press>
                  </View>

                  {ex.kind === 'weight' && <EquipRow ex={ex} it={it} idx={idx} />}
                  {!!it.target && it.target.includes(' · ') && <T size={11} color={C.mute} style={{ marginTop: 8 }}>{it.target.split(' · ').slice(1).join(' · ')}</T>}
                  {!!it.goal && (
                    <View style={{ marginTop: 10, borderRadius: 14, padding: 10, backgroundColor: it.goal.color + '18', borderWidth: 1, borderColor: it.goal.color + '55' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <T size={11} weight="900" color={it.goal.color} style={{ letterSpacing: 0.6 }}>META · {it.goal.phase.toUpperCase()}</T>
                        <T size={14} weight="900" style={{ flex: 1 }} numberOfLines={1}>{it.goal.text}</T>
                      </View>
                      <T size={11} color={C.sub} style={{ marginTop: 4, lineHeight: 15 }}>{it.goal.note}</T>
                      {!!it.goal.alt && <T size={11} weight="800" color={it.goal.color} style={{ marginTop: 4 }}>Otra opción: {it.goal.alt}</T>}
                    </View>
                  )}

                  <View style={{ flexDirection: 'row', marginTop: 12, paddingHorizontal: 4 }}>
                    <T size={11} weight="800" color={C.mute} style={{ width: 30 }} numberOfLines={1}>N°</T>
                    {ex.kind === 'weight' ? (
                      <>
                        <T size={11} weight="800" color={C.mute} style={{ flex: 1, textAlign: 'center' }}>KG</T>
                        <T size={11} weight="800" color={C.mute} style={{ flex: 1, textAlign: 'center' }}>REPS</T>
                      </>
                    ) : (
                      <T size={11} weight="800" color={C.mute} style={{ flex: 2, textAlign: 'center' }}>{ex.unit.toUpperCase()}</T>
                    )}
                    <View style={{ width: 84 }} />
                  </View>

                  {it.sets.map((s, si) => (
                    <Animated.View key={si} layout={LinearTransition} entering={FadeInDown.duration(200)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, opacity: s.done ? 1 : 0.95 }}>
                      <View style={{ width: 30 }}>
                        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: s.done ? C.mint : C.surface3, alignItems: 'center', justifyContent: 'center' }}>
                          <T size={12} weight="900" color={s.done ? '#06101F' : C.sub}>{si + 1}</T>
                        </View>
                      </View>
                      {ex.kind === 'weight' ? (
                        <>
                          <View style={{ flex: 1, alignItems: 'center' }}><SetInput value={s.kg} onChange={(n) => st.updateSet(idx, si, { kg: n, done: false })} placeholder="0" /></View>
                          <View style={{ flex: 1, alignItems: 'center' }}><SetInput value={s.reps} onChange={(n) => st.updateSet(idx, si, { reps: n, done: false })} placeholder="0" /></View>
                        </>
                      ) : (
                        <View style={{ flex: 2, alignItems: 'center' }}><SetInput width={120} value={s.value} onChange={(n) => st.updateSet(idx, si, { value: n, done: false })} placeholder="0" /></View>
                      )}
                      <View style={{ width: 84, flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
                        <Press
                          onPress={() => {
                            const ok = rawOf(ex, s, profile.weight) != null;
                            if (!ok) return;
                            st.updateSet(idx, si, { done: !s.done });
                            if (!s.done) haptic('medium');
                          }}
                          scale={0.85}
                          style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: s.done ? C.mint : C.surface3, alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Icon name="check" size={20} color={s.done ? '#06101F' : C.sub} stroke={3} />
                        </Press>
                        <Press onPress={() => it.sets.length > 1 && st.removeSet(idx, si)} scale={0.85} style={{ width: 30, height: 38, alignItems: 'center', justifyContent: 'center' }}>
                          <Icon name="minus" size={16} color={C.mute} />
                        </Press>
                      </View>
                    </Animated.View>
                  ))}
                  <Press onPress={() => st.addSet(idx)} style={{ marginTop: 12, alignItems: 'center', paddingVertical: 10, borderRadius: 14, backgroundColor: C.surface2 }}>
                    <T size={13} weight="800" color={C.primary2}>+ Agregar serie</T>
                  </Press>
                  {prev && <T size={11} color={C.mute} style={{ marginTop: 10, textAlign: 'center' }}>Tu mejor marca: {ex.kind === 'plyo' ? `${prev.value} ${ex.unit}` : `${prev.kg ?? 0} kg × ${prev.reps}${prev.eq ? ` · ${EQUIP_LABEL[prev.eq as keyof typeof EQUIP_LABEL]}${prev.uni ? ' unilateral' : ''}` : ''}`}</T>}
                </View>
              </Animated.View>
              </React.Fragment>
            );
          })}
        </View>

        <Press onPress={() => setPicker(true)} style={{ marginTop: 16, borderRadius: 20, borderWidth: 2, borderStyle: 'dashed', borderColor: C.primary + '77', paddingVertical: 18, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          <Icon name="plus" size={20} color={C.primary2} />
          <T size={15} weight="800" color={C.primary2}>Agregar {mode === 'musculacion' ? 'ejercicio' : 'test'}</T>
        </Press>

        {draft && (
          <Pressable onPress={() => st.discardDraft()} style={{ alignItems: 'center', marginTop: 22 }}>
            <T size={13} weight="700" color={C.danger}>Descartar entrenamiento</T>
          </Pressable>
        )}
        </>)}
      </Screen>

      {!isOthers && draft && doneSets > 0 && (
        <Animated.View entering={FadeInDown.duration(380).easing(EASE)} style={{ position: 'absolute', left: 18, right: 18, bottom: 112 + ins.bottom * 0.3 }}>
          <PrimaryButton label={`Finalizar · ${doneSets} ${doneSets === 1 ? 'serie' : 'series'}`} color={C.mint} onPress={() => setConfirm(true)} />
        </Animated.View>
      )}

      <Picker visible={picker} mode={mode} onClose={() => setPicker(false)} onPick={(id) => { st.addExercise(id); setPicker(false); }} added={draft?.items.map((i) => i.exId) ?? []} />

      <Modal transparent visible={confirm} animationType="fade" onRequestClose={() => setConfirm(false)}>
        <View style={{ flex: 1, backgroundColor: '#000A', justifyContent: 'center', padding: 28 }}>
          <Animated.View entering={ZoomIn.duration(380).easing(EASE)} style={{ backgroundColor: C.surface, borderRadius: 26, padding: 22, borderWidth: 1, borderColor: C.line }}>
            <T size={22} weight="900">¿Finalizar entrenamiento?</T>
            <T size={14} color={C.sub} style={{ marginTop: 8, lineHeight: 20 }}>Solo se cuentan las series marcadas con ✓. Vamos a actualizar tus rangos, tiers, experiencia y nivel.</T>
            <View style={{ marginTop: 20, gap: 10 }}>
              <PrimaryButton label="Sí, finalizar" color={C.mint} onPress={() => { setConfirm(false); st.finishWorkout(); }} />
              <Pressable onPress={() => setConfirm(false)} style={{ alignItems: 'center', padding: 10 }}><T size={14} weight="700" color={C.sub}>Seguir entrenando</T></Pressable>
            </View>
          </Animated.View>
        </View>
      </Modal>

      <Coach visible={coach} initial={coachInit} onClose={() => { setCoach(false); setCoachInit(null); }} onLoaded={() => undefined} />
    </View>
  );
}
