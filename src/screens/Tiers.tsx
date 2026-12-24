import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EASE } from '../motion';
import { useStore } from '../store';
import { LeagueBadge, TierBadge } from '../components/badges';
import { LEAGUES, MIN_SLOTS, leagueInfo, leagueNeed } from '../lib/leagues';
import { LineChart } from '../components/charts';
import { Glow, Rays, Shine } from '../components/fx';
import { Bar, Chip, Icon, Press, Screen, Segmented, T } from '../components/ui';
import { EQUIP_LABEL, EXERCISES, Exercise, GROUPS, WeightEx, byId, cfgOf, groupName, isTest } from '../data/exercises';
import { bodyOf, fmt, kgForRaw, rawForScore, tierIndex } from '../lib/ranking';
import { mix } from '../components/Avatar';
import { C, TIERS, TIER_COLOR, TIER_MIN, TIER_TITLE } from '../theme';

type BestT = ReturnType<typeof useStore.getState>['bests'][string] | undefined;

function describe(ex: Exercise, b: BestT) {
  if (!b) return 'Sin registro';
  if (ex.kind === 'plyo') return `${b.value} ${ex.unit}`;
  return `${b.kg ?? 0} kg × ${b.reps}`;
}

export default function Tiers() {
  const bests = useStore((s) => s.bests);
  const hist = useStore((s) => s.exHistory);
  const profile = useStore((s) => s.profile);
  const update = useStore((s) => s.updateProfile);
  const ins = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [f, setF] = useState<string>('mios');
  const [explore, setExplore] = useState(() => Object.keys(useStore.getState().bests).length === 0);
  const [open, setOpen] = useState<Exercise | null>(null);
  const [guide, setGuide] = useState(false);
  const [leagues, setLeagues] = useState(false);

  const list = useMemo(() => EXERCISES.filter((e) => {
    if (q && !e.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (f === 'todos') return true;
    if (f === 'plyo') return isTest(e);
    if (f === 'mios') return !!bests[e.id];
    return e.group === f;
  }).sort((a, b) => (bests[b.id]?.score ?? -1) - (bests[a.id]?.score ?? -1)), [q, f, bests]);

  const body = bodyOf(profile);
  const near = useMemo(() => {
    const out: { ex: Exercise; ti: number; need: string; gap: string; prog: number }[] = [];
    for (const ex of EXERCISES) {
      const b = bests[ex.id];
      if (!b) continue;
      const ti = tierIndex(b.score);
      if (ti + 1 >= TIERS.length) continue;
      const cfg = ex.kind === 'weight' ? cfgOf(ex as WeightEx, { eq: b.eq as never, uni: b.uni }) : undefined;
      const raw = rawForScore(ex, TIER_MIN[ti + 1], body, cfg);
      const prog = (b.score - TIER_MIN[ti]) / (TIER_MIN[ti + 1] - TIER_MIN[ti]);
      if (ex.kind === 'plyo') {
        const dec = ex.unit === 's' ? 2 : 0;
        out.push({ ex, ti, prog, need: `${fmt(raw, dec)} ${ex.unit}`, gap: `${fmt(Math.abs(raw - (b.value ?? raw)), dec)} ${ex.unit} más` });
      } else {
        const reps = b.reps && b.reps > 0 ? b.reps : 8;
        const kg = kgForRaw(ex as WeightEx, raw, reps, profile.weight);
        const cur = b.kg ?? 0;
        const diff = Math.max(0.5, kg - cur);
        out.push({ ex, ti, prog, need: `${fmt(kg, kg < 20 ? 1 : 0)} kg × ${reps}`, gap: `+${fmt(diff, diff < 10 ? 1 : 0)} kg` });
      }
    }
    return out.sort((a, b) => b.prog - a.prog).slice(0, 3);
  }, [bests, body, profile.weight]);
  const total = EXERCISES.length;
  const done = Object.keys(bests).length;
  const counts = TIERS.map((_, i) => Object.values(bests).filter((b) => tierIndex(b.score) === i).length);
  const lg = useMemo(() => leagueInfo(bests), [bests]);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <T size={30} weight="900">Tiers</T>
          <T size={14} color={C.sub} style={{ marginTop: 2 }}>{done} de {total} ejercicios con tier</T>
        </View>
        <Press onPress={() => setGuide(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 16, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line }}>
          <Icon name="list" size={16} color={C.primary2} />
          <T size={13} weight="800" color={C.primary2}>Guía de tiers</T>
        </Press>
      </View>

      {/* Hero: tu liga */}
      <Animated.View entering={FadeInDown.duration(420).easing(EASE)} style={{ marginTop: 16, borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: lg.league.c1 + '66' }}>
        <LinearGradient colors={[lg.league.c1 + '3A', '#0B0E18', '#080A12']} style={{ paddingBottom: 14, alignItems: 'center' }}>
          <View style={{ width: '100%', height: 170, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <Rays color={lg.league.c1} size={440} opacity={lg.idx === 0 ? 0.18 : 0.42} />
            <LinearGradient pointerEvents="none" colors={['#0B0E1800', '#0B0E18']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 40 }} />
            <Glow color={lg.league.c1} size={210} strong={lg.idx === 0 ? 0.1 : 0.34} />
            <LeagueBadge idx={lg.idx} size={118} />
          </View>
          <T size={11} weight="900" color={lg.league.c1} style={{ letterSpacing: 2.6 }}>TU LIGA</T>
          <T size={24} weight="900" style={{ marginTop: 2 }}>{lg.league.name}</T>
          <T size={12} color={C.sub} style={{ marginTop: 1 }}>{fmt(lg.pts, 1)} pts · {lg.counted} {lg.counted === 1 ? 'ejercicio' : 'ejercicios'} con tier</T>
          <View style={{ width: '100%', paddingHorizontal: 22, marginTop: 12 }}>
            <Bar value={lg.progress} color={lg.next ? lg.next.c1 : lg.league.c1} height={8} />
            <T size={12} color={C.sub} style={{ marginTop: 7, textAlign: 'center', lineHeight: 17 }}>
              {lg.next ? `Te faltan ${fmt(lg.toNext, 1)} pts para ${lg.next.name}` : 'Estás en la liga más alta. Solo la élite llega acá.'}
              {lg.missing > 0 ? ` · Se cuentan mínimo ${MIN_SLOTS} ejercicios: te faltan ${lg.missing}` : ''}
            </T>
          </View>
          <View style={{ flexDirection: 'row', gap: 5, marginTop: 12, paddingHorizontal: 14 }}>
            {TIERS.map((t, i) => (
              <View key={t} style={{ flex: 1, alignItems: 'center', paddingVertical: 5, borderRadius: 10, backgroundColor: counts[i] ? TIER_COLOR[i] + '22' : '#ffffff08', borderWidth: 1, borderColor: counts[i] ? TIER_COLOR[i] + '66' : '#ffffff0D' }}>
                <T size={t.length > 2 ? 8 : t.length > 1 ? 10 : 12} weight="900" color={counts[i] ? TIER_COLOR[i] : C.mute}>{t}</T>
                <T size={13} weight="900" color={counts[i] ? '#fff' : C.mute}>{counts[i]}</T>
              </View>
            ))}
          </View>
          <Press onPress={() => setLeagues(true)} style={{ marginTop: 12, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 14, backgroundColor: lg.league.c1 + '26', borderWidth: 1, borderColor: lg.league.c1 + '66' }}>
            <T size={12} weight="900" color={lg.league.c1}>Ver todas las ligas</T>
          </Press>
        </LinearGradient>
      </Animated.View>

      {/* Escala */}
      <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center' }}>
        <T size={12} weight="800" color={C.mute} style={{ marginRight: 10, letterSpacing: 0.6 }}>ESCALA</T>
        <Chip label="Mi cuerpo" active={(profile.scale ?? 'personal') === 'personal'} onPress={() => update({ scale: 'personal' })} />
        <Chip label="Universal" active={profile.scale === 'universal'} onPress={() => update({ scale: 'universal' })} />
      </View>

      <Close near={near} onOpen={setOpen} />

      {/* Tus ejercicios: lista compacta; "Explorar todos" muestra el resto, la búsqueda y los filtros */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24 }}>
        <T size={18} weight="900">{explore ? 'Todos los ejercicios' : 'Tus ejercicios'}</T>
        <Press onPress={() => { setExplore(!explore); setF(explore ? 'mios' : 'todos'); setQ(''); }} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: C.surface2 }}>
          <T size={12} weight="800" color={C.primary2}>{explore ? 'Solo los míos' : `Explorar los ${total}`}</T>
        </Press>
      </View>

      {explore && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: 18, paddingHorizontal: 14, marginTop: 12, borderWidth: 1, borderColor: C.line }}>
            <Icon name="search" size={20} color={C.mute} />
            <TextInput value={q} onChangeText={setQ} placeholder="Buscar ejercicio" placeholderTextColor={C.mute} style={{ flex: 1, color: C.text, fontSize: 16, fontWeight: '600', paddingVertical: 12, paddingHorizontal: 10 }} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12, flexGrow: 0 }}>
            <Chip label="Todos" active={f === 'todos'} onPress={() => setF('todos')} />
            <Chip label="Pliometría" active={f === 'plyo'} onPress={() => setF('plyo')} color={C.violet} />
            {GROUPS.map((g) => <Chip key={g.id} label={g.name} active={f === g.id} onPress={() => setF(g.id)} />)}
          </ScrollView>
        </>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 12, rowGap: 10 }}>
        {list.map((e, i) => (
          <Animated.View key={e.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(380).easing(EASE)} style={{ width: '48.5%' }}>
            <TierCard ex={e} b={bests[e.id]} onPress={() => setOpen(e)} i={i} />
          </Animated.View>
        ))}
      </View>
      {list.length === 0 && (
        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <T size={15} color={C.mute} style={{ textAlign: 'center' }}>{explore ? 'No hay ejercicios con ese filtro' : 'Todavía no registraste ejercicios. Anotá tu primer entrenamiento y aparecen acá.'}</T>
        </View>
      )}

      <Modal visible={leagues} animationType="slide" transparent={false} onRequestClose={() => setLeagues(false)}>
        {leagues && <LeagueGuide onClose={() => setLeagues(false)} topInset={ins.top} info={lg} />}
      </Modal>
      <Modal visible={guide} animationType="slide" transparent={false} onRequestClose={() => setGuide(false)}>
        {guide && <Guide onClose={() => setGuide(false)} topInset={ins.top} counts={counts} />}
      </Modal>
      <Modal visible={!!open} animationType="slide" transparent={false} onRequestClose={() => setOpen(null)}>
        {open && <Detail ex={open} onClose={() => setOpen(null)} topInset={ins.top} />}
      </Modal>
    </Screen>
  );
}

