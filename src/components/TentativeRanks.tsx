import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useStore } from '../store';
import { Icon, T } from './ui';
import { RankBadge, TierBadge } from './badges';
import { Plan } from '../lib/coach';
import { fmt } from '../lib/ranking';
import { tentativeRanks, rankInfo, tierIndex } from '../lib/tentative';
import { C, RANKS, TIERS, TIER_COLOR } from '../theme';

const Pill = ({ score }: { score: number }) => {
  const r = rankInfo(score);
  const col = RANKS[r.idx].c1;
  return (
    <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 9, backgroundColor: col + '22', borderWidth: 1, borderColor: col + '66' }}>
      <T size={11} weight="900" color={col}>{r.label}</T>
    </View>
  );
};

/** Rangos tentativos de un plan sin entrenador: salen de los kilos y repeticiones anotados, todavía no son oficiales. */
export function TentativeRanks({ plan }: { plan: Plan }) {
  const bests = useStore((s) => s.bests);
  const profile = useStore((s) => s.profile);
  const t = useMemo(() => tentativeRanks(plan, bests, profile), [plan, bests, profile]);
  const none = t.items.length === 0;
  const now = rankInfo(t.overall.now), tent = rankInfo(t.overall.tent);

  return (
    <View style={{ marginTop: 22 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <T size={12} weight="800" color={C.sub} style={{ letterSpacing: 0.8 }}>RANGOS TENTATIVOS</T>
        <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 7, backgroundColor: '#FFC85722' }}>
          <T size={9} weight="900" color="#FFC857" style={{ letterSpacing: 0.6 }}>NO SON FINALES</T>
        </View>
      </View>
      <View style={{ backgroundColor: C.surface, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 14 }}>
        {none ? (
          <T size={13} color={C.sub} style={{ lineHeight: 19 }}>Poné los kilos de cada ejercicio (y las repeticiones) y te muestro qué rango tendrías con esas marcas.</T>
        ) : (
          <>
            <T size={12} color={C.sub} style={{ lineHeight: 18, marginBottom: 12 }}>
              Calculado con los kilos y repeticiones que anotaste en el plan. Se vuelven oficiales cuando hagas esos entrenamientos y los guardes.
            </T>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: C.surface2, borderRadius: 16, paddingVertical: 12, marginBottom: 12 }}>
              <View style={{ alignItems: 'center' }}>
                <RankBadge idx={now.idx} div={now.div} size={54} unranked={t.overall.now <= 0} />
                <T size={10} weight="800" color={C.mute} style={{ marginTop: 2 }}>AHORA</T>
                <T size={11} weight="800">{t.overall.now > 0 ? now.label : 'Sin rango'}</T>
              </View>
              <Icon name="right" size={18} color={C.mute} />
              <View style={{ alignItems: 'center' }}>
                <RankBadge idx={tent.idx} div={tent.div} size={64} />
                <T size={10} weight="800" color="#FFC857" style={{ marginTop: 2 }}>TENTATIVO</T>
                <T size={12} weight="900" color={RANKS[tent.idx].c1}>{tent.label}</T>
              </View>
            </View>

            {t.groups.length > 0 && (
              <View style={{ marginBottom: 6 }}>
                <T size={10} weight="900" color={C.mute} style={{ letterSpacing: 0.8, marginBottom: 6 }}>POR GRUPO MUSCULAR</T>
                {t.groups.map((g) => (
                  <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 }}>
                    <T size={13} weight="700" style={{ flex: 1 }}>{g.name}</T>
                    {g.now > 0 ? <><Pill score={g.now} /><Icon name="right" size={12} color={C.mute} /></> : <T size={11} color={C.mute}>sin rango →</T>}
                    <Pill score={g.tent} />
                  </View>
                ))}
              </View>
            )}

            <T size={10} weight="900" color={C.mute} style={{ letterSpacing: 0.8, marginTop: 8, marginBottom: 6 }}>POR EJERCICIO</T>
            {t.items.map((i) => {
              const ti = tierIndex(i.score);
              return (
                <View key={i.exId} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderTopWidth: 1, borderTopColor: C.line }}>
                  <TierBadge idx={ti} size={30} />
                  <View style={{ flex: 1 }}>
                    <T size={13} weight="800" numberOfLines={1}>{i.name}</T>
                    <T size={11} color={C.mute}>{fmt(i.kg, i.kg % 1 ? 1 : 0)} kg × {i.reps}{i.better ? ' · ya tenés una marca mejor' : ''}</T>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 2 }}>
                    <Pill score={i.score} />
                    <T size={10} weight="800" color={TIER_COLOR[ti]}>Tier {TIERS[ti]}</T>
                  </View>
                </View>
              );
            })}
            <T size={11} color={C.mute} style={{ marginTop: 8, lineHeight: 16 }}>Si pusiste un rango de repeticiones (8–12) uso el más bajo. Los ejercicios sin kilos anotados no cuentan.</T>
          </>
        )}
      </View>
    </View>
  );
};
