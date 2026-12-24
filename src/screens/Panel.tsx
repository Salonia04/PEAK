import React, { useMemo, useState } from 'react';
import { EASE } from '../motion';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeIn, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../store';
import { useDerived } from '../lib/derived';
import { FireAvatar } from '../components/FireAvatar';
import { BodyMap } from '../components/BodyMap';
import { RankBadge, TierBadge } from '../components/badges';
import { PeakBanner, usePeak } from '../components/PeakBanner';
import { MotivationCard } from '../components/MotivationCard';
import { TodayCard } from '../components/TodayCard';
import { CardioCard } from '../components/CardioCard';
import { useNav } from '../nav';
import { Radar } from '../components/charts';
import { Bar, Card, Icon, Press, Screen, SectionTitle, T } from '../components/ui';
import { EXERCISES, GROUPS, GroupId, STATS, WeightEx, groupName } from '../data/exercises';
import { computeStats, rankInfo, tierIndex, fmt } from '../lib/ranking';
import { tentativeRanks } from '../lib/tentative';
import { C, RANKS, RANK_MIN } from '../theme';

export default function Panel() {
  const profile = useStore((s) => s.profile);
  const bests = useStore((s) => s.bests);
  const last = useStore((s) => s.lastImproved);
  const scoreHistory = useStore((s) => s.scoreHistory);
  const goOthers = useNav((s) => s.goOthers);
  const [showImp, setShowImp] = useState(false);
  const d0 = useDerived();
  const plan = useStore((s) => s.plan);
  const tent = useMemo(() => (plan && plan.coach === false ? tentativeRanks(plan, bests, profile) : null), [plan, bests, profile]);
  const hasTent = !!tent && tent.items.length > 0;
  const [mode, setMode] = useState<'real' | 'plan'>('real');
  const tentOn = hasTent && mode === 'plan';
  const d = useMemo(() => {
    if (!tentOn || !tent) return d0;
    const rank = rankInfo(tent.overall.tent);
    return { ...d0, groups: tent.tentGroups, overall: tent.overall.tent, rank, nextAt: RANK_MIN[rank.idx + 1] ?? null, eta: null, stats: computeStats(tent.tentBests, tent.tentGroups, d0.cardio.score) };
  }, [d0, tentOn, tent]);
  const bestsV = tentOn && tent ? tent.tentBests : bests;
  const peak = usePeak();
  const [sel, setSel] = useState<GroupId | null>(null);
  const [hl, setHl] = useState<GroupId[]>([]);

  const colors = useMemo(() => {
    const o: Partial<Record<GroupId, number>> = {};
    for (const g of GROUPS) if (d.groups[g.id] > 0) o[g.id] = rankInfo(d.groups[g.id]).idx;
    return o;
  }, [d.groups]);

  const pick = (g: GroupId) => { setHl([]); setSel((c) => (c === g ? null : g)); };
  const selInfo = sel ? rankInfo(d.groups[sel]) : null;
  const selEx = sel ? EXERCISES.filter((e) => e.group === sel) : [];
  const toNext = d.nextAt ? Math.max(0, d.nextAt - d.overall) : 0;
  const improvedCount = last?.groups.length ?? 0;

  return (
    <Screen>
      {/* Header */}
      <Animated.View entering={FadeIn} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <FireAvatar cfg={profile.avatar} size={52} ring={d.rank.c1} fire={d.streak.current >= 3} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <T size={18} weight="800">{profile.name || 'Atleta'}</T>
            <T size={13} weight="800" color={C.violet}>Nv. {d.lvl.level}</T>
          </View>
          <View style={{ marginTop: 6 }}><Bar value={d.lvl.pct} color={C.violet} height={7} /></View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.surface, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 14 }}>
          <Icon name="flame" size={18} color={d.streak.current > 0 ? C.fire : C.mute} />
          <T size={15} weight="900" color={d.streak.current > 0 ? C.fire : C.mute}>{d.streak.current}</T>
        </View>
      </Animated.View>

      {peak.peak ? <PeakBanner /> : <MotivationCard />}

      <TodayCard />

      {hasTent && (
        <View style={{ marginTop: 16, flexDirection: 'row', backgroundColor: C.surface, borderRadius: 16, padding: 4, borderWidth: 1, borderColor: C.line }}>
          {([['real', 'Mis rangos'], ['plan', 'Con mi plan']] as const).map(([k, label]) => (
            <Press key={k} onPress={() => setMode(k)} scale={0.97} style={{ flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', backgroundColor: mode === k ? (k === 'plan' ? '#FFC857' : C.primary) : 'transparent' }}>
              <T size={13} weight="900" color={mode === k ? '#06101F' : C.sub}>{label}</T>
            </Press>
          ))}
        </View>
      )}
      {tentOn && (
        <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFC85718', borderRadius: 14, borderWidth: 1, borderColor: '#FFC85755', padding: 10 }}>
          <Icon name="spark" size={16} color="#FFC857" />
          <T size={12} color="#FFC857" weight="700" style={{ flex: 1, lineHeight: 17 }}>Rangos TENTATIVOS: salen de los kilos y repeticiones de tu plan. Se vuelven oficiales cuando entrenes y guardes.</T>
        </View>
      )}

      {/* Rango general */}
      <Animated.View entering={FadeInDown.delay(60).duration(380).easing(EASE)} style={{ marginTop: 18 }}>
        <View style={{ borderRadius: 26, overflow: 'hidden' }}>
          <LinearGradient colors={[d.rank.c2 + 'AA', C.surface]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 18, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Animated.View entering={ZoomIn.delay(200).duration(380).easing(EASE)}>
              <RankBadge idx={d.rank.idx} div={d.rank.div} size={104} unranked={d.overall === 0} />
            </Animated.View>
            <View style={{ flex: 1 }}>
              <T size={12} weight="800" color={tentOn ? '#FFC857' : C.sub} style={{ letterSpacing: 1 }}>{tentOn ? 'RANGO GENERAL · TENTATIVO' : 'RANGO GENERAL'}</T>
              <T size={28} weight="900">{d.overall === 0 ? 'Sin rango' : d.rank.label}</T>
              <T size={13} color={C.sub} style={{ marginTop: 2 }}>{fmt(d.overall, 1)} puntos{d.rank.div ? ` · ${d.rank.lp} LP` : ''}</T>
              <View style={{ marginTop: 10 }}><Bar value={d.rank.band} color={d.rank.c1} height={8} track="#00000055" /></View>
              <T size={12} color={C.sub} style={{ marginTop: 8 }}>
                {d.nextAt ? `Faltan ${fmt(toNext, 1)} pts para ${RANKS[d.rank.idx + 1].name}${d.eta != null ? ` · ~${d.eta} días a este ritmo` : ''}` : 'Rango máximo alcanzado'}
              </T>
            </View>
          </LinearGradient>
        </View>
      </Animated.View>

      {/* Cuerpo */}
      <SectionTitle>Rango por músculo</SectionTitle>
      <Card delay={120} style={{ paddingVertical: 20 }}>
        <BodyMap colors={colors} selected={hl.length ? hl : sel} onSelect={pick} width={150} glow={d.rank.c1} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 14 }}>
          {RANKS.map((r, i) => (
            <View key={r.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: r.c1 }} />
              <T size={11} color={C.sub} weight="600">{r.name}</T>
            </View>
          ))}
        </View>
        {!sel && <T size={13} color={C.mute} style={{ textAlign: 'center', marginTop: 12 }}>Tocá un músculo para ver su detalle</T>}
        {sel && selInfo && (
          <Animated.View key={sel} entering={FadeInDown.duration(380).easing(EASE)} style={{ marginTop: 16, backgroundColor: C.surface2, borderRadius: 20, padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <RankBadge idx={selInfo.idx} div={selInfo.div} size={58} unranked={d.groups[sel] === 0} />
              <View style={{ flex: 1 }}>
                <T size={18} weight="900">{groupName(sel)}</T>
                <T size={13} color={C.sub}>{d.groups[sel] === 0 ? 'Todavía sin registros' : `${selInfo.label} · ${fmt(d.groups[sel], 1)} pts`}</T>
              </View>
              <Press onPress={() => setSel(null)} style={{ padding: 6 }}><Icon name="close" size={18} color={C.sub} /></Press>
            </View>
            <View style={{ marginTop: 10 }}><Bar value={selInfo.band} color={selInfo.c1} height={7} /></View>
            <View style={{ marginTop: 12, gap: 8 }}>
              {selEx.map((e) => {
                const b = bestsV[e.id];
                return (
                  <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <TierBadge idx={b ? tierIndex(b.score) : 0} size={30} locked={!b} />
                    <T size={14} weight="700" style={{ flex: 1 }} numberOfLines={1}>{e.name}</T>
                    <T size={13} color={C.sub} weight="700">{b ? (e.kind === 'plyo' ? `${b.value} ${e.unit}` : `${b.kg ?? 0} kg × ${b.reps}`) : '—'}</T>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        )}
      </Card>

      {/* Último entrenamiento */}
      {last && (
        <Card delay={160} style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ flex: 1 }}>
            <T size={12} weight="800" color={C.primary} style={{ letterSpacing: 1 }}>ÚLTIMO ENTRENAMIENTO</T>
            <T size={20} weight="900" style={{ marginTop: 4 }}>
              {improvedCount > 0 ? `¡Mejoraste ${improvedCount} ${improvedCount === 1 ? 'grupo muscular' : 'grupos musculares'}!` : 'Sin mejoras esta vez'}
            </T>
            {improvedCount > 0 && (
              <Press onPress={() => { setSel(null); setHl(showImp ? [] : last.groups); setShowImp((v) => !v); }} style={{ marginTop: 12, backgroundColor: showImp ? C.surface3 : C.primary, borderRadius: 14, paddingVertical: 11, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'rgba(0,0,0,.28)' }}>
                <T size={14} weight="900" color={showImp ? C.sub : '#06101F'}>{showImp ? 'OCULTAR' : 'VER MEJORAS'}</T>
              </Press>
            )}
            {showImp && (
              <Animated.View entering={FadeInDown.duration(300).easing(EASE)} style={{ marginTop: 12, gap: 8 }}>
                {last!.groups.map((g) => {
                  const hist = scoreHistory;
                  const after = hist[hist.length - 1]?.groups[g] ?? d.groups[g];
                  const before = hist[hist.length - 2]?.groups[g] ?? 0;
                  const ri = rankInfo(after);
                  return (
                    <View key={g} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.surface2, borderRadius: 14, padding: 10 }}>
                      <RankBadge idx={ri.idx} div={ri.div} size={34} />
                      <View style={{ flex: 1 }}>
                        <T size={14} weight="800">{groupName(g)}</T>
                        <T size={11} color={C.sub}>{ri.label}</T>
                      </View>
                      <T size={13} weight="900" color={C.mint}>{before > 0 ? `${fmt(before, 1)} → ${fmt(after, 1)}` : `${fmt(after, 1)} pts`}</T>
                    </View>
                  );
                })}
                <T size={11} color={C.mute}>También quedaron marcados en el mapa del cuerpo.</T>
              </Animated.View>
            )}
          </View>
          <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: C.mint + '22', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="trophy" size={34} color={C.mint} />
          </View>
        </Card>
      )}

      {/* Cardio */}
      <SectionTitle>Cardio</SectionTitle>
      <CardioCard onOpen={goOthers} compact />

      {/* Stats */}
      <SectionTitle>Tus stats</SectionTitle>
      <Card delay={200} style={{ alignItems: 'center' }}>
        <Radar values={STATS.map((s) => d.stats[s.id])} labels={STATS.map((s) => s.name)} colors={STATS.map((s) => s.color)} />
        <View style={{ alignSelf: 'stretch', marginTop: 8, gap: 12 }}>
          {STATS.map((s, i) => (
            <View key={s.id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                <T size={14} weight="700">{s.name}</T>
                <T size={14} weight="900" color={s.color}>{d.stats[s.id] > 0 ? Math.round(d.stats[s.id]) : '—'}</T>
              </View>
              <Bar value={d.stats[s.id] / 100} color={s.color} height={8} delay={i * 80} />
            </View>
          ))}
        </View>
        {STATS.some((s) => ['salto', 'agilidad', 'velocidad', 'resistencia'].includes(s.id) && d.stats[s.id] === 0) && (
          <T size={12} color={C.mute} style={{ marginTop: 14, textAlign: 'center' }}>Entrená en modo Pliometría para desbloquear salto, agilidad, velocidad y resistencia.</T>
        )}
      </Card>

      {/* Ranking por músculo */}
      <SectionTitle>Ranking de músculos</SectionTitle>
      <View style={{ gap: 10 }}>
        {[...GROUPS].sort((a, b) => d.groups[b.id] - d.groups[a.id]).map((g, i) => {
          const r = rankInfo(d.groups[g.id]);
          const un = d.groups[g.id] === 0;
          return (
            <Animated.View key={g.id} entering={FadeInDown.delay(240 + i * 40).duration(380).easing(EASE)}>
              <Press onPress={() => pick(g.id)} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 20, padding: 12, borderWidth: 1, borderColor: sel === g.id ? r.c1 : '#1B2030' }}>
                <RankBadge idx={r.idx} div={r.div} size={46} unranked={un} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T size={16} weight="800">{g.name}</T>
                    <T size={13} weight="800" color={un ? C.mute : r.c1}>{un ? 'Sin rango' : r.label}</T>
                  </View>
                  <View style={{ marginTop: 8 }}><Bar value={r.band} color={un ? C.mute : r.c1} height={6} /></View>
                </View>
              </Press>
            </Animated.View>
          );
        })}
      </View>
    </Screen>
  );
}