function TierCard({ ex, b, onPress, i }: { ex: Exercise; b: BestT; onPress: () => void; i: number }) {
  const ti = b ? tierIndex(b.score) : 0;
  const col = b ? TIER_COLOR[ti] : '#3A4157';
  const next = ti + 1 < TIERS.length ? ti + 1 : null;
  const prog = b ? (next != null ? (b.score - TIER_MIN[ti]) / (TIER_MIN[next] - TIER_MIN[ti]) : 1) : 0;
  return (
    <Press onPress={onPress} scale={0.97}>
      <LinearGradient colors={b ? [col, mix(col, '#000000', 0.65), col] : ['#262B3C', '#161A26']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 1.5 }}>
        <View style={{ borderRadius: 18.5, backgroundColor: '#0C0F19', overflow: 'hidden', paddingHorizontal: 10, paddingTop: 10, paddingBottom: 11, minHeight: 176, alignItems: 'center' }}>
          <LinearGradient colors={[col + (b ? '44' : '14'), '#0C0F1900']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 90 }} />
          <T size={b ? 110 : 84} weight="900" color={col + '14'} style={{ position: 'absolute', right: -4, bottom: -22 }}>{b ? TIERS[ti] : '?'}</T>
          <View style={{ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <T size={9} weight="800" color={C.mute} style={{ letterSpacing: 0.8, flexShrink: 1 }} numberOfLines={1}>{ex.group ? groupName(ex.group).toUpperCase() : 'RENDIMIENTO'}</T>
            {b && <T size={9} weight="900" color={col}>{TIER_TITLE[ti].toUpperCase()}</T>}
          </View>
          <View style={{ marginTop: 4, marginBottom: 3, alignItems: 'center', justifyContent: 'center', width: 80, height: 70 }}>
            {b && ti >= 3 && <Glow color={col} size={78} strong={0.22 + ti * 0.02} />}
            <TierBadge idx={ti} size={60} locked={!b} />
          </View>
          <T size={13} weight="900" style={{ textAlign: 'center' }} numberOfLines={2}>{ex.name}</T>
          <T size={11} weight="700" color={b ? C.sub : C.mute} style={{ marginTop: 2 }} numberOfLines={1}>{describe(ex, b)}</T>
          <View style={{ alignSelf: 'stretch', marginTop: 8 }}>
            <Bar value={prog} color={next != null ? TIER_COLOR[next] : col} height={5} track="#ffffff12" />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              <T size={9} weight="800" color={C.mute}>{b ? `${fmt(b.score)} pts` : '—'}</T>
              <T size={9} weight="800" color={next != null ? TIER_COLOR[next] : col}>{b ? (next != null ? `→ ${TIERS[next]}` : 'MÁX') : ''}</T>
            </View>
          </View>
          {b && ti >= 5 && <Shine delay={i * 420} />}
        </View>
      </LinearGradient>
    </Press>
  );
}

