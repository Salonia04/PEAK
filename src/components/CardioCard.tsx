import React from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { EASE } from '../motion';
import { useStore } from '../store';
import { useDerived } from '../lib/derived';
import { RankBadge, TierBadge } from './badges';
import { Bar, Press, T } from './ui';
import { fmt } from '../lib/ranking';
import { fmtDur, fmtPace, kindOf, nextTierNeeds } from '../lib/cardio';
import { C, RANKS, TIERS, TIER_COLOR } from '../theme';

const mmss = (min: number) => `${Math.floor(min)}:${String(Math.round((min % 1) * 60) % 60).padStart(2, '0')}`;

/** Rango de cardio: cuenta la constancia (minutos por semana) y el ritmo de tus carreras. */
export function CardioCard({ onOpen, compact }: { onOpen?: () => void; compact?: boolean }) {
  const d = useDerived();
  const sex = useStore((s) => s.profile.sex);
  const c = d.cardio;
  const none = c.score <= 0;
  const needs = nextTierNeeds(c, sex === 'F' ? 'F' : 'M');
  const r = RANKS[c.rank.idx];
  const best = c.bestRun;
  return (
    <Animated.View entering={FadeInDown.delay(100).duration(380).easing(EASE)} style={{ marginTop: 14 }}>
      <View style={{ borderRadius: 24, overflow: 'hidden' }}>
        <LinearGradient colors={[r.c2 + '88', C.surface]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <RankBadge idx={c.rank.idx} div={c.rank.div} size={compact ? 70 : 82} unranked={none} />
            <View style={{ flex: 1 }}>
              <T size={12} weight="800" color={C.sub} style={{ letterSpacing: 1 }}>CARDIO</T>
              <T size={22} weight="900">{none ? 'Sin rango' : c.rank.label}</T>
              <T size={12} color={C.sub}>{none ? 'Anotá una actividad para arrancar' : `${fmt(c.score, 1)} pts · Tier ${TIERS[c.tier]}`}</T>
              <View style={{ marginTop: 8 }}><Bar value={c.rank.band} color={r.c1} height={7} track="#00000055" /></View>
            </View>
            {!none && <TierBadge idx={c.tier} size={44} />}
          </View>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <View style={{ flex: 1, backgroundColor: '#00000033', borderRadius: 16, padding: 12 }}>
              <T size={11} weight="800" color={C.sub}>CONSTANCIA</T>
              <T size={18} weight="900" style={{ marginTop: 2 }}>{fmtDur(Math.round(c.weeklyMin))}<T size={12} color={C.sub} weight="700"> /sem</T></T>
              <T size={11} color={C.mute} style={{ marginTop: 2 }}>{c.sessions28} {c.sessions28 === 1 ? 'actividad' : 'actividades'} en 4 semanas</T>
              {!compact && needs.loadNeed && <T size={11} color={C.primary2} weight="700" style={{ marginTop: 6 }}>Para tier {TIERS[needs.loadNeed.tier]}: ~{needs.loadNeed.perWeek} min intensos por semana</T>}
            </View>
            <View style={{ flex: 1, backgroundColor: '#00000033', borderRadius: 16, padding: 12 }}>
              <T size={11} weight="800" color={C.sub}>CARRERA</T>
              {c.best5k != null && best ? (
                <>
                  <T size={18} weight="900" style={{ marginTop: 2 }}>{mmss(c.best5k * (sex === 'F' ? 1.1 : 1))}<T size={12} color={C.sub} weight="700"> en 5K</T></T>
                  <T size={11} color={C.mute} style={{ marginTop: 2 }}>Mejor: {String(best.km).replace('.', ',')} km · {fmtPace(best.minutes, best.km)}</T>
                </>
              ) : (
                <>
                  <T size={15} weight="800" style={{ marginTop: 4 }}>Sin carreras</T>
                  <T size={11} color={C.mute} style={{ marginTop: 2 }}>Salí a correr 1,5 km o más</T>
                </>
              )}
              {!compact && needs.perfNeed && <T size={11} color={C.primary2} weight="700" style={{ marginTop: 6 }}>Para tier {TIERS[needs.perfNeed.tier]}: 5K en {mmss(needs.perfNeed.min5k)}</T>}
            </View>
          </View>
          {!compact && <T size={11} color={C.mute} style={{ marginTop: 10, lineHeight: 15 }}>Tu puntaje es el mayor de los dos. Los minutos intensos se ajustan por el tipo de actividad y la intensidad: 60 min de fútbol valen más que 60 min de caminata.</T>}
          {onOpen && (
            <Press onPress={onOpen} style={{ marginTop: 12, backgroundColor: C.primary, borderRadius: 14, paddingVertical: 11, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'rgba(0,0,0,.28)' }}>
              <T size={14} weight="900" color="#06101F">{none ? 'ANOTAR ACTIVIDAD' : 'SUMAR ACTIVIDAD'}</T>
            </Press>
          )}
        </LinearGradient>
      </View>
    </Animated.View>
  );
}
