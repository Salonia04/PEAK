import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { EASE } from '../motion';
import { useStore } from '../store';
import { useDerived } from '../lib/derived';
import { peakInfo } from '../lib/peak';
import { requiredDays } from '../lib/ranking';
import { actsOf } from '../store';
import { Glow, Shine } from './fx';
import { Icon, T } from './ui';
import { C } from '../theme';

const GOLD = '#FFD23F';

export function usePeak() {
  const workouts = useStore((s) => s.workouts);
  const exHistory = useStore((s) => s.exHistory);
  const scoreHistory = useStore((s) => s.scoreHistory);
  const plan = useStore((s) => s.plan);
  const weekActs = useStore((s) => s.weekActs);
  const sportDays = useStore((s) => s.sportDays);
  const d = useDerived();
  const free = Object.keys(actsOf({ weekActs, sportDays })).map(Number);
  return peakInfo({ workouts, exHistory, scoreHistory, streak: d.streak.current, requiredPerWeek: requiredDays(plan, free).length });
}

/** Cartel del entrenador cuando estás en tu mejor momento (constancia, marcas y series). */
export function PeakBanner({ compact = false }: { compact?: boolean }) {
  const p = usePeak();
  const pulse = useSharedValue(0);
  useEffect(() => { pulse.value = withRepeat(withSequence(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.quad) })), -1); }, []);
  const icon = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.value * 0.12 }] }));
  const glow = useAnimatedStyle(() => ({ opacity: 0.55 + pulse.value * 0.45 }));
  if (!p.peak) return null;
  return (
    <Animated.View entering={FadeInDown.duration(420).easing(EASE)} style={{ marginTop: compact ? 14 : 16 }}>
      <Animated.View style={[{ position: 'absolute', left: -2, right: -2, top: -2, bottom: -2, borderRadius: 26, backgroundColor: GOLD + '22' }, glow]} />
      <View style={{ borderRadius: 24, overflow: 'hidden', borderWidth: 1.5, borderColor: GOLD + 'AA' }}>
        <LinearGradient colors={['#4A2A06', '#2A1408', '#1A0C26']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: compact ? 14 : 16, flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
          {/* el círculo del rayo queda a la altura del título y su aura centrada sobre él */}
          <View style={{ width: 52, height: 52, marginTop: 2 }}>
            <View style={{ position: 'absolute', left: (52 - 150) / 2, top: (52 - 150) / 2 }}><Glow color={GOLD} size={150} strong={0.26} /></View>
            <Animated.View style={[{ width: 52, height: 52, borderRadius: 26, backgroundColor: GOLD + '2A', borderWidth: 2, borderColor: GOLD, alignItems: 'center', justifyContent: 'center' }, icon]}>
              <Icon name="bolt" size={26} color={GOLD} stroke={2.4} />
            </Animated.View>
          </View>
          <View style={{ flex: 1 }}>
            <T size={11} weight="900" color={C.fire} style={{ letterSpacing: 2.4 }}>MOMENTO ÉPICO</T>
            <T size={compact ? 20 : 22} weight="900" color={GOLD} numberOfLines={1} style={{ letterSpacing: 0.3 }}>¡ESTÁS EN TU PEAK!</T>
            <T size={12} color="#E9D9B8" style={{ marginTop: 3, lineHeight: 17 }}>{p.signals.map((s) => s.text).join(' · ')}</T>
            {!compact && <T size={11} color="#B99F70" style={{ marginTop: 3 }}>Aprovechalo: es buen momento para buscar marcas.</T>}
          </View>
          <Shine period={3200} />
        </LinearGradient>
      </View>
    </Animated.View>
  );
}