function Detail({ ex, onClose, topInset }: { ex: Exercise; onClose: () => void; topInset: number }) {
  const bests = useStore((s) => s.bests);
  const hist = useStore((s) => s.exHistory);
  const profile = useStore((s) => s.profile);
  const b = bests[ex.id];
  const ti = b ? tierIndex(b.score) : 0;
  const col = b ? TIER_COLOR[ti] : C.primary;
  const body = bodyOf(profile);
  const wex = ex.kind === 'weight' ? (ex as WeightEx) : null;
  const [cfg, setCfg] = useState(() => (wex ? cfgOf(wex, { eq: b?.eq as never, uni: b?.uni }) : undefined));
  const reps = b?.reps && b.reps > 0 ? b.reps : 8;
  const target = (i: number) => {
    const raw = rawForScore(ex, TIER_MIN[i], body, cfg);
    if (ex.kind === 'plyo') return `${fmt(raw, ex.unit === 's' ? 2 : 0)} ${ex.unit}`;
    const kg = kgForRaw(ex as WeightEx, raw, reps, profile.weight);
    return `${fmt(kg, kg < 20 ? 1 : 0)} kg × ${reps}`;
  };
  const [all, setAll] = useState(false);
  const next = ti + 1 < TIERS.length ? ti + 1 : null;
  const h = (hist[ex.id] ?? []).map((p) => ({ x: p.t, y: p.score }));
  return (
    <View style={{ flex: 1, backgroundColor: '#04060C' }}>
      <LinearGradient colors={[col + '66', '#04060C']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 520 }} />
      <ScrollView contentContainerStyle={{ paddingTop: topInset + 12, paddingBottom: 70 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 22 }}>
          <T size={14} weight="900" color={col} style={{ letterSpacing: 3 }}>{ex.group ? groupName(ex.group).toUpperCase() : 'RENDIMIENTO'}</T>
          <Press onPress={onClose} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
        </View>

        <View style={{ height: 300, marginTop: 6, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {b && <Rays color={col} size={520} count={16} opacity={0.42} />}
          <LinearGradient pointerEvents="none" colors={[mix('#04060C', col, 0.3), mix('#04060C', col, 0.3) + '00']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 70 }} />
          <LinearGradient pointerEvents="none" colors={[mix('#04060C', col, 0.1) + '00', mix('#04060C', col, 0.1)]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 90 }} />
          <Glow color={col} size={260} strong={b ? 0.34 : 0.08} />
          <Animated.View entering={ZoomIn.duration(520).easing(EASE)}><TierBadge idx={ti} size={196} locked={!b} /></Animated.View>
        </View>

        <Animated.View entering={FadeInDown.delay(150).duration(380).easing(EASE)} style={{ alignItems: 'center', paddingHorizontal: 22 }}>
          <T size={13} weight="900" color={col} style={{ letterSpacing: 2.6 }}>{b ? `TIER ${TIERS[ti]} · ${TIER_TITLE[ti].toUpperCase()}` : 'SIN TIER'}</T>
          <T size={28} weight="900" style={{ textAlign: 'center', marginTop: 4 }}>{ex.name}</T>
          <T size={17} weight="700" color={C.primary2} style={{ marginTop: 6 }}>{b ? describe(ex, b) : 'Todavía sin registro'}</T>
          {b && <T size={13} color={C.sub} style={{ marginTop: 4 }}>{fmt(b.score, 1)} / 100 pts{b.eq && ex.kind === 'weight' ? ` · ${EQUIP_LABEL[b.eq as keyof typeof EQUIP_LABEL]}${b.uni ? ' unilateral' : ''}` : ''}</T>}
        </Animated.View>

        {next != null && b && (
          <Animated.View entering={FadeInDown.delay(250).duration(380).easing(EASE)} style={{ marginHorizontal: 22, marginTop: 22, backgroundColor: C.surface, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: TIER_COLOR[next] + '55' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <T size={11} weight="800" color={C.sub} style={{ letterSpacing: 1 }}>PRÓXIMO: TIER {TIERS[next]}</T>
                <T size={22} weight="900" style={{ marginTop: 4 }}>{target(next)}</T>
              </View>
              <TierBadge idx={next} size={54} />
            </View>
            <View style={{ marginTop: 12 }}><Bar value={(b.score - TIER_MIN[ti]) / (TIER_MIN[next] - TIER_MIN[ti])} color={TIER_COLOR[next]} height={8} /></View>
          </Animated.View>
        )}

        {/* Torre de tiers */}
        <View style={{ marginHorizontal: 22, marginTop: 26 }}>
          <T size={20} weight="900">Tu próxima meta</T>
          <T size={12} color={C.sub} style={{ marginTop: 3 }}>
            {ex.kind === 'plyo' ? ex.hint : `Lo que necesitás para cada tier con tu cuerpo (${profile.scale === 'universal' ? 'escala universal' : `${profile.height} cm · ${profile.weight} kg`}).`}
          </T>
          {wex && !wex.bw && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12, flexGrow: 0 }}>
              {wex.eq.map((e) => <Chip key={e} label={EQUIP_LABEL[e]} active={cfg?.eq === e} onPress={() => setCfg({ eq: e, uni: cfg?.uni ?? false })} />)}
              <Chip label="Unilateral" color={C.violet} active={!!cfg?.uni} onPress={() => setCfg({ eq: cfg!.eq, uni: !cfg?.uni })} />
            </ScrollView>
          )}
          <View style={{ marginTop: 14, gap: 8 }}>
            {TIERS.map((_, k) => TIERS.length - 1 - k).filter((i) => all || (b ? i === ti || i === ti + 1 : i === 1 || i === 2)).map((i, row) => {
              const tc = TIER_COLOR[i];
              const reached = !!b && i <= ti;
              const current = !!b && i === ti;
              return (
                <Animated.View key={i} entering={FadeInDown.delay(300 + row * 45).duration(360).easing(EASE)}>
                  <View style={{
                    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18,
                    backgroundColor: current ? tc + '22' : '#0C0F19', borderWidth: current ? 1.5 : 1, borderColor: current ? tc : reached ? tc + '33' : '#1A1F2E',
                    opacity: reached ? 1 : 0.62,
                  }}>
                    <TierBadge idx={i} size={46} locked={!reached && false} />
                    <View style={{ flex: 1 }}>
                      <T size={15} weight="900" color={reached ? '#fff' : C.sub}>{TIER_TITLE[i]}</T>
                      <T size={12} weight="700" color={reached ? tc : C.mute}>{i === 0 ? 'Punto de partida' : target(i)}</T>
                    </View>
                    {current ? (
                      <View style={{ backgroundColor: tc, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 }}><T size={10} weight="900" color="#06101F">ESTÁS ACÁ</T></View>
                    ) : reached ? (
                      <Icon name="check" size={20} color={tc} stroke={3} />
                    ) : (
                      <T size={11} weight="800" color={C.mute}>{TIER_MIN[i]} pts</T>
                    )}
                  </View>
                </Animated.View>
              );
            })}
          </View>
          <Press onPress={() => setAll(!all)} style={{ alignSelf: 'center', marginTop: 12, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, backgroundColor: C.surface2 }}>
            <T size={12} weight="800" color={C.primary2}>{all ? 'Ver menos' : `Ver los ${TIERS.length} tiers`}</T>
          </Press>
        </View>

        {h.length > 1 && (
          <Animated.View entering={FadeIn.delay(700)} style={{ marginHorizontal: 22, marginTop: 22, backgroundColor: C.surface, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: C.line }}>
            <T size={14} weight="800" style={{ marginBottom: 8 }}>Tu evolución</T>
            <LineChart data={h} color={col} unit=" pts" />
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

function Close({ near, onOpen }: { near: { ex: Exercise; ti: number; need: string; gap: string; prog: number }[]; onOpen: (e: Exercise) => void }) {
  const [on, setOn] = useState(false);
  if (!near.length) return null;
  const first = near[0];
  return (
    <View style={{ marginTop: 16 }}>
      <Press onPress={() => setOn(!on)} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line }}>
        <T size={16}>🎯</T>
        <View style={{ flex: 1 }}>
          <T size={15} weight="900">Cerca de subir de tier</T>
          {!on && <T size={12} color={C.sub} numberOfLines={1} style={{ marginTop: 1 }}>{first.ex.name} {first.gap} para {TIERS[first.ti + 1]}{near.length > 1 ? ` · y ${near.length - 1} más` : ''}</T>}
        </View>
        <View style={{ transform: [{ rotate: on ? '180deg' : '0deg' }] }}><Icon name="down" size={20} color={C.sub} /></View>
      </Press>
      {on && (
        <Animated.View entering={FadeIn.duration(260)} style={{ gap: 8, marginTop: 8 }}>
          {near.map((n) => (
            <Press key={n.ex.id} onPress={() => onOpen(n.ex)} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: C.surface, borderWidth: 1, borderColor: TIER_COLOR[n.ti + 1] + '55' }}>
              <TierBadge idx={n.ti} size={44} />
              <View style={{ flex: 1 }}>
                <T size={14} weight="900" numberOfLines={1}>{n.ex.name}</T>
                <T size={12} color={C.sub} style={{ marginTop: 1 }}>{TIERS[n.ti]} → <T size={12} weight="900" color={TIER_COLOR[n.ti + 1]}>{TIERS[n.ti + 1]}</T> · meta {n.need}</T>
                <View style={{ marginTop: 6 }}><Bar value={n.prog} color={TIER_COLOR[n.ti + 1]} height={5} track="#ffffff12" /></View>
              </View>
              <View style={{ backgroundColor: TIER_COLOR[n.ti + 1] + '22', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 }}>
                <T size={12} weight="900" color={TIER_COLOR[n.ti + 1]}>{n.gap}</T>
              </View>
            </Press>
          ))}
        </Animated.View>
      )}
    </View>
  );
}

