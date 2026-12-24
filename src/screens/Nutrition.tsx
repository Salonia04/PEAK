import React, { useEffect, useMemo, useState } from 'react';
import { EASE } from '../motion';
import { Modal, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeIn, LinearTransition, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { MiniBars } from '../components/charts';
import { PrimaryButton } from '../components/inputs';
import { Bar, Card, Count, Icon, Press, Ring, Screen, SectionTitle, Segmented, T } from '../components/ui';
import { FOODS, Food, MealSlot, SLOTS, foodById, fracStr, portionLabel } from '../data/foods';
import { addDays, dayKey, fmt } from '../lib/ranking';
import { analyze, emptyDay, totals, targets, baseBurn, Insight } from '../lib/nutrition';
import { C } from '../theme';

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export default function Nutrition() {
  const profile = useStore((s) => s.profile);
  const nutrition = useStore((s) => s.nutrition);
  const workouts = useStore((s) => s.workouts);
  const addFood = useStore((s) => s.addFood);
  const waterLog = useStore((s) => s.waterLog);
  const addWater = useStore((s) => s.addWater);
  const removeFood = useStore((s) => s.removeFood);
  const [offset, setOffset] = useState(0);
  const [slot, setSlot] = useState<MealSlot | null>(null);

  const date = addDays(new Date(), offset);
  const key = dayKey(date);
  const day = nutrition[key];
  const burned = workouts.filter((w) => w.day === key).reduce((a, w) => a + w.kcal, 0);
  const trained = burned > 0;
  const extraMl = waterLog[key] ?? 0;
  const hour = new Date().getHours();
  const a = useMemo(() => analyze(profile, day, burned, trained, extraMl, hour, offset === 0), [profile, day, burned, trained, extraMl, hour, offset]);
  const t = a.t;
  const remaining = a.tg.kcal - t.kcal + burned;
  const label = offset === 0 ? 'Hoy' : offset === -1 ? 'Ayer' : offset === 1 ? 'Mañana' : `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;

  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => totals(nutrition[dayKey(addDays(new Date(), i - 6))]).kcal), [nutrition]);
  const pctWater = Math.min(1, t.ml / a.water);

  const pct = (v: number) => Math.round(v);
  const kcalMacro = { p: t.p * 4, c: t.c * 4, f: t.f * 9 };
  const sumMacro = Math.max(1, kcalMacro.p + kcalMacro.c + kcalMacro.f);

  return (
    <Screen>
      {/* Selector de día */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Press onPress={() => setOffset(offset - 1)} style={{ padding: 10 }}><Icon name="left" size={24} /></Press>
        <Animated.View key={label} entering={FadeIn.duration(200)}><T size={26} weight="900">{label}</T></Animated.View>
        <Press onPress={() => setOffset(Math.min(0, offset + 1))} style={{ padding: 10, opacity: offset === 0 ? 0.25 : 1 }}><Icon name="right" size={24} /></Press>
      </View>

      {/* Resumen */}
      <Card style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 18 }}>
        <Ring size={132} stroke={14} value={t.kcal / (a.tg.kcal + burned)} color={remaining < 0 ? C.danger : C.primary} color2={remaining < 0 ? '#FF9A7A' : C.mint}>
          <View style={{ alignItems: 'center' }}>
            <Count value={Math.round(Math.abs(remaining))} style={{ color: remaining < 0 ? C.danger : C.primary2, fontSize: 28, fontWeight: '900' }} />
            <T size={12} color={C.sub} weight="700">{remaining < 0 ? 'Excedido' : 'Restante'}</T>
          </View>
        </Ring>
        <View style={{ flex: 1, gap: 10 }}>
          {[['Meta', a.tg.kcal, C.text], ['Comida', Math.round(t.kcal), C.mint], ['Ejercicio', burned, C.fire]].map(([n, v, col]) => (
            <View key={n as string} style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <T size={14} weight="700" color={C.sub}>{n as string}</T>
              <T size={22} weight="900" color={col as string}>{fmt(v as number)}</T>
            </View>
          ))}
        </View>
      </Card>

      {/* Macros */}
      <Card delay={60} style={{ marginTop: 12, gap: 14 }}>
        {[
          { n: 'Proteína', v: t.p, g: a.tg.protein, c: C.danger },
          { n: 'Carbohidratos', v: t.c, g: a.tg.carbs, c: C.gold },
          { n: 'Grasas', v: t.f, g: a.tg.fat, c: C.primary },
          { n: 'Hidratación', v: t.ml, g: a.water, c: C.primary2, u: 'ml' },
        ].map((m) => (
          <View key={m.n}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <T size={14} weight="800">{m.n}</T>
              <T size={13} weight="700" color={C.sub}>{fmt(m.v)} / {fmt(m.g)} {m.u ?? 'g'}</T>
            </View>
            <Bar value={m.v / m.g} color={m.c} height={9} />
          </View>
        ))}
      </Card>

      {/* Agua fuera de las comidas */}
      <Card delay={90} style={{ marginTop: 12, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 58, height: 76, borderRadius: 16, borderWidth: 2, borderColor: C.primary2, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: C.surface2 }}>
            <View style={{ height: `${Math.round(pctWater * 100)}%`, backgroundColor: C.primary, opacity: 0.9 }} />
            <T size={12} weight="900" style={{ position: 'absolute', alignSelf: 'center', top: 28 }}>{Math.round(pctWater * 100)}%</T>
          </View>
          <View style={{ flex: 1 }}>
            <T size={12} weight="800" color={C.sub} style={{ letterSpacing: 1 }}>AGUA DEL DÍA</T>
            <T size={24} weight="900">{(t.ml / 1000).toFixed(2).replace(/\.?0+$/, '')} <T size={14} weight="700" color={C.sub}>de {(a.water / 1000).toFixed(1)} L</T></T>
            <T size={12} color={C.sub} style={{ marginTop: 2 }}>Incluye lo de las comidas y {extraMl ? `${(extraMl / 1000).toFixed(2).replace(/\.?0+$/, '')} L` : 'lo que anotes acá'} entre comidas o entrenando.</T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[{ l: 'Vaso', ml: 250 }, { l: '½ L', ml: 500 }, { l: '¾ L', ml: 750 }, { l: '1 L', ml: 1000 }].map((b) => (
            <Press key={b.ml} onPress={() => addWater(key, b.ml)} style={{ flex: 1, backgroundColor: C.primary + '22', borderRadius: 14, paddingVertical: 11, alignItems: 'center', borderWidth: 1, borderColor: C.primary + '55' }}>
              <T size={15} weight="900" color={C.primary2}>+{b.l}</T>
              <T size={10} color={C.sub}>{b.ml} ml</T>
            </Press>
          ))}
        </View>
        {extraMl > 0 && (
          <Press onPress={() => addWater(key, -250)} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, backgroundColor: C.surface2 }}>
            <Icon name="minus" size={14} color={C.sub} />
            <T size={12} weight="700" color={C.sub}>Quitar un vaso (250 ml)</T>
          </Press>
        )}
      </Card>

      {/* Comidas */}
      <SectionTitle>Comidas del día</SectionTitle>
      <View style={{ gap: 12 }}>
        {SLOTS.map((s, i) => {
          const items = day?.[s.id] ?? [];
          return (
            <Animated.View key={s.id} layout={LinearTransition.duration(380).easing(EASE)} entering={FadeInDown.delay(80 + i * 60).duration(380).easing(EASE)}>
              <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 14, borderWidth: 1, borderColor: '#1B2030' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}>
                    <T size={22}>{s.emoji}</T>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T size={17} weight="800">{s.name}</T>
                    <T size={12} color={C.sub}>{items.length ? `${fmt(t.bySlot[s.id])} kcal` : s.hint}</T>
                  </View>
                  <Press onPress={() => setSlot(s.id)} style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="plus" size={22} color="#06101F" stroke={3} />
                  </Press>
                </View>
                {items.map((e, ix) => {
                  const f = foodById(e.foodId);
                  return (
                    <Animated.View key={e.foodId} layout={LinearTransition} entering={FadeIn} exiting={FadeOut.duration(150)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line }}>
                      <T size={20}>{f.emoji}</T>
                      <View style={{ flex: 1 }}>
                        <T size={14} weight="700" numberOfLines={1}>{f.name}</T>
                        <T size={12} color={C.sub}>{portionLabel(f, e.qty)}</T>
                      </View>
                      <T size={14} weight="800" color={C.sub}>{fmt(f.kcal * e.qty)}</T>
                      <Press onPress={() => removeFood(key, s.id, ix)} style={{ padding: 6 }}><Icon name="close" size={16} color={C.mute} /></Press>
                    </Animated.View>
                  );
                })}
              </View>
            </Animated.View>
          );
        })}
      </View>

      {/* Análisis */}
      <SectionTitle>Análisis del día</SectionTitle>
      <Card style={{ gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Ring size={96} stroke={10} value={(a.mode === 'final' ? a.score ?? 0 : a.pace ?? 0) / 100} color={C.mint} color2={C.primary}>
            <T size={26} weight="900">{a.mode === 'final' ? a.score : a.pace ?? '—'}</T>
          </Ring>
          <View style={{ flex: 1 }}>
            <T size={12} weight="800" color={C.sub} style={{ letterSpacing: 1 }}>{a.mode === 'final' ? 'PUNTAJE FINAL DEL DÍA' : a.mode === 'partial' ? `ANÁLISIS PARCIAL · ${a.slots.length} DE 4 COMIDAS` : 'ANÁLISIS DEL DÍA'}</T>
            <T size={18} weight="900" style={{ marginTop: 2 }}>
              {a.mode === 'empty' ? 'Sin comidas cargadas'
                : a.mode === 'partial' ? (a.pace! >= 80 ? 'Vas muy bien' : a.pace! >= 60 ? 'Buen ritmo' : a.pace! >= 40 ? 'Todavía podés acomodar' : 'Arranque flojo')
                : a.score! >= 85 ? 'Excelente día' : a.score! >= 65 ? 'Buen día' : a.score! >= 40 ? 'Se puede mejorar' : 'Día flojo'}
            </T>
            <T size={12} color={C.sub} style={{ marginTop: 4 }}>
              {a.mode === 'final' ? '45% calorías · 35% proteína · 20% hidratación' : a.mode === 'partial' ? 'El día no terminó: evalúo lo que cargaste. El puntaje final aparece con las 4 comidas.' : 'Cargá una comida y te doy feedback.'}
            </T>
          </View>
        </View>

        {/* Ganadas vs perdidas */}
        <View style={{ backgroundColor: C.surface2, borderRadius: 18, padding: 14, gap: 10 }}>
          <Row label="Calorías ganadas (comida)" value={`+${fmt(t.kcal)}`} color={C.mint} />
          <Row label="Gasto basal + vida diaria" value={`−${fmt(baseBurn(profile))}`} color={C.sub} small />
          <Row label="Gasto por entrenamiento" value={`−${fmt(burned)}`} color={C.sub} small />
          <View style={{ height: 1, backgroundColor: C.line }} />
          {a.mode === 'final' ? (
            <>
              <Row label="Balance del día" value={`${a.balance >= 0 ? '+' : '−'}${fmt(Math.abs(a.balance))} kcal`} color={a.balance >= 0 ? C.fire : C.primary2} big />
              <T size={12} color={C.sub}>
                {a.balance > 0 ? 'Superávit: tu cuerpo recibe más energía de la que gasta (ideal para ganar masa).' : 'Déficit: gastás más de lo que comés (ideal para definir).'}
              </T>
            </>
          ) : (
            <T size={12} color={C.sub}>El balance del día se calcula cuando cargues las 4 comidas (todavía no terminó el día).</T>
          )}
        </View>

        {/* Distribución de macros */}
        <View>
          <T size={14} weight="800" style={{ marginBottom: 10 }}>Distribución de macros</T>
          <View style={{ flexDirection: 'row', height: 14, borderRadius: 8, overflow: 'hidden', backgroundColor: C.surface3 }}>
            <View style={{ flex: kcalMacro.p, backgroundColor: C.danger }} />
            <View style={{ flex: kcalMacro.c, backgroundColor: C.gold }} />
            <View style={{ flex: kcalMacro.f, backgroundColor: C.primary }} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <T size={12} weight="700" color={C.danger}>Prot {t.kcal ? pct((kcalMacro.p / sumMacro) * 100) : 0}%</T>
            <T size={12} weight="700" color={C.gold}>Carbos {t.kcal ? pct((kcalMacro.c / sumMacro) * 100) : 0}%</T>
            <T size={12} weight="700" color={C.primary2}>Grasas {t.kcal ? pct((kcalMacro.f / sumMacro) * 100) : 0}%</T>
          </View>
          <T size={12} color={C.mute} style={{ marginTop: 6 }}>Referencia: 25-30% proteína · 40-50% carbos · 25-30% grasas. Proteína: {t.p ? (t.p / profile.weight).toFixed(1) : '0.0'} g/kg.</T>
        </View>

        {/* Por comida */}
        <View>
          <T size={14} weight="800" style={{ marginBottom: 10 }}>Calorías por comida</T>
          {SLOTS.map((s) => (
            <View key={s.id} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
                <T size={13} weight="700" color={C.sub}>{s.emoji} {s.name}</T>
                <T size={13} weight="800">{fmt(t.bySlot[s.id])} kcal</T>
              </View>
              <Bar value={t.kcal ? t.bySlot[s.id] / t.kcal : 0} color={C.violet} height={6} />
            </View>
          ))}
        </View>
      </Card>

      {/* Insights */}
      <View style={{ gap: 10, marginTop: 14 }}>
        {a.ins.map((x, i) => <InsightCard key={x.title} x={x} i={i} />)}
      </View>

      {/* Semana */}
      <SectionTitle>Últimos 7 días</SectionTitle>
      <Card>
        <MiniBars data={week} max={Math.max(a.tg.kcal * 1.2, ...week)} color={C.primary} height={90} highlight={6} />
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
          {week.map((_, i) => (
            <T key={i} size={11} weight="700" color={C.mute} style={{ flex: 1, textAlign: 'center' }}>{WEEKDAYS[addDays(new Date(), i - 6).getDay()]}</T>
          ))}
        </View>
        <T size={12} color={C.mute} style={{ marginTop: 10 }}>Meta diaria: {fmt(a.tg.kcal)} kcal</T>
      </Card>

      <FoodPicker slot={slot} onClose={() => setSlot(null)} onAdd={(items) => { if (slot) items.forEach(({ f, qty }) => addFood(key, slot, { foodId: f.id, qty })); setSlot(null); }} />
    </Screen>
  );
}

function Row({ label, value, color, small, big }: { label: string; value: string; color: string; small?: boolean; big?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <T size={small ? 13 : 14} weight={big ? '800' : '600'} color={small ? C.sub : C.text}>{label}</T>
      <T size={big ? 20 : small ? 14 : 16} weight="900" color={color}>{value}</T>
    </View>
  );
}

function InsightCard({ x, i }: { x: Insight; i: number }) {
  const col = x.tone === 'good' ? C.mint : x.tone === 'warn' ? C.fire : C.primary2;
  return (
    <Animated.View entering={FadeInDown.delay(i * 70).duration(380).easing(EASE)} style={{ flexDirection: 'row', gap: 12, backgroundColor: C.surface, borderRadius: 18, padding: 14, borderLeftWidth: 4, borderLeftColor: col }}>
      <Icon name={x.tone === 'good' ? 'check' : x.tone === 'warn' ? 'bolt' : 'spark'} size={20} color={col} stroke={2.4} />
      <View style={{ flex: 1 }}>
        <T size={14} weight="800">{x.title}</T>
        <T size={13} color={C.sub} style={{ marginTop: 3, lineHeight: 18 }}>{x.text}</T>
      </View>
    </Animated.View>
  );
}

type Tab = 'comida' | 'bebida' | 'postre';
const TABS: { id: Tab; label: string }[] = [{ id: 'comida', label: 'Comidas' }, { id: 'bebida', label: 'Bebidas' }, { id: 'postre', label: 'Postre' }];

/** Selector con selección múltiple: tocás varias cosas (de Comidas, Bebidas y Postre) y las agregás juntas. */
function FoodPicker({ slot, onClose, onAdd }: { slot: MealSlot | null; onClose: () => void; onAdd: (items: { f: Food; qty: number }[]) => void }) {
  const ins = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('comida');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Record<string, number>>({});
  const [creating, setCreating] = useState(false);
  const addCustomFood = useStore((st) => st.addCustomFood);
  useEffect(() => { if (slot) { setTab('comida'); setSel({}); setQ(''); setCreating(false); } }, [slot]);
  const list = FOODS.filter((f) => (tab === 'postre' ? f.kind === 'postre' || f.alsoPostre : f.kind === tab) && f.name.toLowerCase().includes(q.toLowerCase()));
  const close = () => { setSel({}); setQ(''); onClose(); };
  const meta = SLOTS.find((s) => s.id === slot);
  const chosen = Object.entries(sel).map(([id, qty]) => ({ f: foodById(id), qty }));
  const n = chosen.length;
  const kcal = chosen.reduce((a, c) => a + c.f.kcal * c.qty, 0);
  const toggle = (f: Food) => setSel((m) => { const x = { ...m }; if (x[f.id]) delete x[f.id]; else x[f.id] = 1; return x; });
  const step = (f: Food, d: number) => setSel((m) => { const v = Math.max(0.5, (m[f.id] ?? 1) + d); return { ...m, [f.id]: v }; });
  const setQty = (f: Food, v: number) => setSel((m) => ({ ...m, [f.id]: v }));
  const countIn = (t: Tab) => chosen.filter((c) => (t === 'postre' ? c.f.kind === 'postre' || c.f.alsoPostre : c.f.kind === t)).length;
  return (
    <Modal visible={!!slot} animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 }}>
          <T size={24} weight="900">{meta?.emoji} {meta?.name}</T>
          <Press onPress={close} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
        </View>
        <View style={{ paddingHorizontal: 18, marginTop: 16 }}>
          <Segmented options={TABS.map((t) => ({ id: t.id, label: countIn(t.id) ? `${t.label} · ${countIn(t.id)}` : t.label }))} value={tab} onChange={(v) => setTab(v as Tab)} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: 16, paddingHorizontal: 14, margin: 18, marginBottom: 6 }}>
          <Icon name="search" size={19} color={C.mute} />
          <TextInput value={q} onChangeText={setQ} placeholder="Buscar" placeholderTextColor={C.mute} style={{ flex: 1, color: C.text, fontSize: 16, fontWeight: '600', paddingVertical: 12, paddingHorizontal: 10 }} />
        </View>
        <T size={12} color={C.mute} style={{ paddingHorizontal: 20, marginBottom: 4 }}>Podés elegir varias cosas y de distintas pestañas.</T>
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: n ? 200 : 60, gap: 10 }}>
          {list.map((f) => {
            const on = sel[f.id] != null;
            return (
              <View key={f.id} style={{ backgroundColor: on ? C.primary + '22' : C.surface, borderRadius: 18, borderWidth: 1, borderColor: on ? C.primary : '#1B2030' }}>
                <Press onPress={() => toggle(f)} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
                  <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}><T size={22}>{f.emoji}</T></View>
                  <View style={{ flex: 1 }}>
                    <T size={15} weight="800">{f.name}</T>
                    <T size={12} color={C.sub}>{on ? `${portionLabel(f, sel[f.id])} · ${fmt(f.kcal * sel[f.id])} kcal` : `${f.unit} · P ${f.p} · C ${f.c} · G ${f.f}`}</T>
                  </View>
                  {on ? <Icon name="check" size={20} color={C.primary2} /> : (<><T size={15} weight="900" color={C.primary2}>{f.kcal}</T><T size={11} weight="700" color={C.mute}>kcal</T></>)}
                </Press>
                {on && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingBottom: 12 }}>
                    <Press onPress={() => step(f, -0.5)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.surface3, alignItems: 'center', justifyContent: 'center' }}><Icon name="minus" size={16} /></Press>
                    {[0.5, 1, 1.5, 2, 3].map((v) => (
                      <Press key={v} onPress={() => setQty(f, v)} style={{ flex: 1, height: 34, borderRadius: 12, backgroundColor: sel[f.id] === v ? C.primary : C.surface3, alignItems: 'center', justifyContent: 'center' }}>
                        <T size={14} weight="900" color={sel[f.id] === v ? '#06101F' : C.text}>{fracStr(v)}</T>
                      </Press>
                    ))}
                    <Press onPress={() => step(f, 0.5)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={16} color="#06101F" stroke={3} /></Press>
                  </View>
                )}
              </View>
            );
          })}
          {!list.length && <T size={14} color={C.sub} style={{ textAlign: 'center', marginTop: 20 }}>No encontré nada con ese nombre.</T>}
          <Press onPress={() => setCreating(true)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line }}>
            <Icon name="plus" size={18} color={C.primary2} stroke={3} />
            <T size={14} weight="800" color={C.primary2}>{q.trim() ? `Crear “${q.trim()}”` : 'Crear algo que no está'}</T>
          </Press>
        </ScrollView>
        {creating && (
          <CreateFood kind={tab} name={q.trim()} onCancel={() => setCreating(false)} onSave={(f) => { addCustomFood(f); setSel((m) => ({ ...m, [f.id]: 1 })); setCreating(false); setQ(''); }} />
        )}
        {n > 0 && !creating && (
          <Animated.View entering={FadeInDown.duration(300).easing(EASE)} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: ins.bottom + 20, borderTopWidth: 1, borderColor: C.line }}>
            <T size={14} weight="800">{n} {n === 1 ? 'elegido' : 'elegidos'} · {fmt(kcal)} kcal</T>
            <T size={12} color={C.sub} numberOfLines={1} style={{ marginTop: 2, marginBottom: 12 }}>{chosen.map((c) => `${c.f.emoji} ${c.f.name}${c.qty !== 1 ? ` (${portionLabel(c.f, c.qty)})` : ''}`).join(' · ')}</T>
            <PrimaryButton label={`Agregar a ${meta?.name.toLowerCase()}`} onPress={() => { onAdd(chosen); setSel({}); setQ(''); }} />
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}

/** Formulario para anotar algo que no está en la lista (queda guardado para la próxima). */
function CreateFood({ kind, name, onCancel, onSave }: { kind: Tab; name: string; onCancel: () => void; onSave: (f: Food) => void }) {
  const ins = useSafeAreaInsets();
  const [nm, setNm] = useState(name);
  const [k, setK] = useState('');
  const [p, setP] = useState('');
  const [c, setC] = useState('');
  const [g, setG] = useState('');
  const [u, setU] = useState('1 porción');
  const num = (v: string) => { const x = parseFloat(v.replace(',', '.')); return Number.isFinite(x) && x >= 0 ? x : 0; };
  const kcalIn = num(k);
  const ok = nm.trim().length > 0 && (kcalIn > 0 || num(p) + num(c) + num(g) > 0);
  const kcal = kcalIn > 0 ? kcalIn : Math.round(num(p) * 4 + num(c) * 4 + num(g) * 9);
  const field = (label: string, v: string, set: (t: string) => void, ph: string, numeric = true) => (
    <View style={{ flex: 1 }}>
      <T size={11} weight="800" color={C.sub} style={{ marginBottom: 4 }}>{label}</T>
      <TextInput value={v} onChangeText={set} placeholder={ph} placeholderTextColor={C.mute} keyboardType={numeric ? 'decimal-pad' : 'default'} style={{ backgroundColor: C.surface2, color: C.text, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, fontWeight: '700' }} />
    </View>
  );
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: C.bg, paddingTop: ins.top + 12, paddingHorizontal: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T size={22} weight="900">Crear comida</T>
        <Press onPress={onCancel} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
      </View>
      <T size={13} color={C.sub} style={{ marginTop: 6, marginBottom: 16 }}>Poné los valores de UNA porción. Si no sabés las calorías, completá proteínas, carbos y grasas y las calculo.</T>
      <View style={{ gap: 12 }}>
        {field('NOMBRE', nm, setNm, 'Ej. Tarta de jamón y queso', false)}
        {field('PORCIÓN', u, setU, '1 porción', false)}
        <View style={{ flexDirection: 'row', gap: 10 }}>{field('KCAL', k, setK, '0')}</View>
        <View style={{ flexDirection: 'row', gap: 10 }}>{field('PROT. (g)', p, setP, '0')}{field('CARBOS (g)', c, setC, '0')}{field('GRASAS (g)', g, setG, '0')}</View>
      </View>
      <View style={{ flex: 1 }} />
      <View style={{ paddingBottom: ins.bottom + 20 }}>
        <PrimaryButton label={ok ? `Guardar y elegir · ${fmt(kcal)} kcal` : 'Completá nombre y calorías'} disabled={!ok} onPress={() => onSave({ id: `c_${Date.now()}`, name: nm.trim(), kind: kind === 'postre' ? 'postre' : kind === 'bebida' ? 'bebida' : 'comida', unit: u.trim() || '1 porción', kcal, p: num(p), c: num(c), f: num(g), emoji: kind === 'bebida' ? '🥤' : kind === 'postre' ? '🍰' : '🍽️', ...(kind === 'bebida' ? { ml: 250, hyd: false } : {}) })} />
      </View>
    </View>
  );
}
