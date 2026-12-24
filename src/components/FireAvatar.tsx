import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Avatar } from './Avatar';
import { C } from '../theme';

/** Avatar con aura de racha: con 3 días o más de racha aparecen dos halos naranjas que respiran y el aro se vuelve naranja. */
export function FireAvatar({ cfg, size, ring, fire, ringWidth }: { cfg: React.ComponentProps<typeof Avatar>['cfg']; size: number; ring: string; fire: boolean; ringWidth?: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = fire ? withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0, { duration: 900 })), -1) : 0;
  }, [fire]);
  const a1 = useAnimatedStyle(() => ({ opacity: 0.1 + v.value * 0.22, transform: [{ scale: 1 + v.value * 0.07 }] }));
  const a2 = useAnimatedStyle(() => ({ opacity: 0.06 + v.value * 0.12, transform: [{ scale: 1 + v.value * 0.1 }] }));
  const d1 = size * 1.14, d2 = size * 1.3;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {fire && <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: d2, height: d2, borderRadius: d2 / 2, backgroundColor: C.fire }, a2]} />}
      {fire && <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: d1, height: d1, borderRadius: d1 / 2, backgroundColor: C.fire }, a1]} />}
      <Avatar cfg={cfg} size={size} ring={fire ? C.fire : ring} ringWidth={ringWidth} />
    </View>
  );
}
