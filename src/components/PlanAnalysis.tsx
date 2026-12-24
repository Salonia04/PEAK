import React, { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EASE } from '../motion';
import { Icon, Press, T, haptic } from './ui';
import { Fix, analyzePlan } from '../lib/planStats';
import { COACH_GOALS, Plan } from '../lib/coach';
import { GroupId } from '../data/exercises';
import { C } from '../theme';

const STATUS_COLOR = { none: '#FF5C6C', low: '#FFC857', ok: '#2EE6A6', high: '#FF8A4C' } as const;
const STATUS_TEXT = { none: 'Falta', low: 'Poco', ok: 'Ideal', high: 'Mucho' } as const;
const TONE = { warn: '#FF8A4C', tip: '#FFC857', good: '#2EE6A6' } as const;

function Box({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.surface, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: C.line }}>
      <T size={10} weight="800" color={C.mute} style={{ letterSpacing: 0.6 }}>{label.toUpperCase()}</T>
      <T size={22} weight="900" style={{ marginTop: 3 }}>{value}</T>
      {sub ? <T size={11} color={C.sub}>{sub}</T> : null}
    </View>
  );
}

/** Análisis del plan: qué le falta, qué le sobra y estadísticas. Sirve para el plan guardado y para el borrador del editor. */
export function PlanAnalysis({ visible, plan, weak, onClose, onApply }: { visible: boolean; plan: Plan; weak?: GroupId[]; onClose: () => void; onApply?: (fix: Fix) => void }) {
  const ins = useSafeAreaInsets();
  const a = React.useMemo(() => analyzePlan(plan, weak), [plan, weak]);
  const [all, setAll] = useState(false);
  const goal = COACH_GOALS.find((g) => g.id === plan.goal)!;
  const sc = a.score >= 85 ? C.mint : a.score >= 70 ? C.primary : a.score >= 50 ? '#FFC857' : '#FF8A4C';
  const maxScale = Math.max(20, ...a.groups.map((g) => Math.max(g.sets, g.max)));
  const shown = all ? a.insights : a.insights.slice(0, 6);
  const avgMin = a.days.length ? Math.round(a.days.reduce((x, d) => x + d.minutes, 0) / a.days.length) : 0;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingBottom: 10 }}>
          <View>
            <T size={26} weight="900">Análisis del plan</T>
            <T size={13} color={C.sub}>{goal.emoji} {goal.name} · {a.sessions} {a.sessions === 1 ? 'día' : 'días'} por semana</T>
          </View>
          <Press onPress={onClose} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
        </View>

        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 70 }}>
          {!a.sessions ? (
            <T size={14} color={C.sub} style={{ textAlign: 'center', marginTop: 40, lineHeight: 20 }}>Todavía no hay rutinas para analizar. Agregá ejercicios a algún día y volvé.</T>
          ) : (
            <>
              <Animated.View entering={FadeInDown.duration(380).easing(EASE)} style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: sc + '66' }}>
                <LinearGradient colors={[sc + '30', '#0B0E18']} style={{ padding: 18, flexDirection: 'row', alignItems: 'center', gap: 18 }}>
                  <View style={{ width: 92, height: 92, borderRadius: 46, borderWidth: 6, borderColor: sc, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00000033' }}>
                    <T size={34} weight="900">{a.score}</T>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T size={11} weight="900" color={sc} style={{ letterSpacing: 0.8 }}>EQUILIBRIO DEL PLAN</T>
                    <T size={22} weight="900" style={{ marginTop: 2 }}>{a.label}</T>
                    <T size={12} color={C.sub} style={{ marginTop: 4, lineHeight: 17 }}>
                      {a.insights.filter((i) => i.tone !== 'good').length ? `${a.insights.filter((i) => i.tone !== 'good').length} cosas para revisar abajo.` : 'No encontré nada para corregir.'}
                    </T>
                  </View>
                </LinearGradient>
              </Animated.View>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <Box label="Series / semana" value={String(a.total)} />
                <Box label="Min por sesión" value={`~${avgMin}`} sub={`límite ${plan.minutes}`} />
                <Box label="Potencia" value={String(a.plyo)} sub="ejercicios" />
              </View>

              <T size={19} weight="900" style={{ marginTop: 26, marginBottom: 4 }}>Qué le falta o le sobra</T>
              <T size={12} color={C.sub} style={{ marginBottom: 12, lineHeight: 17 }}>Lo toqué con un criterio simple: series por músculo por semana, equilibrio y descanso entre sesiones.</T>
              <View style={{ gap: 10 }}>
                {shown.map((i, k) => (
                  <Animated.View key={i.id} entering={FadeInDown.delay(Math.min(k, 6) * 40).duration(320).easing(EASE)} style={{ backgroundColor: C.surface, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: TONE[i.tone] + '55', borderLeftWidth: 4, borderLeftColor: TONE[i.tone] }}>
                    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                      <T size={18}>{i.icon}</T>
                      <View style={{ flex: 1 }}>
                        <T size={14} weight="900">{i.title}</T>
                        <T size={12} color={C.sub} style={{ marginTop: 3, lineHeight: 17 }}>{i.text}</T>
                        {i.fix && onApply && (
                          <Press onPress={() => { haptic('medium'); onApply(i.fix!); }} style={{ alignSelf: 'flex-start', marginTop: 10, backgroundColor: TONE[i.tone] + '26', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: TONE[i.tone] + '77' }}>
                            <T size={12} weight="900" color={TONE[i.tone]}>{i.fix.kind === 'add' ? '＋ ' : '− '}{i.fixLabel ?? (i.fix.kind === 'add' ? 'Agregar' : 'Sacar')}</T>
                          </Press>
                        )}
                      </View>
                    </View>
                  </Animated.View>
                ))}
              </View>
              {a.insights.length > 6 && (
                <Press onPress={() => setAll(!all)} style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <T size={12} weight="800" color={C.primary2}>{all ? 'Ver menos' : `Ver ${a.insights.length - 6} más`}</T>
                  <Icon name={all ? 'down' : 'right'} size={14} color={C.primary2} />
                </Press>
              )}

              <T size={19} weight="900" style={{ marginTop: 28, marginBottom: 4 }}>Series por músculo</T>
              <T size={12} color={C.sub} style={{ marginBottom: 12 }}>La franja verde es el rango ideal para tu objetivo.</T>
              <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 16, gap: 13, borderWidth: 1, borderColor: C.line }}>
                {a.groups.map((g) => (
                  <View key={g.id}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <T size={13} weight="800">{g.name}</T>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <T size={11} color={C.mute}>{g.freq}×/sem</T>
                        <T size={13} weight="900" color={STATUS_COLOR[g.status]}>{g.sets}</T>
                        <View style={{ backgroundColor: STATUS_COLOR[g.status] + '26', borderRadius: 7, paddingHorizontal: 6, paddingVertical: 1 }}><T size={9} weight="900" color={STATUS_COLOR[g.status]}>{STATUS_TEXT[g.status].toUpperCase()}</T></View>
                      </View>
                    </View>
                    <View style={{ height: 10, borderRadius: 5, backgroundColor: C.surface3, overflow: 'hidden' }}>
                      <View style={{ position: 'absolute', left: `${(g.min / maxScale) * 100}%`, width: `${((g.max - g.min) / maxScale) * 100}%`, top: 0, bottom: 0, backgroundColor: '#2EE6A622', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#2EE6A666' }} />
                      <View style={{ position: 'absolute', left: 0, top: 2, bottom: 2, width: `${Math.min(100, (g.sets / maxScale) * 100)}%`, borderRadius: 3, backgroundColor: STATUS_COLOR[g.status] }} />
                    </View>
                  </View>
                ))}
              </View>

              <T size={19} weight="900" style={{ marginTop: 28, marginBottom: 12 }}>Equilibrio</T>
              <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 16, gap: 16, borderWidth: 1, borderColor: C.line }}>
                {a.ratios.map((r) => {
                  const tot = Math.max(1, r.av + r.bv);
                  return (
                    <View key={r.label}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                        <T size={13} weight="800">{r.label}</T>
                        <T size={12} weight="900" color={r.ok ? C.mint : '#FF8A4C'}>{r.ok ? 'Parejo' : 'Desparejo'}</T>
                      </View>
                      <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: C.surface3 }}>
                        <View style={{ width: `${(r.av / tot) * 100}%`, backgroundColor: C.primary }} />
                        <View style={{ width: `${(r.bv / tot) * 100}%`, backgroundColor: C.violet }} />
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                        <T size={11} color={C.sub}>{r.a}: {r.av}</T><T size={11} color={C.sub}>{r.b}: {r.bv}</T>
                      </View>
                    </View>
                  );
                })}
              </View>

              <T size={19} weight="900" style={{ marginTop: 28, marginBottom: 12 }}>Día por día</T>
              <View style={{ gap: 10 }}>
                {a.days.map((d) => (
                  <View key={d.day} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: d.over ? '#FF8A4C66' : C.line }}>
                    <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: d.color + '28', alignItems: 'center', justifyContent: 'center' }}><T size={20}>{d.emoji}</T></View>
                    <View style={{ flex: 1 }}>
                      <T size={11} weight="900" color={d.color} style={{ letterSpacing: 0.8 }}>{d.name.toUpperCase()}</T>
                      <T size={14} weight="800" numberOfLines={1}>{d.routineName}</T>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <T size={12} weight="800" color={d.over ? '#FF8A4C' : C.sub}>~{d.minutes} min</T>
                      <T size={11} color={C.mute}>{d.exercises} ej. · {d.sets} series</T>
                    </View>
                  </View>
                ))}
              </View>
              <T size={11} color={C.mute} style={{ marginTop: 22, lineHeight: 16 }}>Es una guía general basada en volumen por músculo, no reemplaza a un profe presencial. Si algo te duele, parás y consultás.</T>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
