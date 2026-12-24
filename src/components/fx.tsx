import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SG, Path, Stop } from 'react-native-svg';

/** Rayos de luz que giran lento detrás de una insignia. */
export function Rays({ color, size = 360, count = 14, speed = 36000, opacity = 0.5 }: { color: string; size?: number; count?: number; speed?: number; opacity?: number }) {
  const r = useSharedValue(0);
  useEffect(() => { r.value = withRepeat(withTiming(360, { duration: speed, easing: Easing.linear }), -1, false); }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  const wedges = [];
  const c = size / 2;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const w = (Math.PI * 2) / count / 2.6;
    const p = (ang: number) => `${(c + Math.cos(ang) * c).toFixed(1)} ${(c + Math.sin(ang) * c).toFixed(1)}`;
    wedges.push(<Path key={i} d={`M${c} ${c} L${p(a - w)} L${p(a + w)} Z`} fill="url(#ray)" />);
  }
  return (
    <Animated.View pointerEvents="none" style={[{ width: size, height: size, position: 'absolute', opacity }, st]}>
      <Svg width={size} height={size}>
        <Defs>
          <SG id="ray" x1="0.5" y1="0.5" x2="1" y2="0.5" gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={color} stopOpacity={0.55} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </SG>
        </Defs>
        {wedges}
      </Svg>
    </Animated.View>
  );
}

/** Aura que respira detrás de la insignia (sin rebote). */
export function Glow({ color, size = 220, strong = 0.28 }: { color: string; size?: number; strong?: number }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.quad) }), -1, true); }, []);
  const st = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0, 1], [strong * 0.6, strong]), transform: [{ scale: interpolate(p.value, [0, 1], [0.94, 1.06]) }] }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color }, st]} />
      <View style={{ position: 'absolute', width: size * 0.74, height: size * 0.74, borderRadius: size, backgroundColor: color, opacity: 0.14 }} />
      <View style={{ position: 'absolute', width: size * 0.5, height: size * 0.5, borderRadius: size, backgroundColor: color, opacity: 0.16 }} />
    </View>
  );
}

/** Destello diagonal que cruza una carta cada tanto. Ponerlo dentro de un contenedor con overflow hidden. */
export function Shine({ delay = 0, period = 3600 }: { delay?: number; period?: number }) {
  const [w, setW] = useState(0);
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), withTiming(1, { duration: period - 1100 }), withTiming(0, { duration: 0 })), -1, false));
  }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(p.value, [0, 1], [-w * 0.6, w * 1.3]) }, { skewX: '-20deg' }] }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
      <Animated.View style={[{ position: 'absolute', top: -10, bottom: -10, width: 46 }, st]}>
        <LinearGradient colors={['#FFFFFF00', '#FFFFFF38', '#FFFFFF00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
      </Animated.View>
    </View>
  );
}