/** Guía con los 8 tiers: nombre, color, puntaje y qué marcas piden en 3 ejercicios de referencia (con tu cuerpo). */
const REFS = ['press_banca', 'sentadilla', 'dominadas', 'salto_vertical'];
function Guide({ onClose, topInset, counts }: { onClose: () => void; topInset: number; counts: number[] }) {
  const profile = useStore((s) => s.profile);
  const body = bodyOf(profile);
  const refs = REFS.map((id) => byId(id)).filter(Boolean) as Exercise[];
  const need = (ex: Exercise, i: number) => {
    const wex = ex.kind === 'weight' ? (ex as WeightEx) : null;
    const cfg = wex ? cfgOf(wex, {}) : undefined;
    const raw = rawForScore(ex, TIER_MIN[i], body, cfg);
    if (ex.kind === 'plyo') return `${fmt(raw, ex.unit === 's' ? 2 : 0)} ${ex.unit}`;
    const kg = kgForRaw(ex as WeightEx, raw, 8, profile.weight);
    if ((ex as WeightEx).bw) return `${fmt(Math.max(0, kg), 0)} kg extra × 8`;
    return `${fmt(kg, kg < 20 ? 1 : 0)} kg × 8`;
  };
  return (
    <View style={{ flex: 1, backgroundColor: '#04060C' }}>
      <ScrollView contentContainerStyle={{ paddingTop: topInset + 12, paddingBottom: 60, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <T size={26} weight="900">Guía de tiers</T>
            <T size={13} color={C.sub} style={{ marginTop: 3, lineHeight: 18 }}>
              Cada ejercicio tiene un puntaje de 0 a 100 según tu cuerpo ({profile.scale === 'universal' ? 'escala universal' : `${profile.height} cm · ${profile.weight} kg`}). El puntaje define el tier. Los números de abajo son ejemplos con 8 repeticiones.
            </T>
          </View>
          <Press onPress={onClose} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
        </View>
        <View style={{ gap: 10, marginTop: 18 }}>
          {TIERS.map((_, k) => TIERS.length - 1 - k).map((i, row) => {
            const tc = TIER_COLOR[i];
            const upTo = i + 1 < TIERS.length ? TIER_MIN[i + 1] : 100;
            return (
              <Animated.View key={i} entering={FadeInDown.delay(row * 40).duration(340).easing(EASE)} style={{ borderRadius: 20, borderWidth: 1, borderColor: tc + '55', backgroundColor: tc + '12', padding: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <TierBadge idx={i} size={56} />
                  <View style={{ flex: 1 }}>
                    <T size={11} weight="900" color={tc} style={{ letterSpacing: 1.6 }}>TIER {TIERS[i]}</T>
                    <T size={19} weight="900">{TIER_TITLE[i]}</T>
                    <T size={12} color={C.sub}>{i === 0 ? `de 0 a ${upTo} pts` : i === TIERS.length - 1 ? `desde ${TIER_MIN[i]} pts` : `de ${TIER_MIN[i]} a ${upTo} pts`}</T>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <T size={18} weight="900" color={counts[i] ? tc : C.mute}>{counts[i]}</T>
                    <T size={10} color={C.mute}>tuyos</T>
                  </View>
                </View>
                {i > 0 && (
                  <View style={{ marginTop: 10, gap: 4 }}>
                    {refs.map((ex) => (
                      <View key={ex.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <T size={12} color={C.sub}>{ex.name}</T>
                        <T size={12} weight="800" color={tc}>{need(ex, i)}</T>
                      </View>
                    ))}
                  </View>
                )}
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

/** Guía de ligas: cómo se calcula y qué pide cada una. */
function LeagueGuide({ onClose, topInset, info }: { onClose: () => void; topInset: number; info: ReturnType<typeof leagueInfo> }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#04060C' }}>
      <ScrollView contentContainerStyle={{ paddingTop: topInset + 12, paddingBottom: 60, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T size={26} weight="900" style={{ flex: 1 }}>Guía de ligas</T>
          <Press onPress={onClose} style={{ padding: 8, backgroundColor: C.surface2, borderRadius: 20 }}><Icon name="close" size={20} /></Press>
        </View>
        <View style={{ marginTop: 12, backgroundColor: C.surface, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: C.line, gap: 6 }}>
          <T size={13} weight="900" color={C.primary2}>CÓMO SE CALCULA</T>
          <T size={13} color={C.sub} style={{ lineHeight: 19 }}>Tu liga depende solo de los tiers de tus ejercicios. Cada ejercicio suma según su tier (D = 1 … X = 8) y cuánto avanzaste dentro de ese tier. Los que no hiciste valen 0.</T>
          <T size={13} color={C.sub} style={{ lineHeight: 19 }}>Siempre se promedian al menos {MIN_SLOTS} ejercicios distintos. Si registraste más, se cuentan todos. Los puntos de liga son ese promedio × 10.</T>
          <T size={13} color={C.sub} style={{ lineHeight: 19 }}>Ahora tenés {fmt(info.pts, 1)} pts con {info.counted} {info.counted === 1 ? 'ejercicio' : 'ejercicios'}.</T>
        </View>
        <View style={{ gap: 10, marginTop: 16 }}>
          {LEAGUES.map((_, k) => LEAGUES.length - 1 - k).map((i, row) => {
            const l = LEAGUES[i];
            const here = i === info.idx;
            const done = i < info.idx;
            return (
              <Animated.View key={l.id} entering={FadeInDown.delay(row * 45).duration(340).easing(EASE)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 22, borderWidth: here ? 2 : 1, borderColor: here ? l.c1 : l.c1 + '44', backgroundColor: l.c1 + (here ? '22' : '0E'), padding: 10, opacity: done || here ? 1 : 0.8 }}>
                <View style={{ width: 92, alignItems: 'center' }}><LeagueBadge idx={i} size={72} /></View>
                <View style={{ flex: 1 }}>
                  <T size={11} weight="900" color={l.c1} style={{ letterSpacing: 1.4 }}>{l.motto.toUpperCase()}</T>
                  <T size={19} weight="900">{l.name}</T>
                  <T size={12} weight="800" color={here ? l.c1 : C.sub}>{i === 0 ? 'Desde el inicio' : `desde ${l.min} pts`}</T>
                  <T size={11} color={C.mute} style={{ marginTop: 3, lineHeight: 15 }}>{leagueNeed(i)}</T>
                </View>
                {here ? (
                  <View style={{ backgroundColor: l.c1, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 }}><T size={10} weight="900" color="#06101F">ESTÁS ACÁ</T></View>
                ) : done ? <Icon name="check" size={20} color={l.c1} stroke={3} /> : null}
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
