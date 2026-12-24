import React, { useEffect, useMemo } from 'react';
import { EASE } from '../motion';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing, FadeInDown, interpolate, SharedValue, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { GameEvent, useStore } from '../store';
import { C } from '../theme';
import { LevelBadge, RankBadge, TierBadge } from './badges';
import { Icon, T, haptic } from './ui';

const N = 44;

function Particle({ i, p, colors }: { i: number; p: SharedValue<number>; colors: string[] }) {
  const cfg = useMemo(() => {
    const a = (i / N) * Math.PI * 2 + Math.random() * 0.4;
    return {
      cos: Math.cos(a), sin: Math.sin(a), dist: 130 + Math.random() * 190, size: 6 + Math.random() * 8,
      rot: (Math.random() - 0.5) * 720, color: colors[i % colors.length], round: i % 3 === 0,
    };
  }, []);
  const st = useAnimatedStyle(() => {
    const e = 1 - Math.pow(1 - p.value, 3);
    return {
      opacity: interpolate(p.value, [0, 0.08, 0.7, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: cfg.cos * cfg.dist * e },
        { translateY: cfg.sin * cfg.dist * e + 150 * p.value * p.value },
        { rotate: `${cfg.rot * p.value}deg` },
        { scale: interpolate(p.value, [0, 0.15, 1], [0, 1, 0.6]) },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', width: cfg.size, height: cfg.round ? cfg.size : cfg.size * 1.8, borderRadius: cfg.round ? cfg.size : 2, backgroundColor: cfg.color }, st]} />
  );
}

function Pulse({ p, delay, color }: { p: SharedValue<number>; delay: number; color: string }) {
  const st = useAnimatedStyle(() => {
    const k = Math.max(0, Math.min(1, (p.value - delay) / (1 - delay)));
    return { opacity: (1 - k) * 0.55, transform: [{ scale: 0.4 + k * 2.6 }] };
  });
  return <Animated.View style={[{ position: 'absolute', width: 190, height: 190, borderRadius: 100, borderWidth: 3, borderColor: color }, st]} />;
}

function Burst({ ev, onDone }: { ev: GameEvent; onDone: () => void }) {
  const p = useSharedValue(0);
  const badge = useSharedValue(0);
  const bg = useSharedValue(0);
  const colors = useMemo(() => [ev.color, '#FFFFFF', C.primary2, C.gold, C.mint, C.violet], [ev.color]);

  const close = () => {
    bg.value = withTiming(0, { duration: 220 });
    setTimeout(onDone, 230);
  };
  useEffect(() => {
    haptic('success');
    bg.value = withTiming(1, { duration: 260 });
    p.value = withTiming(1, { duration: 1900, easing: Easing.out(Easing.quad) });
    badge.value = withDelay(120, withSpring(1, { damping: 22, stiffness: 150 }));
    const t = setTimeout(close, 3200);
    return () => clearTimeout(t);
  }, []);

  const bgSt = useAnimatedStyle(() => ({ opacity: bg.value }));
  const badgeSt = useAnimatedStyle(() => ({
    transform: [{ scale: badge.value }, { rotate: `${(1 - badge.value) * -25}deg` }],
    opacity: Math.min(1, badge.value * 2),
  }));
  const glowSt = useAnimatedStyle(() => ({ opacity: 0.05 + 0.03 * Math.sin(p.value * 12), transform: [{ scale: 0.7 + badge.value * 0.5 }] }));

  const big =
    ev.badge.kind === 'rank' ? <RankBadge idx={ev.badge.idx} div={ev.badge.label.split(' ')[1] ?? ''} size={170} /> :
    ev.badge.kind === 'tier' ? <TierBadge idx={ev.badge.idx} size={170} /> :
    ev.badge.kind === 'level' ? <LevelBadge level={ev.badge.level} size={170} /> : (
      <View style={{ width: 150, height: 150, borderRadius: 75, backgroundColor: C.mint + '22', borderWidth: 3, borderColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="trophy" size={78} color={C.mint} stroke={1.8} />
      </View>
    );

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 999 }, bgSt]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={close}>
        <LinearGradient colors={['#0B1C45F2', '#05070DF8', '#05070DFC']} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          {[380, 300, 220].map((sz) => (
            <Animated.View key={sz} style={[{ position: 'absolute', width: sz, height: sz, borderRadius: sz / 2, backgroundColor: ev.color }, glowSt]} />
          ))}
          <Pulse p={p} delay={0} color={ev.color} />
          <Pulse p={p} delay={0.12} color="#FFFFFF" />
          <Pulse p={p} delay={0.24} color={ev.color} />
          {Array.from({ length: N }).map((_, i) => <Particle key={i} i={i} p={p} colors={colors} />)}
          <Animated.View style={badgeSt}>{big}</Animated.View>
          <Animated.View entering={FadeInDown.delay(420).duration(380).easing(EASE)} style={{ alignItems: 'center', marginTop: 34, paddingHorizontal: 30 }}>
            <T size={32} weight="900" color="#fff" style={{ textAlign: 'center' }}>{ev.title}</T>
            <T size={16} weight="600" color={C.sub} style={{ marginTop: 6, textAlign: 'center' }}>{ev.sub}</T>
            {ev.xp ? (
              <View style={{ marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.violet + '33', borderColor: C.violet, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 }}>
                <Icon name="bolt" size={16} color={C.violet} />
                <T size={15} weight="800" color="#CFC8FF">+{ev.xp} XP</T>
              </View>
            ) : null}
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(1400)} style={{ position: 'absolute', bottom: 60 }}>
            <T size={13} weight="600" color={C.mute}>Tocá para continuar</T>
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function Celebration() {
  const ev = useStore((s) => s.events[0]);
  const pop = useStore((s) => s.popEvent);
  if (!ev) return null;
  return <Burst key={ev.id} ev={ev} onDone={pop} />;
}
