import React, { useEffect, useMemo, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { useDerived } from '../lib/derived';
import { Chip, Icon, Press, T, haptic } from './ui';
import { PrimaryButton } from './inputs';
import { Picker } from './ExercisePicker';
import { PlanAnalysis } from './PlanAnalysis';
import { TentativeRanks } from './TentativeRanks';
import { EQUIP_LABEL, GROUPS, GroupId, WeightEx, byId, groupName } from '../data/exercises';
import { COACH_GOALS, CoachGoal, DAY_NAMES, Plan, autoLevel } from '../lib/coach';
import { addItem, analyzePlan, applyFix, emptyPlan, refresh, removeItem, repsOf, setSets, setSolo } from '../lib/planStats';
import { TextInput } from 'react-native';
import { C } from '../theme';

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const MINUTES = [45, 60, 75, 90];

/** Armar (o editar) el plan a mano: día por día, con análisis en vivo. */
export function PlanEditor({ visible, onClose, onSaved, solo: soloInit }: { visible: boolean; onClose: () => void; onSaved?: () => void; solo?: boolean }) {
  const ins = useSafeAreaInsets();
  const d = useDerived();
  const saved = useStore((s) => s.plan);
  const setPlan = useStore((s) => s.setPlan);
  const sportDays = useStore((s) => s.sportDays);
  const [draft, setDraft] = useState<Plan>(() => saved ?? emptyPlan());
  const [kgTxt, setKgTxt] = useState<Record<string, string>>({});
  const [openDay, setOpenDay] = useState<number | null>(null);
  const [picker, setPicker] = useState<{ day: number; mode: 'musculacion' | 'pliometria' } | null>(null);
  const [analysis, setAnalysis] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const base = saved ? { ...saved, sportDays: saved.sportDays ?? sportDays } : { ...emptyPlan('masa', !soloInit), sportDays };
    setDraft(soloInit && saved && saved.coach !== false ? { ...base, coach: false } : base);
    setOpenDay(null);
  }, [visible]);
  const solo = draft.coach === false;
  const setMode = (coachOn: boolean) => {
    // al pasar a "sin entrenador" se conservan los ejercicios; las repeticiones quedan como estaban
    setDraft(coachOn ? refresh({ ...draft, coach: true }) : { ...draft, coach: false });
  };

  const weak = useMemo(() => (Object.entries(d.groups) as [GroupId, number][]).filter(([g, v]) => v > 0 && g !== 'antebrazos').sort((a, b) => a[1] - b[1]).slice(0, 2).map(([g]) => g), [d.groups]);
  const a = useMemo(() => analyzePlan(draft, weak), [draft, weak]);
  const sc = a.score >= 85 ? C.mint : a.score >= 70 ? C.primary : a.score >= 50 ? '#FFC857' : '#FF8A4C';
  const top = a.insights.filter((i) => i.tone !== 'good').slice(0, 2);

  const save = () => {
    haptic('medium');
    const p = refresh({ ...draft, coach: !solo, level: saved?.level ?? autoLevel(d.overall), createdAt: Date.now(), sportDays: draft.sportDays ?? sportDays, custom: true, picks: undefined,
      tips: solo ? ['Este plan lo armaste vos, con tus series y repeticiones. No hay sugerencias ni correcciones: vos decidís.', 'Cuando quieras, podés pasarlo a "con entrenador" desde Editar.']
        : ['Este plan lo armaste vos. Tocá "Análisis" cuando quieras para ver qué le falta, qué le sobra y cómo va el equilibrio.', 'Cuando completes todas las series con el tope de repeticiones, subí un poco el peso la próxima vez.'] });
    setPlan(p);
    onSaved?.(); onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingBottom: 10 }}>
          <View>
            <T size={26} weight="900">{saved ? 'Editar mi plan' : 'Armar mi plan'}</T>
            <T size={13} color={C.sub}>{solo ? 'Elegí ejercicios, series y repeticiones' : 'Elegí los ejercicios de cada día'}</T>
          </View>
          <Press onPress={onClose} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
        </View>

        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 60 }}>
          <T size={12} weight="800" color={C.sub} style={{ letterSpacing: 0.8, marginBottom: 8 }}>¿CON ENTRENADOR?</T>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 6 }}>
            {[{ on: true, t: 'Con entrenador', s: 'Te analiza el plan y te sugiere pesos' }, { on: false, t: 'Sin entrenador', s: 'Vos ponés series y repeticiones' }].map((o) => {
              const act = solo !== o.on;
              return (
                <Press key={String(o.on)} onPress={() => setMode(o.on)} scale={0.97} style={{ flex: 1, padding: 12, borderRadius: 16, backgroundColor: act ? C.primary + '22' : C.surface, borderWidth: 1.5, borderColor: act ? C.primary : C.line }}>
                  <T size={14} weight="900" color={act ? C.primary2 : C.text}>{o.t}</T>
                  <T size={11} color={C.sub} style={{ marginTop: 2 }}>{o.s}</T>
                </Press>
              );
            })}
          </View>
          {!solo && <T size={12} weight="800" color={C.sub} style={{ letterSpacing: 0.8, marginBottom: 8, marginTop: 14 }}>OBJETIVO</T>}
          {!solo && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ paddingHorizontal: 18 }}>
            {COACH_GOALS.map((g) => <Chip key={g.id} label={`${g.emoji} ${g.name}`} active={draft.goal === g.id} color={g.color} onPress={() => setDraft(refresh({ ...draft, goal: g.id as CoachGoal }))} />)}
          </ScrollView>}
          {!solo && <><T size={12} weight="800" color={C.sub} style={{ letterSpacing: 0.8, marginTop: 16, marginBottom: 8 }}>TIEMPO POR SESIÓN</T>
          <View style={{ flexDirection: 'row' }}>
            {MINUTES.map((m) => <Chip key={m} label={`${m} min`} active={draft.minutes === m} onPress={() => setDraft({ ...draft, minutes: m })} />)}
          </View></>}

          {!solo && <Press onPress={() => setAnalysis(true)} scale={0.98} style={{ marginTop: 20, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: sc + '1A', borderRadius: 20, padding: 14, borderWidth: 1.5, borderColor: sc + '66' }}>
            <View style={{ width: 54, height: 54, borderRadius: 27, borderWidth: 4, borderColor: sc, alignItems: 'center', justifyContent: 'center' }}><T size={20} weight="900">{a.score}</T></View>
            <View style={{ flex: 1 }}>
              <T size={11} weight="900" color={sc} style={{ letterSpacing: 0.8 }}>ANÁLISIS EN VIVO · {a.label.toUpperCase()}</T>
              <T size={12} color={C.sub} style={{ marginTop: 3, lineHeight: 17 }} numberOfLines={3}>
                {!a.sessions ? 'Agregá ejercicios y te voy diciendo qué le falta a tu plan.' : top.length ? top.map((i) => i.title).join(' · ') : 'Se ve muy bien. Tocá para ver las estadísticas.'}
              </T>
            </View>
            <Icon name="right" size={18} color={C.mute} />
          </Press>}

          <T size={12} weight="800" color={C.sub} style={{ letterSpacing: 0.8, marginTop: 22, marginBottom: 10 }}>TU SEMANA</T>
          <View style={{ backgroundColor: C.surface, borderRadius: 22, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
            {ORDER.map((n, idx) => {
              const r = draft.routines.find((x) => x.day === n);
              const items = r ? r.blocks.flatMap((b) => b.items) : [];
              const isOpen = openDay === n;
              const sport = (draft.sportDays ?? []).includes(n);
              return (
                <View key={n} style={{ borderTopWidth: idx ? 1 : 0, borderTopColor: C.line }}>
                  <Press onPress={() => setOpenDay(isOpen ? null : n)} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 }}>
                    <T size={14} weight="900" style={{ width: 84 }}>{DAY_NAMES[n]}</T>
                    <View style={{ flex: 1 }}>
                      {r ? (
                        <>
                          <T size={13} weight="800" color={r.color} numberOfLines={1}>{r.emoji} {r.name}</T>
                          <T size={11} color={C.mute}>{items.length} ejercicios · ~{Math.round(((r as { minutes?: number }).minutes) ?? 0)} min</T>
                        </>
                      ) : <T size={13} color={C.mute}>{sport ? '⚽ Partido / deporte' : 'Descanso · tocá para armar'}</T>}
                    </View>
                    <Icon name={isOpen ? 'down' : 'right'} size={16} color={C.mute} />
                  </Press>
                  {isOpen && (
                    <View style={{ paddingHorizontal: 12, paddingBottom: 12 }}>
                      {r?.blocks.map((b) => (
                        <View key={b.title} style={{ marginTop: 4 }}>
                          <T size={10} weight="900" color={r.color} style={{ letterSpacing: 0.8, marginBottom: 4 }}>{b.title.toUpperCase()}</T>
                          {b.items.map((it) => {
                            const ex = byId(it.exId);
                            const w = ex.kind === 'weight' ? (ex as WeightEx) : null;
                            return (
                              <View key={it.exId} style={{ flexDirection: solo ? 'column' : 'row', alignItems: solo ? 'stretch' : 'center', gap: 8, backgroundColor: C.surface2, borderRadius: 14, padding: 10, marginBottom: 6 }}>
                                <View style={{ flex: solo ? undefined : 1 }}>
                                  <T size={13} weight="800" numberOfLines={1}>{ex.name}</T>
                                  <T size={10} color={C.mute}>{w ? `${groupName(w.group)} · ${EQUIP_LABEL[(it.eq ?? w.eq[0])]}` : ex.group ? `${groupName(ex.group)} · aguante (segundos)` : 'Potencia'}</T>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: solo ? 'space-between' : 'flex-end' }}>
                                {solo && w && (
                                  <View style={{ alignItems: 'center' }}>
                                    <TextInput value={kgTxt[`${n}:${it.exId}`] ?? (it.kg != null ? String(it.kg) : '')} keyboardType="decimal-pad"
                                      onChangeText={(v) => { const t = v.replace(',', '.').replace(/[^0-9.]/g, '').slice(0, 6); setKgTxt((m) => ({ ...m, [`${n}:${it.exId}`]: t })); const x = parseFloat(t); setDraft(setSolo(draft, n, it.exId, { kg: Number.isFinite(x) ? x : null })); }}
                                      placeholder="kg" placeholderTextColor={C.mute}
                                      style={{ width: 50, height: 30, borderRadius: 10, backgroundColor: C.surface3, color: C.text, textAlign: 'center', fontSize: 13, fontWeight: '800', padding: 0 }} />
                                    <T size={9} color={C.mute} style={{ marginTop: 1 }}>kg hoy</T>
                                  </View>
                                )}
                                {solo && w && (
                                  <View style={{ alignItems: 'center' }}>
                                    <TextInput value={repsOf(it.target)} onChangeText={(v) => setDraft(setSolo(draft, n, it.exId, { reps: v.replace(/[^0-9–\-/a-zA-Z ]/g, '').slice(0, 8) }))} placeholder="8–12" placeholderTextColor={C.mute}
                                      style={{ width: 62, height: 30, borderRadius: 10, backgroundColor: C.surface3, color: C.text, textAlign: 'center', fontSize: 13, fontWeight: '800', padding: 0 }} />
                                    <T size={9} color={C.mute} style={{ marginTop: 1 }}>reps</T>
                                  </View>
                                )}
                                <Press onPress={() => setDraft(solo ? setSolo(draft, n, it.exId, { sets: it.sets - 1 }) : setSets(draft, n, it.exId, it.sets - 1))} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.surface3, alignItems: 'center', justifyContent: 'center' }}><Icon name="minus" size={14} /></Press>
                                <T size={14} weight="900" style={{ width: 34, textAlign: 'center' }}>{it.sets}</T>
                                <Press onPress={() => setDraft(solo ? setSolo(draft, n, it.exId, { sets: it.sets + 1 }) : setSets(draft, n, it.exId, it.sets + 1))} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.surface3, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={14} /></Press>
                                <Press onPress={() => setDraft(removeItem(draft, n, it.exId))} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><Icon name="trash" size={16} color={C.danger} /></Press>
                                </View>
                              </View>
                            );
                          })}
                        </View>
                      ))}
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                        <Press onPress={() => setPicker({ day: n, mode: 'musculacion' })} style={{ flex: 1, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.primary + '77', paddingVertical: 11, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
                          <Icon name="plus" size={16} color={C.primary2} /><T size={13} weight="800" color={C.primary2}>Ejercicio</T>
                        </Press>
                        <Press onPress={() => setPicker({ day: n, mode: 'pliometria' })} style={{ flex: 1, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#FFC85777', paddingVertical: 11, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
                          <Icon name="bolt" size={15} color="#FFC857" /><T size={13} weight="800" color="#FFC857">Potencia</T>
                        </Press>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {solo && <TentativeRanks plan={draft} />}

          <View style={{ marginTop: 22 }}>
            <PrimaryButton label={saved ? 'GUARDAR CAMBIOS' : 'GUARDAR MI PLAN'} onPress={save} disabled={!draft.routines.length} />
            <T size={12} color={C.mute} style={{ textAlign: 'center', marginTop: 10 }}>{draft.routines.length ? `${draft.routines.length} días · ${a.total} series por semana` : 'Elegí al menos un día y agregá ejercicios'}</T>
          </View>
        </ScrollView>
      </View>

      <Picker visible={!!picker} mode={picker?.mode ?? 'musculacion'} onClose={() => setPicker(null)} added={picker ? (draft.routines.find((r) => r.day === picker.day)?.blocks.flatMap((b) => b.items.map((i) => i.exId)) ?? []) : []}
        onPick={(id) => { if (picker) setDraft(addItem(draft, picker.day, id, picker.mode === 'pliometria' ? 3 : undefined)); setPicker(null); }} />
      <PlanAnalysis visible={analysis} plan={draft} weak={weak} onClose={() => setAnalysis(false)} onApply={(fix) => setDraft(applyFix(draft, fix))} />
    </Modal>
  );
}
